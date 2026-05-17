import { TOWER_DEFS, DIFFICULTY_DEFS, DEPLOYABLE_DEFS, SKIN_DEFS, CRATE_DEFS, RARITY_COLORS, ENEMY_DEFS } from './constants.js';

const TOWER_META = {
  LASER:        { key: '1', color: '#00e5ff' },
  PLASMA:       { key: '2', color: '#ff6600' },
  MISSILE:      { key: '3', color: '#ff2266' },
  CRYO:         { key: '4', color: '#44aaff' },
  TESLA:        { key: '5', color: '#cc44ff' },
  RAILGUN:      { key: '6', color: '#ff8800' },
  FLAMETHROWER: { key: '7', color: '#ff4400' },
};

const DEPLOYABLE_META = {
  MINE:    { key: 'M', color: '#ffcc00' },
  BARRIER: { key: 'B', color: '#4488ff' },
  GRENADE: { key: 'G', color: '#88ff44' },
};

const ARMORY_TOWER_COLORS = {
  LASER:'#00e5ff', PLASMA:'#ff6600', MISSILE:'#ff2266',
  CRYO:'#44aaff', TESLA:'#cc44ff', RAILGUN:'#ff8800', FLAMETHROWER:'#ff4400',
};

export class UI {
  constructor(game) {
    this.game        = game;
    this.panel       = document.getElementById('ui-panel');
    this.banner      = document.getElementById('wave-banner');
    this.bannerTimer = 0;
  }

  refresh() {
    const sel = this.game.selectedTower;
    const dep = this.game.selectedDeployable;
    if (sel) this._renderTowerDetail(sel);
    else if (dep) this._renderDeployableDetail(dep);
    else     this._renderShop();
  }

  // ── Shop ──────────────────────────────────────────────────────────────────
  _renderShop() {
    const game = this.game;
    const tab  = game.panelTab;

    const tabsHtml = `
      <div class="panel-tabs">
        <button class="panel-tab${tab === 'TOWERS' ? ' active' : ''}" onclick="game.selectPanelTab('TOWERS')">TOWERS</button>
        <button class="panel-tab${tab === 'DEPLOY' ? ' active' : ''}" onclick="game.selectPanelTab('DEPLOY')">DEPLOY</button>
      </div>`;

    let contentHtml = '';

    if (tab === 'TOWERS') {
      const rows = Object.entries(TOWER_DEFS).map(([key, tdef]) => {
        const canAfford = game.gold >= tdef.baseCost;
        const active    = game.selectedTowerType === key;
        const meta      = TOWER_META[key];
        return `
          <button class="tower-btn${active ? ' active' : ''}${canAfford ? '' : ' unaffordable'}"
                  style="--tower-color:${meta.color}"
                  onclick="game.selectTowerType('${key}')">
            <span class="tower-btn-key">${meta.key}</span>
            <span class="tower-btn-name">${tdef.name}</span>
            <span class="tower-btn-cost" style="color:${canAfford ? '#ffd700' : '#444'}">$${tdef.baseCost}</span>
          </button>`;
      }).join('');

      contentHtml = `
        <div class="panel-section panel-anim">${rows}</div>
        <div class="panel-section hint-text">Click type → click cell to place.<br>Click a placed tower to inspect.</div>
        ${game.selectedTowerType ? `<button class="cancel-btn" onclick="game.selectTowerType(null)">✕ Cancel</button>` : ''}`;
    } else {
      const rows = Object.entries(DEPLOYABLE_DEFS).map(([key, def]) => {
        const canAfford = game.gold >= def.cost;
        const active    = game.selectedDeployableType === key;
        const meta      = DEPLOYABLE_META[key];
        return `
          <button class="tower-btn${active ? ' active' : ''}${canAfford ? '' : ' unaffordable'}"
                  style="--tower-color:${meta.color}"
                  onclick="game.selectDeployableType('${key}')">
            <span class="tower-btn-key">${meta.key}</span>
            <span class="tower-btn-name">${def.name}</span>
            <span class="tower-btn-cost" style="color:${canAfford ? '#ffd700' : '#444'}">$${def.cost}</span>
          </button>`;
      }).join('');

      contentHtml = `
        <div class="panel-section panel-anim">${rows}</div>
        <div class="panel-section hint-text">Click type → click cell to deploy.<br>Single-use items detonate on trigger.</div>
        ${game.selectedDeployableType ? `<button class="cancel-btn" onclick="game.selectDeployableType(null)">✕ Cancel</button>` : ''}`;
    }

    const diffButtons = Object.values(DIFFICULTY_DEFS).map(d => {
      const active = d.key === game.difficultyKey;
      return `<button class="diff-switch-btn${active ? ' active' : ''}"
        style="--diff-color:${d.color}"
        onclick="game.changeDifficultyMidGame('${d.key}')">${d.name}</button>`;
    }).join('');

    this.panel.innerHTML = `
      ${tabsHtml}
      ${contentHtml}
      <div class="panel-section" style="margin-top:auto">
        <div class="panel-title">Difficulty</div>
        <div class="diff-switcher">${diffButtons}</div>
        <div class="diff-switch-note">Applies to future waves</div>
      </div>
    `;
  }

