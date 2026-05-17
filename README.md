# Sci-Fi Tower Defense

A browser-based sci-fi tower defense game built with vanilla JavaScript (ES modules) and the HTML5 Canvas API. No build tools, no dependencies — just open and play.

---

## Quick Start

Because the game uses ES modules and loads fonts from Google Fonts, you need to serve it over HTTP rather than opening the HTML file directly.

**Option A — Python (built-in)**
```bash
git clone https://github.com/boxops/tower_defense_js.git
cd tower_defense_js
python3 -m http.server 8080
```
Then open **http://localhost:8080** in your browser.

**Option B — Node / npx**
```bash
npx serve .
```

> **Note:** Opening `index.html` directly via `file://` will work for gameplay but Google Fonts won't load and font rendering will fall back to system monospace.

---

## How to Play

### Objective
Enemies spawn from the left and march along a fixed path toward the exit on the right. Each enemy that reaches the exit costs you a life. Lose all lives and the sector is lost.

### Placing Towers
1. Click a tower button in the right-hand panel (or press **1–7**).
2. Click any open cell on the map to place it.
3. Press **ESC** or click **✕ Cancel** to deselect without placing.

### Placing Deployables
1. Click the **DEPLOY** tab in the right-hand panel.
2. Select a deployable type (Mine, Barrier, or Grenade).
3. Click a cell to deploy it.

### Inspecting & Upgrading
- Click any placed tower or deployable to open its detail panel.
- Towers can be upgraded up to **Level 3** — each upgrade increases damage, range, and fire rate.
- You can **Sell** a tower or remove a deployable to recover some gold.

### Waves
- Enemies arrive in waves. A countdown timer shows when the next wave launches.
- Click **▶ Send Wave** (or press **Space**) to trigger the next wave immediately and earn a bonus.

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `1` | Select Laser Tower |
| `2` | Select Plasma Tower |
| `3` | Select Missile Tower |
| `4` | Select Cryo Tower |
| `5` | Select Tesla Arc Tower |
| `6` | Select Railgun Tower |
| `7` | Select Flamethrower Tower |
| `Space` | Send next wave early |
| `Esc` | Deselect / cancel placement |

---

## Towers

| Tower | Damage Type | Specialty |
|-------|-------------|-----------|
| **Laser** | Energy | Instant beam, high single-target DPS |
| **Plasma** | Explosive | Area-of-effect splash on impact |
| **Missile** | Explosive | Homing + applies burn-over-time |
| **Cryo Emitter** | Cryo | Slows enemies on hit |
| **Tesla Arc** | Energy | Chains lightning to nearby enemies, applies stun |
| **Railgun** | Energy | Piercing beam that hits every enemy in a line |
| **Flamethrower** | Explosive | Short range, very high fire rate, applies burn |

---

## Deployables

Deployables are one-shot or limited-HP items placed from the **DEPLOY** tab.

| Deployable | Description |
|------------|-------------|
| **Prox. Mine** | Detonates with a large explosion when an enemy comes close |
| **Barrier Wall** | Force-field that damages enemies that pass through; has HP that depletes |
| **Grenade** | Explodes after a 3-second fuse |

---

## Enemies

| Enemy | Name | Notes |
|-------|------|-------|
| Standard | **Void Crawler** | Basic infantry, appears in large swarms |
| Fast | **Phase Runner** | Very high speed; periodically immune to slows |
| Armored | **Iron Scarab** | High armor; vulnerable to Energy damage |
| Support | **Synapse Drone** | Heals nearby enemies |
| Boss | **Behemoth** | Massive HP, multi-cannon — spawns on wave 5 and 10 |

Open the **Enemy Index** from the main menu to see full stats and lore for every enemy type.

---

## Skins & Armory

Tower skins change the color and glow of your towers. Skins are cosmetic and have no effect on stats.

### Earning Credits
- **15%** of each gold reward is converted to credits when an enemy dies.
- **25 credits** are awarded when each new wave begins.
- Your credit balance persists across sessions.

### Opening Crates
From the **Armory** on the main menu:

| Crate | Cost | Contents |
|-------|------|----------|
| Supply Crate | 100 CR | 1 skin from the Common–Rare pool |
| Elite Crate | 250 CR | 2 skins from the Uncommon–Epic pool |

### Skin Rarities

| Rarity | Skins |
|--------|-------|
| Common | Default |
| Uncommon | Frost, Neon |
| Rare | Gilded, Ghost |
| Epic | Void, Inferno |

### Equipping Skins
1. Open **Armory** from the main menu.
2. Select a tower type using the tab buttons.
3. Click any unlocked skin to make it **active** for that tower type.
4. The skin applies to every tower of that type placed in the next match.

---

## Difficulty Modes

Pick a difficulty before starting. You can also switch mid-game from the sidebar — changes apply to future waves.

| Mode | Enemy HP | Speed | Score Mult | Notes |
|------|----------|-------|------------|-------|
| Easy | ×0.6 | ×0.8 | ×0.5 | |
| Normal | ×1.0 | ×1.0 | ×1.0 | |
| Hard | ×1.5 | ×1.3 | ×2.0 | |
| Nightmare | ×2.2 | ×1.6 | ×4.0 | |
| NG+ | ×4.0 | ×2.0 | ×8.0 | Slows less effective |
| NG++ | ×5.0 | ×2.2 | ×12.0 | Enemies regen HP, slows useless |

---

## Settings

Access via **⚙ Settings** on the main menu.

| Setting | Default | Description |
|---------|---------|-------------|
| Particle Effects | ON | Explosion sparks and hit particles |
| Range on Hover | ON | Shows tower range ring when hovering |
| Screen Flash | ON | Red flash when a boss wave spawns |

All settings and progress (credits, unlocked skins) are saved to `localStorage` and persist between sessions.

---

## Project Structure

```
tower_defense_js/
├── index.html         # Entry point and HUD markup
├── main.js            # Creates Game instance, exposes window.game
├── style.css          # All styles and animations
├── constants.js       # All game definitions (towers, enemies, skins, waves)
├── game.js            # Core game loop, state, placement, skin/crate logic
├── ui.js              # DOM panel rendering (shop, armory, enemy index, overlays)
├── renderer.js        # Canvas drawing for all entities
├── grid.js            # Grid state and buildability checks
├── path.js            # Enemy path waypoints
├── wave.js            # Wave spawning and timing
├── tower.js           # Tower classes and factory
├── enemy.js           # Enemy class and status effects
├── projectile.js      # Projectile classes (homing, beam, arc, railgun)
├── deployable.js      # Deployable class (mine, barrier, grenade)
└── particles.js       # Particle class for visual effects
```

---

## Browser Compatibility

Tested on Chrome 120+ and Firefox 122+. Requires ES2020 support (modules, optional chaining, nullish coalescing).
