import { GAME_WIDTH, GAME_HEIGHT, TOWER_DEFS, CELL_SIZE, DIFFICULTY_DEFS } from './constants.js';
import { Grid }        from './grid.js';
import { Path }        from './path.js';
import { WaveManager } from './wave.js';
import { Renderer }    from './renderer.js';
import { UI }          from './ui.js';
import { createTower } from './tower.js';
import { Particle }    from './particles.js';

const STATE = { MENU: 0, PLAYING: 1, PAUSED: 2, GAME_OVER: 3 };

export class Game {
  constructor(bgCanvas, fgCanvas) {
    this.bgCtx = bgCanvas.getContext('2d');
    this.fgCtx = fgCanvas.getContext('2d');

    this.state = STATE.MENU;

    // Difficulty — default to Normal, player picks before starting
    this.difficultyKey = 'NORMAL';
    this.difficultyDef = DIFFICULTY_DEFS.NORMAL;
    this.scoreMult     = DIFFICULTY_DEFS.NORMAL.scoreMult;

    this.grid        = new Grid();
    this.path        = new Path();
    this.waveManager = new WaveManager(this.difficultyDef);
    this.renderer    = new Renderer(this.bgCtx, this.fgCtx);
    this.ui          = new UI(this);

    this.towers      = [];
    this.enemies     = [];
    this.projectiles = [];
    this.particles   = [];

    this.gold      = this.difficultyDef.startingGold;
    this.lives     = this.difficultyDef.startingLives;
    this.score     = 0;
    this.highScore = this._loadHighScore();

    this.selectedTowerType = null;
    this.selectedTower     = null;
    this.hoverCell         = null;

    this._lastTimestamp = 0;
    this._accumulator   = 0;
    this.FIXED_STEP     = 1000 / 60;

    this._bindInput(fgCanvas);
    this.renderer.drawBackground(this.grid, this.path);
    this.ui.showMenu();
    requestAnimationFrame(ts => this._loop(ts));
  }

  // ── Difficulty API ────────────────────────────────────────────────────────
  selectDifficulty(key) {
    if (!DIFFICULTY_DEFS[key]) return;
    this.difficultyKey = key;
    this.difficultyDef = DIFFICULTY_DEFS[key];
    this.ui.showMenu();  // re-render menu with updated selection
  }

  // ── Public API (called by UI buttons) ─────────────────────────────────────
  start() {
    const def = this.difficultyDef;
    this.gold      = def.startingGold;
    this.lives     = def.startingLives;
    this.score     = 0;
    this.scoreMult = def.scoreMult;
    this.highScore = this._loadHighScore();

    this.towers      = [];
    this.enemies     = [];
    this.projectiles = [];
    this.particles   = [];
    this.waveManager = new WaveManager(def);
    this.grid        = new Grid();
    this.renderer.drawBackground(this.grid, this.path);

    this.selectedTower     = null;
    this.selectedTowerType = null;

    this.ui.hideOverlay();
    this.state = STATE.PLAYING;
    this.ui.refresh();
  }

  restart() {
    this.ui.hideOverlay();
    this.ui.showMenu();   // back to menu so player can re-pick difficulty
    this.state = STATE.MENU;
  }

  selectTowerType(type) {
    this.selectedTowerType = type;
    this.selectedTower     = null;
    this.ui.refresh();
  }

  deselectTower() {
    this.selectedTower     = null;
    this.selectedTowerType = null;
    this.ui.refresh();
  }

  placeTower(col, row) {
    if (!this.selectedTowerType) return;
    if (!this.grid.canBuild(col, row)) return;
    const cost = TOWER_DEFS[this.selectedTowerType].baseCost;
    if (this.gold < cost) return;

    this.gold -= cost;
    const tower = createTower(this.selectedTowerType, col, row, this.grid);
    this.towers.push(tower);
    this.grid.placeTower(col, row);
    this.ui.refresh();
  }

