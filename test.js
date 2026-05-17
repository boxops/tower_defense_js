// ── Simple browser-runnable test suite ────────────────────────────────────────
import { Grid }        from './grid.js';
import { Path }        from './path.js';
import { Enemy, EnemyFactory } from './enemy.js';
import { WaveManager } from './wave.js';
import { TOWER_DEFS, PATH_WAYPOINTS, CELL_SIZE, WAVE_DEFINITIONS, ENEMY_DEFS } from './constants.js';
import { createTower } from './tower.js';

let passed = 0, failed = 0;
const results = [];

function assert(condition, label) {
  if (condition) {
    passed++;
    results.push({ ok: true, label });
  } else {
    failed++;
    results.push({ ok: false, label });
    console.error(`FAIL: ${label}`);
  }
}

function approx(a, b, eps = 0.5) { return Math.abs(a - b) <= eps; }

// Mock the minimum game API that enemies and waves need
function mockGame(pathInstance) {
  return {
    lives: 20, gold: 0, score: 0,
    enemies: [], particles: [], projectiles: [],
    path: pathInstance ?? new Path(),
    spawnParticles() {},
    ui: { showWaveBanner() {}, refresh() {} },
  };
}

// ── Grid tests ────────────────────────────────────────────────────────────────
{
  const grid = new Grid();

  // Path cells marked from waypoint 0→1: col 0–10, row 3 should be path (not buildable)
  assert(!grid.canBuild(0, 3),  'Grid: path entry cell is not buildable');
  assert(!grid.canBuild(5, 3),  'Grid: mid-path horizontal cell is not buildable');
  assert(!grid.canBuild(10, 3), 'Grid: path corner cell is not buildable');
  assert(!grid.canBuild(10, 7), 'Grid: path vertical cell is not buildable');
  assert(!grid.canBuild(3, 12), 'Grid: lower-path cell is not buildable');

  // Non-path cell
  assert(grid.canBuild(1, 1),   'Grid: open cell is buildable');
  assert(grid.canBuild(15, 1),  'Grid: another open cell is buildable');

  // Out of bounds
  assert(!grid.canBuild(-1, 0),  'Grid: col < 0 is not buildable');
  assert(!grid.canBuild(0, -1),  'Grid: row < 0 is not buildable');
  assert(!grid.canBuild(24, 0),  'Grid: col === COLS is not buildable');
  assert(!grid.canBuild(0, 16),  'Grid: row === ROWS is not buildable');

  // Place and remove tower
  assert(grid.canBuild(2, 2),  'Grid: cell (2,2) is buildable before place');
  grid.placeTower(2, 2);
  assert(!grid.canBuild(2, 2), 'Grid: cell (2,2) is not buildable after place');
  grid.removeTower(2, 2);
  assert(grid.canBuild(2, 2),  'Grid: cell (2,2) is buildable after remove');

  // cellCenter returns pixel center of a cell
  const center = grid.cellCenter(0, 0);
  assert(center.x === CELL_SIZE / 2, 'Grid: cellCenter x is half a cell');
  assert(center.y === CELL_SIZE / 2, 'Grid: cellCenter y is half a cell');
}

// ── Path tests ────────────────────────────────────────────────────────────────
{
  const path = new Path();

  // Entry point should be pixel center of first waypoint
  const first = PATH_WAYPOINTS[0];
  const entry = path.getPosition(0);
  assert(approx(entry.x, first.col * CELL_SIZE + CELL_SIZE / 2), 'Path: getPosition(0) x matches first waypoint');
  assert(approx(entry.y, first.row * CELL_SIZE + CELL_SIZE / 2), 'Path: getPosition(0) y matches first waypoint');

  // Exit point should be pixel center of last waypoint
  const last = PATH_WAYPOINTS[PATH_WAYPOINTS.length - 1];
  const exit = path.getPosition(1);
  assert(approx(exit.x, last.col * CELL_SIZE + CELL_SIZE / 2), 'Path: getPosition(1) x matches last waypoint');
  assert(approx(exit.y, last.row * CELL_SIZE + CELL_SIZE / 2), 'Path: getPosition(1) y matches last waypoint');

  // Midpoint should be somewhere on the path (not at ends)
  const mid = path.getPosition(0.5);
  assert(mid.x >= 0 && mid.x <= 24 * CELL_SIZE, 'Path: getPosition(0.5) x is within canvas');
  assert(mid.y >= 0 && mid.y <= 16 * CELL_SIZE, 'Path: getPosition(0.5) y is within canvas');

  // Total length should be positive
  assert(path.totalLength > 0, 'Path: totalLength is positive');

  // Clamping: progress > 1 returns exit, < 0 returns entry
  const overshot = path.getPosition(2.0);
  assert(approx(overshot.x, exit.x) && approx(overshot.y, exit.y), 'Path: progress > 1 clamps to exit');
  const undershot = path.getPosition(-1.0);
  assert(approx(undershot.x, entry.x) && approx(undershot.y, entry.y), 'Path: progress < 0 clamps to entry');

  // Angle at start should roughly be 0 (moving right on first horizontal segment)
  const angle = path.getAngle(0);
  assert(approx(angle, 0, 0.1), 'Path: getAngle(0) ≈ 0 (moving right)');
}

