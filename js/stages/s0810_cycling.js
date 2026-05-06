class CyclingScene extends Phaser.Scene {
  constructor() { super('CyclingScene'); }

  create() {
    window.MD.currentStage = 's0810-cycling';
    window.MD.input.init(this);
    window.MD.clock.create(this);
    window.MD.clock.setTime('08:10');

    new StageIntro(this, {
      time: '08:10',
      bgKey: 'bg-bike-path',
      bgColor: 0x001a10,
      dialog: window.MD.DIALOG['s0810-cycling-intro'],
      goal: '🎯 Breng de kids naar school — zonder ongelukken!',
    }).play(() => this._startGameplay());
  }

  update() { if (this._engine) this._engine.update(); }

  _startGameplay() {
    const obstacleColors = [0xe63946, 0x457b9d, 0x2a9d8f, 0xe9c46a, 0xf4a261, 0x6a4c93];

    this._engine = new SideScrollerEngine(this, {
      stageId: 's0810-cycling',
      duration: 25,
      fillSpeed: 1.3,
      bgColor: 0x87ceeb,
      bgColor2: 0x4a7c2f,
      bgKey: 'bg-bike-path',
      playerKey: 'sara-bike',
      playerSize: 200,
      lanes: 3,
      // No separate passenger — Toon is part of the bike.png
      // We'll overlay a black square when he's dropped off

      obstacles: [
        { label: 'Auto', speed: 220, color: obstacleColors[0] },
        { label: 'Bus', speed: 180, color: obstacleColors[1] },
        { label: 'Fietser', speed: 190, color: obstacleColors[2] },
        { label: 'Fietser', speed: 170, color: obstacleColors[3] },
        { label: 'Fietser', speed: 160, color: obstacleColors[4] },
      ],

      checkpoints: [
        {
          pct: 0.50,
          label: 'Opvang',
          onReach: (scene) => {
            // Black square over Toon — he sits front-right of the bike image
            const eng = scene._engine;
            if (eng?._playerSprite?.active) {
              const sp = eng._playerSprite;
              const blackout = scene.add.rectangle(
                sp.x + sp.displayWidth * 0.22,
                sp.y - sp.displayHeight * 0.28,
                sp.displayWidth * 0.20,
                sp.displayHeight * 0.45,
                0x000000
              ).setDepth(6);
              scene._toonBlackout = blackout;
            }

            const box = new ComicTextBox(scene, 'toon', 'Doei mama!', {
              x: window.MD.WIDTH / 2, y: window.MD.HEIGHT - 130, side: 'right',
            });
            scene.time.delayedCall(1800, () => box.destroy());
          },
        },
      ],

      loseText: 'Te laat! Meester Jurrien is boos.',
      stageId: 's0810-cycling',

      onWin: (scene) => {
        const box = new ComicTextBox(scene, 'sara', 'Yes! Het is gelukt zonder ongelukken. Nu snel naar werk!', {
          x: window.MD.WIDTH / 2, y: window.MD.HEIGHT - 130, side: 'left',
        });
        scene.time.delayedCall(3000, () => {
          box.destroy();
          scene.cameras.main.fadeOut(500, 0, 0, 0);
          scene.cameras.main.once('camerafadeoutcomplete', () =>
            scene.scene.start(window.MD.nextStage('s0810-cycling'))
          );
        });
      },
    });

    this._engine.start();

    // Add Madelief riding to the right of Sara
    this._addMadelief();

    // Clean up scene-owned objects before engine rebuilds on retry
    const origBuild = this._engine._build.bind(this._engine);
    this._engine._build = () => {
      if (this._toonBlackout?.active) { this._toonBlackout.destroy(); this._toonBlackout = null; }
      if (this._madelief?.active) { this._madelief.destroy(); this._madelief = null; }
      origBuild();
      this._addMadelief();
    };

    // Override update to also track the Toon blackout and Madelief
    const origUpdate = this._engine.update.bind(this._engine);
    this._engine.update = () => {
      origUpdate();
      const sp = this._engine._playerSprite;
      if (sp?.active) {
        if (this._madelief?.active) {
          this._madelief.x = sp.x + sp.displayWidth * 0.55;
          this._madelief.y = sp.y;
        }
        if (this._toonBlackout?.active) {
          this._toonBlackout.x = sp.x + sp.displayWidth * 0.18;
          this._toonBlackout.y = sp.y - sp.displayHeight * 0.28;
        }
      }
    };
  }

  _addMadelief() {
    const sp = this._engine._playerSprite;
    const x = sp ? sp.x + sp.displayWidth * 0.55 : 300;
    const y = sp ? sp.y : window.MD.HEIGHT / 2;

    if (this.textures.exists('madelief-bike')) {
      const src = this.textures.get('madelief-bike').source[0];
      const aspect = src.height / src.width;
      this._madelief = this.add.image(x, y, 'madelief-bike')
        .setDisplaySize(140, 140 * aspect).setDepth(5);
    } else {
      this._madelief = this.add.rectangle(x, y, 110, 70, 0xffaa22).setDepth(5);
      this.add.text(x, y, 'M', {
        fontFamily: "'Press Start 2P'", fontSize: '22px', fill: '#fff',
      }).setOrigin(0.5).setDepth(6);
    }
    this._engine._push(this._madelief);
  }
}
