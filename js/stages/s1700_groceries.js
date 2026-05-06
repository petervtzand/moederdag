// 17:00 — Boodschappen chaos
// A = bananen, S = sojamelk, D = Madelief, F = Toon
// Warnings drain that task's bar — fix with [J] [K] [L] [;]
// No sabotage key hints shown
class GroceriesScene extends Phaser.Scene {
  constructor() { super('GroceriesScene'); }

  create() {
    window.MD.currentStage = 's1700-groceries';
    window.MD.input.init(this);
    window.MD.clock.create(this);
    window.MD.clock.setTime('17:00');

    new StageIntro(this, {
      time: '17:00',
      bgKey: 'bg-supermarket',
      bgColor: 0x101a00,
      dialog: window.MD.DIALOG['s1700-groceries-intro'],
      goal: '🎯 A = Bananen bewaken,  S = Sojamelk pakken\nD = Madelief vinden,  F = Toon in kar houden',
    }).play(() => this._startGameplay());
  }

  update() {
    if (!this._running) return;
    this._updateWarning();
    this._updateHUD();
  }

  _startGameplay() {
    const { WIDTH, HEIGHT } = window.MD;
    this._running = false;
    this._objects = [];
    this._mood = 100;
    this._warning = null;
    this._warningText = null;

    this._tasks = [
      {
        id: 'bananen', label: 'Bananen bewaken', emoji: '🍌', key: 'A', fixKey: 'J',
        progress: 0, goal: 100, done: false,
        warnings: [
          'Toon eet de banaan!',
          'Bananen zijn op!',
          'Toon gooit de bananen!',
          'Toon wil nog een banaan!',
        ],
      },
      {
        id: 'sojamelk', label: 'Sojamelk pakken', emoji: '🥛', key: 'S', fixKey: 'K',
        progress: 0, goal: 100, done: false,
        warnings: [
          'De sojamelk is op',
          'Madelief pakt chocolademelk!',
          'Sojamelk valt om!',
          'Niet de gewone melk!',
        ],
      },
      {
        id: 'madelief', label: 'Madelief vinden', emoji: '👧', key: 'D', fixKey: 'L',
        progress: 0, goal: 100, done: false,
        warnings: [
          'Madelief rent weg!',
          'Madelief bij de snoep!',
          'Madelief wil naar de spelletjesmachine!',
          'Madelief is weg!',
        ],
      },
      {
        id: 'toon', label: 'Toon in kar houden', emoji: '👦', key: 'F', fixKey: ';',
        progress: 0, goal: 100, done: false,
        warnings: [
          'Toon rent weg!',
          'Toon zit in het schap van de chips!',
          'Toon is in het vriesvak! De deur gaat niet meer open.',
        ],
      },
    ];

    this._chatter = [
      {
        character: 'madelief', lines: [
          'Mama mag ik dit?',
          'Ik wil niet in het karretje!',
          'Waarom duurt het zo lang?',
          'Mag ik een koekje?',
          'IK RIJ!',
        ]
      },
      {
        character: 'toon', lines: [
          'Banaaaaaan!',
          'Ik wil eruit!',
          'Mama kijk!',
          'Honger!',
          'Dat wil ik ook!',
        ]
      },
      {
        character: 'sara', lines: [
          'Niet rennen!',
          'Blijf bij het karretje!',
          'Toon, afblijven!',
          'We zijn bijna klaar.',
        ]
      },
    ];

    if (this.textures.exists('bg-supermarket')) {
      this._push(this.add.image(WIDTH / 2, HEIGHT / 2, 'bg-supermarket').setDisplaySize(WIDTH, HEIGHT).setDepth(0));
    } else {
      this._push(this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x101a00).setDepth(0));
    }

    // Mood bar
    this._push(this.add.text(20, 20, '❤️ Stemming', {
      fontFamily: "'Press Start 2P'", fontSize: '10px', fill: '#ffaacc',
    }).setDepth(30));
    this._push(this.add.rectangle(20, 42, 200, 12, 0x333333).setOrigin(0, 0.5).setDepth(30));
    this._moodFill = this.add.rectangle(20, 42, 200, 12, 0xff69b4).setOrigin(0, 0.5).setDepth(31);
    this._push(this._moodFill);

