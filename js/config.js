// Global namespace and constants for Super Sara.
// All modules read from window.MD — no other globals needed.
window.MD = {
  // Phaser canvas dimensions (16:9, comfortable for laptop screen)
  WIDTH: 1280,
  HEIGHT: 720,

  // Set to false before giving the game to Sara
  DEV_MODE: true,

  // Filled in by StatTracker at runtime
  stats: {},

  // Filled in by DayClock at runtime
  clock: null,

  // Current stage key — updated by StageManager on each transition
  currentStage: null,
};
