// Reusable cutscene player shown before each stage begins.
// Usage:
//   new StageIntro(scene, config).play(() => this._startGameplay());
//
// Config shape:
//   time        — string like '06:30', shown on the time card
//   background  — Phaser texture key for bg (optional, falls back to solid colour)
//   bgColor     — fallback solid colour (default 0x111122)
//   dialog      — array of { character, line, side? } to show in sequence
//   goal        — string shown on the goal card (e.g. '🎯 Blijf 10 seconden in bed!')
//   animations  — array of { key, from: {x,y}, to: {x,y}, duration } (optional sprite tweens)
class StageIntro {
  constructor(scene, config) {
    this.scene = scene;
    this.config = config;
    this._objects = [];
    this._dialogIndex = 0;
    this._done = false;
    this._onComplete = null;
    this._currentBox = null;
    this._canAdvance = false;
  }

  // Start the cutscene. Calls onComplete when player presses any key after the goal card.
  play(onComplete) {
    this._onComplete = onComplete;
    this._buildBackground();
    this._showTimeCard();
  }

  destroy() {
    this._objects.forEach(o => { if (o && o.active) o.destroy(); });
    this._objects = [];
    if (this._currentBox) { this._currentBox.destroy(); this._currentBox = null; }
  }

  // ── Private ──────────────────────────────────────────────────────────────

  _buildBackground() {
    const { WIDTH, HEIGHT } = window.MD;
    const scene = this.scene;
    const cfg = this.config;

    // Prefer explicit background key, then bgKey (same as the stage's gameplay bg)
    const bgKey = cfg.background ?? cfg.bgKey;
    if (bgKey && scene.textures.exists(bgKey)) {
      const bg = scene.add.image(WIDTH / 2, HEIGHT / 2, bgKey)
        .setDisplaySize(WIDTH, HEIGHT).setDepth(0);
      this._objects.push(bg);
    } else {
      const bg = scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, cfg.bgColor ?? 0x111122)
        .setDepth(0);
      this._objects.push(bg);
    }

    // Dark vignette overlay — lighter when we have a real photo behind
    const vigAlpha = (bgKey && scene.textures.exists(bgKey)) ? 0.45 : 0.0;
    const vignette = scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x000000, vigAlpha)
      .setDepth(1);
    this._objects.push(vignette);
  }

  _showTimeCard() {
    const { WIDTH, HEIGHT } = window.MD;
    const scene = this.scene;
    const time = this.config.time ?? '';

    // Black bar + time text slides in from top
    const bar = scene.add.rectangle(WIDTH / 2, -50, WIDTH, 80, 0x000000, 0.9).setDepth(10);
    this._objects.push(bar);

    const label = scene.add.text(WIDTH / 2, -50, `⏰  ${time}`, {
      fontFamily: "'Press Start 2P'",
      fontSize: '28px',
      fill: '#ffcc00',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(11);
    this._objects.push(label);

    scene.tweens.add({
      targets: [bar, label],
      y: 50,
      duration: 400,
      ease: 'Back.easeOut',
      onComplete: () => {
        scene.time.delayedCall(600, () => this._runAnimations());
      },
    });
  }

  _runAnimations() {
    const scene = this.scene;
    const anims = this.config.animations ?? [];
    let pending = anims.length;

    if (pending === 0) { this._startDialog(); return; }

    anims.forEach(anim => {
      let obj;
      if (anim.key && scene.textures.exists(anim.key)) {
        obj = scene.add.image(anim.from.x, anim.from.y, anim.key)
          .setDisplaySize(anim.size ?? 120, anim.size ?? 120).setDepth(5);
      } else {
        // Placeholder coloured circle
        const colors = { sara: 0xff69b4, peter: 0x4488ff, madelief: 0xffaa22, toon: 0x44cc88, oma: 0xcc99ff };
        obj = scene.add.circle(anim.from.x, anim.from.y, (anim.size ?? 80) / 2, colors[anim.key] ?? 0xaaaaaa)
          .setDepth(5);
      }
      this._objects.push(obj);

      scene.tweens.add({
        targets: obj,
        x: anim.to.x,
        y: anim.to.y,
        duration: anim.duration ?? 800,
        ease: anim.ease ?? 'Sine.easeInOut',
        onComplete: () => {
          pending--;
          if (pending === 0) this._startDialog();
        },
      });
    });
  }

  _startDialog() {
    this._dialogIndex = 0;
    this._showNextDialog();
  }

  _showNextDialog() {
    const dialog = this.config.dialog ?? [];

    if (this._currentBox) { this._currentBox.destroy(); this._currentBox = null; }

    if (this._dialogIndex >= dialog.length) {
      this._showGoalCard();
      return;
    }

    const entry = dialog[this._dialogIndex];
    const { WIDTH, HEIGHT } = window.MD;

    // Alternate sides: even = left portrait, odd = right portrait
    const side = entry.side ?? (this._dialogIndex % 2 === 0 ? 'left' : 'right');
    const y = HEIGHT - 130;

    this._currentBox = new ComicTextBox(this.scene, entry.character, entry.line, { x: WIDTH / 2, y, side, depth: 20 });

    // Auto-advance after 2.5s — no key needed
    this.scene.time.delayedCall(2500, () => {
      this._dialogIndex++;
      this._showNextDialog();
    });
  }

  _showGoalCard() {
    const { WIDTH, HEIGHT } = window.MD;
    const scene = this.scene;
    const goal = this.config.goal ?? '';

    // Goal card slides up from bottom
    const card = scene.add.rectangle(WIDTH / 2, HEIGHT + 60, WIDTH * 0.7, 70, 0x000000, 0.88)
      .setStrokeStyle(3, 0xffcc00).setDepth(20);
    this._objects.push(card);

    const txt = scene.add.text(WIDTH / 2, HEIGHT + 60, goal, {
      fontFamily: "'Press Start 2P'",
      fontSize: '14px',
      fill: '#ffffff',
      wordWrap: { width: WIDTH * 0.65 },
      align: 'center',
    }).setOrigin(0.5).setDepth(21);
    this._objects.push(txt);

    scene.tweens.add({
      targets: [card, txt],
      y: HEIGHT / 2 + 10,
      duration: 400,
      ease: 'Back.easeOut',
      onComplete: () => this._showStartPrompt(),
    });
  }

  _showStartPrompt() {
    const { WIDTH, HEIGHT } = window.MD;
    const scene = this.scene;

    const prompt = scene.add.text(WIDTH / 2, HEIGHT / 2 + 70, '▸  DRUK OP EEN TOETS  ◂', {
      fontFamily: "'Press Start 2P'",
      fontSize: '12px',
      fill: '#ffcc00',
    }).setOrigin(0.5).setDepth(22);
    this._objects.push(prompt);

    scene.tweens.add({ targets: prompt, alpha: 0, yoyo: true, repeat: -1, duration: 450 });

    // Wait for manual keypress or click to start gameplay
    scene.time.delayedCall(400, () => {
      const start = () => {
        if (this._done) return;
        this._done = true;
        scene.cameras.main.fadeOut(300, 0, 0, 0);
        scene.cameras.main.once('camerafadeoutcomplete', () => {
          this.destroy();
          scene.cameras.main.fadeIn(300, 0, 0, 0);
          if (this._onComplete) this._onComplete();
        });
      };
      scene.input.keyboard.once('keydown', start);
      scene.input.once('pointerdown', start);
    });
  }
}
