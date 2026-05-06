// Bespoke rhythm-QTE stage. Trainer calls A/B/C, Sara hits the right key.
// 10 of each needed. Wrong key costs one from that category (min 0).
class WorkoutScene extends Phaser.Scene {
  constructor() { super('WorkoutScene'); }

  create() {
    window.MD.currentStage = 's1930-workout';
    window.MD.input.init(this);
    window.MD.clock.create(this);
    window.MD.clock.setTime('19:30');

    new StageIntro(this, {
      bgKey: 'bg-gym',
      time: '19:30',
      bgColor: 0x1a1a00,
      dialog: window.MD.DIALOG['s1930-workout-intro'],
      goal: '🎯 5 burpees [A] · 5 push-ups [S] · 5 sit-ups [D]',
    }).play(() => this._startGameplay());
  }

  update() {
    if (!this._running) return;
    this._elapsed += this.game.loop.delta / 1000;
    this._updateTimerBar();
    if (this._elapsed >= this._duration) this._lose();
  }

  _startGameplay() {
    const { WIDTH, HEIGHT } = window.MD;
    this._running = false;
    this._elapsed = 0;
    this._duration = 90;
    this._counters = { A: 0, S: 0, D: 0 };
    this._needed = 5;
    this._objects = [];
    this._currentCue = null;
    this._cueActive = false;

    // Background
    if (this.textures.exists('bg-gym')) {
      this._push(this.add.image(WIDTH / 2, HEIGHT / 2, 'bg-gym').setDisplaySize(WIDTH, HEIGHT).setDepth(0));
    } else {
      this._push(this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x1a1a00).setDepth(0));
    }

    // Timer bar (top)
    this._push(this.add.rectangle(WIDTH / 2, 18, WIDTH - 40, 14, 0x333333).setDepth(30));
    this._timerFill = this.add.rectangle(20, 18, WIDTH - 40, 14, 0x44ff88).setOrigin(0, 0.5).setDepth(31);
    this._push(this._timerFill);

    // Trainer photo — left side
    if (this.textures.exists('trainer')) {
      const src    = this.textures.get('trainer').source[0];
      const aspect = src.height / src.width;
      this._push(this.add.image(110, HEIGHT / 2, 'trainer')
        .setDisplaySize(160, 160 * aspect).setDepth(4));
    }

