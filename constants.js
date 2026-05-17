// ─── Grid & Canvas ────────────────────────────────────────────────────────────
export const CELL_SIZE   = 48;
export const COLS        = 24;
export const ROWS        = 16;
export const GAME_WIDTH  = COLS * CELL_SIZE;  // 1152
export const GAME_HEIGHT = ROWS * CELL_SIZE;  // 768
export const SIDEBAR_W   = 220;

// ─── Colors ───────────────────────────────────────────────────────────────────
export const COLORS = {
  BG:         '#0c0c22',
  GRID:       '#141436',
  GRID_LINE:  '#2a2a5a',
  PATH:       '#181840',
  PATH_MID:   '#0a0a28',
  PATH_EDGE:  '#5577ff',
  PATH_GLOW:  '#3355ff',
  TEXT:       '#c8d8ff',
  GOLD:       '#ffd700',
  HP_HIGH:    '#00ff88',
  HP_MID:     '#ffcc00',
  HP_LOW:     '#ff4444',
};

// ─── Path Waypoints (grid col/row) ────────────────────────────────────────────
export const PATH_WAYPOINTS = [
  { col: 0,  row: 3  },
  { col: 10, row: 3  },
  { col: 10, row: 12 },
  { col: 3,  row: 12 },
  { col: 3,  row: 8  },
  { col: 20, row: 8  },
  { col: 20, row: 3  },
  { col: 23, row: 3  },
];

// ─── Tower Definitions ────────────────────────────────────────────────────────
export const TOWER_DEFS = {
  LASER: {
    name: 'Pulse Laser',
    color: '#00e5ff',
    glowColor: '#00e5ff',
    baseCost: 100,
    projectileType: 'LASER_BEAM',
    damageType: 'ENERGY',
    levels: {
      1: { damage: 15,  range: 160, fireRate: 3.0, cost: 0   },
      2: { damage: 25,  range: 180, fireRate: 3.8, cost: 75  },
      3: { damage: 42,  range: 200, fireRate: 5.0, cost: 150 },
    },
  },
  PLASMA: {
    name: 'Plasma Cannon',
    color: '#ff6600',
    glowColor: '#ff4400',
    baseCost: 125,
    projectileType: 'PLASMA_ORB',
    damageType: 'EXPLOSIVE',
    splashRadius: 48,
    levels: {
      1: { damage: 60,  range: 180, fireRate: 0.7, cost: 0   },
      2: { damage: 95,  range: 200, fireRate: 0.9, cost: 90  },
      3: { damage: 150, range: 220, fireRate: 1.2, cost: 175 },
    },
  },
  MISSILE: {
    name: 'Missile Battery',
    color: '#ff2266',
    glowColor: '#ff0044',
    baseCost: 110,
    projectileType: 'MISSILE',
    damageType: 'EXPLOSIVE',
    burnDps: 5,
    burnDuration: 3,
    levels: {
      1: { damage: 40,  range: 200, fireRate: 1.2, cost: 0   },
      2: { damage: 65,  range: 220, fireRate: 1.5, cost: 80  },
      3: { damage: 100, range: 240, fireRate: 2.0, cost: 160 },
    },
  },
  CRYO: {
    name: 'Cryo Emitter',
    color: '#44aaff',
    glowColor: '#2288ff',
    baseCost: 90,
    projectileType: 'CRYO_SHARD',
    damageType: 'CRYO',
    slowFactor: 0.45,
    slowDuration: 2.5,
    levels: {
      1: { damage: 8,   range: 155, fireRate: 2.5, cost: 0   },
      2: { damage: 14,  range: 175, fireRate: 3.0, cost: 65  },
      3: { damage: 22,  range: 195, fireRate: 3.8, cost: 130 },
    },
  },
  TESLA: {
    name: 'Tesla Arc',
    color: '#cc44ff',
    glowColor: '#aa00ff',
    baseCost: 140,
    projectileType: 'TESLA_ARC',
    damageType: 'ENERGY',
    chainRadius: 90,
    chainCount: 3,
    stunDuration: 0.35,
    levels: {
      1: { damage: 30,  range: 145, fireRate: 1.5, cost: 0   },
      2: { damage: 50,  range: 165, fireRate: 2.0, cost: 100 },
      3: { damage: 80,  range: 185, fireRate: 2.8, cost: 200 },
    },
  },
  RAILGUN: {
    name: 'Railgun',
    color: '#ff8800',
    glowColor: '#ff6600',
    baseCost: 200,
    projectileType: 'RAILGUN_BEAM',
    damageType: 'ENERGY',
    piercing: true,
    levels: {
      1: { damage: 120, range: 240, fireRate: 0.45, cost: 0   },
      2: { damage: 190, range: 260, fireRate: 0.60, cost: 160 },
      3: { damage: 280, range: 280, fireRate: 0.80, cost: 280 },
    },
  },
  FLAMETHROWER: {
    name: 'Flamethrower',
    color: '#ff4400',
    glowColor: '#ff2200',
    baseCost: 140,
    projectileType: 'FLAME',
    damageType: 'EXPLOSIVE',
    burnDps: 14,
    burnDuration: 2.0,
    levels: {
      1: { damage: 8,  range: 100, fireRate: 6,  cost: 0   },
      2: { damage: 14, range: 115, fireRate: 8,  cost: 110 },
      3: { damage: 22, range: 130, fireRate: 11, cost: 210 },
    },
  },
};

