import { TOWER_DEFS, DIFFICULTY_DEFS } from './constants.js';

export class UI {
  constructor(game) {
    this.game     = game;
    this.panel    = document.getElementById('ui-panel');
    this.banner   = document.getElementById('wave-banner');
    this.bannerTimer = 0;
  }

  refresh() {
    const game = this.game;
    const sel  = game.selectedTower;
    if (sel) {
      this._renderTowerDetail(sel);
    } else {
      this._renderShop();
    }
  }

  _renderShop() {
    const game = this.game;
    const def  = game.difficultyDef;

    const rows = Object.entries(TOWER_DEFS).map(([key, tdef]) => {
      const canAfford = game.gold >= tdef.baseCost;
      const active    = game.selectedTowerType === key;
      return `
        <button class="tower-btn${active ? ' active' : ''}${canAfford ? '' : ' unaffordable'}"
                data-type="${key}" onclick="game.selectTowerType('${key}')">
          <span class="tower-btn-name">${tdef.name}</span>
          <span class="tower-btn-cost" style="color:${canAfford ? '#ffd700' : '#666'}">&#36;${tdef.baseCost}</span>
        </button>`;
    }).join('');

    // Difficulty badge inside panel
    const diffBadge = `
      <div class="diff-badge" style="border-color:${def.color};color:${def.color}">
        ${def.name.toUpperCase()}
        <span style="color:#8899bb;margin-left:4px;font-size:9px">${def.scoreMult}× score</span>
      </div>`;

    this.panel.innerHTML = `
      <div class="panel-section">
        <div class="panel-title">TOWERS</div>
        ${rows}
      </div>
      <div class="panel-section hint-text">Click tower → click cell to place. Click placed tower to upgrade.</div>
      ${game.selectedTowerType ? `<button class="cancel-btn" onclick="game.selectTowerType(null)">Cancel</button>` : ''}
      <div class="panel-section" style="margin-top:auto">${diffBadge}</div>
    `;
  }

  _renderTowerDetail(tower) {
    const game = this.game;
    const def  = TOWER_DEFS[tower.type];
    const canUpgrade  = tower.level < 3;
    const upgradeText = canUpgrade
      ? `Upgrade → Lv${tower.level + 1} <span style="color:#ffd700">&#36;${tower.upgradeCost}</span>`
      : 'MAX LEVEL';
    const canAffordUp = canUpgrade && game.gold >= tower.upgradeCost;

    this.panel.innerHTML = `
      <div class="panel-section">
        <div class="panel-title" style="color:${def.color}">${def.name}</div>
        <div class="tower-stat">Level <b>${tower.level}</b> / 3</div>
        <div class="tower-stat">Damage <b>${tower.damage}</b></div>
        <div class="tower-stat">Range <b>${tower.range}px</b></div>
        <div class="tower-stat">Rate <b>${tower.fireRate.toFixed(1)}/s</b></div>
        <div class="tower-stat">Type <b>${tower.damageType}</b></div>
      </div>
      <div class="panel-section">
        <button class="upgrade-btn${canAffordUp ? '' : ' unaffordable'}"
                onclick="game.upgradeTower()" ${(!canUpgrade || !canAffordUp) ? 'disabled' : ''}>
          ${upgradeText}
        </button>
        <button class="sell-btn" onclick="game.sellTower()">
          Sell <span style="color:#ffd700">&#36;${tower.sellValue()}</span>
        </button>
        <button class="cancel-btn" onclick="game.deselectTower()">Back</button>
      </div>
    `;
  }

  showWaveBanner(waveNumber, isBoss) {
    this.banner.textContent = isBoss
      ? `⚠ WAVE ${waveNumber} — BOSS`
      : `WAVE ${waveNumber}`;
    this.banner.className   = isBoss ? 'wave-banner boss' : 'wave-banner';
    this.banner.style.opacity = '1';
    this.bannerTimer = 2.5;
  }

