class DrivingScene extends Phaser.Scene {
  constructor() { super('DrivingScene'); }

  create() {
    window.MD.currentStage = 's0830-driving';
    window.MD.input.init(this);
    window.MD.clock.create(this);
    window.MD.clock.setTime('08:30');

    new StageIntro(this, {
      time: '08:30',
      bgKey: 'bg-highway',
      bgColor: 0x0a0a1a,
      dialog: window.MD.DIALOG['s0830-driving-intro'],
      goal: '🎯 Rij van Alkmaar naar Velserbroek!',
    }).play(() => this._startGameplay());
  }

  update() {
    if (this._engine) this._engine.update();
    // Keep Sara's head over the driver window
    this._updateSaraHead();
  }

  _startGameplay() {
    const colors = [0xe63946, 0x457b9d, 0x2a9d8f, 0xe9c46a, 0xf4a261, 0x6a4c93];

    this._engine = new SideScrollerEngine(this, {
      stageId: 's0830-driving',
      duration: 25,
      fillSpeed: 1.45,
      bgColor: 0x87ceeb,
      bgColor2: 0x557733,
      bgKey: 'bg-highway',
      playerKey: 'skoda',
      playerSize: 200,
      lanes: 3,

      obstacles: [
        { label: 'Auto', speed: 240, color: colors[0] },
        { label: 'Auto', speed: 200, color: colors[1] },
        { label: 'Vrachtwagen', speed: 180, color: colors[2] },
        { label: 'Bus', speed: 170, color: colors[3] },
        { label: 'Fietser', speed: 150, color: colors[4] },
      ],

      // Progress bar end label
      checkpoints: [],
      endLabel: 'Werk',

      loseText: 'File op de A9.',

      onWin: (scene) => {
        const box = new ComicTextBox(scene, 'sara', 'Eindelijk. Tijd voor een echte koffie.', {
          x: window.MD.WIDTH / 2, y: window.MD.HEIGHT - 130, side: 'left',
        });
        scene.time.delayedCall(2500, () => {
          box.destroy();
          scene.cameras.main.fadeOut(500, 0, 0, 0);
          scene.cameras.main.once('camerafadeoutcomplete', () =>
            scene.scene.start(window.MD.nextStage('s0830-driving'))
          );
        });
      },
    });

    let firstBuild = true;
    const origBuild = this._engine._build.bind(this._engine);
    this._engine._build = () => {
      if (this._saraHead?.active) { this._saraHead.destroy(); this._saraHead = null; }
      origBuild();
      if (!firstBuild) this._addSaraHead();
      firstBuild = false;
    };

    this._engine.start();
    this._addSaraHead();
    this._startChatter();
  }

  _addSaraHead() {
    const sp = this._engine._playerSprite;
    if (!sp) return;
    this.time.delayedCall(50, () => {
      if (!sp?.active || this._saraHead?.active) return;
      const cur = this._engine._playerCurrentY ?? sp.y;
      const hx = sp.x + sp.displayWidth * 0.05;
      const hy = cur - sp.displayHeight * 0.15;

      if (this.textures.exists('sara-head')) {
        const src = this.textures.get('sara-head').source[0];
        const aspect = src.height / src.width;
        this._saraHead = this.add.image(hx, hy, 'sara-head')
          .setDisplaySize(50, 50 * aspect).setDepth(6);
      } else {
        this._saraHead = this.add.circle(hx, hy, 25, 0xff69b4).setDepth(6);
      }
      this._engine._push(this._saraHead);
    });
  }

  _startChatter() {
    this._chatterLines = [
      'Eindelijk even een momentje voor mezelf.',
      'Leuk hoor kinderen, maar even rust is ook fijn.',
      'Ooh wat is de auto vies. Waarom maakt Peter em nooit schoon?',
    ];
    this._chatterIdx = 0;
    this._runChatter();
  }

  _runChatter() {
    if (!this._engine?._running) return;
    const { WIDTH, HEIGHT } = window.MD;
    const line = this._chatterLines[this._chatterIdx % this._chatterLines.length];
    this._chatterIdx++;
    const box = new ComicTextBox(this, 'sara', line, {
      x: WIDTH * 0.32, y: HEIGHT - 130, side: 'right', depth: 20,
    });
    this.time.delayedCall(1800, () => {
      box.destroy();
      this.time.delayedCall(Phaser.Math.Between(2000, 4000), () => this._runChatter());
    });
  }

  _updateSaraHead() {
    if (!this._saraHead?.active || !this._engine?._playerSprite?.active) return;
    const sp = this._engine._playerSprite;
    const cur = this._engine._playerCurrentY ?? sp.y;
    this._saraHead.x = sp.x + sp.displayWidth * 0.05;
    this._saraHead.y = cur - sp.displayHeight * 0.15;
  }
}
