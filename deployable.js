import { DEPLOYABLE_DEFS } from './constants.js';

export class Deployable {
  constructor(type, col, row, grid) {
    this.type = type;
    this.col  = col;
    this.row  = row;

    const center = grid.cellCenter(col, row);
    this.x = center.x;
    this.y = center.y;

    const def = DEPLOYABLE_DEFS[type];
    this.hp           = def.hp ?? null;
    this.maxHp        = def.maxHp ?? null;
    this.damage       = def.damage ?? 0;
    this.splashRadius = def.splashRadius ?? 0;
    this.triggerRadius = def.triggerRadius ?? 0;
    this.singleUse    = def.singleUse ?? true;
    this.color        = def.color;
    this.glowColor    = def.glowColor;

    this.dead        = false;
    this.triggered   = false;
    this.timer       = 0;
    this.exploding   = false;
    this.explodeTimer = 0;
  }

  update(dt, game) {
    if (this.dead) return;

    if (this.exploding) {
      this.explodeTimer -= dt;
      if (this.explodeTimer <= 0) this.dead = true;
      return;
    }

    switch (this.type) {
      case 'MINE':    this._updateMine(dt, game);    break;
      case 'BARRIER': this._updateBarrier(dt, game); break;
      case 'GRENADE': this._updateGrenade(dt, game); break;
    }
  }

  _updateMine(dt, game) {
    for (const e of game.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - this.x, e.y - this.y) <= this.triggerRadius) {
        this._explode(game);
        return;
      }
    }
  }

  _updateBarrier(dt, game) {
    // Tick cooldowns
    for (const e of game.enemies) {
      if (e._barrierCooldown > 0) {
        e._barrierCooldown -= dt;
        if (e._barrierCooldown < 0) e._barrierCooldown = 0;
      }
    }

    for (const e of game.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - this.x, e.y - this.y) <= 22) {
        if (!e._barrierCooldown || e._barrierCooldown <= 0) {
          const def = DEPLOYABLE_DEFS.BARRIER;
          e.takeDamage(def.damageOnEntry, 'ENERGY', game);
          this.hp -= 30;
          e._barrierCooldown = 0.6;
          game.spawnParticles(e.x, e.y, this.glowColor, 6, 40, 0.25);
          game.spawnParticles(this.x, this.y, this.color, 4, 30, 0.2);

          if (this.hp <= 0) {
            this.hp = 0;
            this.exploding   = true;
            this.explodeTimer = 0.3;
            game.grid.removeTower(this.col, this.row);
            return;
          }
        }
      }
    }
  }

  _updateGrenade(dt, game) {
    const def = DEPLOYABLE_DEFS.GRENADE;
    this.timer += dt;
    if (this.timer >= def.fuseTime) {
      this._explode(game);
    }
  }

  _explode(game) {
    this.triggered   = true;
    this.exploding   = true;
    this.explodeTimer = 0.4;

    // Damage all enemies within splashRadius with distance falloff
    for (const e of game.enemies) {
      if (e.dead) continue;
      const dist = Math.hypot(e.x - this.x, e.y - this.y);
      if (dist <= this.splashRadius) {
        const falloff = 1 - (dist / this.splashRadius) * 0.5;
        e.takeDamage(Math.ceil(this.damage * falloff), 'EXPLOSIVE', game);
      }
    }

    // Spawn explosion particles
    game.spawnParticles(this.x, this.y, this.glowColor, 20, 80, 0.5);
    game.spawnParticles(this.x, this.y, '#ffffff',      12, 60, 0.35);

    if (this.singleUse && this.type !== 'BARRIER') {
      game.grid.removeTower(this.col, this.row);
    }
  }

  sellValue() {
    return Math.floor(DEPLOYABLE_DEFS[this.type].cost * 0.5);
  }
}