// ── Enemy tests ───────────────────────────────────────────────────────────────
{
  const path = new Path();
  const game = mockGame(path);

  // Baseline GRUNT
  const grunt = new Enemy('GRUNT', path);
  assert(grunt.hp === ENEMY_DEFS.GRUNT.hp,    'Enemy: GRUNT spawns with correct HP');
  assert(grunt.dead === false,                  'Enemy: GRUNT starts alive');
  assert(grunt.pathProgress === 0,              'Enemy: GRUNT starts at path start');

  // takeDamage reduces HP
  grunt.takeDamage(10, 'PHYSICAL', game);
  assert(grunt.hp === ENEMY_DEFS.GRUNT.hp - 10, 'Enemy: takeDamage reduces HP correctly');
  assert(grunt.dead === false,                   'Enemy: still alive after partial damage');

  // Kill gives gold
  const beforeGold = game.gold;
  grunt.takeDamage(9999, 'PHYSICAL', game);
  assert(grunt.dead === true, 'Enemy: dead after lethal damage');
  assert(game.gold === beforeGold + grunt.reward, 'Enemy: kill awards correct gold');
  assert(grunt.hp >= 0, 'Enemy: HP does not go below 0');

  // ARMORED: flat armor reduction + energy vulnerability
  const armored = new Enemy('ARMORED', path);
  const beforeHP = armored.hp;
  armored.takeDamage(20, 'PHYSICAL', mockGame(path));  // armor=12, effective=8
  assert(approx(armored.hp, beforeHP - 8, 1), 'Enemy: ARMORED armor reduces physical damage');

  const armored2 = new Enemy('ARMORED', path);
  const beforeHP2 = armored2.hp;
  const energyVul = ENEMY_DEFS.ARMORED.energyVulnerability;
  armored2.takeDamage(20, 'ENERGY', mockGame(path));   // energy bypasses armor, ×1.6 vuln
  assert(approx(armored2.hp, beforeHP2 - 20 * energyVul, 1), 'Enemy: ARMORED energy vulnerability applied');

  // Slow status
  const e2 = new Enemy('GRUNT', path);
  assert(e2._getSlowFactor() === 1, 'Enemy: no slow — factor is 1');
  e2.applyStatus('slow', { factor: 0.5, timer: 2 });
  assert(e2._getSlowFactor() === 0.5, 'Enemy: slow applied — factor is 0.5');

  // Stun status
  const e3 = new Enemy('GRUNT', path);
  e3.applyStatus('stun', { timer: 1 });
  const progressBefore = e3.pathProgress;
  e3.update(0.5, mockGame(path));
  assert(e3.pathProgress === progressBefore, 'Enemy: stunned enemy does not move');

  // Burn status applies DoT
  const e4 = new Enemy('GRUNT', path);
  const hpBefore = e4.hp;
  e4.applyStatus('burn', { dps: 10, timer: 2 });
  e4.update(1.0, mockGame(path)); // 1 second of burn = -10 HP
  assert(e4.hp < hpBefore, 'Enemy: burn DoT reduces HP over time');

  // Enemy advances along path over time
  const e5 = new Enemy('GRUNT', path);
  e5.update(1.0, mockGame(path));
  assert(e5.pathProgress > 0, 'Enemy: GRUNT advances along path after update');

  // Enemy marks reached when pathProgress >= 1 and deducts lives
  const g2 = mockGame(path);
  const e6 = new Enemy('GRUNT', path);
  e6.pathProgress = 0.9999;
  e6.update(1.0, g2);
  assert(e6.dead, 'Enemy: enemy reaching end is marked dead');
  assert(e6.reached, 'Enemy: enemy reaching end is marked reached');
  assert(g2.lives < 20, 'Enemy: reaching end deducts a life');
}

// ── EnemyFactory tests ────────────────────────────────────────────────────────
{
  const path = new Path();
  for (const type of ['GRUNT', 'SPEEDER', 'ARMORED', 'HEALER', 'BEHEMOTH']) {
    const e = EnemyFactory.create(type, path);
    assert(e && !e.dead, `EnemyFactory: creates ${type} alive`);
    assert(e.hp === ENEMY_DEFS[type].hp, `EnemyFactory: ${type} has correct HP`);
  }
}

