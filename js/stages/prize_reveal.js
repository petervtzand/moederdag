class PrizeRevealScene extends Phaser.Scene {
  constructor() { super('PrizeRevealScene'); }

  create() {
    window.MD.currentStage = 'prize-reveal';
    window.MD.input.init(this);

    const { WIDTH, HEIGHT } = window.MD;

    // Background — use sara-chair photo
    if (this.textures.exists('sara-chair')) {
      this.add.image(WIDTH / 2, HEIGHT / 2, 'sara-chair').setDisplaySize(WIDTH, HEIGHT).setDepth(0);
    } else {
      this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x110011).setDepth(0);
    }
    // Dark overlay
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x000000, 0.55).setDepth(1);

    // Stars confetti in background
    this._addStars();

    // Main message — flies in from below
    const msg = this.add.text(WIDTH / 2, HEIGHT + 100,
      'Lieve Sara,\n\nWe gaan binnenkort een tandem huren,\npicknicken en een ijsje eten!!!\n\nOmdat je zo een coole mama bent!\n\n❤️ ❤️ ❤️', {
      fontFamily: 'Arial',
      fontSize: '28px',
      fontStyle: 'bold',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
      align: 'center',
      lineSpacing: 8,
      wordWrap: { width: WIDTH * 0.75 },
    }).setOrigin(0.5).setDepth(10);

    this.tweens.add({
      targets: msg,
      y: HEIGHT / 2 - 30,
      duration: 800,
      ease: 'Back.easeOut',
      onComplete: () => this._showPrompt(),
    });

    this._addConfetti();
  }

  _showPrompt() {
    const { WIDTH, HEIGHT } = window.MD;

    const prompt = this.add.text(WIDTH / 2, HEIGHT - 60,
      'Klik om statistieken te zien', {
      fontFamily: 'Arial', fontSize: '18px', fill: '#ffcc00',
      backgroundColor: '#000000aa', padding: { x: 14, y: 8 },
    }).setOrigin(0.5).setDepth(20);

    this.tweens.add({ targets: prompt, alpha: 0.2, yoyo: true, repeat: -1, duration: 500 });

    this.time.delayedCall(600, () => {
      this.input.keyboard.once('keydown', () => this._goStats());
      this.input.once('pointerdown', () => this._goStats());
    });
  }

  _goStats() {
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () =>
      this.scene.start('StatsScene')
    );
  }

  _addStars() {
    const { WIDTH, HEIGHT } = window.MD;
    for (let i = 0; i < 50; i++) {
      const star = this.add.text(
        Math.random() * WIDTH, Math.random() * HEIGHT,
        '✦', { fontSize: `${8 + Math.random() * 16}px`, fill: '#ffffff', alpha: 0.3 }
      ).setDepth(2);
      this.tweens.add({
        targets: star, alpha: 0.05, yoyo: true, repeat: -1,
        duration: 1000 + Math.random() * 2000, delay: Math.random() * 1000,
      });
    }
  }

  _addConfetti() {
    const { WIDTH } = window.MD;
    const colors = ['#ff69b4', '#ffcc00', '#44ff88', '#66aaff', '#ff8844'];
    for (let i = 0; i < 50; i++) {
      const conf = this.add.text(Math.random() * WIDTH, -20, '●', {
        fontSize: '18px', fill: colors[Math.floor(Math.random() * colors.length)],
      }).setDepth(15);
      this.tweens.add({
        targets: conf,
        y: window.MD.HEIGHT + 40,
        x: `+=${(Math.random() - 0.5) * 200}`,
        duration: 2000 + Math.random() * 2000,
        delay: Math.random() * 1500,
        ease: 'Sine.easeIn',
        onComplete: () => conf.destroy(),
      });
    }
  }
}
