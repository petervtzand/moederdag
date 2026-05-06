// FillBarEngine — spam a key to fill a bar, advance through N items before a clock runs out.
//
// Config shape:
//   items           — array of { title, body? } (shown one at a time)
//   fillKey         — key to spam to fill bar (default 'SPACE')
//   nextKey         — key to dismiss completed item (default 'ENTER')
//   pressesPerItem  — spacebar presses to complete one item (default 25)
//   totalItems      — how many items must be completed to win (default items.length)
//   gameDuration    — real seconds for the full clock span (default 90)
//   clockStart      — in-game time string at start e.g. '09:00'
//   clockEnd        — in-game time string at end   e.g. '16:00'
//   growingPile     — { startCount, addEvery } — for magazines: adds new items periodically
//   bgKey / bgColor
//   loseText
//   stageId
//   onWin(scene) / onLose(scene)
class FillBarEngine {
  constructor(scene, config) {
    this.scene = scene;
    this.cfg = config;
    this._objects = [];
    this._timers = [];
    this._running = false;
  }

  start() { this._build(); }

  update() {
    if (!this._running) return;
    this._updateClockHUD();
  }

  destroy() {
    this._timers.forEach(t => { if (t) t.remove(); });
    this._objects.forEach(o => { if (o?.active) o.destroy(); });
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
      this._push(scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, cfg.bgColor ?? 0x1a1a00).setDepth(0));
    }

    // State
    this._items = [...(cfg.items ?? [])];
    this._currentIndex = 0;
    this._completedCount = 0;
    this._fillPresses = 0;
    this._pressesNeeded = cfg.pressesPerItem ?? 25;
    this._totalNeeded = cfg.totalItems ?? this._items.length;
    this._itemReady = false;  // true when bar is full, waiting for Enter

    // Clock
    this._elapsed = 0;
    this._gameDuration = cfg.gameDuration ?? 90;
    this._clockStart = this._parseTime(cfg.clockStart ?? '09:00');
    this._clockEnd   = this._parseTime(cfg.clockEnd   ?? '16:00');

    // Growing pile (magazines)
    if (cfg.growingPile) {
      this._scheduleGrowingPile();
    }

    // ── HUD layout ──

    // Item card (centre)
    const cardW = 640, cardH = 200;
    this._cardBg = scene.add.rectangle(WIDTH / 2, HEIGHT / 2 - 30, cardW, cardH, 0x111111, 0.92)
      .setStrokeStyle(3, 0x444444).setDepth(10);
    this._push(this._cardBg);

    this._titleText = scene.add.text(WIDTH / 2, HEIGHT / 2 - 90, '', {
      fontFamily: "'Press Start 2P'", fontSize: '13px', fill: '#ffcc00',
      wordWrap: { width: cardW - 40 }, align: 'center',
    }).setOrigin(0.5).setDepth(11);
    this._push(this._titleText);

    this._bodyText = scene.add.text(WIDTH / 2, HEIGHT / 2 - 30, '', {
      fontFamily: 'Arial', fontSize: '16px', fill: '#cccccc',
      wordWrap: { width: cardW - 40 }, align: 'center',
    }).setOrigin(0.5).setDepth(11);
    this._push(this._bodyText);

    // Fill bar
    const barW = 500;
    this._push(scene.add.rectangle(WIDTH / 2, HEIGHT / 2 + 80, barW + 4, 28, 0x333333).setDepth(10));
    this._fillBarFill = scene.add.rectangle(WIDTH / 2 - barW / 2, HEIGHT / 2 + 80, 0, 24, 0x44aaff)
      .setOrigin(0, 0.5).setDepth(11);
    this._fillBarMaxW = barW;
    this._push(this._fillBarFill);

    this._fillHint = scene.add.text(WIDTH / 2, HEIGHT / 2 + 115, `[SPATIE] om te lezen`, {
      fontFamily: "'Press Start 2P'", fontSize: '13px', fill: '#111111',
      stroke: '#ffffff', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(11);
    this._push(this._fillHint);

    // Progress counter (top left)
    this._progressText = scene.add.text(20, 20, '', {
      fontFamily: "'Press Start 2P'", fontSize: '13px', fill: '#ffffff',
      stroke: '#000', strokeThickness: 3,
    }).setDepth(30);
    this._push(this._progressText);

    // In-game clock display (top right, separate from DayClock HUD)
    this._clockText = scene.add.text(WIDTH - 20, 20, '', {
      fontFamily: "'Press Start 2P'", fontSize: '18px', fill: '#ffcc00',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(1, 0).setDepth(30);
    this._push(this._clockText);

    // Key bindings
    const fillKey = scene.input.keyboard.addKey(cfg.fillKey ?? 'SPACE');
    const nextKey = scene.input.keyboard.addKey(cfg.nextKey ?? 'ENTER');

    fillKey.on('down', () => {
      if (!this._running || this._itemReady) return;
      this._fillPresses++;
      if (this._fillPresses >= this._pressesNeeded) {
        this._fillPresses = this._pressesNeeded;
        this._itemReady = true;
        this._fillHint.setText('[ENTER] voor volgende');
        this._fillBarFill.setFillStyle(0x44ff88);
        window.MD.audio.play('ding');
      }
      this._updateFillBar();
    });

    nextKey.on('down', () => {
      if (!this._running || !this._itemReady) return;
      this._completedCount++;
      window.MD.audio.play('click');
      this._fillPresses = 0;
      this._itemReady = false;
      this._fillBarFill.setFillStyle(0x44aaff);
      this._fillHint.setText('[SPATIE] om te lezen');
      this._checkWin();
      this._nextItem();
    });

    // Elapsed timer
    this._elapsedTimer = scene.time.addEvent({
      delay: 100, loop: true,
      callback: () => {
        if (!this._running) return;
        this._elapsed += 0.1;
        if (this._elapsed >= this._gameDuration) this._lose();
      },
    });
    this._timers.push(this._elapsedTimer);

    this._showCurrentItem();
    this._running = true;
    scene.cameras.main.fadeIn(400, 0, 0, 0);
  }

  _showCurrentItem() {
    const item = this._items[this._currentIndex % this._items.length];
    if (!item) return;
    this._titleText.setText(item.title ?? '');
    this._bodyText.setText(item.body ?? '');
    this._updateFillBar();
    this._updateProgressText();
  }

  _nextItem() {
    this._currentIndex = (this._currentIndex + 1) % Math.max(1, this._items.length);
    this._showCurrentItem();
  }

  _updateFillBar() {
    const pct = this._fillPresses / this._pressesNeeded;
    this._fillBarFill.width = this._fillBarMaxW * Math.min(1, pct);
  }

  _updateProgressText() {
    this._progressText.setText(`${this._completedCount} / ${this._totalNeeded} gelezen`);
  }

  _updateClockHUD() {
    const pct = Math.min(1, this._elapsed / this._gameDuration);
    const totalMins = (this._clockEnd - this._clockStart);
    const mins = Math.floor(this._clockStart + totalMins * pct);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    this._clockText.setText(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    // Also advance the global DayClock
    window.MD.clock.setTime(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    this._updateProgressText();
  }

  _parseTime(str) {
    const [h, m] = str.split(':').map(Number);
    return h * 60 + m;
  }

  _scheduleGrowingPile() {
    const cfg = this.cfg;
    const pile = cfg.growingPile;
    // Add a new item every addEvery seconds, after startCount items have been read
    const addItem = () => {
      if (!this._running) return;
      const newItem = cfg.items[Math.floor(Math.random() * cfg.items.length)];
      this._items.push({ ...newItem, title: `NIEUW: ${newItem.title}` });
      this._totalNeeded++;
      window.MD.audio.play('plop');
      this._updateProgressText();

      // Warning toast
      const { WIDTH, HEIGHT } = window.MD;
      const toast = this.scene.add.text(WIDTH / 2, HEIGHT / 2 - 60,
        'O nee, er is weer 1 binnengekomen!', {
          fontFamily: "'Press Start 2P'", fontSize: '16px', fill: '#ff4444',
          stroke: '#000', strokeThickness: 4,
          backgroundColor: '#000000cc', padding: { x: 16, y: 10 },
        }).setOrigin(0.5).setDepth(50);
      this.scene.tweens.add({ targets: toast, alpha: 0, delay: 2000, duration: 500,
        onComplete: () => toast.destroy() });
    };
    const t = this.scene.time.addEvent({
      delay: (pile.addEvery ?? 12) * 1000,
      loop: true,
      callback: addItem,
      startAt: (pile.startAfter ?? 15) * 1000,
    });
    this._timers.push(t);
  }

  _checkWin() {
    if (this._completedCount >= this._totalNeeded) this._win();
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
