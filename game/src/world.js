// Star Salvage — world state and rules. One job: spawn, move, collide and
// score everything; it never draws a pixel.
const World = {
  screen: 'title', // 'title' | 'play' | 'paused' | 'over'
  score: 0,
  lives: CFG.startLives,
  wave: 1,
  combo: 1,
  comboTimer: 0,
  killsThisWave: 0,
  time: 0,
  shake: 0,
  flash: 0,
  player: { x: CFG.width / 2, y: CFG.height - 90, vx: 0, vy: 0, cooldown: 0, invincible: 0 },
  bullets: [],
  asteroids: [],
  crystals: [],
  particles: [],
  floats: [], // floating score popups
  stars: [],
  spawnTimer: 0,
  nearMissed: new Set(),

  reset() {
    this.score = 0;
    this.lives = CFG.startLives;
    this.wave = 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.killsThisWave = 0;
    this.time = 0;
    this.shake = 0;
    this.flash = 0;
    this.player = { x: CFG.width / 2, y: CFG.height - 90, vx: 0, vy: 0, cooldown: 0, invincible: 0 };
    this.bullets = [];
    this.asteroids = [];
    this.crystals = [];
    this.particles = [];
    this.floats = [];
    this.spawnTimer = 0.6;
    this.nearMissed = new Set();
    this.buildStars();
  },

  buildStars() {
    this.stars = [];
    const rnd = mulberry32(1337);
    for (let i = 0; i < 130; i++) {
      this.stars.push({ x: rnd() * CFG.width, y: rnd() * CFG.height, r: 0.6 + rnd() * 1.6, s: 12 + rnd() * 40, tw: rnd() * 6.28 });
    }
  },

  startGame() {
    this.reset();
    this.screen = 'play';
  },

  asteroidSpeed() {
    return CFG.asteroidBaseSpeed + (this.wave - 1) * CFG.asteroidSpeedPerWave;
  },

  spawnInterval() {
    return Math.max(CFG.spawnIntervalMin, CFG.spawnIntervalBase - (this.wave - 1) * 0.09);
  },

  spawnAsteroid(rnd) {
    const r = rnd || Math.random;
    const radius = CFG.asteroidRadiusMin + r() * (CFG.asteroidRadiusMax - CFG.asteroidRadiusMin);
    const speed = this.asteroidSpeed() * (0.7 + r() * 0.7);
    this.asteroids.push({
      id: this.time + '_' + this.asteroids.length + '_' + r(),
      x: 30 + r() * (CFG.width - 60),
      y: -radius - 10,
      vx: (r() - 0.5) * 60,
      vy: speed,
      radius,
      rot: r() * 6.28,
      rotSpeed: (r() - 0.5) * 2.4,
      hp: radius > 30 ? 2 : 1,
      verts: this.makeRockShape(r, radius),
      scored: false,
    });
  },

  makeRockShape(rnd, radius) {
    const pts = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = radius * (0.72 + rnd() * 0.45);
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    return pts;
  },

  spawnCrystal(x, y, rnd) {
    this.crystals.push({ x, y, vy: 90 + (rnd ? rnd() : Math.random()) * 40, r: 9, spin: 0, value: CFG.crystalScore });
  },

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, color, r: 1.5 + Math.random() * 2.5 });
    }
  },

  addFloat(x, y, text, color) {
    this.floats.push({ x, y, text, color: color || PALETTE.gold, life: 1.0 });
  },

  fireBullet() {
    const p = this.player;
    this.bullets.push({ x: p.x - 8, y: p.y - 14, vx: 0, vy: -CFG.bulletSpeed });
    this.bullets.push({ x: p.x + 8, y: p.y - 14, vx: 0, vy: -CFG.bulletSpeed });
    AudioFX.shoot();
  },

  damagePlayer() {
    if (this.player.invincible > 0 || this.screen !== 'play') return;
    this.lives -= 1;
    this.shake = 14;
    this.flash = 0.35;
    this.combo = 1;
    this.burst(this.player.x, this.player.y, PALETTE.danger, 26, 260);
    AudioFX.hurt();
    if (this.lives <= 0) {
      this.screen = 'over';
      AudioFX.gameOver();
      this.burst(this.player.x, this.player.y, PALETTE.ship, 40, 320);
    } else {
      this.player.invincible = CFG.invincibleTime;
    }
  },

  nextWave() {
    this.wave += 1;
    this.killsThisWave = 0;
    this.score += CFG.waveClearBonus;
    this.addFloat(CFG.width / 2, CFG.height / 2 - 40, 'WAVE ' + this.wave + '  +' + CFG.waveClearBonus, PALETTE.gold);
    AudioFX.waveClear();
  },

  update(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.6);
    for (const s of this.stars) { s.y += s.s * dt; if (s.y > CFG.height + 2) { s.y = -2; s.x = Math.random() * CFG.width; } }

    if (this.screen !== 'play') {
      this.updateParticles(dt);
      return;
    }

    const p = this.player;
    if (p.invincible > 0) p.invincible -= dt;
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.combo = 1; }

    // Movement: keyboard, or mouse steers the ship toward the pointer.
    let mx = 0, my = 0;
    if (Input.left()) mx -= 1;
    if (Input.right()) mx += 1;
    if (Input.up()) my -= 1;
    if (Input.down()) my += 1;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      p.x = clamp(p.x + (mx / len) * CFG.playerSpeed * dt, 20, CFG.width - 20);
      p.y = clamp(p.y + (my / len) * CFG.playerSpeed * dt, CFG.height * 0.45, CFG.height - 24);
      Input.mouseMoved = false;
    } else if (Input.mouseMoved) {
      p.x = clamp(Input.mouseX, 20, CFG.width - 20);
      p.y = clamp(Input.mouseY, CFG.height * 0.45, CFG.height - 24);
    }

    p.cooldown -= dt;
    if (Input.firing() && p.cooldown <= 0) {
      p.cooldown = CFG.fireCooldown;
      this.fireBullet();
    }

    // Spawning.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.spawnInterval();
      this.spawnAsteroid();
    }

    // Bullets.
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.y += b.vy * dt;
      if (b.y < -12) this.bullets.splice(i, 1);
    }

    // Asteroids.
    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const a = this.asteroids[i];
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.rotSpeed * dt;
      if (a.x < -50) a.x = CFG.width + 40;
      if (a.x > CFG.width + 50) a.x = -40;
      if (a.y - a.radius > CFG.height + 20) {
        // Slipped past: near-miss bonus if it flew close to the ship.
        if (!a.scored && Math.abs(a.x - p.x) < CFG.nearMissDistance + a.radius && a.y > p.y - 140) {
          this.score += CFG.nearMissScore * this.combo;
          this.addFloat(p.x, p.y - 34, 'NEAR MISS +' + CFG.nearMissScore * this.combo, PALETTE.ship);
          AudioFX.nearMiss();
        }
        this.asteroids.splice(i, 1);
        continue;
      }
      // Bullet hits.
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (dist2(b.x, b.y, a.x, a.y) < (a.radius + CFG.bulletRadius) * (a.radius + CFG.bulletRadius)) {
          this.bullets.splice(j, 1);
          a.hp -= 1;
          this.burst(b.x, b.y, PALETTE.bullet, 5, 140);
          if (a.hp <= 0) {
            const gain = CFG.asteroidScore * this.combo;
            this.score += gain;
            this.addFloat(a.x, a.y, '+' + gain, PALETTE.gold);
            this.combo = Math.min(8, this.combo + 1);
            this.comboTimer = 3.0;
            this.killsThisWave += 1;
            this.burst(a.x, a.y, PALETTE.asteroid, 18, 220);
            if (Math.random() < CFG.crystalChance) this.spawnCrystal(a.x, a.y);
            AudioFX.explosion();
            this.asteroids.splice(i, 1);
            if (this.killsThisWave >= CFG.waveAsteroidQuota) this.nextWave();
          }
          break;
        }
      }
      if (i >= this.asteroids.length) continue;
      // Ship collision.
      if (p.invincible <= 0 && dist2(a.x, a.y, p.x, p.y) < (a.radius + CFG.playerRadius - 4) * (a.radius + CFG.playerRadius - 4)) {
        this.asteroids.splice(i, 1);
        this.burst(a.x, a.y, PALETTE.asteroid, 14, 200);
        this.damagePlayer();
      }
    }

    // Crystals.
    for (let i = this.crystals.length - 1; i >= 0; i--) {
      const c = this.crystals[i];
      c.y += c.vy * dt;
      c.spin += dt * 5;
      if (c.y > CFG.height + 16) { this.crystals.splice(i, 1); continue; }
      if (dist2(c.x, c.y, p.x, p.y) < (c.r + CFG.playerRadius + 6) * (c.r + CFG.playerRadius + 6)) {
        const gain = c.value * this.combo;
        this.score += gain;
        this.addFloat(c.x, c.y - 12, '+' + gain + ' SALVAGE', PALETTE.crystal);
        AudioFX.pickup();
        this.crystals.splice(i, 1);
      }
    }

    this.updateParticles(dt);
  },

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
  },

  // Deterministic staged scene for screenshots: ?shot=play|title|over&wave=&score=
  setupShot(kind, wave, score) {
    this.buildStars();
    this.screen = kind === 'over' ? 'over' : kind === 'title' ? 'title' : 'play';
    this.score = score || 0;
    this.wave = wave || 3;
    this.lives = kind === 'over' ? 0 : 2;
    this.combo = 3;
    this.comboTimer = 2;
    this.bullets = [];
    this.asteroids = [];
    this.crystals = [];
    this.particles = [];
    this.floats = [];
    if (kind === 'play') {
      const rnd = mulberry32(4242 + this.wave * 7);
      const spots = [
        [150, 120, 34], [330, 80, 22], [520, 150, 40], [700, 95, 26],
        [830, 180, 30], [240, 230, 20], [620, 250, 36], [430, 190, 18],
      ];
      for (const [x, y, r] of spots) {
        this.asteroids.push({ id: 's' + x, x, y, vx: 12, vy: 40, radius: r, rot: rnd() * 6, rotSpeed: 0.6, hp: 1, verts: this.makeRockShape(rnd, r), scored: false });
      }
      this.bullets.push({ x: 470, y: 380, vx: 0, vy: -CFG.bulletSpeed });
      this.bullets.push({ x: 486, y: 420, vx: 0, vy: -CFG.bulletSpeed });
      this.bullets.push({ x: 462, y: 300, vx: 0, vy: -CFG.bulletSpeed });
      this.crystals.push({ x: 300, y: 320, vy: 0, r: 9, spin: 0.8, value: CFG.crystalScore });
      this.crystals.push({ x: 660, y: 280, vy: 0, r: 9, spin: 2.1, value: CFG.crystalScore });
      this.floats.push({ x: 520, y: 130, text: '+300', color: PALETTE.gold, life: 1 });
      this.player.x = 478;
      this.player.y = CFG.height - 90;
    }
    if (kind === 'over') {
      this.player.x = CFG.width / 2;
      this.player.y = CFG.height - 90;
    }
  },
};
