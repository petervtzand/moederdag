// Bespoke word-grid puzzle. Find 3 categories of 4 words in a 3×4 grid.
// The category names ARE the prize — fill them in PUZZLE_DATA below.
//
// ✅ PETER: edit PUZZLE_DATA.categories before giving the game to Sara.
//    Each category has a name (= the prize) and exactly 4 words.
//    The 12 words (4×3) are shuffled and shown in a grid.

const PUZZLE_DATA = {
  categories: [
    {
      name: 'Tandem',         // prize component 1 — shown on reveal
      words: ['Lange fiets', '2 sturen en 2 trappers', 'Madelief voorop', 'Mama achterop'],
    },
    {
      name: 'IJs',           // prize component 2
      words: ['Vanille met spikkels', 'Hoorntje', 'Villa Zoethout', 'Smelten'],
    },
    {
      name: 'Picknick',          // prize component 3
      words: ['Kleed', 'Mand', 'Eten', 'Onderweg'],
    },
  ],
};

class SlimsteMensScene extends Phaser.Scene {
  constructor() { super('SlimsteMensScene'); }

  create() {
    window.MD.currentStage = 's2100-slimste-mens';
    window.MD.input.init(this);
    window.MD.clock.create(this);
    window.MD.clock.setTime('21:00');

    new StageIntro(this, {
      time: '21:00',
      bgColor: 0x00001a,
      dialog: window.MD.DIALOG['s2100-slimste-mens-intro'],
      goal: '🎯 Vind de drie categorieën!',
    }).play(() => this._startGameplay());
  }

