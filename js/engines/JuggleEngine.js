// JuggleEngine — complete a task list while dismissing random sabotage events.
//
// Config shape:
//   tasks           — array of { id, label, emoji, clicks? }
//                     clicks = number of interactions to complete (default 1)
//   sabotageEvents  — array of { delay, repeat?, interval?,
//                       key, label, prompt, character, dialog }
//                     key = keyboard key to dismiss (e.g. 'T')
//                     window = ms to dismiss before mood penalty (default 3000)
//   mood            — starting mood 0–100 (default 100)
//   moodDrainRate   — mood lost per second when sabotage is ignored (default 6)
//   bgKey / bgColor
//   loseText
//   stageId
//   onWin(scene) / onLose(scene)
class JuggleEngine {
  constructor(scene, config) {
    this.scene = scene;
    this.cfg = config;
    this._objects = [];
    this._timers = [];
    this._running = false;
    this._tasks = [];
    this._activeSabotage = null;
  }

  start() { this._build(); }

  update() {
    if (!this._running) return;
    this._drainMood();
    this._updateHUD();
  }

  destroy() {
    this._timers.forEach(t => { if (t) t.remove(); });
    this._objects.forEach(o => { if (o?.active) o.destroy(); });
    if (this._sabotageBox) { this._sabotageBox.destroy(); this._sabotageBox = null; }
    this._objects = []; this._timers = [];
    this._running = false;
  }

  // ── Private ──────────────────────────────────────────────────────────────

  _build() {
    this.destroy();
    const scene = this.scene;
    const { WIDTH, HEIGHT } = window.MD;
    const cfg = this.cfg;

    // Background
    if (cfg.bgKey && scene.textures.exists(cfg.bgKey)) {
      this._push(scene.add.image(WIDTH / 2, HEIGHT / 2, cfg.bgKey).setDisplaySize(WIDTH, HEIGHT).setDepth(0));
    } else {
      this._push(scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, cfg.bgColor ?? 0x1a1000).setDepth(0));
    }