    // Counter displays A / S / D with key labels
    const keys   = ['A', 'S', 'D'];
    const labels  = { A: 'Burpees', S: 'Push-ups', D: 'Sit-ups' };
    this._counterTexts = {};
    keys.forEach((k, i) => {
      const x = WIDTH / 2 + (i - 1) * 280;
      // Label + key badge
      this._push(this.add.text(x, 85, `${labels[k]}  [${k}]`, {
        fontFamily: "'Press Start 2P'", fontSize: '11px', fill: '#ffcc00',
        stroke: '#000', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(10));
      this._counterTexts[k] = this.add.text(x, 128, `0 / ${this._needed}`, {
        fontFamily: "'Press Start 2P'", fontSize: '22px', fill: '#ffffff',
        stroke: '#000', strokeThickness: 4,
      }).setOrigin(0.5).setDepth(10);
      this._push(this._counterTexts[k]);
    });

    // Big cue letter display (centre)
    this._cueBg = this.add.rectangle(WIDTH / 2, HEIGHT / 2, 200, 200, 0x000000, 0.7)
      .setStrokeStyle(4, 0xffcc00).setDepth(15).setVisible(false);
    this._push(this._cueBg);
    this._cueLetter = this.add.text(WIDTH / 2, HEIGHT / 2, '', {
      fontFamily: "'Press Start 2P'", fontSize: '96px', fill: '#ffcc00',
    }).setOrigin(0.5).setDepth(16);
    this._push(this._cueLetter);

    // Cue label below the letter
    this._cueLabel = this.add.text(WIDTH / 2, HEIGHT / 2 + 120, '', {
      fontFamily: "'Press Start 2P'", fontSize: '14px', fill: '#ffffff',
    }).setOrigin(0.5).setDepth(16);
    this._push(this._cueLabel);

    // Key listeners
    ['A', 'S', 'D'].forEach(k => {
      this.input.keyboard.addKey(k).on('down', () => this._onKey(k));
    });

    // Start cue loop
    this._running = true;
    this._scheduleCue();
    this.cameras.main.fadeIn(400, 0, 0, 0);
  }

  _scheduleCue() {
    if (!this._running) return;
    const delay = Phaser.Math.Between(900, 1500);
    this.time.delayedCall(delay, () => {
      if (!this._running) return;
      const keys = ['A', 'S', 'D'];
      // Weight toward whichever is furthest behind
      const weights = keys.map(k => this._needed - this._counters[k]);
      const total = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * total;
      let chosen = keys[0];
      for (let i = 0; i < keys.length; i++) {
        r -= weights[i];
        if (r <= 0) { chosen = keys[i]; break; }
      }
      this._showCue(chosen);
    });
  }

  _showCue(key) {
    const labels = { A: 'BURPEES!', S: 'PUSH UPS!', D: 'SIT UPS!' };
    this._currentCue = key;
    this._cueActive = true;
    this._cueBg.setVisible(true);
    this._cueLetter.setText(key);
    this._cueLabel.setText(labels[key]);
    window.MD.audio.play('click');

    // Auto-expire after 1400 ms
    this.time.delayedCall(1400, () => {
      if (this._cueActive && this._currentCue === key) {
        this._cueActive = false;
        this._cueBg.setVisible(false);
        this._cueLetter.setText('');
        this._cueLabel.setText('');
        this._scheduleCue();
      }
    });
  }

  _onKey(key) {
    if (!this._running || !this._cueActive) return;
    this._cueActive = false;
    this._cueBg.setVisible(false);
    this._cueLetter.setText('');
    this._cueLabel.setText('');

    if (key === this._currentCue) {
      this._counters[key] = Math.min(this._needed, this._counters[key] + 1);
      window.MD.audio.play('ding');
      this._flashCounter(key, '#44ff88');
    } else {
      this._counters[this._currentCue] = Math.max(0, this._counters[this._currentCue] - 1);
      window.MD.stats.bump('wrongWorkoutKeys');
      window.MD.audio.play('wrong');
      this._flashCounter(this._currentCue, '#ff4444');
    }

    this._updateCounters();
    if (['A','S','D'].every(k => this._counters[k] >= this._needed)) {
      this._win();
    } else {
      this._scheduleCue();
    }
  }

  _flashCounter(key, color) {
    const txt = this._counterTexts[key];
    txt.setStyle({ fill: color });
    this.time.delayedCall(300, () => txt.setStyle({ fill: '#ffffff' }));
  }

  _updateCounters() {
    ['A','S','D'].forEach(k => {
      this._counterTexts[k].setText(`${this._counters[k]} / ${this._needed}`);
    });
  }

  _updateTimerBar() {
    const pct = Math.max(0, 1 - this._elapsed / this._duration);
    this._timerFill.width = (window.MD.WIDTH - 40) * pct;
    this._timerFill.setFillStyle(pct > 0.4 ? 0x44ff88 : pct > 0.2 ? 0xffcc00 : 0xff4444);
  }

  _win() {
    this._running = false;
    window.MD.audio.play('fanfare');
    const b1 = new ComicTextBox(this, 'sara', 'Ik kan niet meeeer.', {
      x: window.MD.WIDTH / 2, y: window.MD.HEIGHT - 130, side: 'left',
    });
    this.time.delayedCall(2200, () => {
      b1.destroy();
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () =>
        this.scene.start(window.MD.nextStage('s1930-workout'))
      );
    });
  }

  _lose() {
    this._running = false;
    window.MD.audio.play('wrong');
    const { WIDTH, HEIGHT } = window.MD;
    const toast = this.add.text(WIDTH / 2, HEIGHT / 2, 'Trainer is teleurgesteld.', {
      fontFamily: "'Press Start 2P'", fontSize: '16px', fill: '#ff4444',
      stroke: '#000', strokeThickness: 4, backgroundColor: '#000000cc',
      padding: { x: 20, y: 12 },
    }).setOrigin(0.5).setDepth(50);
    this.time.delayedCall(1500, () => { toast.destroy(); this._startGameplay(); });
  }

  _push(...objs) { objs.forEach(o => this._objects.push(o)); }
}