  // ── Tower detail ──────────────────────────────────────────────────────────
  _renderTowerDetail(tower) {
    const game        = this.game;
    const def         = TOWER_DEFS[tower.type];
    const canUpgrade  = tower.level < 3;
    const canAffordUp = canUpgrade && game.gold >= tower.upgradeCost;

    const levelBar = Array.from({ length: 3 }, (_, i) =>
      `<span style="display:inline-block;width:22px;height:6px;margin-right:3px;background:${i < tower.level ? def.color : '#1a1a3a'};box-shadow:${i < tower.level ? `0 0 6px ${def.glowColor}` : 'none'}"></span>`
    ).join('');

    this.panel.innerHTML = `
      <div class="panel-section panel-anim">
        <div class="panel-title" style="color:${def.color}">${def.name}</div>
        <div style="margin-bottom:10px">
          <span class="tower-type-badge" style="color:${def.color}">${def.damageType}</span>
        </div>
        <div style="margin-bottom:10px">${levelBar}</div>
        <div class="tower-stat"><span>Level</span>   <b>${tower.level} / 3</b></div>
        <div class="tower-stat"><span>Damage</span>  <b style="color:${def.color}">${tower.damage}</b></div>
        <div class="tower-stat"><span>Range</span>   <b>${tower.range}px</b></div>
        <div class="tower-stat"><span>Rate</span>    <b>${tower.fireRate.toFixed(1)}/s</b></div>
        ${tower.upgradeCost ? `<div class="tower-stat"><span>Upgrade</span> <b style="color:#ffd700">$${tower.upgradeCost}</b></div>` : ''}
      </div>
      <div class="panel-section">
        <button class="upgrade-btn${canAffordUp ? '' : ' unaffordable'}"
                onclick="game.upgradeTower()" ${(!canUpgrade || !canAffordUp) ? 'disabled' : ''}>
          ${canUpgrade ? `▲ Upgrade → Lv${tower.level + 1}` : '◆ MAX LEVEL'}
        </button>
        <button class="sell-btn" onclick="game.sellTower()">
          ▼ Sell &nbsp;<span style="color:#ffd700">$${tower.sellValue()}</span>
        </button>
        <button class="cancel-btn" onclick="game.deselectTower()">← Back</button>
      </div>
    `;
  }

  // ── Deployable detail ─────────────────────────────────────────────────────
  _renderDeployableDetail(dep) {
    const game = this.game;
    const def  = DEPLOYABLE_DEFS[dep.type];

    const hpBar = dep.maxHp
      ? `<div class="dep-hp-bar"><div class="dep-hp-fill" style="width:${(dep.hp / dep.maxHp * 100).toFixed(0)}%;background:${def.color}"></div></div>`
      : '';

    this.panel.innerHTML = `
      <div class="panel-section panel-anim">
        <div class="panel-title" style="color:${def.color}">${def.name}</div>
        <div style="margin-bottom:8px">
          <span class="tower-type-badge" style="color:${def.color}">DEPLOYABLE</span>
        </div>
        ${dep.hp !== null ? `<div class="tower-stat"><span>HP</span><b style="color:${def.color}">${dep.hp} / ${dep.maxHp}</b></div>${hpBar}` : ''}
        ${dep.damage ? `<div class="tower-stat"><span>Damage</span><b>${dep.damage}</b></div>` : ''}
        ${dep.splashRadius ? `<div class="tower-stat"><span>Radius</span><b>${dep.splashRadius}px</b></div>` : ''}
        <div class="tower-stat" style="margin-top:8px;border:none">
          <span style="color:#556677;font-size:9px;line-height:1.6">${def.desc}</span>
        </div>
      </div>
      <div class="panel-section">
        <button class="sell-btn" onclick="game.sellDeployable()">
          ▼ Remove &nbsp;<span style="color:#ffd700">$${dep.sellValue()}</span>
        </button>
        <button class="cancel-btn" onclick="game.deselectTower()">← Back</button>
      </div>
    `;
  }

