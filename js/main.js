// Shared helper used by every placeholder stage scene.
// Shows stage info and a "door naar volgende stage →" button.
// Removed once the real engine scene is wired up.
function _placeholderStage(scene, time, label, bgColor, stageId) {
  const { WIDTH, HEIGHT } = window.MD;

  scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, bgColor ?? 0x111111);

  scene.add.text(WIDTH / 2, HEIGHT / 2 - 60, time ?? '', {
    fontFamily: "'Press Start 2P'", fontSize: '24px', fill: '#ffcc00',
  }).setOrigin(0.5);

  scene.add.text(WIDTH / 2, HEIGHT / 2, label ?? stageId, {
    fontFamily: "'Press Start 2P'", fontSize: '20px', fill: '#ffffff',
  }).setOrigin(0.5);

  scene.add.text(WIDTH / 2, HEIGHT / 2 + 50, '[ placeholder — engine coming in M2 ]', {
    fontFamily: 'Arial', fontSize: '14px', fill: '#888888',
  }).setOrigin(0.5);

  const next = window.MD.nextStage(stageId);
  if (next) {
    const btn = scene.add.text(WIDTH / 2, HEIGHT / 2 + 120,
      'door naar volgende stage  →',
      { fontFamily: "'Press Start 2P'", fontSize: '12px', fill: '#44ff88' }
    ).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setStyle({ fill: '#ffffff' }));
    btn.on('pointerout',  () => btn.setStyle({ fill: '#44ff88' }));
    btn.on('pointerdown', () => {
      window.MD.currentStage = stageId;
      scene.cameras.main.fadeOut(300, 0, 0, 0);
      scene.cameras.main.once('camerafadeoutcomplete', () => scene.scene.start(next));
    });
  }
}

// ── Phaser game config + scene registry ─────────────────────────────────────

window.MD.game = new Phaser.Game({
  type: Phaser.AUTO,
  width: window.MD.WIDTH,
  height: window.MD.HEIGHT,
  backgroundColor: '#000000',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [
    BootScene,          // preloads assets, then starts TitleScene
    TitleScene,
    BedScene,
    PorridgeScene,
    DressingScene,
    CyclingScene,
    DrivingScene,
    EmailsScene,
    DrivingBackScene,
    MagazinesScene,
    GroceriesScene,
    DinnerScene,
    BedtimeScene,
    WorkoutScene,
    SlimsteMensScene,
    StatsScene,
    PrizeRevealScene,
  ],
});
