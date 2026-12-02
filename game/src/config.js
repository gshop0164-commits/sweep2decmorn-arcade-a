// Star Salvage — tuning, palette and the seeded random helper.
// One job: every number the game balances on, in one place.
const CFG = {
  width: 960,
  height: 640,
  playerSpeed: 360,
  playerRadius: 15,
  bulletSpeed: 620,
  bulletRadius: 4,
  fireCooldown: 0.16,
  startLives: 3,
  invincibleTime: 2.0,
  asteroidBaseSpeed: 72,
  asteroidSpeedPerWave: 11,
  asteroidRadiusMin: 16,
  asteroidRadiusMax: 42,
  spawnIntervalBase: 1.05,
  spawnIntervalMin: 0.34,
  crystalChance: 0.55,
  crystalScore: 50,
  asteroidScore: 100,
  nearMissScore: 25,
  nearMissDistance: 64,
  waveClearBonus: 250,
  waveAsteroidQuota: 14,
};

const PALETTE = {
  bgTop: '#070b24',
  bgBottom: '#05060f',
  star: '#cfe8ff',
  ship: '#2de2ff',
  shipCore: '#eafcff',
  bullet: '#ffe066',
  asteroid: '#8a6f4d',
  asteroidDark: '#5d4a33',
  crystal: '#ff5da2',
  crystalCore: '#ffd6ea',
  danger: '#ff4d5e',
  gold: '#ffd23f',
  hud: '#eafcff',
  hudDim: '#8fa3c8',
  panel: 'rgba(5, 8, 24, 0.82)',
};

// Deterministic random for screenshot scenes; gameplay uses Math.random.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? value : value;
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
}