    // Task bars — 4 tasks so slightly smaller
    this._taskUIs = this._tasks.map((task, i) => {
      const y = 85 + i * 75;
      const BAR_W = 360;

      const card = this.add.rectangle(WIDTH - 210, y, BAR_W + 20, 60, 0x000000, 0.6)
        .setStrokeStyle(2, 0x444444).setDepth(10);
      const label = this.add.text(WIDTH - BAR_W / 2 - 10, y - 12,
        `${task.emoji}  ${task.label}`, {
        fontFamily: "'Press Start 2P'", fontSize: '11px', fill: '#ffffff',
      }).setOrigin(0.5, 0.5).setDepth(11);
      const badge = this.add.text(WIDTH - 30, y - 12, `[${task.key}]`, {
        fontFamily: "'Press Start 2P'", fontSize: '11px', fill: '#ffcc00',
        stroke: '#000', strokeThickness: 3,
      }).setOrigin(1, 0.5).setDepth(11);

      this.add.rectangle(WIDTH - BAR_W / 2 - 10, y + 12, BAR_W, 12, 0x333333).setDepth(10);
      const barFill = this.add.rectangle(WIDTH - BAR_W + 10 - 10, y + 12, 0, 12, 0x44ff88)
        .setOrigin(0, 0.5).setDepth(11);
      this._barMaxW = BAR_W;

      const fixHint = this.add.text(WIDTH - BAR_W / 2 - 10, y + 12,
        `⚠️ druk [${task.fixKey}]`, {
        fontFamily: "'Press Start 2P'", fontSize: '10px', fill: '#ff2200',
        stroke: '#000', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(12).setVisible(false);

      this._push(card, label, badge, barFill, fixHint);
      return { task, card, barFill, fixHint };
    });

    // A/S/D/F fill tasks
    this._tasks.forEach((task, i) => {
      this.input.keyboard.addKey(task.key).on('down', () => {
        if (!this._running || task.done) return;
        task.progress = Math.min(task.goal, task.progress + 3);
        window.MD.audio.play('click');
        if (task.progress >= task.goal) this._completeTask(i);
      });
    });

    // J/K/L/; fix warnings
    ['J', 'K', 'L', 'SEMICOLON'].forEach((key, i) => {
      this.input.keyboard.addKey(key).on('down', () => {
        if (!this._running || !this._warning) return;
        if (this._warning.taskIdx === i) {
          this._dismissWarning();
          window.MD.audio.play('ding');
        } else {
          window.MD.audio.play('wrong');
        }
      });
    });

    this._running = true;
    this._scheduleWarning();
    this._scheduleChatter();
    this.cameras.main.fadeIn(400, 0, 0, 0);
  }

  _scheduleWarning() {
    this.time.delayedCall(Phaser.Math.Between(2000, 4000), () => {
      if (!this._running) return;
      if (!this._warning) this._triggerWarning();
      this._scheduleWarning();
    });
  }

  _triggerWarning() {
    const incomplete = this._tasks.filter(t => !t.done);
    if (!incomplete.length) return;
    const task = Phaser.Utils.Array.GetRandom(incomplete);
    const taskIdx = this._tasks.indexOf(task);
    const prompt = Phaser.Utils.Array.GetRandom(task.warnings);
    this._warning = { taskIdx, prompt };

    const { WIDTH, HEIGHT } = window.MD;
    const ui = this._taskUIs[taskIdx];
    this._warningText = this.add.text(WIDTH * 0.38, HEIGHT * 0.45, `⚠️  ${prompt}`, {
      fontFamily: "'Press Start 2P'", fontSize: '18px', fill: '#ff2200',
      stroke: '#000', strokeThickness: 5,
      backgroundColor: '#000000aa', padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setDepth(25);
    this.tweens.add({ targets: this._warningText, alpha: 0.3, yoyo: true, repeat: -1, duration: 350 });

    if (ui) {
      ui.fixHint.setVisible(true);
      ui.card.setStrokeStyle(2, 0xff2200);
      this.tweens.add({ targets: ui.fixHint, alpha: 0.2, yoyo: true, repeat: -1, duration: 250 });
    }
  }

  _dismissWarning() {
    if (!this._warning) return;
    const ui = this._taskUIs[this._warning.taskIdx];
    if (ui) {
      ui.fixHint.setVisible(false).setAlpha(1);
      ui.card.setStrokeStyle(2, 0x444444);
      this.tweens.killTweensOf(ui.fixHint);
    }
    if (this._warningText) { this._warningText.destroy(); this._warningText = null; }
    this._warning = null;
  }

  _scheduleChatter() {
    this._chatterSpeaker = 0;
    this._chatterLineIdx = {};
    this._runChatterCycle();
  }

  _runChatterCycle() {
    if (!this._running) return;
    const speaker = this._chatter[this._chatterSpeaker % this._chatter.length];
    this._chatterSpeaker++;
    const key = speaker.character;
    this._chatterLineIdx[key] = ((this._chatterLineIdx[key] ?? -1) + 1) % speaker.lines.length;
    const line = speaker.lines[this._chatterLineIdx[key]];
    const { WIDTH, HEIGHT } = window.MD;
    const box = new ComicTextBox(this, speaker.character, line, {
      x: WIDTH * 0.28, y: HEIGHT - 120 - (Math.random() > 0.5 ? 100 : 0),
      side: 'right', depth: 20,
    });
    this.time.delayedCall(1000, () => {
      box.destroy();
      this.time.delayedCall(500, () => this._runChatterCycle());
    });
  }

  _completeTask(i) {
    const { task, barFill, card } = this._taskUIs[i];
    task.done = true;
    barFill.setFillStyle(0x44ff88);
    card.setStrokeStyle(2, 0x44ff88).setFillStyle(0x112211, 0.6);
    window.MD.audio.play('ding');
    if (this._tasks.every(t => t.done)) this._win();
  }

  _updateWarning() {
    if (!this._warning) return;
    const dt = this.game.loop.delta / 1000;
    const task = this._tasks[this._warning.taskIdx];
    if (!task.done) task.progress = Math.max(0, task.progress - 12 * dt);
    this._mood = Math.max(0, this._mood - 4 * dt);
    if (this._mood <= 0) this._lose();
  }

  _updateHUD() {
    const mp = this._mood / 100;
    this._moodFill.width = 200 * mp;
    this._moodFill.setFillStyle(mp > 0.5 ? 0xff69b4 : mp > 0.25 ? 0xffcc00 : 0xff4444);
    this._taskUIs.forEach(({ task, barFill }) => {
      if (!task.done) {
        barFill.width = this._barMaxW * (task.progress / task.goal);
        const p = task.progress / task.goal;
        barFill.setFillStyle(p > 0.5 ? 0x44ff88 : p > 0.25 ? 0xffcc00 : 0xff4444);
      }
    });
  }

  _win() {
    this._running = false;
    window.MD.audio.play('fanfare');
    const { WIDTH, HEIGHT } = window.MD;
    const box = new ComicTextBox(this, 'sara', 'Alle boodschappen. Beide kids. Dat is winnen.', {
      x: WIDTH / 2, y: HEIGHT - 130, side: 'left', depth: 30,
    });
    this.time.delayedCall(2500, () => {
      box.destroy();
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () =>
        this.scene.start(window.MD.nextStage('s1700-groceries'))
      );
    });
  }

  _lose() {
    this._running = false;
    window.MD.audio.play('wrong');
    const { WIDTH, HEIGHT } = window.MD;
    const toast = this.add.text(WIDTH / 2, HEIGHT / 2, 'Probeer het opnieuw!', {
      fontFamily: "'Press Start 2P'", fontSize: '18px', fill: '#ff4444',
      stroke: '#000', strokeThickness: 4, backgroundColor: '#000000cc',
      padding: { x: 20, y: 12 },
    }).setOrigin(0.5).setDepth(50);
    this.time.delayedCall(2000, () => { toast.destroy(); this.scene.restart(); });
  }

  _push(...objs) { objs.forEach(o => this._objects.push(o)); }
}