  updateBanner(dt) {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner.style.opacity = '0';
    }
  }

  updateHUD() {
    const game = this.game;
    document.getElementById('hud-lives').textContent = game.lives;
    document.getElementById('hud-gold').textContent  = game.gold;
    document.getElementById('hud-wave').textContent  =
      game.waveManager.waveNumber === 0 ? '—' : game.waveManager.waveNumber;
    document.getElementById('hud-score').textContent = game.score.toLocaleString();

    const diffEl = document.getElementById('hud-diff');
    if (diffEl) {
      diffEl.textContent  = game.difficultyDef.name;
      diffEl.style.color  = game.difficultyDef.color;
    }

    const countdown = game.waveManager.timeUntilNextWave;
    const sendBtn   = document.getElementById('send-early-btn');
    if (sendBtn) {
      if (!game.waveManager.active && countdown > 0) {
        sendBtn.style.display = 'inline-block';
        sendBtn.textContent   = `▶ Send Wave (${Math.ceil(countdown)}s)`;
      } else {
        sendBtn.style.display = 'none';
      }
    }
  }

  showGameOver(win) {
    const game    = this.game;
    const def     = game.difficultyDef;
    const hiScore = game._loadHighScore();
    const overlay = document.getElementById('overlay');
    overlay.innerHTML = `
      <div class="overlay-box">
        <h2 style="color:${win ? '#00ff88' : '#ff4444'}">${win ? '✓ SECTOR DEFENDED' : '✗ SECTOR LOST'}</h2>
        <p style="font-size:11px;letter-spacing:2px;margin-bottom:16px" style="color:${def.color}">${def.name.toUpperCase()} DIFFICULTY</p>
        <p>Score <strong>${game.score.toLocaleString()}</strong></p>
        <p>Best on ${def.name} <strong>${hiScore.toLocaleString()}</strong></p>
        <button onclick="game.restart()">Back to Menu</button>
      </div>`;
    overlay.style.display = 'flex';
  }

  showMenu() {
    const game     = this.game;
    const selected = game.difficultyKey;
    const def      = DIFFICULTY_DEFS[selected];
    const hiScore  = parseInt(localStorage.getItem(`scifi_td_hi_${selected}`) ?? '0', 10);

    const diffButtons = Object.values(DIFFICULTY_DEFS).map(d => `
      <button class="diff-btn${d.key === selected ? ' selected' : ''}"
              style="--diff-color:${d.color}"
              onclick="game.selectDifficulty('${d.key}')">
        ${d.name}
      </button>`).join('');

    // Slow resistance info
    let specialNote = '';
    if (def.slowResistance >= 1)        specialNote = '⚠ Enemies immune to slows';
    else if (def.slowResistance >= 0.5) specialNote = '⚡ Slows are less effective';
    if (def.regenRate > 0)              specialNote += (specialNote ? ' · ' : '') + `♻ Enemies regen ${def.regenRate} HP/s`;

    const overlay = document.getElementById('overlay');
    overlay.innerHTML = `
      <div class="overlay-box">
        <h1>SCI-FI TOWER DEFENSE</h1>
        <p style="margin-bottom:20px;font-size:11px">Place towers · Upgrade them · Survive the waves</p>

        <div class="diff-row">${diffButtons}</div>

        <div class="diff-info" style="border-color:${def.color}40;background:${def.color}0d">
          <div class="diff-name" style="color:${def.color}">${def.name.toUpperCase()}</div>
          <div class="diff-desc">${def.desc}</div>
          <div class="diff-detail">${def.detail}</div>
          ${specialNote ? `<div class="diff-special">${specialNote}</div>` : ''}
        </div>

        <div class="diff-multipliers">
          <span>Enemies ×${def.enemyHpMult}</span>
          <span>Speed ×${def.enemySpeedMult}</span>
          <span>Reward ×${def.goldRewardMult}</span>
          <span style="color:${def.color}">Score ×${def.scoreMult}</span>
        </div>

        ${hiScore > 0 ? `<div class="best-score">Best on ${def.name}: <strong>${hiScore.toLocaleString()}</strong></div>` : ''}

        <button onclick="game.start()">Start Game</button>
      </div>`;
    overlay.style.display = 'flex';
  }

  hideOverlay() {
    document.getElementById('overlay').style.display = 'none';
  }
}
