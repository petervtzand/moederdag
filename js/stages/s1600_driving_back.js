class DrivingBackScene extends Phaser.Scene {
  constructor() { super('DrivingBackScene'); }

  create() {
    window.MD.currentStage = 's1600-driving-back';
    window.MD.input.init(this);
    window.MD.clock.create(this);
    window.MD.clock.setTime('16:00');

    new StageIntro(this, {
      time: '16:00',
      bgKey: 'bg-highway',
      bgColor: 0x1a0a00,
      dialog: window.MD.DIALOG['s1600-driving-back-intro'],
      goal: '🎯 Rij naar huis!',
    }).play(() => this._startGameplay());
  }

  update() {
    if (this._engine) this._engine.update();
    this._updateSaraHead();
  }

  _startGameplay() {
    const colors = [0xe63946, 0x457b9d, 0x2a9d8f, 0xe9c46a, 0xf4a261];

    this._engine = new SideScrollerEngine(this, {
      stageId: 's1600-driving-back',
      duration: 10,
      fillSpeed: 1,
      bgColor: 0xff9944,
      bgColor2: 0x446622,
      bgKey: 'bg-highway',
      playerKey: 'skoda',
      playerSize: 200,
      lanes: 3,
      mirrored: true,

      // "Werk" on the right (start), "Thuis" on the left (end)
      endLabel: 'Thuis',

      obstacles: [
        { label: 'File',        speed: 220, color: colors[0] },
        { label: 'Vrachtwagen', speed: 200, color: colors[1] },
        { label: 'Auto',        speed: 190, color: colors[2] },
        { label: 'Bus',         speed: 170, color: colors[3] },
        { label: 'Camper',      speed: 150, color: colors[4] },
      ],

      loseText: 'Spitsfile bij Beverwijk.',

      onWin: (scene) => {
        const box = new ComicTextBox(scene, 'sara',
          'Even wat Volkskrant Magazines wegwerken, ik loop ook zo achter, al zeker 2 jaar.',
          { x: window.MD.WIDTH / 2, y: window.MD.HEIGHT - 130, side: 'left', depth: 30 }
        );
        scene.time.delayedCall(3500, () => {
          box.destroy();
          scene.cameras.main.fadeOut(500, 0, 0, 0);
          scene.cameras.main.once('camerafadeoutcomplete', () =>
            scene.scene.start(window.MD.nextStage('s1600-driving-back'))
          );
        });
      },
    });

    // Rebuild Sara's head after each engine retry (not on first build — start() handles that)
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

    // Sara chatter while driving home
    this._chatterLines = [
      'Eindelijk.',
      'Hoe zou het met de kids zijn?',
      'Hopelijk hebben ze al gegeten.',
      'Ik hoop dat Peter iets heeft klaargemaakt.',
    ];
    this._chatterIdx = 0;
    this._runChatter();
  }

  _addSaraHead() {
    const sp = this._engine._playerSprite;
    if (!sp) return;
    this.time.delayedCall(50, () => {
      if (!sp?.active) return;
      if (this._saraHead?.active) return;  // already exists
      const cur = this._engine._playerCurrentY ?? sp.y;
      const hx  = sp.x - sp.displayWidth * 0.05;
      const hy  = cur - sp.displayHeight * 0.15;
      if (this.textures.exists('sara-head')) {
        const src    = this.textures.get('sara-head').source[0];
        const aspect = src.height / src.width;
        this._saraHead = this.add.image(hx, hy, 'sara-head')
          .setDisplaySize(50, 50 * aspect).setDepth(6);
      } else {
        this._saraHead = this.add.circle(hx, hy, 25, 0xff69b4).setDepth(6);
      }
      this._engine._push(this._saraHead);
    });
  }

  _updateSaraHead() {
    if (!this._saraHead?.active || !this._engine?._playerSprite?.active) return;
    const sp  = this._engine._playerSprite;
    const cur = this._engine._playerCurrentY ?? sp.y;
    this._saraHead.x = sp.x - sp.displayWidth * 0.05;
    this._saraHead.y = cur - sp.displayHeight * 0.15;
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
      this.time.delayedCall(Phaser.Math.Between(2000, 3500), () => this._runChatter());
    });
  }
}
