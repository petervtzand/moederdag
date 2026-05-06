// Day-clock HUD. Shows the current in-game time in the top-right corner.
// Stages with a live ticking clock (emails, magazines) drive it themselves;
// for all other stages the clock jumps to that stage's fixed time on entry.
(function() {
  const FONT = { fontFamily: "'Press Start 2P'", fontSize: '14px', fill: '#ffffff', stroke: '#000000', strokeThickness: 3 };

  window.MD.clock = {
    // Current time as { h, m }
    _time: { h: 6, m: 30 },
    _text: null,   // Phaser Text object

    // Create the HUD text. Call from BootScene or each stage's create().
    create(scene) {
      // Destroy old text if switching scenes
      if (this._text) { this._text.destroy(); this._text = null; }
      this._text = scene.add.text(
        window.MD.WIDTH - 16, 16,
        this._format(),
        FONT
      ).setOrigin(1, 0).setDepth(100).setScrollFactor(0);
      return this._text;
    },

    // Jump the clock to a time string like '08:30'
    setTime(timeStr) {
      if (!timeStr) return;
      const [h, m] = timeStr.split(':').map(Number);
      this._time = { h, m };
      this._refresh();
    },

    // Advance by delta minutes (used by FillBarEngine stages)
    advance(minutes) {
      let total = this._time.h * 60 + this._time.m + minutes;
      this._time = { h: Math.floor(total / 60) % 24, m: total % 60 };
      this._refresh();
    },

    _format() {
      const { h, m } = this._time;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    },

    _refresh() {
      if (this._text && this._text.active) {
        this._text.setText(this._format());
      }
    },
  };
})();
