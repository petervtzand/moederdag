// BalanceEngine — survive N seconds while sabotage pushes the player sideways.
//
// Config shape (pass to constructor):
//   duration        — seconds to survive (default 10)
//   bgKey           — background texture key
//   bgColor         — fallback bg colour
//   playerKey       — texture key for player sprite
//   playerX         — starting x (default WIDTH/2)
//   anchorLeft      — { key, x, y, size } character fixed on left edge (e.g. Peter in bed)
//   anchorRight     — { key, x, y, size } character fixed on right edge
//   sabotageEvents  — array of { t, impulse, key?, repeat?, interval? }
//                     impulse > 0 = push right, < 0 = push left
//                     repeat+interval = keep firing every interval ms for that character
//   quickTimeEvent  — { key: 'O', label: '...', window: 2000 } optional QTE during sabotage
//   onWin(scene)    — called when timer completes
//   onLose(scene)   — called when player falls off edge; engine retries automatically
//   retryWeaken     — how much weaker each retry (0–1, default 0.1)
//   stageId         — used to advance to next scene on win
//
// The engine handles: physics loop, boundary detection, retry with weakening,
// stat tracking (falls), and the survival timer HUD.
class BalanceEngine {
  constructor(scene, config) {
    this.scene = scene;
    this.cfg = config;
    this._retries = 0;
    this._objects = [];
    this._timers = [];
    this._running = false;
  }

  // Call from scene's create() after StageIntro completes.
  start() {
    this._build();
  }

  // Call from scene's update().
  update() {
    if (!this._running) return;
    this._applyPhysics();
    this._checkBounds();
    this._updateHUD();
  }

  destroy() {
    this._timers.forEach(t => { if (t) t.remove(); });
    if (this._activeDialogBox) { this._activeDialogBox.destroy(); this._activeDialogBox = null; }
    this._objects.forEach(o => { if (o && o.active) o.destroy(); });
    this._objects = [];
    this._timers = [];
    this._running = false;
  }

  // ── Private ──────────────────────────────────────────────────────────────

  _build() {
    this.destroy();
    const scene = this.scene;
    const { WIDTH, HEIGHT } = window.MD;
    const cfg = this.cfg;

    // Background — skip entirely if bgKey and bgColor are both null (scene manages its own bg)
    if (cfg.bgKey && scene.textures.exists(cfg.bgKey)) {
      this._push(scene.add.image(WIDTH / 2, HEIGHT / 2, cfg.bgKey).setDisplaySize(WIDTH, HEIGHT).setDepth(0));
    } else if (cfg.bgColor !== null && cfg.bgColor !== undefined) {
      this._push(scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, cfg.bgColor).setDepth(0));
    }

    // Anchor characters (static, on edges — Peter snoring etc)
    ['anchorLeft', 'anchorRight'].forEach(side => {
      const a = cfg[side];
      if (!a) return;
      this._push(this._makeCharacter(a.key, a.x, a.y, a.size ?? 140, 2));
    });

    // Player
    const px = cfg.playerX ?? WIDTH / 2;
    const py = cfg.playerY ?? HEIGHT / 2 + 40;
    this._playerX = 0;   // normalised -1..+1 position
    this._playerVel = 0;

    if (cfg.playerKey && scene.textures.exists(cfg.playerKey)) {
      const frame = scene.textures.get(cfg.playerKey).getSourceImage();
      const aspect = frame.height / frame.width;
      const sz = cfg.playerSize ?? 130;
      this._playerSprite = scene.add.image(px, py, cfg.playerKey)
        .setDisplaySize(sz, sz * aspect).setDepth(4);
    } else {
      this._playerSprite = scene.add.circle(px, py, (cfg.playerSize ?? 130) / 2, 0xff69b4).setDepth(4);
      this._push(scene.add.text(px, py, 'S', { fontFamily: "'Press Start 2P'", fontSize: '36px', fill: '#fff' }).setOrigin(0.5).setDepth(5));
    }
    this._push(this._playerSprite);
    this._playerBaseX = px;
    this._playerBaseY = py;
    this._playerRange = cfg.playerRange ?? WIDTH * 0.28;

    // Danger zone indicators — hidden if hideDangerBars: true
    if (!cfg.hideDangerBars) {
      const leftEdge  = px - this._playerRange;
      const rightEdge = px + this._playerRange;
      this._push(scene.add.rectangle(leftEdge,  py, 8, HEIGHT * 0.7, 0xff2200, 0.6).setDepth(3));
      this._push(scene.add.rectangle(rightEdge, py, 8, HEIGHT * 0.7, 0xff2200, 0.6).setDepth(3));
    }

