class MagazinesScene extends Phaser.Scene {
  constructor() { super('MagazinesScene'); }

  create() {
    window.MD.currentStage = 's1630-magazines';
    window.MD.input.init(this);
    // FillBarEngine has its own clock — don't show the global DayClock
    window.MD.clock.setTime('16:30');

    new StageIntro(this, {
      time: '16:30',
      bgColor: 0x001010,
      dialog: window.MD.DIALOG['s1630-magazines-intro'],
      goal: '🎯 Lees de stapel leeg voor 17:00!',
    }).play(() => this._startGameplay());
  }

  update() { if (this._engine) this._engine.update(); }

  _startGameplay() {
    this._engine = new FillBarEngine(this, {
      stageId: 's1630-magazines',
      bgColor: 0x001010,
      bgKey: 'sara-chair',   // Sara in chair photo used as the scene background
      pressesPerItem: 18,
      totalItems: 5,
      gameDuration: 60,
      clockStart: '16:30',
      clockEnd: '17:00',
      loseText: 'De stapel wint.',

      // New magazine plops in every ~12-18 real seconds
      growingPile: { addEvery: 14, startAfter: 10 },

      items: [
        { title: 'Volkskrant Magazine — April 2025', body: 'Waarom iedereen ineens sourdough bakt. En hoe je het zelf doet.' },
        { title: 'Volkskrant Magazine — Mei 2025',   body: 'De beste zomerbestemmingen. Spoiler: je gaat er toch niet heen.' },
        { title: 'Volkskrant Magazine — Juni 2025',  body: 'Hoe je meer uit je weekend haalt. Terwijl je dit leest.' },
        { title: 'Volkskrant Magazine — Juli 2025',  body: 'Vakantie met kinderen: overleven of genieten?' },
        { title: 'Volkskrant Magazine — Augustus 2025', body: 'Terug naar school. Twaalf pagina\'s inspiratie die je morgen vergeten bent.' },
        { title: 'Volkskrant Magazine — September 2025', body: 'Herfsttrends. Je hebt al genoeg kleding.' },
        { title: 'Volkskrant Magazine — Oktober 2025',  body: 'Slow living. Maar dan echt.' },
        { title: 'Volkskrant Magazine — November 2025', body: 'Cadeautips voor mensen die alles al hebben.' },
        { title: 'Volkskrant Magazine — December 2025', body: 'Kerst voor iedereen. De 47ste editie van dit artikel.' },
      ],

      onWin: (scene) => {
        window.MD.stats.set('magazinesRead', window.MD.stats.get('magazinesRead') + 5);
        const box = new ComicTextBox(scene, 'sara', 'Bijgewerkt.', {
          x: window.MD.WIDTH / 2, y: window.MD.HEIGHT - 120, side: 'left',
        });
        scene.time.delayedCall(1800, () => {
          box.destroy();
          scene.cameras.main.fadeOut(500, 0, 0, 0);
          scene.cameras.main.once('camerafadeoutcomplete', () =>
            scene.scene.start(window.MD.nextStage('s1630-magazines'))
          );
        });
      },
    });
    this._engine.start();
  }
}
