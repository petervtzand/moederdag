// Global key bindings that work across all scenes.
// Stage-specific keys are handled inside each stage scene.
// Call MD.input.init(scene) once per scene to wire up global keys.
(function() {
  window.MD.input = {
    // Wire global keys for a scene. Call in scene's create().
    init(scene) {
      // M — mute toggle
      scene.input.keyboard.on('keydown-M', () => {
        const muted = window.MD.audio.toggleMute();
        console.log(muted ? '🔇 Gedempt' : '🔊 Geluid aan');
      });

      // ~ (backtick/grave) — dev stage-skip menu (DEV_MODE only)
      if (window.MD.DEV_MODE) {
        scene.input.keyboard.on('keydown-BACKTICK', () => {
          window.MD.devMenu.toggle(scene);
        });
      }
    },
  };
})();
