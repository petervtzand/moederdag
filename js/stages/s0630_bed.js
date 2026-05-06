// 06:30 — Bed-balans
// Starts with Sara + Peter sleeping.
// Madelief enters → rapid small pushes → Toon enters quickly after → BOTH push simultaneously.
// Sara uses left/right arrow keys to push back. Survive 10s.
class BedScene extends Phaser.Scene {
  constructor() { super('BedScene'); }

  create() {
    window.MD.currentStage = 's0630-bed';
    window.MD.input.init(this);
    window.MD.clock.create(this);
    window.MD.clock.setTime('06:30');
    this._engine   = null;
    this._madelief = null;
    this._toon     = null;

    this._buildBedroom();
  }

  update() {
    if (this._engine) this._engine.update();
  }

  // ── Setup ────────────────────────────────────────────────────────────────

  _buildBedroom() {
    const { WIDTH, HEIGHT } = window.MD;

    this.add.image(WIDTH / 2, HEIGHT / 2, 'bg-bedroom')
      .setDisplaySize(WIDTH, HEIGHT).setDepth(0);

    const bedY     = HEIGHT * 0.26;
    const bedLeft  = WIDTH  * 0.20;
    const bedRight = WIDTH  * 0.82;
    this._bedY     = bedY;
    this._bedLeft  = bedLeft;
    this._bedRight = bedRight;

    // Sara and Peter sleeping
    this._sara  = this._makeHead('sara-head',  WIDTH / 2 - 40, bedY, 160, 4);
    this._peter = this._makeHead('peter-head', bedLeft + 80,   bedY, 150, 4);

    // Key hint — hidden until engine starts
    this._keyHint = this.add.text(WIDTH / 2, HEIGHT - 28, '← gebruik pijltjestoetsen →', {
      fontFamily: "'Press Start 2P'", fontSize: '11px', fill: '#ffcc00',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(30).setVisible(false);

    // 1.5s pause then Madelief's dialog
    this.time.delayedCall(1500, () => this._showMadaliefDialog());
  }

  // ── Madelief phase ───────────────────────────────────────────────────────

  _showMadaliefDialog() {
    const box = new ComicTextBox(this, 'madelief',
      'Mama ik ben wakker, ik kom naast je liggen!',
      { x: window.MD.WIDTH * 0.45, y: window.MD.HEIGHT - 130, side: 'right', depth: 20 }
    );
    this.time.delayedCall(2600, () => {
      box.destroy();
      this._spawnMadelief();
    });
  }

  _spawnMadelief() {
    const { WIDTH } = window.MD;
    this._madelief = this._makeHead('madelief-head', WIDTH + 100, this._bedY, 140, 5);
    this.tweens.add({
      targets: this._madelief,
      x: this._bedRight - 120,
      duration: 700, ease: 'Back.easeOut',
      onComplete: () => {
        // Flash "START!" then show the key hint and begin
        const { WIDTH, HEIGHT } = window.MD;
        const start = this.add.text(WIDTH / 2, HEIGHT / 2, 'START!', {
          fontFamily: "'Press Start 2P'", fontSize: '64px', fill: '#ffcc00',
          stroke: '#000', strokeThickness: 6,
        }).setOrigin(0.5).setDepth(60).setAlpha(0);
        this.tweens.add({
          targets: start, alpha: 1, duration: 200, yoyo: true, hold: 400,
          onComplete: () => {
            start.destroy();
            if (this._keyHint) this._keyHint.setVisible(true);
            this._startEngine();
          },
        });
      },
    });
  }

  // ── Toon phase ───────────────────────────────────────────────────────────

  _showToonDialog() {
    if (!this._engine?._running) return;
    const box = new ComicTextBox(this, 'toon',
      'Mama ik ben ook wakker, ik wil ook naast je!',
      { x: window.MD.WIDTH * 0.45, y: window.MD.HEIGHT - 130, side: 'right', depth: 20 }
    );
    this.time.delayedCall(2000, () => {
      box.destroy();
      this._spawnToon();
    });
  }

  _spawnToon() {
    if (!this._engine?._running) return;
    const { WIDTH } = window.MD;
    this._toon = this._makeHead('toon-head', WIDTH + 100, this._bedY + 10, 120, 5);
    this.tweens.add({
      targets: this._toon,
      x: this._bedRight - 20,
      duration: 600, ease: 'Back.easeOut',
      onComplete: () => {
        // Both kids shout together
        const { WIDTH, HEIGHT } = window.MD;
        const bM = new ComicTextBox(this, 'madelief', 'Ik wil niet naast papa!', {
          x: WIDTH * 0.35, y: HEIGHT - 130, side: 'right', depth: 22,
        });
        const bT = new ComicTextBox(this, 'toon', 'Ik wil niet naast papa!', {
          x: WIDTH * 0.65, y: HEIGHT - 200, side: 'left', depth: 22,
        });
        this.time.delayedCall(2000, () => { bM.destroy(); bT.destroy(); });

        // Toon adds his own rapid pushes ON TOP of Madelief's
        const w = Math.max(0.4, 1 - (this._engine._retries ?? 0) * 0.12);
        this._schedulePushes(0.065 * w, 220, 40, () => this._toon);
      },
    });
  }

  // ── Engine ───────────────────────────────────────────────────────────────

  _startEngine() {
    const { WIDTH, HEIGHT } = window.MD;
    const bedLeft  = this._bedLeft;
    const bedRight = this._bedRight;
    const bedY     = this._bedY;
    const range    = (bedRight - bedLeft) * 0.42;
    const centreX  = (bedLeft + bedRight) / 2 - 40;

    this._engine = new BalanceEngine(this, {
      stageId:   's0630-bed',
      duration:  10,
      bgKey:     null,  bgColor: null,   // bg already drawn
      playerKey: null,  anchorLeft: null, // characters already drawn
      playerX: centreX, playerY: bedY,
      playerSize: 160,  playerRange: range,
      sabotageEvents: [],
      loseText: 'Je bent uit bed getrapt, probeer het opnieuw!',
      retryWeaken: 0.12,
      onWin:  (scene) => this._onWin(scene),
      onLose: (scene) => this._onLose(scene),
    });

    // Override _lose so it never calls _build() (which shows a pink placeholder)
    const bedScene = this;
    this._engine._lose = function() {
      if (!this._running) return;
      this._running = false;
      window.MD.stats.bump('bedFalls');
      window.MD.audio.play('thud');
      const { WIDTH, HEIGHT } = window.MD;
      const toast = bedScene.add.text(WIDTH / 2, HEIGHT / 2,
        'Je bent uit bed getrapt, probeer het opnieuw!', {
          fontFamily: "'Press Start 2P'", fontSize: '16px', fill: '#ff4444',
          stroke: '#000', strokeThickness: 4, backgroundColor: '#000000cc',
          padding: { x: 16, y: 10 },
        }).setOrigin(0.5).setDepth(50);
      // Show toast for 1.5s, then fade out and restart
      bedScene.time.delayedCall(1500, () => {
        if (toast.active) toast.destroy();
        bedScene._onLose(bedScene);
      });
    };

    // Wire our Sara sprite into the engine as the player
    this._engine._playerSprite = this._sara;
    this._engine._playerBaseX  = centreX;
    this._engine._playerBaseY  = bedY;
    this._engine._playerRange  = range;
    this._engine._playerX      = 0;
    this._engine._playerVel    = 0;
    this._engine._cursors      = this.input.keyboard.createCursorKeys();

    // Timer HUD
    const dur = 10;
    this._engine._timeLeft = dur;
    const timerText = this.add.text(WIDTH / 2, 28, `${dur}s`, {
      fontFamily: "'Press Start 2P'", fontSize: '22px', fill: '#fff',
      stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(30);
    this.add.rectangle(WIDTH / 2, 58, WIDTH - 80, 12, 0x333333).setDepth(30);
    const timerFill = this.add.rectangle(40, 58, WIDTH - 80, 12, 0x44ff88)
      .setOrigin(0, 0.5).setDepth(31);
    this._engine._timerText    = timerText;
    this._engine._timerBarFill = timerFill;
    this._engine._timerBarBg   = null;

    this._engine._timer = this.time.addEvent({
      delay: 1000, repeat: dur - 1,
      callback: () => {
        this._engine._timeLeft = Math.max(0, this._engine._timeLeft - 1);
        if (this._engine._timeLeft === 0) this._engine._win();
      },
    });
    this._engine._timers.push(this._engine._timer);
    this._engine._running = true;

    // Madelief starts pushing immediately
    const w = Math.max(0.4, 1 - (this._engine._retries ?? 0) * 0.12);
    this._schedulePushes(0.07 * w, 280, 30, () => this._madelief);

    // Toon appears after 2s (dialog + entry takes ~2.6s, so his pushes start ~4.6s in)
    this.time.delayedCall(2000, () => this._showToonDialog());
  }

  // ── Push helper ──────────────────────────────────────────────────────────

  _schedulePushes(impulse, interval, count, getSprite) {
    this.time.addEvent({
      delay: interval, repeat: count - 1,
      callback: () => {
        if (!this._engine?._running) return;
        this._engine._impulse(-impulse);
        const sprite = getSprite?.();
        if (sprite?.active) {
          const ox = sprite.x;
          this.tweens.add({
            targets: sprite, x: ox - 24,
            duration: 75, ease: 'Sine.easeOut', yoyo: true,
          });
        }
      },
    });
  }

  // ── Win / Lose ───────────────────────────────────────────────────────────

  _onWin(scene) {
    const b = new ComicTextBox(scene, 'sara', 'Ok, laten we maar ontbijt gaan maken, dit schiet niet op.', {
      x: window.MD.WIDTH / 2, y: window.MD.HEIGHT - 130, side: 'left', depth: 30,
    });
    scene.time.delayedCall(2500, () => {
      b.destroy();
      scene.cameras.main.fadeOut(500, 0, 0, 0);
      scene.cameras.main.once('camerafadeoutcomplete', () =>
        scene.scene.start(window.MD.nextStage('s0630-bed'))
      );
    });
  }

  _onLose(scene) {
    // Full scene restart — cleanest retry, preserves retry counter via retryWeaken
    scene.time.delayedCall(1600, () => {
      scene.cameras.main.fadeOut(300, 0, 0, 0);
      scene.cameras.main.once('camerafadeoutcomplete', () => {
        scene.scene.restart();
      });
    });
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  _makeHead(key, x, y, size, depth) {
    if (this.textures.exists(key)) {
      const src    = this.textures.get(key).source[0];
      const aspect = src.height / src.width;
      return this.add.image(x, y, key).setDisplaySize(size, size * aspect).setDepth(depth);
    }
    const colors = { 'sara-head': 0xff69b4, 'peter-head': 0x4488ff, 'madelief-head': 0xffaa22, 'toon-head': 0x44cc88 };
    return this.add.circle(x, y, size / 2, colors[key] ?? 0xaaaaaa).setDepth(depth);
  }
}