// ─── Enemy Definitions ────────────────────────────────────────────────────────
export const ENEMY_DEFS = {
  GRUNT: {
    name: 'Void Crawler',
    hp: 80,
    speed: 62,
    armor: 0,
    reward: 8,
    color: '#44ff88',
    glowColor: '#00cc66',
    size: 10,
    isBoss: false,
    lore: 'Expendable biomechanical infantry deployed in swarms.',
    special: 'None',
  },
  SPEEDER: {
    name: 'Phase Runner',
    hp: 45,
    speed: 155,
    armor: 0,
    reward: 12,
    color: '#ffee00',
    glowColor: '#ffaa00',
    size: 8,
    isBoss: false,
    slowImmunityInterval: 8,
    slowImmunityDuration: 1,
    lore: 'Frictionless hull optimized for rapid breach missions.',
    special: 'Periodically immune to slows',
  },
  ARMORED: {
    name: 'Iron Scarab',
    hp: 220,
    speed: 45,
    armor: 12,
    reward: 18,
    color: '#aabbcc',
    glowColor: '#667788',
    size: 13,
    isBoss: false,
    energyVulnerability: 1.6,
    lore: 'Iron-clad exoskeleton harvested from decommissioned warships.',
    special: 'Vulnerable to ENERGY damage',
  },
  HEALER: {
    name: 'Synapse Drone',
    hp: 65,
    speed: 70,
    armor: 0,
    reward: 15,
    color: '#ff44cc',
    glowColor: '#cc00aa',
    size: 9,
    isBoss: false,
    healRadius: 80,
    healAmount: 8,
    lore: 'Field medic drone broadcasting regenerative nanites.',
    special: 'Heals nearby allies',
  },
  BEHEMOTH: {
    name: 'Titan Construct',
    hp: 1800,
    speed: 30,
    armor: 20,
    reward: 80,
    color: '#ff6600',
    glowColor: '#ff3300',
    size: 22,
    isBoss: true,
    energyVulnerability: 0.8,
    lore: 'Ancient titan-class construct. Splits into Grunts on death.',
    special: 'Spawns 3 Grunts on death',
  },
};

// ─── Projectile Definitions ───────────────────────────────────────────────────
export const PROJECTILE_DEFS = {
  LASER_BEAM:   { color: '#00e5ff', glowColor: '#00e5ff', radius: 3,  speed: 0,   lifetime: 0.07 },
  PLASMA_ORB:   { color: '#ff6600', glowColor: '#ff4400', radius: 8,  speed: 200 },
  MISSILE:      { color: '#ff2266', glowColor: '#ff0044', radius: 5,  speed: 280 },
  CRYO_SHARD:   { color: '#88ccff', glowColor: '#2288ff', radius: 4,  speed: 380 },
  TESLA_ARC:    { color: '#cc44ff', glowColor: '#aa00ff', radius: 3,  speed: 0,   lifetime: 0.12 },
  RAILGUN_BEAM: { color: '#ff8800', glowColor: '#ff6600', radius: 4,  speed: 0,   lifetime: 0.12 },
  FLAME:        { color: '#ff4400', glowColor: '#ff2200', radius: 5,  speed: 320 },
};

