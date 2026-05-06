// Comic-style speech bubble — cartoon look with thick yellow border, ellipse shape.
// Portrait sits beside the bubble, tail points horizontally toward the portrait.
//
// side: 'left'  = portrait on LEFT,  bubble on right, tail points left
// side: 'right' = portrait on RIGHT, bubble on left,  tail points right
class ComicTextBox {
  constructor(scene, character, line, opts = {}) {
    this.scene = scene;
    this._objects = [];

    const x     = opts.x     ?? window.MD.WIDTH / 2;
    const y     = opts.y     ?? window.MD.HEIGHT - 130;
    const side  = opts.side  ?? 'left';
    const depth = opts.depth ?? 50;

    const PAD       = 20;
    const PORT_W    = 90;
    const GAP       = 10;
    const BORDER    = 5;

    // --- Text ---
    const txt = scene.add.text(0, 0, line, {
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: '17px',
      fontStyle: 'bold',
      fill: '#111111',
      wordWrap: { width: 300 },
    }).setDepth(depth + 3);

    const bw = Math.max(txt.width + PAD * 2, 160);
    const bh = Math.max(txt.height + PAD * 2, 60);

    // Bubble centre X — offset from x by portrait + gap
    const bubCX = side === 'left'
      ? x + PORT_W / 2 + GAP
      : x - PORT_W / 2 - GAP;

    const portX = side === 'left'
      ? bubCX - bw / 2 - GAP - PORT_W / 2
      : bubCX + bw / 2 + GAP + PORT_W / 2;

    // --- Ellipse bubble (drawn with Graphics for rounded/ellipse look) ---
    const g = scene.add.graphics().setDepth(depth);
    // Yellow border (slightly bigger ellipse behind)
    g.fillStyle(0xffdd00, 1);
    g.fillEllipse(bubCX, y, bw + BORDER * 2, bh + BORDER * 2);
    // White fill
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(bubCX, y, bw, bh);
    this._objects.push(g);


// --- Text centred in bubble ---
    txt.setPosition(bubCX - txt.width / 2, y - txt.height / 2);
    this._objects.push(txt);

    // --- Portrait ---
    const portKey = scene.textures.exists(`${character}-head`)
      ? `${character}-head`
      : (scene.textures.exists(`${character}-idle`) ? `${character}-idle` : null);

    if (portKey) {
      const frame  = scene.textures.get(portKey).getSourceImage();
      const aspect = frame.height / frame.width;
      const port   = scene.add.image(portX, y, portKey)
        .setDisplaySize(PORT_W, PORT_W * aspect).setDepth(depth + 3);
      this._objects.push(port);
    } else {
      const colors = { sara: 0xff69b4, peter: 0x4488ff, madelief: 0xffaa22, toon: 0x44cc88, trainer: 0xff4444, oma: 0xcc99ff };
      const col    = colors[character] ?? 0xaaaaaa;
      const circle = scene.add.circle(portX, y, PORT_W / 2, col).setDepth(depth + 3);
      const init   = scene.add.text(portX, y, (character[0] ?? '?').toUpperCase(),
        { fontSize: '28px', fill: '#fff', fontStyle: 'bold' }
      ).setOrigin(0.5).setDepth(depth + 4);
      this._objects.push(circle, init);
    }
  }

  destroy() {
    this._objects.forEach(o => { if (o?.active) o.destroy(); });
    this._objects = [];
  }
}