  _startGameplay() {
    const { WIDTH, HEIGHT } = window.MD;
    this._objects = [];
    this._selected = new Set();
    this._solved = 0;
    this._solvedCategories = [];

    // Build shuffled word list
    const allWords = PUZZLE_DATA.categories.flatMap(c => c.words);
    this._shuffled = Phaser.Utils.Array.Shuffle([...allWords]);

    // Background — Sara in chair photo
    if (this.textures.exists('sara-chair')) {
      this._push(this.add.image(WIDTH / 2, HEIGHT / 2, 'sara-chair').setDisplaySize(WIDTH, HEIGHT).setDepth(0));
    } else {
      this._push(this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x8b1a1a).setDepth(0));
    }
    // Dark red overlay for readability
    this._push(this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x8b1a1a, 0.75).setDepth(1));

    // "de slimste mens" logo-style header
    this._push(this.add.text(20, 20, 'de', {
      fontFamily: 'Arial', fontSize: '22px', fill: '#ffffff', fontStyle: 'italic',
    }).setDepth(10));
    this._push(this.add.text(55, 14, 'slimste', {
      fontFamily: 'Arial', fontSize: '32px', fill: '#ffffff', fontStyle: 'bold italic',
    }).setDepth(10));
    this._push(this.add.text(20, 46, 'mens', {
      fontFamily: 'Arial', fontSize: '22px', fill: '#ffffff', fontStyle: 'italic',
    }).setDepth(10));

    // Instruction
    this._push(this.add.text(WIDTH / 2, HEIGHT - 36, 'Klik 4 woorden → BEVESTIG', {
      fontFamily: 'Arial', fontSize: '14px', fill: '#000000',
      backgroundColor: '#ffffff88', padding: { x: 8, y: 4 },
    }).setOrigin(0.5).setDepth(10));

    // Build 3×4 tile grid — wider tiles, matching show style
    this._tiles = [];
    const cols = 4, rows = 3;
    const tileW = 270, tileH = 90, gap = 10;
    const gridW = cols * tileW + (cols - 1) * gap;
    const gridH = rows * tileH + (rows - 1) * gap;
    const startX = WIDTH / 2 - gridW / 2 + tileW / 2;
    const startY = HEIGHT / 2 - gridH / 2 + tileH / 2 + 20;

    this._shuffled.forEach((word, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = startX + col * (tileW + gap);
      const y = startY + row * (tileH + gap);

      // Dark grey tile with subtle border — matches show style
      const bg = this.add.rectangle(x, y, tileW, tileH, 0x2a2a2a)
        .setStrokeStyle(1, 0x555555).setDepth(5).setInteractive({ useHandCursor: true });
      const txt = this.add.text(x, y, word, {
        fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold',
        fill: '#ffffff', wordWrap: { width: tileW - 20 }, align: 'center',
      }).setOrigin(0.5).setDepth(6);

      bg.on('pointerover', () => { if (!bg.getData('solved')) bg.setFillStyle(0x444444); });
      bg.on('pointerout', () => { if (!bg.getData('solved') && !this._selected.has(word)) bg.setFillStyle(0x2a2a2a); });
      bg.on('pointerdown', () => this._toggleTile(word, bg, txt));

      this._push(bg, txt);
      this._tiles.push({ word, bg, txt });
    });

    // Confirm button
    const confirmBtn = this.add.text(WIDTH / 2, HEIGHT - 70, '[ BEVESTIG ]', {
      fontFamily: "'Press Start 2P'", fontSize: '14px', fill: '#ffcc00',
      backgroundColor: '#111100', padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true });
    confirmBtn.on('pointerover', () => confirmBtn.setStyle({ fill: '#ffffff' }));
    confirmBtn.on('pointerout', () => confirmBtn.setStyle({ fill: '#ffcc00' }));
    confirmBtn.on('pointerdown', () => this._confirm());
    this._push(confirmBtn);

    // Also confirm on Enter
    this.input.keyboard.addKey('ENTER').on('down', () => this._confirm());

    this.cameras.main.fadeIn(400, 0, 0, 0);
  }

  _toggleTile(word, bg, txt) {
    if (bg.getData('solved')) return;
    if (this._selected.has(word)) {
      this._selected.delete(word);
      bg.setFillStyle(0x2a2a2a);
      bg.setStrokeStyle(1, 0x555555);
    } else {
      if (this._selected.size >= 4) return;  // max 4 selected at once
      this._selected.add(word);
      bg.setFillStyle(0x8b1a1a);
      bg.setStrokeStyle(2, 0xffffff);
    }
    window.MD.audio.play('click');
  }

  _confirm() {
    if (this._selected.size !== 4) return;

    // Check against each unsolved category
    const selected = [...this._selected];
    const match = PUZZLE_DATA.categories.find(cat =>
      !this._solvedCategories.includes(cat.name) &&
      cat.words.every(w => selected.includes(w))
    );

    if (match) {
      this._solveCategory(match);
    } else {
      // Wrong — flash red, deselect
      window.MD.audio.play('wrong');
      this._tiles.forEach(({ word, bg }) => {
        if (this._selected.has(word)) {
          bg.setFillStyle(0xff2200);
          this.time.delayedCall(500, () => {
            if (!bg.getData('solved')) bg.setFillStyle(0x2a2a2a);
          });
        }
      });
      this._selected.clear();
      this.cameras.main.shake(200, 0.008);
    }
  }

  _solveCategory(cat) {
    this._solvedCategories.push(cat.name);
    this._solved++;
    window.MD.audio.play('ding');

    // Lock the matching tiles with a colour per category solved
    const colors = [0x227722, 0x226688, 0x884422];
    const color = colors[this._solved - 1] ?? 0x555555;

    this._tiles.forEach(({ word, bg, txt }) => {
      if (cat.words.includes(word)) {
        bg.setData('solved', true).setFillStyle(color).setStrokeStyle(2, 0xffffff);
        txt.setStyle({ fill: '#ffffff' });
        bg.disableInteractive();
      }
    });
    this._selected.clear();

    // Show category name badge — all badges appear side by side at the top
    const { WIDTH, HEIGHT } = window.MD;
    const badgeW = 260, badgeH = 52, gap2 = 16;
    const totalBadgeW = PUZZLE_DATA.categories.length * badgeW + (PUZZLE_DATA.categories.length - 1) * gap2;
    const badgeIdx = this._solved - 1;
    const bx = WIDTH / 2 - totalBadgeW / 2 + badgeIdx * (badgeW + gap2) + badgeW / 2;
    const by = 40;

    const badge = this.add.rectangle(bx, by, badgeW, badgeH, color)
      .setStrokeStyle(2, 0xffffff).setDepth(20).setAlpha(0);
    const badgeTxt = this.add.text(bx, by, cat.name.toUpperCase(), {
      fontFamily: 'Arial', fontSize: '20px', fontStyle: 'bold', fill: '#ffffff',
    }).setOrigin(0.5).setDepth(21).setAlpha(0);
    this.tweens.add({ targets: [badge, badgeTxt], alpha: 1, duration: 400 });
    this._push(badge, badgeTxt);

    const box = new ComicTextBox(this, 'sara', 'Hè!', {
      x: WIDTH / 2, y: HEIGHT - 120, side: 'left',
    });
    this.time.delayedCall(1200, () => box.destroy());

    if (this._solved >= 3) {
      this.time.delayedCall(2000, () => this._winTransition());
    }
  }

  _winTransition() {
    window.MD.audio.play('fanfare');
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () =>
      this.scene.start('PrizeRevealScene')
    );
  }

  _push(...objs) { objs.forEach(o => this._objects.push(o)); }
}