  // ── Wave banner ───────────────────────────────────────────────────────────
  showWaveBanner(text, isBoss) {
    this.banner.textContent   = text;
    this.banner.className     = isBoss ? 'wave-banner boss' : 'wave-banner';
    this.banner.style.opacity = '1';
    this.bannerTimer = 2.5;
  }

  updateBanner(dt) {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner.style.opacity = '0';
    }
  }

  // ── HUD ──────────────────────────────────────────────────────────────────
  updateHUD() {
    const game = this.game;
    document.getElementById('hud-lives').textContent = game.lives;
    document.getElementById('hud-gold').textContent  = game.gold;
    document.getElementById('hud-wave').textContent  =
      game.waveManager.waveNumber === 0 ? '—' : game.waveManager.waveNumber;
    document.getElementById('hud-score').textContent = game.score.toLocaleString();

    const diffEl = document.getElementById('hud-diff');
    if (diffEl) {
      diffEl.textContent = game.difficultyDef.name;
      diffEl.style.color = game.difficultyDef.color;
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

  // ── Game Over ─────────────────────────────────────────────────────────────
  showGameOver(win) {
    const game    = this.game;
    const def     = game.difficultyDef;
    const hiScore = game._loadHighScore();
    const overlay = document.getElementById('overlay');
    overlay.innerHTML = `
      <div class="overlay-box">
        <span class="corner-tr"></span><span class="corner-bl"></span>
        <h2 style="color:${win ? '#00ff88' : '#ff4444'}">${win ? '✓ SECTOR DEFENDED' : '✗ SECTOR LOST'}</h2>
        <p style="font-family:'Orbitron',monospace;font-size:10px;letter-spacing:2px;color:${def.color};margin-bottom:18px">${def.name.toUpperCase()}</p>
        <div class="menu-sep"></div>
        <p>Score &nbsp;<strong>${game.score.toLocaleString()}</strong></p>
        <p>Best on ${def.name} &nbsp;<strong>${hiScore.toLocaleString()}</strong></p>
        <p style="margin-top:8px;font-size:10px;color:#445566">Credits: <strong style="color:#88aaff">${game.credits} CR</strong></p>
        <button onclick="game.restart()">Back to Menu</button>
      </div>`;
    overlay.style.display = 'flex';
  }

  // ── Main Menu ─────────────────────────────────────────────────────────────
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

    let specialNote = '';
    if (def.slowResistance >= 1)        specialNote = '⚠ Enemies immune to slows';
    else if (def.slowResistance >= 0.5) specialNote = '⚡ Slows are less effective';
    if (def.regenRate > 0)              specialNote += (specialNote ? ' · ' : '') + `♻ Enemies regen ${def.regenRate} HP/s`;

    const overlay = document.getElementById('overlay');
    overlay.innerHTML = `
      <div class="overlay-box">
        <span class="corner-tr"></span><span class="corner-bl"></span>

        <h1>Sci-Fi Tower Defense</h1>
        <p class="menu-subtitle">Defend the sector · Upgrade your arsenal · Survive</p>

        <div class="diff-row">${diffButtons}</div>

        <div class="diff-info" style="border-color:${def.color}50;background:${def.color}0a">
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

        <div class="menu-sep"></div>
        <button onclick="game.start()">▶ Start Mission</button>

        <div class="menu-secondary-row">
          <button class="menu-secondary-btn" onclick="game.ui.showEnemyIndex()">⊙ Enemy Index</button>
          <button class="menu-secondary-btn" onclick="game.ui.showArmory()">◈ Armory <span class="credits-badge">${game.credits} CR</span></button>
        </div>
        <button class="menu-settings-btn" onclick="game.ui.showSettings()">⚙ Settings</button>
      </div>`;
    overlay.style.display = 'flex';
  }

  // ── Settings ──────────────────────────────────────────────────────────────
  showSettings() {
    const game = this.game;
    const s    = game.settings;
    const overlay = document.getElementById('overlay');
    overlay.innerHTML = `
      <div class="overlay-box settings-box">
        <span class="corner-tr"></span><span class="corner-bl"></span>
        <div class="settings-title">Settings</div>

        <div class="settings-row">
          <div>
            <div class="settings-label">Particle Effects</div>
            <div class="settings-sublabel">Explosions and hit sparks</div>
          </div>
          <button class="toggle-btn${s.particles ? ' on' : ''}" onclick="game.toggleSetting('particles')">
            ${s.particles ? 'ON' : 'OFF'}
          </button>
        </div>

        <div class="settings-row">
          <div>
            <div class="settings-label">Range on Hover</div>
            <div class="settings-sublabel">Show range circle when hovering a tower</div>
          </div>
          <button class="toggle-btn${s.rangeOnHover ? ' on' : ''}" onclick="game.toggleSetting('rangeOnHover')">
            ${s.rangeOnHover ? 'ON' : 'OFF'}
          </button>
        </div>

        <div class="settings-row">
          <div>
            <div class="settings-label">Screen Flash</div>
            <div class="settings-sublabel">Flash effect on boss spawn</div>
          </div>
          <button class="toggle-btn${s.screenFlash ? ' on' : ''}" onclick="game.toggleSetting('screenFlash')">
            ${s.screenFlash ? 'ON' : 'OFF'}
          </button>
        </div>

        <button class="settings-back-btn" onclick="game.ui.showMenu()">← Back</button>
      </div>`;
    overlay.style.display = 'flex';
  }

  // ── Enemy Index ───────────────────────────────────────────────────────────
  showEnemyIndex() {
    const cards = Object.entries(ENEMY_DEFS).map(([key, def]) => {
      const sz = def.size * 2.8;
      return `
        <div class="enemy-card">
          <div class="enemy-card-icon" style="width:${sz}px;height:${sz}px;background:${def.color};box-shadow:0 0 14px ${def.glowColor},0 0 28px ${def.glowColor}40;border-radius:${def.isBoss ? '4px' : '50%'}"></div>
          <div class="enemy-card-name" style="color:${def.color}">${def.name}</div>
          ${def.isBoss ? '<div class="enemy-boss-tag">BOSS</div>' : ''}
          <div class="enemy-stat-row"><span>HP</span><b>${def.hp}</b></div>
          <div class="enemy-stat-row"><span>SPD</span><b>${def.speed}</b></div>
          <div class="enemy-stat-row"><span>ARM</span><b>${def.armor}</b></div>
          <div class="enemy-stat-row"><span>REWARD</span><b style="color:#ffd700">$${def.reward}</b></div>
          <div class="enemy-special-tag">${def.special}</div>
          <div class="enemy-lore-text">${def.lore}</div>
        </div>`;
    }).join('');

    const overlay = document.getElementById('overlay');
    overlay.innerHTML = `
      <div class="overlay-box wide-box">
        <span class="corner-tr"></span><span class="corner-bl"></span>
        <div class="settings-title">Enemy Index</div>
        <div class="enemy-index-grid">${cards}</div>
        <button class="settings-back-btn" onclick="game.ui.showMenu()">← Back to Menu</button>
      </div>`;
    overlay.style.display = 'flex';
  }

  // ── Armory ────────────────────────────────────────────────────────────────
  showArmory(selectedTower = 'LASER') {
    const game = this.game;

    const towerTabs = Object.keys(TOWER_DEFS).map(key => {
      const def    = TOWER_DEFS[key];
      const color  = ARMORY_TOWER_COLORS[key];
      const active = key === selectedTower;
      return `<button class="armory-tower-tab${active ? ' active' : ''}" style="--tc:${color}" onclick="game.ui.showArmory('${key}')">${def.name.split(' ')[0]}</button>`;
    }).join('');

    const activeSkinKey = game.activeSkins[selectedTower] ?? 'DEFAULT';

    const skinCards = Object.entries(SKIN_DEFS).map(([skinKey, skin]) => {
      const unlocked     = game.unlockedSkins.includes(skinKey);
      const active       = activeSkinKey === skinKey;
      const rc           = RARITY_COLORS[skin.rarity];
      const displayColor = skin.color ?? TOWER_DEFS[selectedTower].color;
      const displayGlow  = skin.glow  ?? TOWER_DEFS[selectedTower].glowColor;
      return `
        <button class="skin-btn${active ? ' active' : ''}${!unlocked ? ' locked' : ''}"
                style="--skin-color:${displayColor};--skin-glow:${displayGlow};--rarity-color:${rc}"
                ${unlocked ? `onclick="game.ui._equipSkin('${selectedTower}','${skinKey}')"` : 'disabled'}>
          <div class="skin-swatch" style="background:${displayColor};box-shadow:0 0 10px ${displayGlow}60"></div>
          <div class="skin-name">${skin.name}</div>
          <div class="skin-rarity" style="color:${rc}">${skin.rarity}</div>
          ${active ? '<div class="skin-active-tag">ACTIVE</div>' : ''}
          ${!unlocked ? '<div class="skin-lock">🔒</div>' : ''}
        </button>`;
    }).join('');

    const crateRows = Object.entries(CRATE_DEFS).map(([crateKey, def]) => {
      const canAfford = game.credits >= def.cost;
      const isPremium = crateKey === 'PREMIUM';
      return `
        <div class="crate-item">
          <div class="crate-icon" style="color:${isPremium ? '#cc44ff' : '#4488ff'}">◈</div>
          <div class="crate-info">
            <div class="crate-name">${def.name}</div>
            <div class="crate-desc">${def.desc}</div>
          </div>
          <button class="crate-buy-btn${canAfford ? '' : ' unaffordable'}"
                  onclick="game.ui.buyCrate('${crateKey}','${selectedTower}')"
                  ${!canAfford ? 'disabled' : ''}>
            Buy<br><span style="color:${isPremium ? '#cc44ff' : '#4488ff'}">${def.cost} CR</span>
          </button>
        </div>`;
    }).join('');

    const overlay = document.getElementById('overlay');
    overlay.innerHTML = `
      <div class="overlay-box wide-box">
        <span class="corner-tr"></span><span class="corner-bl"></span>
        <div class="settings-title">Armory <span class="credits-badge-big">${game.credits} CR</span></div>

        <div class="armory-section">
          <div class="armory-section-title">Supply Crates</div>
          <div class="armory-hint">Earn credits by playing — 15% of gold rewards + 25 CR per wave.</div>
          ${crateRows}
        </div>

        <div class="armory-section">
          <div class="armory-section-title">Equip Skin</div>
          <div class="armory-tower-tabs">${towerTabs}</div>
          <div class="skin-grid">${skinCards}</div>
        </div>

        <button class="settings-back-btn" onclick="game.ui.showMenu()">← Back to Menu</button>
      </div>`;
    overlay.style.display = 'flex';
  }

  _equipSkin(towerType, skinKey) {
    this.game.setActiveSkin(towerType, skinKey);
    this.showArmory(towerType);
  }

  buyCrate(crateKey, selectedTower = 'LASER') {
    const skins = this.game.openCrate(crateKey);
    if (skins) this.showCrateOpen(skins, selectedTower);
    else       this.showArmory(selectedTower);
  }

  // ── Crate reveal ──────────────────────────────────────────────────────────
  showCrateOpen(skins, returnTower = 'LASER') {
    const cards = skins.map(skinKey => {
      const skin         = SKIN_DEFS[skinKey];
      const rc           = RARITY_COLORS[skin.rarity];
      const displayColor = skin.color ?? '#88aaff';
      const displayGlow  = skin.glow  ?? '#6688ff';
      return `
        <div class="crate-reveal-card" style="--rarity-color:${rc}">
          <div class="crate-reveal-swatch" style="background:${displayColor};box-shadow:0 0 30px ${displayGlow},0 0 60px ${displayGlow}40"></div>
          <div class="crate-reveal-name">${skin.name}</div>
          <div class="crate-reveal-rarity" style="color:${rc}">${skin.rarity}</div>
        </div>`;
    }).join('');

    const overlay = document.getElementById('overlay');
    overlay.innerHTML = `
      <div class="overlay-box">
        <span class="corner-tr"></span><span class="corner-bl"></span>
        <div class="settings-title" style="margin-bottom:28px">Crate Opened!</div>
        <div class="crate-reveal-row">${cards}</div>
        <button onclick="game.ui.showArmory('${returnTower}')">← Back to Armory</button>
      </div>`;
    overlay.style.display = 'flex';
  }

  hideOverlay() {
    document.getElementById('overlay').style.display = 'none';
  }
}
