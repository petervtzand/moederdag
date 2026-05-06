// Title scene: retro arcade attract screen.
// Bouncing character cutouts, flashing title, blinking "PRESS ANY KEY".
// Any key or click → fade to BedScene.
class TitleScene extends Phaser.Scene {
  constructor() { super('TitleScene'); }

  create() {
    const { WIDTH, HEIGHT } = window.MD;
    window.MD.currentStage = 'title';
    window.MD.input.init(this);

    // --- Background: dark with scanlines ---
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x0a0a1a);
    this._addScanlines();
    this._addStarfield();

    // --- Bouncing character sprites ---
    this._bouncers = this._createBouncers();

    // --- Main title ---
    const title = this.add.text(WIDTH / 2, 140, 'SUPER SARA', {
      fontFamily: "'Press Start 2P'",
      fontSize: '64px',
      fill: '#ff69b4',
      stroke: '#7a0040',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(10);

    // Pulse scale
    this.tweens.add({
      targets: title,
      scaleX: 1.04, scaleY: 1.04,
      yoyo: true, repeat: -1,
      duration: 600, ease: 'Sine.easeInOut',
    });

    // Cycle fill colour through hues using a timer
    const titleColors = ['#ff69b4','#ff9900','#ffff00','#00ff99','#00cfff','#cc77ff'];
    let ci = 0;
    this.time.addEvent({
      delay: 200, loop: true,
      callback: () => { title.setStyle({ fill: titleColors[ci++ % titleColors.length] }); },
    });

    // --- Subtitle ---
    this.add.text(WIDTH / 2, 222, 'een dag met mama', {
      fontFamily: "'Press Start 2P'",
      fontSize: '18px',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(10);

    // --- Fake high-score table (joke) ---
    this._addHighScores();

    // --- Blinking "PRESS ANY KEY" ---
    const prompt = this.add.text(WIDTH / 2, HEIGHT - 60, '▸  PRESS ANY KEY  ◂', {
      fontFamily: "'Press Start 2P'",
      fontSize: '16px',
      fill: '#ffffff',
    }).setOrigin(0.5).setDepth(10);

    this.tweens.add({
      targets: prompt,
      alpha: 0,
      yoyo: true, repeat: -1,
      duration: 500,
    });

    // --- Copyright ---
    this.add.text(WIDTH - 12, HEIGHT - 12,
      '© Pap, voor Sara  —  Moederdag 2026',
      { fontFamily: "'Press Start 2P'", fontSize: '7px', fill: '#555577' }
    ).setOrigin(1, 1).setDepth(10);

    // --- Start on any key or click (delay prevents accidental trigger on load) ---
    this.time.delayedCall(800, () => {
      this.input.keyboard.on('keydown', () => {
        window.MD.audio.startBgMusic();
        this._start();
      });
      this.input.on('pointerdown', () => {
        window.MD.audio.startBgMusic();
        this._start();
      });
    });

    // --- Chiptune title loop (disabled during dev) ---
    // this._startMusic();
  }

  update() {
    this._updateBouncers();
  }

  // ── Private ──────────────────────────────────────────────────────────────

  _start() {
    if (this._starting) return;
    this._starting = true;
    window.MD.audio.play('click');
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('BedScene');
    });
  }

  _addScanlines() {
    const { WIDTH, HEIGHT } = window.MD;
    const g = this.add.graphics().setDepth(20).setAlpha(0.08);
    for (let y = 0; y < HEIGHT; y += 4) {
      g.fillStyle(0x000000);
      g.fillRect(0, y, WIDTH, 2);
    }
  }

  _addStarfield() {
    const { WIDTH, HEIGHT } = window.MD;
    const g = this.add.graphics().setDepth(1);
    g.fillStyle(0xffffff, 1);
    for (let i = 0; i < 80; i++) {
      const x = Phaser.Math.Between(0, WIDTH);
      const y = Phaser.Math.Between(0, HEIGHT);
      const r = Math.random() < 0.2 ? 2 : 1;
      g.fillRect(x, y, r, r);
    }
  }

  _createBouncers() {
    const { WIDTH, HEIGHT } = window.MD;
    const chars = [
      { key: 'sara-head',     fallback: 'sara-idle',     color: 0xff69b4, size: 280 },
      { key: 'peter-head',    fallback: 'peter-idle',    color: 0x4488ff, size: 260 },
      { key: 'madelief-head', fallback: 'madelief-idle', color: 0xffaa22, size: 260 },
      { key: 'toon-head',     fallback: 'toon-idle',    color: 0x44cc88, size: 240 },
    ];

    return chars.map((c, i) => {
      const x = Phaser.Math.Between(c.size, WIDTH - c.size);
      const y = Phaser.Math.Between(300, HEIGHT - c.size);
      const speed = 40 + i * 10;  // much slower
      const vx = (Math.random() < 0.5 ? 1 : -1) * speed;
      const vy = (Math.random() < 0.5 ? 1 : -1) * speed * 0.7;

      // Pick the best available texture: preferred key → fallback → placeholder
      const texKey = this.textures.exists(c.key) ? c.key
        : (c.fallback && this.textures.exists(c.fallback)) ? c.fallback
        : null;

      let obj;
      if (texKey) {
        const frame = this.textures.get(texKey).getSourceImage();
        const aspect = frame.height / frame.width;
        obj = this.add.image(x, y, texKey)
          .setDisplaySize(c.size, c.size * aspect)
          .setDepth(5);
      } else {
        obj = this.add.rectangle(x, y, c.size, c.size, c.color).setDepth(5);
        this.add.text(x, y,
          c.key.split('-')[0][0].toUpperCase(),
          { fontFamily: "'Press Start 2P'", fontSize: `${c.size * 0.4}px`, fill: '#fff' }
        ).setOrigin(0.5).setDepth(6);
      }

      // Flash alpha
      this.tweens.add({
        targets: obj,
        alpha: 0.55,
        yoyo: true, repeat: -1,
        duration: 300 + i * 70,
      });

      return { obj, vx, vy, size: c.size };
    });
  }

  _updateBouncers() {
    const { WIDTH, HEIGHT } = window.MD;
    const dt = this.game.loop.delta / 1000;

    this._bouncers.forEach(b => {
      b.obj.x += b.vx * dt;
      b.obj.y += b.vy * dt;

      if (b.obj.x - b.size / 2 < 0)     { b.obj.x = b.size / 2;          b.vx = Math.abs(b.vx);  if (b.obj.setFlipX) b.obj.setFlipX(false); }
      if (b.obj.x + b.size / 2 > WIDTH)  { b.obj.x = WIDTH - b.size / 2; b.vx = -Math.abs(b.vx); if (b.obj.setFlipX) b.obj.setFlipX(true); }
      if (b.obj.y - b.size / 2 < 280)    { b.obj.y = 280 + b.size / 2; b.vy = Math.abs(b.vy); }
      if (b.obj.y + b.size / 2 > HEIGHT) { b.obj.y = HEIGHT - b.size / 2; b.vy = -Math.abs(b.vy); }
    });
  }

  _addHighScores() {
    const { WIDTH } = window.MD;
    const scores = [
      ['1ST', 'SARA',    '9.999.999'],
      ['2ND', 'MAMA',    '9.999.998'],
      ['3RD', 'SUPERMOM','9.999.997'],
    ];
    const startY = 310;
    this.add.text(WIDTH / 2, startY - 30, '— HALL OF FAME —', {
      fontFamily: "'Press Start 2P'", fontSize: '11px', fill: '#ffcc00',
    }).setOrigin(0.5).setDepth(10);

    scores.forEach(([rank, name, score], i) => {
      this.add.text(WIDTH / 2, startY + i * 28,
        `${rank}  ${name.padEnd(10)}  ${score}`,
        { fontFamily: "'Press Start 2P'", fontSize: '12px', fill: '#aaffcc' }
      ).setOrigin(0.5).setDepth(10);
    });
  }

  _startMusic() {
    try {
      Tone.start();
      // Simple chiptune arpeggio loop
      const synth = new Tone.Synth({
        oscillator: { type: 'square' },
        envelope: { attack: 0.01, decay: 0.1, sustain: 0.3, release: 0.1 },
        volume: -12,
      }).toDestination();

      const notes = ['C4','E4','G4','C5','G4','E4','C4','B3','D4','F4','A4','D5','A4','F4'];
      let ni = 0;
      this._musicLoop = new Tone.Sequence((time) => {
        if (!window.MD.audio.isMuted()) {
          synth.triggerAttackRelease(notes[ni % notes.length], '16n', time);
        }
        ni++;
      }, Array(notes.length).fill(null).map((_, i) => i), '16n');

      Tone.Transport.bpm.value = 160;
      this._musicLoop.start(0);
      Tone.Transport.start();
    } catch (e) {
      // Audio blocked until first user gesture — fine, key press will unlock it
    }
  }
}
