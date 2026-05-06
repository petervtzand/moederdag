// 07:00 — Keuken chaos
// A = pap roeren, S = sap inschenken, D = koffie zetten
// Warnings drain that task's bar — fix with [J] [K] [L]
// Background chatter from Madelief, Toon, and Papa runs continuously.
class PorridgeScene extends Phaser.Scene {
  constructor() { super('PorridgeScene'); }

  create() {
    window.MD.currentStage = 's0700-porridge';
    window.MD.input.init(this);
    window.MD.clock.create(this);
    window.MD.clock.setTime('07:00');

    new StageIntro(this, {
      time: '07:00',
      bgKey: 'bg-kitchen',
      bgColor: 0x1a1000,
      dialog: window.MD.DIALOG['s0700-porridge-intro'],
      goal: '🎯 A = pap maken S = sap maken  D = koffie maken',
    }).play(() => this._startGameplay());
  }

  update() {
    if (!this._running) return;
    this._updateWarning();
    this._updateHUD();
  }

  // ── Setup ────────────────────────────────────────────────────────────────

  _startGameplay() {
    const { WIDTH, HEIGHT } = window.MD;
    this._running = false;
    this._objects = [];
    this._mood = 100;
    this._warning = null;   // active warning { taskIdx, prompt }
    this._warningText = null;   // Phaser Text object for the warning
    this._chatBox = null;

    // Task definitions
    this._tasks = [
      {
        id: 'pap', label: 'Pap roeren', emoji: '🥣', key: 'A', fixKey: 'J',
        warningChar: 'toon',
        progress: 0, goal: 100, done: false,
        warnings: [
          'Pap brandt aan!',
          'Snij de appel!',
          'Sneller roeren!',
          'Te dik!',
          'Er zitten klontjes in!',
          'Het kookt over!',
        ],
      },
      {
        id: 'sap', label: 'Sap inschenken', emoji: '🧃', key: 'S', fixKey: 'K',
        warningChar: 'madelief',
        progress: 0, goal: 100, done: false,
        warnings: [
          'Madelief morst!',
          'Madelief wil een grote beker!',
          'Madelief wil niet die beker!',
          'Madelief gooit de beker om!',
          'Madelief wil zelf inschenken!',
          'Niet genoeg sap!',
        ],
      },
      {
        id: 'koffie', label: 'Koffie zetten', emoji: '☕', key: 'D', fixKey: 'L',
        warningChar: 'peter',
        progress: 0, goal: 100, done: false,
        warnings: [
          'Lekbak legen!',
          'Zetgroep reinigen!',
          'Waterreservoir vullen!',
          'Verkeerde capsule!',
          'Machine blokkeert!',
          'Te weinig water!',
        ],
      },
    ];

    // Background chatter — each character says their own lines only
    this._chatter = [
      {
        character: 'madelief', lines: [
          'Ik wil sap maken!',
          'Ik wil roeren!',
          'Ik hou niet van yoghurt!',
          'Ik wil er ook bij!',
          'Mama, mag ik helpen?',
          'Ik doe het zelf!',
        ]
      },
      {
        character: 'toon', lines: [
          'Ik wil de autolepel!',
          'Ik wil ook helpen!',
          'Ik kan er niet bij!',
          'Honger!',
          'Ik wil ook roeren!',
          'Mama!',
        ]
      },
      {
        character: 'peter', lines: [
          'Zal ik voordoen hoe je een appel snijdt?',
          'Vergeet niet te roeren!',
          'Wil je feedback hebben?',
          'Je doet het goed hoor.',
          'Heb je koffie nodig?',
          'Zal ik iets doen?',
        ]
      },
    ];

    // --- Background ---
    if (this.textures.exists('bg-kitchen')) {
      this._push(this.add.image(WIDTH / 2, HEIGHT / 2, 'bg-kitchen').setDisplaySize(WIDTH, HEIGHT).setDepth(0));
    } else {
      this._push(this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x1a1000).setDepth(0));
    }

