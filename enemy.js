import { ENEMY_DEFS } from './constants.js';

export class Enemy {
  constructor(type, path, diff = null) {
    this.type         = type;
    this.path         = path;
    this.pathProgress = 0;
    this.diff         = diff;

    const def = ENEMY_DEFS[type];
    this.name    = def.name;
    this.maxHp   = def.hp;
    this.hp      = def.hp;
    this.speed   = def.speed;
    this.armor   = def.armor;
    this.reward  = def.reward;
    this.color   = def.color;
    this.glowColor = def.glowColor;
    this.size    = def.size;
    this.isBoss  = def.isBoss || false;

    // Difficulty scaling applied once at construction
    this.slowResistance = 0;
    this.regenRate      = 0;
    if (diff) this._applyDifficulty(diff);

    this.statusEffects = {};
    this.dead    = false;
    this.reached = false;

    const pos = path.getPosition(0);
    this.x = pos.x;
    this.y = pos.y;
    this.angle   = 0;
    this.hitFlash = 0;
  }

  _applyDifficulty(diff) {
    this.maxHp  = Math.ceil(this.maxHp  * diff.enemyHpMult);
    this.hp     = this.maxHp;
    this.speed *= diff.enemySpeedMult;
    this.armor  = Math.ceil(this.armor  * diff.enemyArmorMult);
    this.reward = Math.ceil(this.reward * diff.goldRewardMult);
    this.slowResistance = diff.slowResistance ?? 0;
    this.regenRate      = diff.regenRate      ?? 0;
  }

  update(dt, game) {
    if (this.dead) return;

    this._tickStatusEffects(dt, game);
    if (this.dead) return;

    // HP regeneration (NG++ mechanic)
    if (this.regenRate > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + this.regenRate * dt);
    }

    // Stun: skip movement
    if (this.statusEffects.stun?.timer > 0) {
      this.statusEffects.stun.timer -= dt;
      if (this.hitFlash > 0) this.hitFlash -= dt;
      return;
    }

    const effectiveSpeed = this.speed * this._getSlowFactor();
    this.pathProgress += (effectiveSpeed * dt) / this.path.totalLength;

    if (this.pathProgress >= 1) {
      this.reached = true;
      this.dead    = true;
      game.lives  -= this.isBoss ? 5 : 1;
      game.lives   = Math.max(0, game.lives);
      return;
    }

    const pos  = this.path.getPosition(this.pathProgress);
    this.angle = this.path.getAngle(this.pathProgress);
    this.x     = pos.x;
    this.y     = pos.y;

    if (this.hitFlash > 0) this.hitFlash -= dt;
  }

  takeDamage(amount, damageType, game) {
    if (this.dead) return;

    let effective = Math.max(0, amount - this.armor);
    if (damageType === 'ENERGY') {
      effective = amount * (ENEMY_DEFS[this.type].energyVulnerability ?? 1.0);
    }

    this.hp -= effective;
    this.hitFlash = 0.1;

    if (this.hp <= 0) {
      this.hp   = 0;
      this.dead = true;
      game.gold  += this.reward;
      game.score += Math.ceil(this.reward * 10 * (game.scoreMult ?? 1));
      game.spawnCoinAnimation(this.x, this.y, this.reward);
      this.onDeath(game);
    }
  }

  onDeath(game) {}

  applyStatus(effect, params) {
    switch (effect) {
      case 'slow': {
        if (this._isSlowImmune()) return;
        const res = this.slowResistance ?? 0;
        if (res >= 1) return;
        // Resistance dampens the slow: res=0.5 halves the speed reduction
        const adjustedFactor = res > 0
          ? 1 - (1 - params.factor) * (1 - res)
          : params.factor;
        // Only apply if it's a stronger slow than current
        if (!this.statusEffects.slow || adjustedFactor < this.statusEffects.slow.factor) {
          this.statusEffects.slow = { factor: adjustedFactor, timer: params.timer };
        }
        break;
      }
      case 'burn':
        this.statusEffects.burn = { dps: params.dps, timer: params.timer };
        break;
      case 'stun':
        this.statusEffects.stun = { timer: params.timer };
        break;
    }
  }

  _tickStatusEffects(dt, game) {
    const fx = this.statusEffects;
    if (fx.slow)  { fx.slow.timer  -= dt; if (fx.slow.timer  <= 0) delete fx.slow;  }
    if (fx.stun)  { fx.stun.timer  -= dt; if (fx.stun.timer  <= 0) delete fx.stun;  }
    if (fx.burn)  {
      this.hp -= fx.burn.dps * dt;
      fx.burn.timer -= dt;
      if (fx.burn.timer <= 0) delete fx.burn;
      if (this.hp <= 0 && !this.dead) {
        this.hp   = 0;
        this.dead = true;
        game.gold  += this.reward;
        game.score += Math.ceil(this.reward * 10 * (game.scoreMult ?? 1));
        game.spawnCoinAnimation(this.x, this.y, this.reward);
        this.onDeath(game);
      }
    }
  }

  _getSlowFactor() {
    return this.statusEffects.slow ? this.statusEffects.slow.factor : 1;
  }

  _isSlowImmune() { return false; }

  hpRatio() { return Math.max(0, this.hp / this.maxHp); }
}

