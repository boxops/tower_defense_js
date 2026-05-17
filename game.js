import { TOWER_DEFS, CELL_SIZE, DIFFICULTY_DEFS, DEPLOYABLE_DEFS, SKIN_DEFS, CRATE_DEFS } from './constants.js';
import { Grid }        from './grid.js';
import { Path }        from './path.js';
import { WaveManager } from './wave.js';
import { Renderer }    from './renderer.js';
import { UI }          from './ui.js';
import { createTower } from './tower.js';
import { Deployable }  from './deployable.js';
import { Particle }    from './particles.js';

const STATE = { MENU: 0, PLAYING: 1, PAUSED: 2, GAME_OVER: 3 };

export class Game {
  constructor(bgCanvas, fgCanvas) {
    this.bgCtx = bgCanvas.getContext('2d');
    this.fgCtx = fgCanvas.getContext('2d');

    this.state = STATE.MENU;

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
    this.deployables = [];

    this.gold      = this.difficultyDef.startingGold;
    this.lives     = this.difficultyDef.startingLives;
    this.score     = 0;
    this.highScore = this._loadHighScore();

    this.selectedTowerType      = null;
    this.selectedDeployableType = null;
    this.selectedTower          = null;
    this.selectedDeployable     = null;
    this.hoverCell              = null;
    this.hoverTower             = null;
    this.panelTab               = 'TOWERS';

    this.credits       = this._loadCredits();
    this.unlockedSkins = this._loadUnlockedSkins();
    this.activeSkins   = this._loadActiveSkins();

    this.settings        = this._loadSettings();
    this._prevWaveNumber = 0;

    this._lastTimestamp = 0;
    this._accumulator   = 0;
    this.FIXED_STEP     = 1000 / 60;

    this._bindInput(fgCanvas);
    this.renderer.drawBackground(this.grid, this.path);
    this.ui.showMenu();
    requestAnimationFrame(ts => this._loop(ts));
  }

  // ── Difficulty ────────────────────────────────────────────────────────────
  selectDifficulty(key) {
    if (!DIFFICULTY_DEFS[key]) return;
    this.difficultyKey = key;
    this.difficultyDef = DIFFICULTY_DEFS[key];
    this.ui.showMenu();
  }

  changeDifficultyMidGame(key) {
    if (!DIFFICULTY_DEFS[key] || this.difficultyKey === key) return;
    this.difficultyKey    = key;
    this.difficultyDef    = DIFFICULTY_DEFS[key];
    this.scoreMult        = DIFFICULTY_DEFS[key].scoreMult;
    this.waveManager.diff = DIFFICULTY_DEFS[key];
    this.ui.showWaveBanner(`DIFFICULTY → ${DIFFICULTY_DEFS[key].name.toUpperCase()}`, false);
    this.ui.refresh();
  }

  // ── Session control ───────────────────────────────────────────────────────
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
    this.deployables = [];
    this.waveManager = new WaveManager(def);
    this.grid        = new Grid();
    this.renderer.drawBackground(this.grid, this.path);

    this.selectedTower          = null;
    this.selectedDeployable     = null;
    this.selectedTowerType      = null;
    this.selectedDeployableType = null;
    this.hoverTower             = null;
    this.panelTab               = 'TOWERS';
    this._prevWaveNumber        = 0;