// ── BEHEMOTH split on death ───────────────────────────────────────────────────
{
  const path = new Path();
  const game = mockGame(path);
  game.enemies = [];
  const behemoth = EnemyFactory.create('BEHEMOTH', path);
  // BEHEMOTH has armor=20, so must deal maxHp + armor + 1 to guarantee kill
  behemoth.takeDamage(behemoth.maxHp + behemoth.armor + 1, 'PHYSICAL', game);
  assert(behemoth.dead, 'Behemoth: dies from lethal damage');
  assert(game.enemies.length === 3, `Behemoth: splits into 3 GRUNTs on death (got ${game.enemies.length})`);
  assert(game.enemies.every(e => e.type === 'GRUNT'), 'Behemoth: split enemies are GRUNTs');
}

// ── WaveManager tests ─────────────────────────────────────────────────────────
{
  const path = new Path();
  const game = mockGame(path);
  const wm = new WaveManager();

  assert(wm.waveNumber === 0, 'WaveManager: starts at wave 0');
  assert(!wm.active, 'WaveManager: starts inactive');

  // Start wave 1
  wm.startNextWave(game);
  assert(wm.waveNumber === 1, 'WaveManager: waveNumber becomes 1 after start');
  assert(wm.active, 'WaveManager: active after startNextWave');
  assert(wm.spawnQueue.length === WAVE_DEFINITIONS[0].groups[0].count, 'WaveManager: wave 1 spawn queue length matches definition');

  // Spawn queue is sorted by spawnAt
  for (let i = 1; i < wm.spawnQueue.length; i++) {
    assert(wm.spawnQueue[i].spawnAt >= wm.spawnQueue[i-1].spawnAt, `WaveManager: spawn queue sorted at index ${i}`);
  }

  // Procedural wave beyond definitions
  const wm2 = new WaveManager();
  const lastDef = WAVE_DEFINITIONS[WAVE_DEFINITIONS.length - 1];
  const def11 = wm2._getDefinition(WAVE_DEFINITIONS.length + 1);
  assert(def11.groups[0].count > lastDef.groups[0].count, 'WaveManager: procedural wave has more enemies than last defined');

  // Boss wave at wave 5
  const def5 = wm2._getDefinition(5);
  assert(def5.boss === true, 'WaveManager: wave 5 is a boss wave');

  // sendEarly sets timer to 0
  const wm3 = new WaveManager();
  wm3.betweenWaveTimer = 5;
  wm3.sendEarly(mockGame(path));
  assert(wm3.betweenWaveTimer === 0, 'WaveManager: sendEarly sets timer to 0');
}

// ── Tower tests ───────────────────────────────────────────────────────────────
{
  const grid = new Grid();

  for (const [type, def] of Object.entries(TOWER_DEFS)) {
    const t = createTower(type, 1, 1, grid);
    assert(t.level === 1, `Tower ${type}: starts at level 1`);
    assert(t.damage === def.levels[1].damage, `Tower ${type}: damage matches level 1`);
    assert(t.range  === def.levels[1].range,  `Tower ${type}: range matches level 1`);

    // Upgrade to level 2
    assert(t.upgrade(), `Tower ${type}: can upgrade to level 2`);
    assert(t.level === 2, `Tower ${type}: level is 2 after upgrade`);
    assert(t.damage === def.levels[2].damage, `Tower ${type}: damage matches level 2`);

    // Upgrade to level 3
    assert(t.upgrade(), `Tower ${type}: can upgrade to level 3`);
    assert(t.level === 3, `Tower ${type}: level is 3 after upgrade`);

    // Cannot upgrade beyond 3
    assert(!t.upgrade(), `Tower ${type}: cannot upgrade beyond level 3`);
    assert(t.level === 3, `Tower ${type}: level stays at 3`);
  }

  // Sell value: 60% of total spent
  const t = createTower('LASER', 2, 2, grid);
  const def = TOWER_DEFS.LASER;
  const expectedSell = Math.floor(def.baseCost * 0.6);
  assert(t.sellValue() === expectedSell, `Tower LASER: sell value at level 1 is ${expectedSell}`);

  t.upgrade(); // to level 2
  const expectedSell2 = Math.floor((def.baseCost + def.levels[2].cost) * 0.6);
  assert(t.sellValue() === expectedSell2, `Tower LASER: sell value at level 2 is ${expectedSell2}`);
}

// ── Report ─────────────────────────────────────────────────────────────────────
export function renderResults() {
  const container = document.getElementById('results');
  const summary   = document.getElementById('summary');

  results.forEach(r => {
    const div = document.createElement('div');
    div.className = r.ok ? 'pass' : 'fail';
    div.textContent = (r.ok ? '✓ ' : '✗ ') + r.label;
    container.appendChild(div);
  });

  summary.textContent = `${passed} passed, ${failed} failed`;
  summary.className   = failed === 0 ? 'pass-summary' : 'fail-summary';
}