    // --- Mood bar (top-left) ---
    this._push(this.add.text(20, 20, '❤️ Stemming', {
      fontFamily: "'Press Start 2P'", fontSize: '10px', fill: '#ffaacc',
    }).setDepth(30));
    this._push(this.add.rectangle(20, 42, 200, 12, 0x333333).setOrigin(0, 0.5).setDepth(30));
    this._moodFill = this.add.rectangle(20, 42, 200, 12, 0xff69b4).setOrigin(0, 0.5).setDepth(31);
    this._push(this._moodFill);

    // --- Task bars (right side) ---
    this._taskUIs = this._tasks.map((task, i) => {
      const y = 100 + i * 90;
      const BAR_W = 380;

      // Card background
      const card = this.add.rectangle(WIDTH - 220, y, BAR_W + 20, 70, 0x000000, 0.6)
        .setStrokeStyle(2, 0x444444).setDepth(10);

      // Label: emoji + name + key
      const label = this.add.text(WIDTH - BAR_W / 2 - 10, y - 14,
        `${task.emoji}  ${task.label}`, {
        fontFamily: "'Press Start 2P'", fontSize: '12px', fill: '#ffffff',
      }).setOrigin(0.5, 0.5).setDepth(11);

      // Key badge
      const badge = this.add.text(WIDTH - 30, y - 14, `[${task.key}]`, {
        fontFamily: "'Press Start 2P'", fontSize: '12px', fill: '#ffcc00',
        stroke: '#000', strokeThickness: 3,
      }).setOrigin(1, 0.5).setDepth(11);

      // Progress bar
      this.add.rectangle(WIDTH - BAR_W / 2 - 10, y + 14, BAR_W, 14, 0x333333).setDepth(10);
      const barFill = this.add.rectangle(
        WIDTH - BAR_W + 10 - 10, y + 14, 0, 14, 0x44ff88
      ).setOrigin(0, 0.5).setDepth(11);
      this._barMaxW = BAR_W;

      // Fix key hint (shown when warning active)
      const fixHint = this.add.text(WIDTH - BAR_W / 2 - 10, y + 14,
        `⚠️ druk [${task.fixKey}]`, {
        fontFamily: "'Press Start 2P'", fontSize: '11px', fill: '#ff2200',
        stroke: '#000', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(12).setVisible(false);

      this._push(card, label, badge, barFill, fixHint);
      return { task, card, barFill, fixHint };
    });

    // --- Key bindings ---
    // A/S/D fill tasks
    this._tasks.forEach((task, i) => {
      this.input.keyboard.addKey(task.key).on('down', () => {
        if (!this._running || task.done) return;
        task.progress = Math.min(task.goal, task.progress + 3);
        window.MD.audio.play('click');
        if (task.progress >= task.goal) this._completeTask(i);
      });
    });

    // 1/2/3 fix warnings — both regular and numpad
    ['J', 'K', 'L'].forEach((key, i) => {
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

    // --- Timers ---
    this._scheduleWarning();
    this._scheduleChatter();
    this.cameras.main.fadeIn(400, 0, 0, 0);
  }

  // ── Warning system ───────────────────────────────────────────────────────

  _scheduleWarning() {
    const delay = Phaser.Math.Between(2000, 4000);
    this._warningTimer = this.time.delayedCall(delay, () => {
      if (!this._running) return;
      if (!this._warning) this._triggerWarning();
      this._scheduleWarning();
    });
  }

  _triggerWarning() {
    // Pick a random incomplete task
    const incomplete = this._tasks.filter(t => !t.done);
    if (!incomplete.length) return;
    const task = Phaser.Utils.Array.GetRandom(incomplete);
    const taskIdx = this._tasks.indexOf(task);
    const prompt = Phaser.Utils.Array.GetRandom(task.warnings);

    this._warning = { taskIdx, prompt };

    // Warning = big text in the centre-left of screen
    const ui = this._taskUIs[taskIdx];
    const { WIDTH, HEIGHT } = window.MD;
    this._warningText = this.add.text(WIDTH * 0.38, HEIGHT * 0.45, `⚠️  ${prompt}`, {
      fontFamily: "'Press Start 2P'", fontSize: '20px', fill: '#ff2200',
      stroke: '#000', strokeThickness: 5,
      backgroundColor: '#000000aa', padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setDepth(25);
    this.tweens.add({ targets: this._warningText, alpha: 0.3, yoyo: true, repeat: -1, duration: 350 });

    // Flash the fix hint on the task bar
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

  // ── Chatter system ───────────────────────────────────────────────────────

  _scheduleChatter() {
    // Pick a speaker and cycle through their lines continuously
    // Each line: 1s visible, 0.5s gap, next line
    this._chatterSpeaker = 0;
    this._chatterLineIdx = {};
    this._runChatterCycle();
  }

  _runChatterCycle() {
    if (!this._running) return;

    // Rotate through speakers
    const speaker = this._chatter[this._chatterSpeaker % this._chatter.length];
    this._chatterSpeaker++;

    // Pick next line for this speaker (cycle through in order)
    const key = speaker.character;
    this._chatterLineIdx[key] = ((this._chatterLineIdx[key] ?? -1) + 1) % speaker.lines.length;
    const line = speaker.lines[this._chatterLineIdx[key]];

    const { WIDTH, HEIGHT } = window.MD;
    // All chatter in the lower-left — away from task cards on the right
    const yPos = HEIGHT - 120 - (Math.random() > 0.5 ? 100 : 0);
    const xPos = WIDTH * 0.28;

    // Show for 1s
    const box = new ComicTextBox(this, speaker.character, line, {
      x: xPos, y: yPos, side: 'right', depth: 20,
    });
    this.time.delayedCall(1000, () => {
      box.destroy();
      // 0.5s gap then next
      this.time.delayedCall(500, () => this._runChatterCycle());
    });
  }

  // ── Task completion ──────────────────────────────────────────────────────

  _completeTask(i) {
    const { task, barFill, card } = this._taskUIs[i];
    task.done = true;
    barFill.setFillStyle(0x44ff88);
    card.setStrokeStyle(2, 0x44ff88).setFillStyle(0x112211, 0.6);
    if (this._tasks.every(t => t.done)) this._win();
  }

  // ── HUD update ───────────────────────────────────────────────────────────

  _updateWarning() {
    if (!this._warning) return;
    const dt = this.game.loop.delta / 1000;
    const task = this._tasks[this._warning.taskIdx];
    if (!task.done) {
      task.progress = Math.max(0, task.progress - 12 * dt);
    }
    // Drain mood slowly while warning active
    this._mood = Math.max(0, this._mood - 4 * dt);
    if (this._mood <= 0) this._lose();
  }

  _updateHUD() {
    // Mood
    this._moodFill.width = 200 * (this._mood / 100);
    const mp = this._mood / 100;
    this._moodFill.setFillStyle(mp > 0.5 ? 0xff69b4 : mp > 0.25 ? 0xffcc00 : 0xff4444);

    // Task bars
    this._taskUIs.forEach(({ task, barFill }) => {
      if (!task.done) {
        barFill.width = this._barMaxW * (task.progress / task.goal);
        const p = task.progress / task.goal;
        barFill.setFillStyle(p > 0.5 ? 0x44ff88 : p > 0.25 ? 0xffcc00 : 0xff4444);
      }
    });
  }

  // ── Win / Lose ───────────────────────────────────────────────────────────

  _win() {
    this._running = false;
    window.MD.audio.play('fanfare');
    const { WIDTH, HEIGHT } = window.MD;
    const box = new ComicTextBox(this, 'sara', 'Ontbijt is klaar. Eindelijk.', {
      x: WIDTH / 2, y: HEIGHT - 130, side: 'left', depth: 30,
    });
    this.time.delayedCall(2500, () => {
      box.destroy();
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () =>
        this.scene.start(window.MD.nextStage('s0700-porridge'))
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
    this.time.delayedCall(2000, () => {
      toast.destroy();
      this.scene.restart();
    });
  }

  _push(...objs) { objs.forEach(o => this._objects.push(o)); }
}
