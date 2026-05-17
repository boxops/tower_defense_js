import { PROJECTILE_DEFS, TOWER_DEFS } from './constants.js';

// ─── Base Projectile ──────────────────────────────────────────────────────────
export class Projectile {
  constructor({ x, y, target, damage, damageType, type, tower }) {
    this.x          = x;
    this.y          = y;
    this.target     = target;
    this.damage     = damage;
    this.damageType = damageType;
    this.type       = type;
    this.tower      = tower;
    this.dead       = false;

    const def = PROJECTILE_DEFS[type];
    this.color     = def.color;
    this.glowColor = def.glowColor;
    this.radius    = def.radius;
    this.speed     = def.speed ?? 0;

    // For renderer trail
    this.prevX = x;
    this.prevY = y;
  }

  update(dt, game) {}
}

// ─── Homing Projectile (Plasma, Missile, Cryo) ────────────────────────────────
export class HomingProjectile extends Projectile {
  constructor(opts) { super(opts); }

  update(dt, game) {
    if (this.target.dead) { this.dead = true; return; }

    const dx   = this.target.x - this.x;
    const dy   = this.target.y - this.y;
    const dist = Math.hypot(dx, dy);
    const step = this.speed * dt;

    if (dist <= step + 1) {
      this._onImpact(this.target, game);
      this.dead = true;
    } else {
      this.prevX = this.x;
      this.prevY = this.y;
      this.x += (dx / dist) * step;
      this.y += (dy / dist) * step;
    }
  }

  _onImpact(enemy, game) {
    enemy.takeDamage(this.damage, this.damageType, game);
    this._applyEffect(enemy, game);
  }

  _applyEffect(enemy, game) {}
}

// Plasma — AoE splash
export class PlasmaProjectile extends HomingProjectile {
  constructor(opts) {
    super(opts);
    this.splashRadius = TOWER_DEFS.PLASMA.splashRadius;
  }

  _onImpact(primaryEnemy, game) {
    const ix = this.target.x, iy = this.target.y;
    for (const e of game.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - ix, e.y - iy) <= this.splashRadius) {
        e.takeDamage(this.damage, this.damageType, game);
      }
    }
    // Spawn explosion particles
    game.spawnParticles(ix, iy, this.glowColor, 12, 60, 0.5);
  }
}

// Missile — homing + burn
export class MissileProjectile extends HomingProjectile {
  constructor(opts) {
    super(opts);
    const def = TOWER_DEFS.MISSILE;
    this.burnDps      = def.burnDps;
    this.burnDuration = def.burnDuration;
  }

  _applyEffect(enemy, game) {
    enemy.applyStatus('burn', { dps: this.burnDps, timer: this.burnDuration });
    game.spawnParticles(enemy.x, enemy.y, '#ff6600', 6, 40, 0.3);
  }
}

// Cryo — homing + slow
export class CryoProjectile extends HomingProjectile {
  constructor(opts) {
    super(opts);
    const def = TOWER_DEFS.CRYO;
    this.slowFactor   = def.slowFactor;
    this.slowDuration = def.slowDuration;
  }

  _applyEffect(enemy, game) {
    enemy.applyStatus('slow', { factor: this.slowFactor, timer: this.slowDuration });
    game.spawnParticles(enemy.x, enemy.y, '#88ccff', 5, 30, 0.25);
  }
}

// Flame — homing + burn (flamethrower)
export class FlameProjectile extends HomingProjectile {
  constructor(opts) {
    super(opts);
    const def = TOWER_DEFS.FLAMETHROWER;
    this.burnDps      = opts.burnDps ?? def.burnDps;
    this.burnDuration = opts.burnDuration ?? def.burnDuration;
  }

  _applyEffect(enemy, game) {
    enemy.applyStatus('burn', { dps: this.burnDps, timer: this.burnDuration });
    game.spawnParticles(enemy.x, enemy.y, '#ff4400', 5, 35, 0.28);
    game.spawnParticles(enemy.x, enemy.y, '#ffaa00', 3, 20, 0.2);
  }
}

// ─── Instant Beam (Laser) ─────────────────────────────────────────────────────
export class LaserBeam extends Projectile {
  constructor(opts) {
    super(opts);
    const def  = PROJECTILE_DEFS.LASER_BEAM;
    this.lifetime = def.lifetime;
    this.x2 = opts.target.x;
    this.y2 = opts.target.y;
  }

  update(dt, game) {
    this.lifetime -= dt;
    if (this.lifetime <= 0) this.dead = true;
  }
}

// ─── Railgun Beam — piercing line shot ───────────────────────────────────────
export class RailgunBeam extends Projectile {
  constructor(opts) {
    super(opts);
    const def = PROJECTILE_DEFS.RAILGUN_BEAM;
    this.lifetime = def.lifetime;
    // Direction from tower angle
    const angle = opts.angle ?? 0;
    const range  = opts.range ?? 240;
    this.x2 = opts.x + Math.cos(angle) * range;
    this.y2 = opts.y + Math.sin(angle) * range;
    this.angle = angle;
    this.range = range;
    // Hit all enemies along the beam line on creation
    this._hitEnemies(opts.game, opts.x, opts.y, angle, range, opts.damage, opts.damageType);
  }

  _hitEnemies(game, ox, oy, angle, range, damage, damageType) {
    if (!game) return;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    for (const e of game.enemies) {
      if (e.dead) continue;
      // Vector from origin to enemy
      const ex = e.x - ox;
      const ey = e.y - oy;
      // Projection along beam
      const proj = ex * dx + ey * dy;
      if (proj < 0 || proj > range) continue;
      // Perpendicular distance
      const perpDist = Math.abs(ex * dy - ey * dx);
      if (perpDist <= 12) {
        e.takeDamage(damage, damageType, game);
        game.spawnParticles(e.x, e.y, '#ff8800', 5, 40, 0.25);
      }
    }
  }

  update(dt, game) {
    this.lifetime -= dt;
    if (this.lifetime <= 0) this.dead = true;
  }
}

// ─── Tesla Arc (instant chain) ────────────────────────────────────────────────
export class TeslaArc extends Projectile {
  constructor(opts) {
    super(opts);
    const def       = PROJECTILE_DEFS.TESLA_ARC;
    this.lifetime   = def.lifetime;
    this.chainPoints = opts.chainPoints ?? [];  // [{x,y}] pairs for drawing zigzag
  }

  update(dt, game) {
    this.lifetime -= dt;
    if (this.lifetime <= 0) this.dead = true;
  }
}

// ─── Factory helper ───────────────────────────────────────────────────────────
export function createProjectile(type, opts) {
  switch (type) {
    case 'PLASMA_ORB':   return new PlasmaProjectile({ ...opts, type });
    case 'MISSILE':      return new MissileProjectile({ ...opts, type });
    case 'CRYO_SHARD':   return new CryoProjectile({ ...opts, type });
    case 'LASER_BEAM':   return new LaserBeam({ ...opts, type });
    case 'TESLA_ARC':    return new TeslaArc({ ...opts, type });
    case 'RAILGUN_BEAM': return new RailgunBeam({ ...opts, type });
    case 'FLAME':        return new FlameProjectile({ ...opts, type });
    default:             return new HomingProjectile({ ...opts, type });
  }
}
