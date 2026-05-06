// Developer stage-skip overlay. Toggled with ~ key when MD.DEV_MODE = true.
// Renders a semi-transparent list of all stage IDs. Click one to jump.
(function() {
  let overlay = null;   // Phaser container
  let visible = false;

  window.MD.devMenu = {
    toggle(scene) {
      if (visible) {
        this._hide();
      } else {
        this._show(scene);
      }
    },

    _show(scene) {
      visible = true;
      overlay = scene.add.container(0, 0).setDepth(999);

      // Dark backdrop
      const bg = scene.add.rectangle(
        window.MD.WIDTH / 2, window.MD.HEIGHT / 2,
        500, 40 + window.MD.STAGES.length * 34,
        0x000000, 0.85
      );
      overlay.add(bg);

      // Title
      overlay.add(scene.add.text(
        window.MD.WIDTH / 2, 30,
        '~ DEV: kies een stage',
        { fontFamily: "'Press Start 2P'", fontSize: '11px', fill: '#ffff00' }
      ).setOrigin(0.5, 0));

      // One button per stage
      window.MD.STAGES.forEach((stage, i) => {
        const y = 68 + i * 34;
        const btn = scene.add.text(
          window.MD.WIDTH / 2, y,
          `${stage.time || '  --  '} ${stage.label}`,
          { fontFamily: "'Press Start 2P'", fontSize: '10px', fill: '#ffffff' }
        ).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => btn.setStyle({ fill: '#ffcc00' }));
        btn.on('pointerout',  () => btn.setStyle({ fill: '#ffffff' }));
        btn.on('pointerdown', () => {
          this._hide();
          window.MD.currentStage = stage.id;
          scene.scene.start(stage.sceneKey);
        });

        overlay.add(btn);
      });
    },

    _hide() {
      if (overlay) { overlay.destroy(true); overlay = null; }
      visible = false;
    },
  };
})();
