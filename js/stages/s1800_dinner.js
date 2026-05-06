class DinnerScene extends Phaser.Scene {
  constructor() { super('DinnerScene'); }

  create() {
    window.MD.currentStage = 's1800-dinner';
    window.MD.input.init(this);
    window.MD.clock.create(this);
    window.MD.clock.setTime('18:00');

    new StageIntro(this, {
      time: '18:00',
      bgKey: 'bg-dinner-bench',
      bgColor: 0x1a0a0a,
      dialog: window.MD.DIALOG['s1800-dinner-intro'],
      goal: '🎯 Blijf 10 seconden op de bank zitten!  ← →',
    }).play(() => this._startGameplay());
  }

  update() { if (this._engine) this._engine.update(); }

  _startGameplay() {
    const { WIDTH, HEIGHT } = window.MD;

    // Anchor: Oma left, Peter right — both use head cutouts
    this._engine = new BalanceEngine(this, {
      stageId: 's1800-dinner',
      duration: 10,
      bgKey: 'bg-dinner-bench',
      bgColor: 0x1a0a0a,

      playerKey: 'sara-head',
      playerX: WIDTH * 0.46,        // Sara centre, bars shifted right
      playerY: HEIGHT * 0.47,
      playerSize: 100,              // smaller
      playerRange: WIDTH * 0.14,
      hideDangerBars: true,

      anchorLeft: { key: 'oma-head', x: 110, y: HEIGHT * 0.47, size: 110 },
      anchorRight: { key: 'peter-head', x: WIDTH - 100, y: HEIGHT * 0.47, size: 110 },

      sabotageEvents: [
        // Oma shoves from the left continuously
        {
          t: 0.5, impulse: -0.03, repeat: 5, interval: 1400,
          dialog: { character: 'oma', line: 'Ik kom even gezellig eten!', side: 'left' }
        },

        // Madelief pushes from her fixed position on the bench
        {
          t: 2.5, impulse: -0.04,
          dialog: { character: 'madelief', line: 'IK zit naast mama!', side: 'right' }
        },
        { t: 3.0, impulse: -0.035, repeat: 4, interval: 900 },

        // Toon also pushes
        {
          t: 4.5, impulse: -0.035,
          dialog: { character: 'toon', line: 'NEE IK!', side: 'right' }
        },
        { t: 5.0, impulse: -0.03, repeat: 5, interval: 800 },

        // Oma WAT ZEI JE — staggered after kids' dialog
        {
          t: 6.5, impulse: -0.08,
          dialog: { character: 'oma', line: 'WAT ZEI JE LIEVERD?', side: 'left' }
        },

        // Oma second helping
        {
          t: 8.5, impulse: -0.08,
          dialog: { character: 'oma', line: 'Ik was laatst bij Ton en Gon!!!', side: 'left' }
        },
        { t: 9.0, impulse: -0.06 },
      ],

      loseText: 'Bord op de grond.',
      retryWeaken: 0.10,

      onWin: (scene) => {
        const b1 = new ComicTextBox(scene, 'sara', 'Zo, dit hebben we ook weer gehad.', {
          x: window.MD.WIDTH / 2, y: window.MD.HEIGHT - 130, side: 'left', depth: 30,
        });
        scene.time.delayedCall(2000, () => {
          b1.destroy();
          const b2 = new ComicTextBox(scene, 'oma', 'WAT ZEI JE?', {
            x: window.MD.WIDTH / 2, y: window.MD.HEIGHT - 130, side: 'right', depth: 30,
          });
          scene.time.delayedCall(1800, () => {
            b2.destroy();
            scene.cameras.main.fadeOut(500, 0, 0, 0);
            scene.cameras.main.once('camerafadeoutcomplete', () =>
              scene.scene.start(window.MD.nextStage('s1800-dinner'))
            );
          });
        });
      },
    });

    // Re-add bench kids after each engine retry
    const origBuild = this._engine._build.bind(this._engine);
    this._engine._build = () => {
      origBuild();
      this._placeBenchKids(WIDTH, HEIGHT);
    };

    this._engine.start();
    this._placeBenchKids(WIDTH, HEIGHT);
  }

  _placeBenchKids(WIDTH, HEIGHT) {
    this._addBenchKid('madelief-head', WIDTH * 0.57, HEIGHT * 0.46, 90);
    this._addBenchKid('toon-head', WIDTH * 0.51, HEIGHT * 0.48, 80);
  }

  _addBenchKid(key, x, y, size) {
    if (this.textures.exists(key)) {
      const src = this.textures.get(key).source[0];
      const aspect = src.height / src.width;
      this._engine._push(
        this.add.image(x, y, key).setDisplaySize(size, size * aspect).setDepth(4)
      );
    }
  }
}
