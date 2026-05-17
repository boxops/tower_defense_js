import { TOWER_DEFS } from './constants.js';
import { createProjectile, LaserBeam, TeslaArc, RailgunBeam } from './projectile.js';

export class Tower {
  constructor(col, row, type, grid) {
    this.col  = col;
    this.row  = row;
    this.type = type;
    this.grid = grid;

    const center = grid.cellCenter(col, row);
    this.x = center.x;
    this.y = center.y;

    this.level = 1;
    this._applyDef();

    this.fireCooldown  = 0;
    this.target        = null;
    this.angle         = 0;       // barrel rotation for renderer
    this.muzzleFlash   = 0;       // timer for flash effect
  }

  _applyDef() {
    const def = TOWER_DEFS[this.type];
    const lvl = def.levels[this.level];
    this.name         = def.name;
    this.damage       = lvl.damage;
    this.range        = lvl.range;
    this.fireRate     = lvl.fireRate;
    this.color        = def.color;
    this.glowColor    = def.glowColor;
    this.baseCost     = def.baseCost;
    this.damageType   = TOWER_DEFS[this.type].damageType ?? 'PHYSICAL';
    this.projectileType = def.projectileType;
    this.upgradeCost  = this.level < 3 ? def.levels[this.level + 1].cost : null;
  }

  upgrade() {
    if (this.level >= 3) return false;
    this.level++;
    this._applyDef();
    return true;
  }

  sellValue() {
    const def = TOWER_DEFS[this.type];
    let total = def.baseCost;
    for (let l = 2; l <= this.level; l++) total += def.levels[l].cost;
    return Math.floor(total * 0.6);
  }

  update(dt, game) {
    this.fireCooldown -= dt;
    if (this.muzzleFlash > 0) this.muzzleFlash -= dt;

    this._acquireTarget(game.enemies);

    if (this.target && this.fireCooldown <= 0) {
      this.angle = Math.atan2(this.target.y - this.y, this.target.x - this.x);
      this._fire(game);
      this.fireCooldown = 1 / this.fireRate;
      this.muzzleFlash  = 0.08;
    }
  }

  _acquireTarget(enemies) {
    // Validate current target
    if (this.target && !this.target.dead) {
      if (Math.hypot(this.target.x - this.x, this.target.y - this.y) <= this.range) return;
    }
    this.target = null;
    let best = null, bestProgress = -1;
    for (const e of enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - this.x, e.y - this.y) <= this.range && e.pathProgress > bestProgress) {
        best = e; bestProgress = e.pathProgress;
      }
    }
    this.target = best;
  }

  _fire(game) {
    // Default: spawn a homing projectile
    const p = createProjectile(this.projectileType, {
      x: this.x, y: this.y,
      target: this.target,
      damage: this.damage,
      damageType: this.damageType,
      tower: this,
    });
    game.projectiles.push(p);
  }
}

// ─── Laser Tower ──────────────────────────────────────────────────────────────
export class LaserTower extends Tower {
  constructor(col, row, grid) { super(col, row, 'LASER', grid); }

  _fire(game) {
    // Instant hit: apply damage immediately, then spawn a visual beam
    this.target.takeDamage(this.damage, this.damageType, game);
    game.spawnParticles(this.target.x, this.target.y, this.glowColor, 3, 25, 0.15);

    const beam = new LaserBeam({
      x: this.x, y: this.y,
      x2: this.target.x, y2: this.target.y,
      target: this.target,
      damage: 0,  // already applied
      damageType: this.damageType,
      type: 'LASER_BEAM',
      tower: this,
    });
    game.projectiles.push(beam);
  }
}

// ─── Plasma Tower ─────────────────────────────────────────────────────────────
export class PlasmaTower extends Tower {
  constructor(col, row, grid) { super(col, row, 'PLASMA', grid); }
  // Uses PlasmaProjectile from createProjectile — no override needed
}

// ─── Missile Tower ────────────────────────────────────────────────────────────
export class MissileTower extends Tower {
  constructor(col, row, grid) { super(col, row, 'MISSILE', grid); }
}