// ─── Difficulty Definitions ───────────────────────────────────────────────────
export const DIFFICULTY_DEFS = {
  NORMAL: {
    key: 'NORMAL', name: 'Normal', color: '#4488ff',
    desc: 'Standard experience. Learn the ropes.',
    detail: '20 lives · $150 start · 1× score',
    enemyHpMult:    1.0,
    enemySpeedMult: 1.0,
    enemyArmorMult: 1.0,
    waveCountMult:  1.0,
    goldRewardMult: 1.0,
    scoreMult:      1.0,
    startingGold:   150,
    startingLives:  20,
    slowResistance: 0,
    regenRate:      0,
  },
  HARD: {
    key: 'HARD', name: 'Hard', color: '#ffaa00',
    desc: 'Tougher enemies, denser waves. Pays better.',
    detail: '15 lives · $130 start · 2× score',
    enemyHpMult:    1.6,
    enemySpeedMult: 1.25,
    enemyArmorMult: 1.5,
    waveCountMult:  1.3,
    goldRewardMult: 1.5,
    scoreMult:      2.0,
    startingGold:   130,
    startingLives:  15,
    slowResistance: 0,
    regenRate:      0,
  },
  NIGHTMARE: {
    key: 'NIGHTMARE', name: 'Nightmare', color: '#ff4444',
    desc: 'Relentless assault. Slows are half as effective.',
    detail: '10 lives · $100 start · 4× score',
    enemyHpMult:    2.5,
    enemySpeedMult: 1.5,
    enemyArmorMult: 2.0,
    waveCountMult:  1.6,
    goldRewardMult: 2.5,
    scoreMult:      4.0,
    startingGold:   100,
    startingLives:  10,
    slowResistance: 0.5,
    regenRate:      0,
  },
  NG_PLUS: {
    key: 'NG_PLUS', name: 'NG+', color: '#cc44ff',
    desc: 'Enemies resist slows and hit hard. Massive rewards.',
    detail: '7 lives · $75 start · 8× score',
    enemyHpMult:    4.0,
    enemySpeedMult: 2.0,
    enemyArmorMult: 3.0,
    waveCountMult:  2.0,
    goldRewardMult: 4.0,
    scoreMult:      8.0,
    startingGold:   75,
    startingLives:  7,
    slowResistance: 0.75,
    regenRate:      0,
  },
  NG_PLUS_PLUS: {
    key: 'NG_PLUS_PLUS', name: 'NG++', color: '#ff2200',
    desc: 'All enemies regenerate HP. Slows are useless. Good luck.',
    detail: '5 lives · $50 start · 12× score',
    enemyHpMult:    5.0,
    enemySpeedMult: 2.2,
    enemyArmorMult: 3.5,
    waveCountMult:  2.5,
    goldRewardMult: 5.0,
    scoreMult:      12.0,
    startingGold:   50,
    startingLives:  5,
    slowResistance: 1.0,
    regenRate:      8,
  },
};

