// BootScene: preloads all assets before the game starts.
// Filenames match exactly what's in the assets/ folder.
class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  preload() {
    this._showProgress();

    // --- Character portraits ---
    // Each entry: [key, path]
    const chars = [
      // Head cutouts — professional transparent PNGs provided by Peter
      ['sara-head',        'assets/sara-head.png'],
      ['peter-head',       'assets/peter-head.png'],
      ['madelief-head',    'assets/madelief-head.png'],
      ['toon-head',        'assets/toon-head.png'],

      // Full-body / scene photos
      ['sara-idle',        'assets/characters/sara/idle.jpg'],
      ['sara-bike',        'assets/characters/sara/bike.png'],
      ['sara-chair',       'assets/characters/sara/chair.jpeg'],
      ['sara-workout',     'assets/characters/sara/tired.JPEG'],
      ['madelief-idle',    'assets/characters/madelief/idle.jpeg'],
      ['madelief-bike',    'assets/characters/madelief/madelief-bike.png'],
      ['toon-idle',        'assets/characters/toon/idle.jpeg'],
      ['peter-idle',       'assets/characters/peter/idle.jpg'],
      ['peter-bike',       'assets/characters/peter/peter-bike.png'],
      ['oma-idle',         'assets/characters/oma/idle.png'],
      ['oma-head',         'assets/characters/oma/idle.png'],
    ];
    chars.forEach(([key, path]) => this.load.image(key, path));

    // Aliases so engines that ask for standard names get something
    // (resolved after preload in create())

    // --- Backgrounds ---
    const bgs = [
      ['bg-bedroom',      'assets/backgrounds/bedroom.jpeg'],
      ['bg-hallway',      'assets/backgrounds/bathroom.jpeg'],
      ['bg-kitchen',      'assets/backgrounds/kitchen.jpeg'],
      ['bg-bike-path',    'assets/backgrounds/bike-path.png'],
      ['bg-highway',      'assets/backgrounds/highway.png'],
      ['bg-office',       'assets/backgrounds/office.jpg'],
      ['bg-couch',        'assets/backgrounds/bedroom.jpeg'],    // fallback until couch photo added
      ['bg-supermarket',  'assets/backgrounds/supermarket.jpg'],
      ['bg-dinner-bench', 'assets/backgrounds/dinner-bench.jpeg'],
      ['bg-kids-bedroom', 'assets/backgrounds/kids-bedroom.jpeg'],
      ['bg-gym',          'assets/backgrounds/gym.jpeg'],
    ];
    bgs.forEach(([key, path]) => this.load.image(key, path));

    // Skoda
    this.load.image('skoda', 'assets/ui/skoda.png');
    // Trainer
    this.load.image('trainer',      'assets/trainer.png');
    this.load.image('trainer-head', 'assets/trainer.png');
    this.load.image('trainer-idle', 'assets/trainer.png');
  }

  create() {
    // Copy texture frames so engines that ask for generic names get the real photo.
    // Phaser doesn't expose a simple "alias" — we copy the source image into a new key.
    const t = this.textures;
    const alias = (dst, src) => {
      if (!t.exists(dst) && t.exists(src)) {
        const img = t.get(src).getSourceImage();
        t.addImage(dst, img);
      }
    };

    // Toon bike = same image as sara-bike (Sara+Toon together on the bike)
    alias('toon-bike', 'sara-bike');
    // Fallback excited/sad to idle for characters that only have one pose
    ['sara','peter','madelief','toon','oma'].forEach(c => {
      alias(`${c}-excited`, `${c}-idle`);
      alias(`${c}-sad`,     `${c}-idle`);
    });

    this.scene.start('TitleScene');
  }

  _showProgress() {
    const { WIDTH, HEIGHT } = window.MD;
    const bar = this.add.rectangle(WIDTH / 2, HEIGHT / 2, 400, 20, 0x333333);
    const fill = this.add.rectangle(WIDTH / 2 - 200, HEIGHT / 2, 0, 20, 0xff69b4).setOrigin(0, 0.5);
    this.add.text(WIDTH / 2, HEIGHT / 2 - 30, 'Laden…',
      { fontFamily: "'Press Start 2P'", fontSize: '14px', fill: '#fff' }).setOrigin(0.5);
    this.load.on('progress', v => { fill.width = 400 * v; });
  }
}
