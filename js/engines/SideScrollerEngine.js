// SideScrollerEngine — auto-scrolling left-to-right travel, dodge obstacles.
//
// Config shape:
//   duration        — seconds to reach the end (default 60)
//   bgKey           — parallax background texture key (optional)
//   bgColor         — fallback bg colour
//   bgColor2        — second parallax layer colour (slightly different shade)
//   playerKey       — texture key for the player vehicle/character
//   playerSize      — display size (default 120)
//   lanes           — number of vertical lanes (default 3)
//   laneKeys        — array of lane label strings (cosmetic, optional)
//   obstacles       — array of { key, color, label, speed?, weight? }
//                     obstacles spawn randomly from right edge
//   checkpoints     — array of { pct: 0–1, label, onReach(scene) }
//                     pct is how far along the track (0=start, 1=end)
//   passenger       — { key, size, offsetX, offsetY } — sprite shown on player until
//                     first checkpoint, then tweened off
//   loseText        — toast text on timeout
//   stageId         — used to advance scene on win
//   onWin(scene)    — override default win behaviour
//   mirrored        — if true, player moves right-to-left (return trip)
class SideScrollerEngine {
  constructor(scene, config) {
    this.scene = scene;
    this.cfg = config;
    this._objects = [];
    this._timers = [];
    this._obstacles = [];
    this._running = false;
    this._progress = 0;  // 0..1
    this._nextCheckpoint = 0;
    this._checkpointsPassed = 0;
  }

  start() { this._build(); }

  update() {
    if (!this._running) return;
    this._scrollBackground();
    this._moveObstacles();
    this._updateProgressBar();
  }

  destroy() {
    this._timers.forEach(t => { if (t) t.remove(); });
    this._obstacles.forEach(o => { if (o.sprite?.active) o.sprite.destroy(); o.labelTxt?.destroy(); });
    this._objects.forEach(o => { if (o?.active) o.destroy(); });
    this._objects = []; this._timers = []; this._obstacles = [];
    this._running = false;
  }

  // ── Private ──────────────────────────────────────────────────────────────

  _build() {
    this.destroy();
    const scene = this.scene;
    const { WIDTH, HEIGHT } = window.MD;
    const cfg = this.cfg;
    const lanes = cfg.lanes ?? 3;
    this._laneHeight = HEIGHT / (lanes + 1);
    this._laneYs = Array.from({ length: lanes }, (_, i) => this._laneHeight * (i + 1));
    this._currentLane = Math.floor(lanes / 2);
    this._progress = 0;
    this._nextCheckpoint = 0;
    this._bgOffset = 0;

    // Background layers (parallax simulation with two rectangles that scroll)
    this._bgLayers = this._buildBgLayers();

    // Road/path stripe
    this._push(scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT * 0.6, 0x334422, 0.4).setDepth(1));

    // Lane dividers
    for (let i = 1; i < lanes; i++) {
      const y = this._laneYs[i - 1] + this._laneHeight / 2;
      this._push(scene.add.rectangle(WIDTH / 2, y, WIDTH, 3, 0xffffff, 0.15).setDepth(2));
    }

    // Player
    const playerY = this._laneYs[this._currentLane];
    const playerX = cfg.mirrored ? WIDTH - 140 : 140;
    this._playerSprite = this._makeSprite(cfg.playerKey, playerX, playerY, cfg.playerSize ?? 120, 5);
    if (cfg.mirrored && this._playerSprite.setFlipX) this._playerSprite.setFlipX(true);
    this._push(this._playerSprite);
    this._playerX = playerX;
    this._playerTargetY = playerY;
    this._playerCurrentY = playerY;

    // Passenger sprite (shown until first checkpoint)
    if (cfg.passenger && this._nextCheckpoint < (cfg.checkpoints ?? []).length) {
      const p = cfg.passenger;
      this._passengerSprite = this._makeSprite(p.key, playerX + (p.offsetX ?? 30), playerY + (p.offsetY ?? 0), p.size ?? 70, 6);
      this._push(this._passengerSprite);
    }