    // Key hints — show all sabotage keys upfront so player knows what to watch for
    const sabotageKeys = [...new Set((cfg.sabotageEvents ?? []).map(e => e.key).filter(Boolean))];
    if (sabotageKeys.length) {
      const hintStr = 'Sabotage-toetsen: ' + sabotageKeys.map(k => `[${k}]`).join('  ');
      this._push(scene.add.text(WIDTH / 2, HEIGHT - 28, hintStr, {
        fontFamily: "'Press Start 2P'", fontSize: '10px', fill: '#ffcc00',
        stroke: '#000', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(30));
    }

    // Mood bar
    this._mood = cfg.mood ?? 100;
    this._moodDraining = false;
    this._push(scene.add.text(20, 20, '❤️ Stemming', {
      fontFamily: "'Press Start 2P'", fontSize: '11px', fill: '#ffaacc',
    }).setDepth(30));
    this._moodBarBg = scene.add.rectangle(20, 44, 220, 14, 0x333333).setOrigin(0, 0.5).setDepth(30);
    this._moodBarFill = scene.add.rectangle(20, 44, 220, 14, 0xff69b4).setOrigin(0, 0.5).setDepth(31);
    this._push(this._moodBarBg, this._moodBarFill);

    // Task list
    this._tasks = (cfg.tasks ?? []).map((t, i) => ({
      ...t,
      done: false,
      progress: 0,
      clicks: t.clicks ?? 1,
      y: 110 + i * 64,
    }));
    this._buildTaskList();

    // Sara character (static, left side) — prefer head cutout
    const saraKey = this.scene.textures.exists('sara-head') ? 'sara-head' : 'sara-idle';
    this._saraSprite = this._makeChar(saraKey, 110, HEIGHT / 2 + 60, 140, 4);
    this._push(this._saraSprite);

    // Schedule sabotage
    this._scheduleSabotage();

    this._running = true;
    scene.cameras.main.fadeIn(400, 0, 0, 0);
  }

  _buildTaskList() {
    const scene = this.scene;
    const { WIDTH } = window.MD;
    const startX = WIDTH / 2 + 20;

    this._taskObjects = [];
    this._tasks.forEach(task => {
      // Background card
      const card = scene.add.rectangle(startX + 180, task.y, 360, 50, 0x222222, 0.85)
        .setStrokeStyle(2, 0x444444).setDepth(10);

      // Emoji + label
      const label = scene.add.text(startX + 20, task.y, `${task.emoji ?? '•'} ${task.label}`, {
        fontFamily: 'Arial', fontSize: '18px', fill: '#ffffff',
      }).setOrigin(0, 0.5).setDepth(11);

      // Progress bar (for multi-click tasks)
      const barBg = scene.add.rectangle(startX + 270, task.y, 120, 10, 0x444444).setDepth(11);
      const barFill = scene.add.rectangle(startX + 210, task.y, 0, 10, 0x44ff88).setOrigin(0, 0.5).setDepth(12);

      // Clickable area
      card.setInteractive({ useHandCursor: true });
      card.on('pointerover', () => { if (!task.done) card.setStrokeStyle(2, 0xffcc00); });
      card.on('pointerout',  () => { if (!task.done) card.setStrokeStyle(2, 0x444444); });
      card.on('pointerdown', () => this._clickTask(task));

      this._push(card, label, barBg, barFill);
      this._taskObjects.push({ task, card, label, barBg, barFill });
    });
  }

  _clickTask(task) {
    if (!this._running || task.done) return;
    task.progress++;
    window.MD.audio.play('click');

    if (task.progress >= task.clicks) {
      task.done = true;
      window.MD.audio.play('ding');
      this._checkWin();
    }
    this._updateHUD();
  }

  _scheduleSabotage() {
    const scene = this.scene;
    (this.cfg.sabotageEvents ?? []).forEach(evt => {
      const fire = () => {
        if (!this._running) return;
        this._triggerSabotage(evt);
      };
      const t = scene.time.delayedCall((evt.delay ?? 4) * 1000, () => {
        fire();
        if (evt.repeat && evt.interval) {
          const rep = scene.time.addEvent({
            delay: evt.interval * 1000, repeat: evt.repeat - 1,
            callback: () => { if (this._running) this._triggerSabotage(evt); },
          });
          this._timers.push(rep);
        }
      });
      this._timers.push(t);
    });
  }

  _triggerSabotage(evt) {
    if (this._activeSabotage) return;  // one at a time
    const { WIDTH, HEIGHT } = window.MD;
    const scene = this.scene;
    this._moodDraining = true;
    this._activeSabotage = evt;

    // Comic textbox with the sabotage line
    const line = evt.dialog?.line ?? evt.label;
    this._sabotageBox = new ComicTextBox(scene, evt.dialog?.character ?? 'toon', line, {
      x: WIDTH / 2, y: HEIGHT - 130, side: evt.dialog?.side ?? 'right', depth: 25,
    });

    // Find a task whose progress bar we'll drain — pick the first incomplete one
    // or the one whose id matches evt.taskId if specified
    const victimObj = evt.taskId
      ? this._taskObjects?.find(o => o.task.id === evt.taskId && !o.task.done)
      : this._taskObjects?.find(o => !o.task.done);

    // Big flashing key prompt on the task card (or centre screen if no task match)
    let promptX = WIDTH / 2, promptY = HEIGHT / 2 - 20;
    if (victimObj) {
      promptX = victimObj.card.x;
      promptY = victimObj.card.y;
      // Flash the card red
      victimObj.card.setStrokeStyle(3, 0xff2200);
    }

    const banner = scene.add.text(promptX, promptY,
      `⚠️ [${evt.key}] — ${evt.prompt ?? evt.label}`, {
        fontFamily: "'Press Start 2P'", fontSize: '13px', fill: '#ff2200',
        stroke: '#000', strokeThickness: 4, backgroundColor: '#000000cc',
        padding: { x: 14, y: 10 },
      }).setOrigin(0.5).setDepth(27);
    this._push(banner);
    scene.tweens.add({ targets: banner, alpha: 0.2, yoyo: true, repeat: -1, duration: 250 });

    // Drain the victim task's progress bar while sabotage is active
    this._sabotageVictim = victimObj ?? null;
    this._sabotageBarDraining = true;

    // Listen for dismiss key
    const keyObj = scene.input.keyboard.addKey(evt.key);
    const dismiss = () => {
      if (!this._running) return;
      this._moodDraining = false;
      this._sabotageBarDraining = false;
      this._activeSabotage = null;
      if (this._sabotageBox) { this._sabotageBox.destroy(); this._sabotageBox = null; }
      if (banner.active) banner.destroy();
      if (victimObj) victimObj.card.setStrokeStyle(2, 0x444444);
      window.MD.audio.play('click');
      keyObj.off('down', dismiss);
    };
    keyObj.on('down', dismiss);

    // Auto-expire
    scene.time.delayedCall(evt.window ?? 5000, () => {
      if (this._activeSabotage === evt) {
        this._moodDraining = false;
        this._sabotageBarDraining = false;
        this._activeSabotage = null;
        if (this._sabotageBox) { this._sabotageBox.destroy(); this._sabotageBox = null; }
        if (banner.active) banner.destroy();
        if (victimObj) victimObj.card.setStrokeStyle(2, 0x444444);
        keyObj.off('down', dismiss);
      }
    });
  }

  _drainMood() {
    const dt = this.scene.game.loop.delta / 1000;

    // Drain mood when sabotage is active
    if (this._moodDraining) {
      this._mood = Math.max(0, this._mood - (this.cfg.moodDrainRate ?? 6) * dt);
      if (this._mood <= 0) this._lose();
    }

    // Also drain the victim task's progress bar while sabotage is active
    if (this._sabotageBarDraining && this._sabotageVictim) {
      const victim = this._sabotageVictim;
      if (!victim.task.done) {
        victim.task.progress = Math.max(0, victim.task.progress - 1.5 * dt * victim.task.clicks);
      }
    }
  }

  _updateHUD() {
    // Mood bar
    const pct = this._mood / 100;
    this._moodBarFill.width = 220 * pct;
    this._moodBarFill.setFillStyle(pct > 0.5 ? 0xff69b4 : pct > 0.25 ? 0xffcc00 : 0xff4444);

    // Task progress bars
    this._taskObjects?.forEach(({ task, card, label, barFill }) => {
      const pct = Math.min(1, task.progress / task.clicks);
      barFill.width = 120 * pct;
      if (task.done) {
        label.setStyle({ fill: '#44ff88' });
        card.setStrokeStyle(2, 0x44ff88);
        card.setFillStyle(0x112211, 0.85);
      }
    });
  }

  _checkWin() {
    if (this._tasks.every(t => t.done)) this._win();
  }

  _makeChar(key, x, y, size, depth) {
    const scene = this.scene;
    if (key && scene.textures.exists(key)) {
      const src    = scene.textures.get(key).source[0];
      const aspect = src ? src.height / src.width : 1;
      return scene.add.image(x, y, key).setDisplaySize(size, size * aspect).setDepth(depth);
    }
    const colors = { sara: 0xff69b4, peter: 0x4488ff, madelief: 0xffaa22, toon: 0x44cc88, oma: 0xcc99ff };
    const col = colors[key?.split('-')[0]] ?? 0xaaaaaa;
    const c = scene.add.circle(x, y, size / 2, col).setDepth(depth);
    this._push(scene.add.text(x, y, (key?.[0] ?? '?').toUpperCase(), {
      fontFamily: "'Press Start 2P'", fontSize: `${size * 0.35}px`, fill: '#fff',
    }).setOrigin(0.5).setDepth(depth + 1));
    return c;
  }

  _win() {
    if (!this._running) return;
    this._running = false;
    window.MD.audio.play('fanfare');
    if (this.cfg.onWin) { this.cfg.onWin(this.scene); return; }
    const next = window.MD.nextStage(this.cfg.stageId);
    if (next) {
      this.scene.cameras.main.fadeOut(500, 0, 0, 0);
      this.scene.cameras.main.once('camerafadeoutcomplete', () => this.scene.scene.start(next));
    }
  }

  _lose() {
    if (!this._running) return;
    this._running = false;
    if (this.cfg.onLose) this.cfg.onLose(this.scene);
    window.MD.audio.play('wrong');
    const { WIDTH, HEIGHT } = window.MD;
    const toast = this.scene.add.text(WIDTH / 2, HEIGHT / 2, this.cfg.loseText ?? 'Opnieuw!', {
      fontFamily: "'Press Start 2P'", fontSize: '18px', fill: '#ff4444',
      stroke: '#000', strokeThickness: 4, backgroundColor: '#000000cc',
      padding: { x: 20, y: 12 },
    }).setOrigin(0.5).setDepth(50);
    this.scene.time.delayedCall(1500, () => { toast.destroy(); this._build(); });
  }

  _push(...objs) { objs.forEach(o => this._objects.push(o)); }
}