// ─── Cryo Tower ───────────────────────────────────────────────────────────────
export class CryoTower extends Tower {
  constructor(col, row, grid) { super(col, row, 'CRYO', grid); }
}

// ─── Tesla Tower ──────────────────────────────────────────────────────────────
export class TeslaTower extends Tower {
  constructor(col, row, grid) { super(col, row, 'TESLA', grid); }

  _fire(game) {
    const def = TOWER_DEFS.TESLA;
    const chainRadius = def.chainRadius;
    const maxChain    = def.chainCount;
    const stunDur     = def.stunDuration;

    const alreadyHit = new Set();
    const chainPoints = [{ x: this.x, y: this.y }];

    let current = this.target;
    for (let depth = 0; depth < maxChain && current; depth++) {
      if (alreadyHit.has(current)) break;
      alreadyHit.add(current);

      current.takeDamage(this.damage, this.damageType, game);
      current.applyStatus('stun', { timer: stunDur });
      chainPoints.push({ x: current.x, y: current.y });
      game.spawnParticles(current.x, current.y, this.glowColor, 4, 30, 0.2);

      // Find next chain target
      let next = null, bestDist = chainRadius;
      for (const e of game.enemies) {
        if (e.dead || alreadyHit.has(e)) continue;
        const d = Math.hypot(e.x - current.x, e.y - current.y);
        if (d < bestDist) { bestDist = d; next = e; }
      }
      current = next;
    }

    // Visual arc
    const arc = new TeslaArc({
      x: this.x, y: this.y,
      target: this.target,
      damage: 0,
      damageType: this.damageType,
      type: 'TESLA_ARC',
      tower: this,
      chainPoints,
    });
    game.projectiles.push(arc);
  }
}

// ─── Railgun Tower ────────────────────────────────────────────────────────────
export class RailgunTower extends Tower {
  constructor(col, row, grid) { super(col, row, 'RAILGUN', grid); }

  _fire(game) {
    // Fire a piercing beam along the current angle through all enemies in line
    const beam = new RailgunBeam({
      x: this.x, y: this.y,
      angle: this.angle,
      range: this.range,
      target: this.target,
      damage: this.damage,
      damageType: this.damageType,
      type: 'RAILGUN_BEAM',
      tower: this,
      game,
    });
    game.projectiles.push(beam);
    game.spawnParticles(this.x, this.y, this.glowColor, 4, 30, 0.18);
  }
}

// ─── Flamethrower Tower ───────────────────────────────────────────────────────
export class FlamethrowerTower extends Tower {
  constructor(col, row, grid) {
    super(col, row, 'FLAMETHROWER', grid);
    const def = TOWER_DEFS.FLAMETHROWER;
    this.burnDps      = def.burnDps;
    this.burnDuration = def.burnDuration;
  }

  // Target the closest enemy (not furthest-progressed) since short range
  _acquireTarget(enemies) {
    if (this.target && !this.target.dead) {
      if (Math.hypot(this.target.x - this.x, this.target.y - this.y) <= this.range) return;
    }
    this.target = null;
    let best = null, bestDist = Infinity;
    for (const e of enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d <= this.range && d < bestDist) {
        best = e; bestDist = d;
      }
    }
    this.target = best;
  }

  _fire(game) {
    const p = createProjectile('FLAME', {
      x: this.x, y: this.y,
      target: this.target,
      damage: this.damage,
      damageType: this.damageType,
      burnDps: this.burnDps,
      burnDuration: this.burnDuration,
      tower: this,
    });
    game.projectiles.push(p);
  }
}

// ─── Factory ──────────────────────────────────────────────────────────────────
export function createTower(type, col, row, grid) {
  switch (type) {
    case 'LASER':        return new LaserTower(col, row, grid);
    case 'PLASMA':       return new PlasmaTower(col, row, grid);
    case 'MISSILE':      return new MissileTower(col, row, grid);
    case 'CRYO':         return new CryoTower(col, row, grid);
    case 'TESLA':        return new TeslaTower(col, row, grid);
    case 'RAILGUN':      return new RailgunTower(col, row, grid);
    case 'FLAMETHROWER': return new FlamethrowerTower(col, row, grid);
    default: throw new Error(`Unknown tower type: ${type}`);
  }
}