    // Progress bar (top)
    this._push(scene.add.rectangle(WIDTH / 2, 18, WIDTH - 40, 14, 0x333333).setDepth(30));
    this._progressFill = scene.add.rectangle(20, 18, 0, 14, 0x44ff88).setOrigin(0, 0.5).setDepth(31);
    this._push(this._progressFill);
    // Checkpoint markers + labels on bar
    (cfg.checkpoints ?? []).forEach(cp => {
      const x = 20 + (WIDTH - 40) * cp.pct;
      this._push(scene.add.rectangle(x, 18, 4, 20, 0xffcc00).setDepth(32));
      if (cp.label) {
        this._push(scene.add.text(x, 36, cp.label, {
          fontFamily: "'Press Start 2P'", fontSize: '9px', fill: '#ffcc00',
          stroke: '#000', strokeThickness: 2,
        }).setOrigin(0.5, 0).setDepth(32));
      }
    });
    // End label right side, start label left side (for mirrored trips)
    this._push(scene.add.text(WIDTH - 20, 36, cfg.mirrored ? (cfg.startLabel ?? 'Werk') : (cfg.endLabel ?? 'School'), {
      fontFamily: "'Press Start 2P'", fontSize: '9px', fill: '#44ff88',
      stroke: '#000', strokeThickness: 2,
    }).setOrigin(1, 0).setDepth(32));
    if (cfg.mirrored && cfg.endLabel) {
      this._push(scene.add.text(20, 36, cfg.endLabel, {
        fontFamily: "'Press Start 2P'", fontSize: '9px', fill: '#44ff88',
        stroke: '#000', strokeThickness: 2,
      }).setOrigin(0, 0).setDepth(32));
    }