    this.ui.hideOverlay();
    this.state = STATE.PLAYING;
    this.ui.refresh();
  }

  restart() {
    this.ui.hideOverlay();
    this.ui.showMenu();
    this.state = STATE.MENU;
  }

  // ── Selection ─────────────────────────────────────────────────────────────
  selectTowerType(type) {
    this.selectedTowerType      = type;
    this.selectedDeployableType = null;
    this.selectedTower          = null;
    this.selectedDeployable     = null;
    this.ui.refresh();
  }

  selectDeployableType(type) {
    this.selectedDeployableType = type;
    this.selectedTowerType      = null;
    this.selectedTower          = null;
    this.selectedDeployable     = null;
    this.ui.refresh();
  }

  selectPanelTab(tab) {
    this.panelTab               = tab;
    this.selectedTowerType      = null;
    this.selectedDeployableType = null;
    this.ui.refresh();
  }

  deselectTower() {
    this.selectedTower          = null;
    this.selectedDeployable     = null;
    this.selectedTowerType      = null;
    this.selectedDeployableType = null;
    this.ui.refresh();
  }

  // ── Placement ─────────────────────────────────────────────────────────────
  placeTower(col, row) {
    if (!this.selectedTowerType) return;
    if (!this.grid.canBuild(col, row)) return;
    const cost = TOWER_DEFS[this.selectedTowerType].baseCost;
    if (this.gold < cost) return;

    this.gold -= cost;
    const tower = createTower(this.selectedTowerType, col, row, this.grid);

    const skinKey = this.activeSkins[this.selectedTowerType];
    if (skinKey && skinKey !== 'DEFAULT') {
      const skin = SKIN_DEFS[skinKey];
      if (skin?.color) { tower.color = skin.color; tower.glowColor = skin.glow; }
    }

    this.towers.push(tower);
    this.grid.placeTower(col, row);
    this.ui.refresh();
  }

  placeDeployable(col, row) {
    if (!this.selectedDeployableType) return;
    if (!this.grid.canBuild(col, row)) return;
    const cost = DEPLOYABLE_DEFS[this.selectedDeployableType].cost;
    if (this.gold < cost) return;

    this.gold -= cost;
    const dep = new Deployable(this.selectedDeployableType, col, row, this.grid);
    this.deployables.push(dep);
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

  sellDeployable() {
    const d = this.selectedDeployable;
    if (!d) return;
    this.gold += d.sellValue();
    this.grid.removeTower(d.col, d.row);
    this.deployables        = this.deployables.filter(x => x !== d);
    this.selectedDeployable = null;
    this.ui.refresh();
  }

  sendEarlyWave() {
    this.waveManager.sendEarly(this);
  }

  // ── Skins / Crates / Credits ──────────────────────────────────────────────
  openCrate(crateKey) {
    const def = CRATE_DEFS[crateKey];
    if (!def || this.credits < def.cost) return null;
    this.credits -= def.cost;
    this._saveCredits();

    const results = [];
    for (let i = 0; i < def.skinCount; i++) {
      const skin = this._weightedPick(def.weights);
      if (!this.unlockedSkins.includes(skin)) this.unlockedSkins.push(skin);
      results.push(skin);
    }
    this._saveUnlockedSkins();
    return results;
  }

  _weightedPick(weights) {
    const total = weights.reduce((s, [, w]) => s + w, 0);
    let r = Math.random() * total;
    for (const [key, w] of weights) { r -= w; if (r <= 0) return key; }
    return weights[weights.length - 1][0];
  }

  setActiveSkin(towerType, skinKey) {
    this.activeSkins[towerType] = skinKey;
    this._saveActiveSkins();
  }

  earnCredits(amount) {
    this.credits += amount;
    this._saveCredits();
  }

  // ── FX ───────────────────────────────────────────────────────────────────
  spawnParticles(x, y, color, count, speed, lifetime) {
    if (!this.settings.particles) return;
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, color, speed, 3, lifetime));
    }
  }

  spawnCoinAnimation(canvasX, canvasY, amount) {
    this.earnCredits(Math.max(1, Math.floor(amount * 0.15)));

    const canvas  = document.getElementById('canvas-fg');
    const hudGold = document.getElementById('hud-gold');
    if (!canvas || !hudGold || amount <= 0) return;

    const cr = canvas.getBoundingClientRect();
    const gr = hudGold.getBoundingClientRect();
    const jitter = (Math.random() - 0.5) * 22;
    const sx = cr.left + canvasX + jitter;
    const sy = cr.top  + canvasY;
    const tx = gr.left + gr.width  / 2;
    const ty = gr.top  + gr.height / 2;

    const coin = document.createElement('div');
    coin.className = 'coin-anim';
    coin.textContent = `+$${amount}`;
    Object.assign(coin.style, {
      left: `${sx}px`, top: `${sy}px`,
      transform: 'translate(-50%,-50%) scale(0.3)',
      opacity: '0',
    });
    document.body.appendChild(coin);

    requestAnimationFrame(() => requestAnimationFrame(() => {
      Object.assign(coin.style, {
        transition: 'transform 0.30s cubic-bezier(0.22,1,0.36,1), opacity 0.14s',
        transform:  'translate(-50%, calc(-50% - 28px)) scale(1.1)',
        opacity:    '1',
      });
    }));

    setTimeout(() => {
      Object.assign(coin.style, {
        transition: [
          'left 0.40s cubic-bezier(0.4,0,0.8,0.2)',
          'top 0.40s cubic-bezier(0.4,0,0.8,0.2)',
          'transform 0.40s cubic-bezier(0.4,0,0.8,0.2)',
          'opacity 0.12s 0.26s',
        ].join(','),
        left:      `${tx}px`,
        top:       `${ty}px`,
        transform: 'translate(-50%,-50%) scale(0.25)',
        opacity:   '0',
      });
    }, 330);

    setTimeout(() => {
      coin.remove();
      hudGold.classList.remove('gold-pop');
      void hudGold.offsetWidth;
      hudGold.classList.add('gold-pop');
    }, 780);
  }

  // ── Loop ─────────────────────────────────────────────────────────────────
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

    if (this.waveManager.waveNumber > this._prevWaveNumber) {
      this._prevWaveNumber = this.waveManager.waveNumber;
      this.earnCredits(25);
    }

    for (const e of this.enemies)     e.update(dt, this);
    for (const t of this.towers)      t.update(dt, this);
    for (const d of this.deployables) d.update(dt, this);
    for (const p of this.projectiles) p.update(dt, this);
    for (const p of this.particles)   p.update(dt);

    this._sweepDead();
    this._checkGameOver();
  }

  _sweepDead() {
    this.enemies     = this.enemies    .filter(e => !e.dead);
    this.projectiles = this.projectiles.filter(p => !p.dead);
    this.particles   = this.particles  .filter(p => !p.dead);
    this.deployables = this.deployables.filter(d => !d.dead);
  }

  _checkGameOver() {
    if (this.lives <= 0) {
      this.state = STATE.GAME_OVER;
      this._saveHighScore();
      this.ui.showGameOver(false);
    }
  }

  // ── Persistence ───────────────────────────────────────────────────────────
  _hiScoreKey()    { return `scifi_td_hi_${this.difficultyKey}`; }
  _loadHighScore() { return parseInt(localStorage.getItem(this._hiScoreKey()) ?? '0', 10); }

  _saveHighScore() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem(this._hiScoreKey(), String(this.highScore));
    }
  }

  _loadCredits()  { return parseInt(localStorage.getItem('scifi_td_credits') ?? '200', 10); }
  _saveCredits()  { localStorage.setItem('scifi_td_credits', String(this.credits)); }

  _loadUnlockedSkins() {
    try { return JSON.parse(localStorage.getItem('scifi_td_skins') ?? '["DEFAULT"]'); }
    catch { return ['DEFAULT']; }
  }
  _saveUnlockedSkins() { localStorage.setItem('scifi_td_skins', JSON.stringify(this.unlockedSkins)); }

  _loadActiveSkins() {
    try { return JSON.parse(localStorage.getItem('scifi_td_active_skins') ?? '{}'); }
    catch { return {}; }
  }
  _saveActiveSkins() { localStorage.setItem('scifi_td_active_skins', JSON.stringify(this.activeSkins)); }

  _loadSettings() {
    const defaults = { particles: true, rangeOnHover: true, screenFlash: true };
    try { return { ...defaults, ...JSON.parse(localStorage.getItem('scifi_td_settings') ?? '{}') }; }
    catch { return defaults; }
  }

  toggleSetting(key) {
    this.settings[key] = !this.settings[key];
    localStorage.setItem('scifi_td_settings', JSON.stringify(this.settings));
    this.ui.showSettings();
  }

  // ── Input ─────────────────────────────────────────────────────────────────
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
      this.hoverTower = this.towers.find(t => Math.hypot(t.x - mx, t.y - my) < CELL_SIZE * 0.6) ?? null;
    });

    canvas.addEventListener('mouseleave', () => { this.hoverCell = null; this.hoverTower = null; });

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

      if (this.selectedDeployableType) {
        this.placeDeployable(col, row);
        return;
      }

      const clickedTower = this.towers.find(t => Math.hypot(t.x - mx, t.y - my) < CELL_SIZE * 0.6);
      if (clickedTower) {
        this.selectedTower      = clickedTower;
        this.selectedDeployable = null;
        this.ui.refresh();
        return;
      }

      const clickedDep = this.deployables.find(d => Math.hypot(d.x - mx, d.y - my) < CELL_SIZE * 0.6);
      if (clickedDep) {
        this.selectedDeployable = clickedDep;
        this.selectedTower      = null;
        this.ui.refresh();
        return;
      }

      this.selectedTower      = null;
      this.selectedDeployable = null;
      this.ui.refresh();
    });

    document.addEventListener('keydown', e => {
      if (this.state !== STATE.PLAYING) return;
      const towerTypes = ['LASER', 'PLASMA', 'MISSILE', 'CRYO', 'TESLA', 'RAILGUN', 'FLAMETHROWER'];
      if (e.key >= '1' && e.key <= '7') {
        this.selectTowerType(towerTypes[parseInt(e.key) - 1]);
      } else if (e.key === 'Escape') {
        this.deselectTower();
      } else if (e.key === ' ') {
        e.preventDefault();
        this.sendEarlyWave();
      }
    });
  }
}