  upgradeTower() {
    const t = this.selectedTower;
    if (!t || t.level >= 3) return;
    const cost = TOWER_DEFS[t.type].levels[t.level + 1].cost;
    if (this.gold < cost) return;
    this.gold -= cost;
    t.upgrade();
    this.ui.refresh();
  }

  sellTower() {
    const t = this.selectedTower;
    if (!t) return;
    this.gold += t.sellValue();
    this.grid.removeTower(t.col, t.row);
    this.towers        = this.towers.filter(x => x !== t);
    this.selectedTower = null;
    this.ui.refresh();
  }

  sendEarlyWave() {
    this.waveManager.sendEarly(this);
  }

  spawnParticles(x, y, color, count, speed, lifetime) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, color, speed, 3, lifetime));
    }
  }

  // ── Loop ───────────────────────────────────────────────────────────────────
  _loop(timestamp) {
    const raw = timestamp - this._lastTimestamp;
    this._lastTimestamp = timestamp;
    const dt = Math.min(raw, 100);

    if (this.state === STATE.PLAYING) {
      this._accumulator += dt;
      while (this._accumulator >= this.FIXED_STEP) {
        this._update(this.FIXED_STEP / 1000);
        this._accumulator -= this.FIXED_STEP;
      }
    }

    this.renderer.render(this);
    this.ui.updateHUD();
    this.ui.updateBanner(dt / 1000);

    requestAnimationFrame(ts => this._loop(ts));
  }

  _update(dt) {
    this.waveManager.update(dt, this);

    for (const e of this.enemies)     e.update(dt, this);
    for (const t of this.towers)      t.update(dt, this);
    for (const p of this.projectiles) p.update(dt, this);
    for (const p of this.particles)   p.update(dt);

    this._sweepDead();
    this._checkGameOver();
  }

  _sweepDead() {
    this.enemies     = this.enemies    .filter(e => !e.dead);
    this.projectiles = this.projectiles.filter(p => !p.dead);
    this.particles   = this.particles  .filter(p => !p.dead);
  }

  _checkGameOver() {
    if (this.lives <= 0) {
      this.state = STATE.GAME_OVER;
      this._saveHighScore();
      this.ui.showGameOver(false);
    }
  }

  // ── High score (per-difficulty) ────────────────────────────────────────────
  _hiScoreKey()   { return `scifi_td_hi_${this.difficultyKey}`; }
  _loadHighScore() { return parseInt(localStorage.getItem(this._hiScoreKey()) ?? '0', 10); }

  _saveHighScore() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem(this._hiScoreKey(), String(this.highScore));
    }
  }

  // ── Input ──────────────────────────────────────────────────────────────────
  _bindInput(canvas) {
    canvas.addEventListener('mousemove', e => {
      if (this.state !== STATE.PLAYING) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      this.hoverCell = {
        col: Math.floor(mx / CELL_SIZE),
        row: Math.floor(my / CELL_SIZE),
      };
    });

    canvas.addEventListener('mouseleave', () => { this.hoverCell = null; });

    canvas.addEventListener('click', e => {
      if (this.state !== STATE.PLAYING) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const col = Math.floor(mx / CELL_SIZE);
      const row = Math.floor(my / CELL_SIZE);

      if (this.selectedTowerType) {
        this.placeTower(col, row);
        return;
      }

      const clicked = this.towers.find(t =>
        Math.hypot(t.x - mx, t.y - my) < CELL_SIZE * 0.6
      );
      if (clicked) {
        this.selectedTower = clicked;
        this.ui.refresh();
      } else {
        this.selectedTower = null;
        this.ui.refresh();
      }
    });

    document.addEventListener('keydown', e => {
      if (this.state !== STATE.PLAYING) return;
      const types = ['LASER', 'PLASMA', 'MISSILE', 'CRYO', 'TESLA'];
      if (e.key >= '1' && e.key <= '5') {
        this.selectTowerType(types[parseInt(e.key) - 1]);
      } else if (e.key === 'Escape') {
        this.deselectTower();
      } else if (e.key === ' ') {
        e.preventDefault();
        this.sendEarlyWave();
      }
    });
  }
}