    // Key hint — bottom of screen, below the road
    this._push(scene.add.text(WIDTH / 2, HEIGHT - 22, '↑ ↓  wissel rijstrook', {
      fontFamily: "'Press Start 2P'", fontSize: '10px', fill: '#ffcc00',
      stroke: '#000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(30));

    // Timer
    const dur = cfg.duration ?? 60;
    this._timeLeft = dur;
    this._timerText = scene.add.text(WIDTH - 20, 40, this._fmtTime(dur), {
      fontFamily: "'Press Start 2P'", fontSize: '14px', fill: '#fff',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(1, 0).setDepth(30);
    this._push(this._timerText);

    // Controls
    this._cursors = scene.input.keyboard.createCursorKeys();
    this._lastLaneSwitch = 0;

    // Spawn obstacles periodically
    const spawnInterval = 1200;
    this._spawnTimer = scene.time.addEvent({
      delay: spawnInterval, loop: true,
      callback: () => { if (this._running) this._spawnObstacle(); },
    });
    this._timers.push(this._spawnTimer);

    // Progress ticker (advances _progress 0→1 over duration)
    this._progressTimer = scene.time.addEvent({
      delay: 100, loop: true,
      callback: () => {
        if (!this._running) return;
        this._timeLeft = Math.max(0, this._timeLeft - 0.1);
        this._progress = Math.min(1, this._progress + (0.1 / dur) * (cfg.fillSpeed ?? 1));
        this._timerText.setText(this._fmtTime(Math.ceil(this._timeLeft)));
        this._checkCheckpoints();
        if (this._progress >= 1) this._win();
        if (this._timeLeft <= 0 && this._progress < 1) this._lose();
      },
    });
    this._timers.push(this._progressTimer);

    this._running = true;
    scene.cameras.main.fadeIn(400, 0, 0, 0);
  }

  _buildBgLayers() {
    const { WIDTH, HEIGHT } = window.MD;
    const scene = this.scene;
    const cfg = this.cfg;
    const layers = [];

    if (cfg.bgKey && scene.textures.exists(cfg.bgKey)) {
      // Two tiled images that swap as they scroll
      for (let i = 0; i < 2; i++) {
        const img = scene.add.image(WIDTH * i, HEIGHT / 2, cfg.bgKey)
          .setDisplaySize(WIDTH, HEIGHT).setDepth(0);
        layers.push(img);
        this._push(img);
      }
    } else {
      // Procedural sky + ground gradient
      this._push(scene.add.rectangle(WIDTH / 2, HEIGHT * 0.3, WIDTH, HEIGHT * 0.6, cfg.bgColor ?? 0x87ceeb).setDepth(0));
      this._push(scene.add.rectangle(WIDTH / 2, HEIGHT * 0.75, WIDTH, HEIGHT * 0.5, cfg.bgColor2 ?? 0x4a7c2f).setDepth(0));

      // Scrolling tree/house silhouettes
      for (let i = 0; i < 8; i++) {
        const x = (WIDTH / 8) * i + 40;
        const h = 60 + Math.random() * 80;
        const bldg = scene.add.rectangle(x, HEIGHT * 0.5 - h / 2, 30 + Math.random() * 40, h, 0x2a5a1a).setDepth(1);
        layers.push(bldg);
        this._push(bldg);
      }
    }
    return layers;
  }

  _scrollBackground() {
    const { WIDTH } = window.MD;
    const speed = 180;  // px/s
    const dt = this.scene.game.loop.delta / 1000;
    const dx = speed * dt * (this.cfg.mirrored ? -1 : 1);

    this._bgLayers.forEach(layer => {
      layer.x -= dx;
      // Wrap when scrolled offscreen
      if (!this.cfg.mirrored && layer.x + WIDTH / 2 < 0) layer.x += WIDTH * 2;
      if (this.cfg.mirrored && layer.x - WIDTH / 2 > WIDTH) layer.x -= WIDTH * 2;
    });

    // Player lane switch
    const now = this.scene.time.now;
    if (now - this._lastLaneSwitch > 180) {
      const lanes = this.cfg.lanes ?? 3;
      if (this._cursors.up.isDown && this._currentLane > 0) {
        this._currentLane--;
        this._playerTargetY = this._laneYs[this._currentLane];
        this._lastLaneSwitch = now;
        window.MD.audio.play('click');
      }
      if (this._cursors.down.isDown && this._currentLane < lanes - 1) {
        this._currentLane++;
        this._playerTargetY = this._laneYs[this._currentLane];
        this._lastLaneSwitch = now;
        window.MD.audio.play('click');
      }
    }

    // Smooth lane transition
    this._playerCurrentY += (this._playerTargetY - this._playerCurrentY) * 0.18;
    this._playerSprite.y = this._playerCurrentY;
    if (this._passengerSprite?.active) {
      this._passengerSprite.y = this._playerCurrentY + (this.cfg.passenger?.offsetY ?? 0);
    }
  }

  _spawnObstacle() {
    const { WIDTH } = window.MD;
    const cfg = this.cfg;
    const obstacles = cfg.obstacles ?? [{ key: 'obstacle', color: 0xcc4422, label: '!' }];
    const def = obstacles[Math.floor(Math.random() * obstacles.length)];
    const lane = Math.floor(Math.random() * (cfg.lanes ?? 3));
    const y = this._laneYs[lane];
    const x = cfg.mirrored ? -80 : WIDTH + 80;
    const speed = (def.speed ?? 200) * (cfg.mirrored ? -1 : 1);

    const sprite = this._makeSprite(def.key, x, y, 90, 4, { color: def.color, label: def.label });
    if (cfg.mirrored && sprite.setFlipX) sprite.setFlipX(true);

    let labelTxt = null;
    if (def.label) {
      labelTxt = this.scene.add.text(x, y, def.label, {
        fontFamily: "'Press Start 2P'", fontSize: '11px', fill: '#fff',
        stroke: '#000', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(5);
    }

    this._obstacles.push({ sprite, lane, speed, def, labelTxt });
  }

  _moveObstacles() {
    const { WIDTH } = window.MD;
    const dt = this.scene.game.loop.delta / 1000;
    const playerX = this._playerX;
    const playerY = this._playerCurrentY;
    const hitRadius = 50;

    this._obstacles = this._obstacles.filter(o => {
      if (!o.sprite?.active) return false;
      o.sprite.x -= o.speed * dt;
      if (o.labelTxt?.active) o.labelTxt.x = o.sprite.x;

      // Off-screen — remove
      const offLeft = !this.cfg.mirrored && o.sprite.x < -100;
      const offRight = this.cfg.mirrored && o.sprite.x > WIDTH + 100;
      if (offLeft || offRight) { o.sprite.destroy(); o.labelTxt?.destroy(); return false; }

      // Hit detection (same lane + close enough in X)
      const sameLane = o.lane === this._currentLane;
      const closeX = Math.abs(o.sprite.x - playerX) < hitRadius;
      if (sameLane && closeX) {
        o.sprite.destroy(); o.labelTxt?.destroy();
        this._onHit();
        return false;
      }
      return true;
    });
  }

  _onHit() {
    if (!this._running) return;
    window.MD.stats.bump('filesGepasseerd');
    window.MD.audio.play('wrong');
    // Push progress back ~1% — one hit shouldn't be fatal
    this._progress = Math.max(0, this._progress - 0.01);
    // Camera shake
    this.scene.cameras.main.shake(300, 0.012);
    // Tint player red briefly
    if (this._playerSprite.setTint) {
      this._playerSprite.setTint(0xff4444);
      this.scene.time.delayedCall(400, () => {
        if (this._playerSprite?.active) this._playerSprite.clearTint();
      });
    }
  }

  _checkCheckpoints() {
    const checkpoints = this.cfg.checkpoints ?? [];
    if (this._nextCheckpoint >= checkpoints.length) return;
    const cp = checkpoints[this._nextCheckpoint];
    if (this._progress >= cp.pct) {
      this._nextCheckpoint++;
      // Drop passenger at first checkpoint
      if (this._passengerSprite?.active) {
        const { HEIGHT } = window.MD;
        this.scene.tweens.add({
          targets: this._passengerSprite,
          y: HEIGHT + 100, alpha: 0, duration: 600,
          onComplete: () => this._passengerSprite?.destroy(),
        });
        this._passengerSprite = null;
      }
      if (cp.onReach) cp.onReach(this.scene);
      window.MD.audio.play('ding');
    }
  }

  _updateProgressBar() {
    const maxW = window.MD.WIDTH - 40;
    this._progressFill.width = maxW * this._progress;
  }

  _fmtTime(s) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return m > 0 ? `${m}:${String(sec).padStart(2, '0')}` : `${sec}s`;
  }

  _makeSprite(key, x, y, size, depth, opts = {}) {
    const scene = this.scene;
    if (key && scene.textures.exists(key)) {
      const src    = scene.textures.get(key).source[0];
      const aspect = src ? src.height / src.width : 1;
      return scene.add.image(x, y, key).setDisplaySize(size, size * aspect).setDepth(depth);
    }
    const colors = { sara: 0xff69b4, peter: 0x4488ff, madelief: 0xffaa22, toon: 0x44cc88, skoda: 0x6688cc };
    const col = opts.color ?? colors[key?.split('-')[0]] ?? 0x888888;
    const label = opts.label ?? (key?.[0] ?? '?').toUpperCase();
    const r = scene.add.rectangle(x, y, size * 1.2, size * 0.65, col).setDepth(depth);
    this._push(scene.add.text(x, y, label, {
      fontFamily: "'Press Start 2P'", fontSize: `${Math.max(10, size * 0.22)}px`, fill: '#fff',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(depth + 1));
    return r;
  }

  _win() {
    if (!this._running) return;
    this._running = false;
    window.MD.audio.play('ding');
    if (this.cfg.onWin) { this.cfg.onWin(this.scene); return; }
    const next = window.MD.nextStage(this.cfg.stageId);
    if (next) {
      this.scene.cameras.main.fadeOut(500, 0, 0, 0);
      this.scene.cameras.main.once('camerafadeoutcomplete', () => this.scene.scene.start(next));
    }
  }

  _lose() {
    if (!this._running) return;
    this._running = false;
    window.MD.audio.play('wrong');
    const { WIDTH, HEIGHT } = window.MD;
    const toast = this.scene.add.text(WIDTH / 2, HEIGHT / 2, this.cfg.loseText ?? 'Opnieuw!', {
      fontFamily: "'Press Start 2P'", fontSize: '18px', fill: '#ff4444',
      stroke: '#000', strokeThickness: 4, backgroundColor: '#000000cc',
      padding: { x: 20, y: 12 },
    }).setOrigin(0.5).setDepth(50);
    this.scene.time.delayedCall(1500, () => { toast.destroy(); this._build(); });
  }

  _push(...objs) { objs.forEach(o => this._objects.push(o)); }
}
