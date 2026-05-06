class EmailsScene extends Phaser.Scene {
  constructor() { super('EmailsScene'); }

  create() {
    window.MD.currentStage = 's0900-emails';
    window.MD.input.init(this);
    // Don't show the global DayClock — FillBarEngine shows its own yellow clock
    window.MD.clock.setTime('09:00');

    new StageIntro(this, {
      time: '09:00',
      bgColor: 0x1a1a00,
      dialog: window.MD.DIALOG['s0900-emails-intro'],
      goal: '🎯 Lees 10 mails voor 16:00!',
    }).play(() => this._startGameplay());
  }

  update() { if (this._engine) this._engine.update(); }

  _startGameplay() {
    this._engine = new FillBarEngine(this, {
      stageId: 's0900-emails',
      bgColor: 0x1a1a00,
      bgKey: 'bg-office',
      pressesPerItem: 8,
      totalItems: 10,
      gameDuration: 22,
      clockStart: '09:00',
      clockEnd: '16:00',
      loseText: 'Inbox-explosie.',

      items: [
        { title: 'BELANGRIJK: lunchcommissie input gevraagd', body: 'Beste collega, zoals besproken in de vergadering van vorige week...' },
        { title: 'Re: Re: Re: Re: planning Q3', body: 'Ik dacht dat we dit al hadden afgerond? Zie mijn mail van 3 weken geleden.' },
        { title: 'Welkom bij onze nieuwsbrief! 🎉', body: 'U ontvangt deze mail omdat u zich heeft aangemeld. Of niet. Maakt niet uit.' },
        { title: 'Verjaardag Bart — taart of niet?', body: 'Mensen, kunnen we even polsen? Ik heb al een bakker maar moet weten voor morgen.' },
        { title: 'Vergaderverzoek: kwartaalupdate', body: 'Graag uw aanwezigheid op donderdag. Of vrijdag. Of allebei.' },
        { title: 'Automatisch antwoord: out of office', body: 'Ik ben afwezig tot nader order. Voor dringende zaken: bel niemand.' },
        { title: 'Re: Welkom bij onze nieuwsbrief!', body: 'Schrijf u hier uit. Of niet, we sturen hem toch.' },
        { title: 'Actie vereist: uw wachtwoord verloopt', body: 'Uw wachtwoord verloopt over 90 dagen. Of misschien al morgen. We weten het zelf ook niet.' },
        { title: 'Uitnodiging: teamlunch vrijdag', body: 'We gaan naar het Italiaanse restaurant. Of het Griekse. Poll volgt.' },
        { title: 'Fwd: Fwd: Fwd: Grappige kat 😺', body: 'Dit moet je echt zien. Ik ga dit niet uitleggen.' },
      ],

      onWin: (scene) => {
        window.MD.stats.set('emailsRead', 10);
        const box = new ComicTextBox(scene, 'sara',
          'Dit was een goed dagje. Ik ga maar eens naar huis, hoe zou het met de kindjes gaan?',
          { x: window.MD.WIDTH / 2, y: window.MD.HEIGHT - 130, side: 'left', depth: 30 }
        );
        scene.time.delayedCall(3500, () => {
          box.destroy();
          const next = window.MD.nextStage('s0900-emails');
          scene.cameras.main.fadeOut(500, 0, 0, 0);
          scene.cameras.main.once('camerafadeoutcomplete', () => scene.scene.start(next));
        });
      },
    });
    this._engine.start();
    this._addSaraHead();
  }

  _addSaraHead() {
    const { WIDTH, HEIGHT } = window.MD;
    // Woman's head in office photo — roughly left 27%, upper 42% of screen
    const hx = WIDTH * 0.30;
    const hy = HEIGHT * 0.22;
    if (this.textures.exists('sara-head')) {
      const src    = this.textures.get('sara-head').source[0];
      const aspect = src.height / src.width;
      this.add.image(hx, hy, 'sara-head').setDisplaySize(180, 180 * aspect).setDepth(5);
    } else {
      this.add.circle(hx, hy, 30, 0xff69b4).setDepth(5);
    }
  }
}