// ─── Wave Definitions ─────────────────────────────────────────────────────────
export const WAVE_DEFINITIONS = [
  // Wave 1
  { groups: [{ type: 'GRUNT', count: 10, interval: 1.4 }] },
  // Wave 2
  { groups: [{ type: 'GRUNT', count: 8, interval: 1.2 }, { type: 'SPEEDER', count: 4, interval: 0.8 }] },
  // Wave 3
  { groups: [{ type: 'GRUNT', count: 10, interval: 1.0 }, { type: 'ARMORED', count: 3, interval: 2.0 }] },
  // Wave 4
  { groups: [{ type: 'SPEEDER', count: 8, interval: 0.6 }, { type: 'HEALER', count: 3, interval: 2.5 }] },
  // Wave 5 — BOSS
  { boss: true, groups: [{ type: 'GRUNT', count: 6, interval: 1.2 }, { type: 'BEHEMOTH', count: 1, interval: 0 }] },
  // Wave 6
  { groups: [{ type: 'ARMORED', count: 6, interval: 1.8 }, { type: 'SPEEDER', count: 6, interval: 0.7 }] },
  // Wave 7
  { groups: [{ type: 'HEALER', count: 4, interval: 2.0 }, { type: 'GRUNT', count: 12, interval: 0.9 }] },
  // Wave 8
  { groups: [{ type: 'ARMORED', count: 5, interval: 1.5 }, { type: 'HEALER', count: 4, interval: 2.0 }, { type: 'SPEEDER', count: 6, interval: 0.6 }] },
  // Wave 9
  { groups: [{ type: 'GRUNT', count: 15, interval: 0.8 }, { type: 'ARMORED', count: 4, interval: 1.6 }] },
  // Wave 10 — BOSS
  { boss: true, groups: [{ type: 'SPEEDER', count: 8, interval: 0.5 }, { type: 'BEHEMOTH', count: 2, interval: 5 }, { type: 'HEALER', count: 3, interval: 2.0 }] },
];

// ─── Deployable Definitions ───────────────────────────────────────────────────
export const DEPLOYABLE_DEFS = {
  MINE: {
    name: 'Prox. Mine',
    color: '#ffcc00',
    glowColor: '#ff9900',
    cost: 45,
    triggerRadius: 38,
    damage: 320,
    splashRadius: 80,
    singleUse: true,
    desc: 'Detonates when enemies come close.',
  },
  BARRIER: {
    name: 'Barrier Wall',
    color: '#4488ff',
    glowColor: '#2266ff',
    cost: 65,
    hp: 500,
    maxHp: 500,
    damageOnEntry: 80,
    singleUse: false,
    desc: 'Force-field wall. Damages enemies that pass through.',
  },
  GRENADE: {
    name: 'Grenade',
    color: '#88ff44',
    glowColor: '#55cc22',
    cost: 35,
    fuseTime: 3.0,
    damage: 220,
    splashRadius: 96,
    singleUse: true,
    desc: 'Explodes after 3 seconds.',
  },
};

// ─── Skin Definitions ─────────────────────────────────────────────────────────
export const SKIN_DEFS = {
  DEFAULT:  { name: 'Default',  rarity: 'COMMON',   color: null,      glow: null      },
  FROST:    { name: 'Frost',    rarity: 'UNCOMMON',  color: '#aaddff', glow: '#66aaff' },
  NEON:     { name: 'Neon',     rarity: 'UNCOMMON',  color: '#00ff88', glow: '#00cc66' },
  GOLD:     { name: 'Gilded',   rarity: 'RARE',      color: '#ffd700', glow: '#ffaa00' },
  GHOST:    { name: 'Ghost',    rarity: 'RARE',      color: '#ddeeff', glow: '#aabbdd' },
  VOID:     { name: 'Void',     rarity: 'EPIC',      color: '#cc00ff', glow: '#9900cc' },
  INFERNO:  { name: 'Inferno',  rarity: 'EPIC',      color: '#ff3300', glow: '#cc1100' },
};

export const RARITY_COLORS = {
  COMMON:   '#8899aa',
  UNCOMMON: '#44cc55',
  RARE:     '#4488ff',
  EPIC:     '#cc44ff',
};

export const CRATE_DEFS = {
  STANDARD: {
    name: 'Supply Crate',
    cost: 100,
    desc: '1 skin · Common–Rare pool',
    skinCount: 1,
    weights: [['FROST',30],['NEON',30],['GOLD',25],['GHOST',12],['VOID',2],['INFERNO',1]],
  },
  PREMIUM: {
    name: 'Elite Crate',
    cost: 250,
    desc: '2 skins · Uncommon–Epic pool',
    skinCount: 2,
    weights: [['FROST',20],['NEON',20],['GOLD',22],['GHOST',18],['VOID',12],['INFERNO',8]],
  },
};