    // Key hint (always visible)
    this._push(scene.add.text(WIDTH / 2, HEIGHT - 28, '←  gebruik pijltjestoetsen  →', {
      fontFamily: "'Press Start 2P'", fontSize: '11px', fill: '#ffcc00',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(30));

    // Survival timer HUD
    const dur = cfg.duration ?? 10;
    this._timeLeft = dur;
    this._timerText = scene.add.text(WIDTH / 2, 28, this._formatTime(dur), {
      fontFamily: "'Press Start 2P'", fontSize: '22px', fill: '#ffffff',
      stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(30);
    this._push(this._timerText);

    // Timer bar
    this._timerBarBg = scene.add.rectangle(WIDTH / 2, 58, WIDTH - 80, 12, 0x333333).setDepth(30);
    this._timerBarFill = scene.add.rectangle(40, 58, WIDTH - 80, 12, 0x44ff88).setOrigin(0, 0.5).setDepth(31);
    this._push(this._timerBarBg, this._timerBarFill);

    // Left/right controls
    this._cursors = scene.input.keyboard.createCursorKeys();

    // Countdown timer
    this._timer = scene.time.addEvent({
      delay: 1000,
      repeat: dur - 1,
      callback: () => {
        this._timeLeft = Math.max(0, this._timeLeft - 1);
        if (this._timeLeft === 0) this._win();
      },
    });
    this._timers.push(this._timer);

    // Schedule sabotage
    this._scheduleSabotage();

    this._running = true;
    scene.cameras.main.fadeIn(400, 0, 0, 0);
  }

  _makeCharacter(key, x, y, size, depth) {
    const scene = this.scene;
    if (key && scene.textures.exists(key)) {
      const frame = scene.textures.get(key).getSourceImage();
      const aspect = frame.height / frame.width;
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

  _scheduleSabotage() {
    const scene = this.scene;
    const weakening = 1 - this._retries * (this.cfg.retryWeaken ?? 0.1);
    const scale = Math.max(0.4, weakening);

    (this.cfg.sabotageEvents ?? []).forEach(evt => {
      const t = scene.time.delayedCall(evt.t * 1000, () => {
        this._impulse(evt.impulse * scale);

        // Show a sabotage character if specified
        if (evt.characterKey) {
          const { WIDTH, HEIGHT } = window.MD;
          const char = this._makeCharacter(evt.characterKey, evt.fromX ?? WIDTH + 80, evt.y ?? HEIGHT / 2 + 40, evt.size ?? 110, 6);
          this._push(char);
          scene.tweens.add({
            targets: char,
            x: evt.toX ?? WIDTH / 2 + 200,
            duration: 600, ease: 'Back.easeOut',
          });
        }

        // Comic line — destroy previous box first so only one shows at a time
        if (evt.dialog) {
          if (this._activeDialogBox) { this._activeDialogBox.destroy(); this._activeDialogBox = null; }
          const box = new ComicTextBox(scene, evt.dialog.character, evt.dialog.line, {
            x: window.MD.WIDTH / 2, y: window.MD.HEIGHT - 130, side: evt.dialog.side ?? 'right', depth: 20,
          });
          this._activeDialogBox = box;
          scene.time.delayedCall(2000, () => box.destroy());
        }

        // Repeating impulse
        if (evt.repeat && evt.interval) {
          const rep = scene.time.addEvent({
            delay: evt.interval,
            repeat: evt.repeat - 1,
            callback: () => this._impulse(evt.impulse * scale),
          });
          this._timers.push(rep);
        }
      });
      this._timers.push(t);
    });
  }

  _impulse(amount) {
    this._playerVel += amount;
  }

  _applyPhysics() {
    const dt = this.scene.game.loop.delta / 1000;
    // Auto-centring force — gentle, keeps it manageable
    this._playerVel += -this._playerX * 0.25 * dt;
    // Player counter-push with arrow keys
    if (this._cursors.left.isDown)  this._playerVel -= 1.0 * dt;
    if (this._cursors.right.isDown) this._playerVel += 1.0 * dt;
    // Friction — higher = more control
    this._playerVel *= 0.88;
    this._playerX += this._playerVel;
    // Update sprite position
    this._playerSprite.x = this._playerBaseX + this._playerX * this._playerRange;
  }

  _checkBounds() {
    if (Math.abs(this._playerX) >= 1) this._lose();
  }

  _updateHUD() {
    const pct = this._timeLeft / (this.cfg.duration ?? 10);
    const maxW = window.MD.WIDTH - 80;
    this._timerBarFill.width = maxW * pct;
    this._timerBarFill.setFillStyle(pct > 0.4 ? 0x44ff88 : pct > 0.2 ? 0xffcc00 : 0xff4444);
    this._timerText.setText(this._formatTime(this._timeLeft));
  }

  _formatTime(s) { return `${s}s`; }

  _win() {
    if (!this._running) return;
    this._running = false;
    window.MD.audio.play('ding');
    if (this.cfg.onWin) { this.cfg.onWin(this.scene); return; }
    // Default: advance to next stage
    const next = window.MD.nextStage(this.cfg.stageId);
    if (next) {
      this.scene.cameras.main.fadeOut(500, 0, 0, 0);
      this.scene.cameras.main.once('camerafadeoutcomplete', () => this.scene.scene.start(next));
    }
  }

  _lose() {
    if (!this._running) return;
    this._running = false;
    this._retries++;
    window.MD.stats.bump('bedFalls');
    window.MD.audio.play('thud');

    const { WIDTH, HEIGHT } = window.MD;
    // Lose toast
    const toast = this.scene.add.text(WIDTH / 2, HEIGHT / 2, this.cfg.loseText ?? 'Opnieuw!', {
      fontFamily: "'Press Start 2P'", fontSize: '20px', fill: '#ff4444',
      stroke: '#000', strokeThickness: 4, backgroundColor: '#000000cc',
      padding: { x: 20, y: 12 },
    }).setOrigin(0.5).setDepth(50);

    if (this.cfg.onLose) this.cfg.onLose(this.scene);

    // Auto-retry after 1.5 s
    this.scene.time.delayedCall(1500, () => {
      toast.destroy();
      this._build();  // rebuild with weakened sabotage
    });
  }

  _push(...objs) { objs.forEach(o => this._objects.push(o)); }
}