// ─── Speeder: periodic slow immunity ─────────────────────────────────────────
class Speeder extends Enemy {
  constructor(path, diff) {
    super('SPEEDER', path, diff);
    const def = ENEMY_DEFS.SPEEDER;
    this._immunityInterval  = def.slowImmunityInterval;
    this._immunityDuration  = def.slowImmunityDuration;
    this._immunityTimer     = 0;
    this._immunityCountdown = this._immunityInterval;
    this._immune = false;
  }

  update(dt, game) {
    if (this._immune) {
      this._immunityTimer -= dt;
      if (this._immunityTimer <= 0) {
        this._immune = false;
        this._immunityCountdown = this._immunityInterval;
        delete this.statusEffects.slow;
      }
    } else {
      this._immunityCountdown -= dt;
      if (this._immunityCountdown <= 0) {
        this._immune = true;
        this._immunityTimer = this._immunityDuration;
        delete this.statusEffects.slow;
      }
    }
    super.update(dt, game);
  }

  _isSlowImmune() { return this._immune; }
}

// ─── Armored ──────────────────────────────────────────────────────────────────
class Armored extends Enemy {
  constructor(path, diff) { super('ARMORED', path, diff); }
}

// ─── Healer ───────────────────────────────────────────────────────────────────
class Healer extends Enemy {
  constructor(path, diff) {
    super('HEALER', path, diff);
    const def = ENEMY_DEFS.HEALER;
    this._healRadius  = def.healRadius;
    this._healAmount  = def.healAmount;
    this._healCooldown = 0;
  }

  update(dt, game) {
    super.update(dt, game);
    if (this.dead) return;
    this._healCooldown -= dt;
    if (this._healCooldown <= 0) {
      this._healNearestAlly(game.enemies);
      this._healCooldown = 1.5;
    }
  }

  _healNearestAlly(enemies) {
    let best = null, bestDist = this._healRadius;
    for (const e of enemies) {
      if (e === this || e.dead || e.hp >= e.maxHp) continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d < bestDist) { bestDist = d; best = e; }
    }
    if (best) best.hp = Math.min(best.maxHp, best.hp + this._healAmount);
  }
}

// ─── Behemoth: boss, splits on death ─────────────────────────────────────────
class Behemoth extends Enemy {
  constructor(path, diff) { super('BEHEMOTH', path, diff); }

  onDeath(game) {
    for (let i = 0; i < 3; i++) {
      const g = EnemyFactory.create('GRUNT', this.path, this.diff);
      g.pathProgress = this.pathProgress;
      const pos = this.path.getPosition(this.pathProgress);
      g.x = pos.x + (Math.random() - 0.5) * 20;
      g.y = pos.y + (Math.random() - 0.5) * 20;
      game.enemies.push(g);
    }
  }
}

// ─── Factory ──────────────────────────────────────────────────────────────────
export const EnemyFactory = {
  create(type, path, diff = null) {
    switch (type) {
      case 'SPEEDER':  return new Speeder(path, diff);
      case 'ARMORED':  return new Armored(path, diff);
      case 'HEALER':   return new Healer(path, diff);
      case 'BEHEMOTH': return new Behemoth(path, diff);
      default:         return new Enemy('GRUNT', path, diff);
    }
  },
};
