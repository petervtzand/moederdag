class StatsScene extends Phaser.Scene {
  constructor() { super('StatsScene'); }

  create() {
    window.MD.currentStage = 'stats';
    window.MD.input.init(this);

    const { WIDTH, HEIGHT } = window.MD;
    const s = window.MD.stats;

    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x0a0a1a);

    this.add.text(WIDTH / 2, 50, 'STATISTIEKEN VAN VANDAAG', {
      fontFamily: "'Press Start 2P'", fontSize: '16px', fill: '#ffcc00',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5);

    const rows = [
      ['📧', 'Emails gelezen',            s.get('emailsRead')],
      ['📰', 'Magazines gelezen',          s.get('magazinesRead')],
      ['🛏️', 'Keren uit bed gevallen',    s.get('bedFalls')],
      ['🍽️', 'Keren van de bank gevallen', s.get('benchFalls')],
      ['🍌', 'Bananen gered van Toon',     s.get('bananasRescued')],
      ['💪', 'Verkeerde workout-toets',    s.get('wrongWorkoutKeys')],
      ['🛒', 'Boodschappen gedaan',        s.get('groceriesFound') > 0 ? '✓' : '–'],
      ['🚗', 'Files getrotseerd',          s.get('filesGepasseerd')],
      ['📣', 'Keer "MAMA!" gehoord',       Math.floor(Math.random() * 40) + 28],
    ];

    rows.forEach(([emoji, label, val], i) => {
      const y = 120 + i * 54;
      this.add.text(80, y, emoji, { fontSize: '28px' }).setOrigin(0, 0.5);
      this.add.text(130, y, label, {
        fontFamily: "'Press Start 2P'", fontSize: '11px', fill: '#cccccc',
      }).setOrigin(0, 0.5);
      this.add.text(WIDTH - 80, y, String(val), {
        fontFamily: "'Press Start 2P'", fontSize: '16px', fill: '#44ff88',
        stroke: '#000', strokeThickness: 3,
      }).setOrigin(1, 0.5);

      // Separator
      this.add.rectangle(WIDTH / 2, y + 24, WIDTH - 80, 1, 0x333333);
    });

    // Prompt
    const prompt = this.add.text(WIDTH / 2, HEIGHT - 50, '▸  KLIK OM OPNIEUW TE BEGINNEN  ◂', {
      fontFamily: "'Press Start 2P'", fontSize: '13px', fill: '#ffcc00',
    }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0, yoyo: true, repeat: -1, duration: 500 });

    this.input.keyboard.once('keydown', () => this._advance());
    this.input.once('pointerdown', () => this._advance());
    this.cameras.main.fadeIn(600, 0, 0, 0);
  }

  _advance() {
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () =>
      this.scene.start('TitleScene')
    );
  }
}
