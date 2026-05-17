import { CELL_SIZE, COLS, ROWS, COLORS, GAME_WIDTH, GAME_HEIGHT, TOWER_DEFS, ENEMY_DEFS } from './constants.js';

export class Renderer {
  constructor(bgCtx, fgCtx) {
    this.bgCtx = bgCtx;
    this.fgCtx = fgCtx;
  }

  // ── Called once at startup (and on restart) ──────────────────────────────────
  drawBackground(grid, path) {
    const ctx = this.bgCtx;
    // Always reset state at the start so restarts are clean
    ctx.save();
    ctx.globalAlpha  = 1;
    ctx.shadowBlur   = 0;
    ctx.shadowColor  = 'transparent';
    ctx.lineCap      = 'butt';
    ctx.lineJoin     = 'miter';

    ctx.fillStyle = COLORS.BG;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this._drawGridLines(ctx, grid);
    this._drawPathLane(ctx, path);
    this._drawHexDecor(ctx);
    ctx.restore();
  }

  _drawGridLines(ctx, grid) {
    ctx.save();
    ctx.strokeStyle = COLORS.GRID_LINE;
    ctx.lineWidth   = 0.5;
    ctx.globalAlpha = 0.75;
    for (let c = 0; c <= COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * CELL_SIZE, 0);
      ctx.lineTo(c * CELL_SIZE, GAME_HEIGHT);
      ctx.stroke();
    }
    for (let r = 0; r <= ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * CELL_SIZE);
      ctx.lineTo(GAME_WIDTH, r * CELL_SIZE);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPathLane(ctx, path) {
    if (!path.points || path.points.length < 2) return;
    ctx.save();
    ctx.lineCap  = 'square';
    ctx.lineJoin = 'miter';

    // 1. Build the path shape once
    ctx.beginPath();
    ctx.moveTo(path.points[0].x, path.points[0].y);
    for (let i = 1; i < path.points.length; i++) ctx.lineTo(path.points[i].x, path.points[i].y);

    // 2. Wide dark corridor fill
    ctx.lineWidth   = CELL_SIZE * 0.9;
    ctx.strokeStyle = COLORS.PATH;
    ctx.stroke();

    // 3. Narrow center line for depth
    ctx.lineWidth   = CELL_SIZE * 0.3;
    ctx.strokeStyle = COLORS.PATH_MID;
    ctx.stroke();

    // 4. Glowing edge lines (reset path first)
    ctx.beginPath();
    ctx.moveTo(path.points[0].x, path.points[0].y);
    for (let i = 1; i < path.points.length; i++) ctx.lineTo(path.points[i].x, path.points[i].y);
    ctx.shadowColor = COLORS.PATH_GLOW;
    ctx.shadowBlur  = 18;
    ctx.strokeStyle = COLORS.PATH_EDGE;
    ctx.lineWidth   = 3;
    ctx.stroke();

    ctx.restore();
  }

  _drawHexDecor(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = '#5577ff';
    ctx.lineWidth   = 1;
    const s = 14;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cx = c * CELL_SIZE + CELL_SIZE / 2;
        const cy = r * CELL_SIZE + CELL_SIZE / 2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6;
          const px = cx + s * Math.cos(a);
          const py = cy + s * Math.sin(a);
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ── Per-frame render ─────────────────────────────────────────────────────────
  render(game) {
    const ctx = this.fgCtx;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.shadowBlur  = 0;
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Hover highlight (placement preview)
    if (game.hoverCell && game.selectedTowerType) {
      this._drawCellHighlight(ctx, game.hoverCell, game.grid.canBuild(game.hoverCell.col, game.hoverCell.row));
    }

    // Range circle for selected tower
    if (game.selectedTower) this._drawRangeCircle(ctx, game.selectedTower);

    // Draw order: towers → enemies → projectiles → particles
    for (const t of game.towers)      this._drawTower(ctx, t, t === game.selectedTower);
    for (const e of game.enemies)     this._drawEnemy(ctx, e);
    for (const p of game.projectiles) this._drawProjectile(ctx, p);
    for (const p of game.particles)   this._drawParticle(ctx, p);

    // "Waiting for wave" info drawn on canvas
    if (!game.waveManager.active && game.waveManager.waveNumber === 0 && game.towers.length === 0) {
      this._drawIdleHint(ctx);
    }

    ctx.restore();
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────
  _withGlow(ctx, color, blur, fn) {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur  = blur;
    fn();
    ctx.restore();
  }

  _drawCellHighlight(ctx, cell, canBuild) {
    const x = cell.col * CELL_SIZE;
    const y = cell.row * CELL_SIZE;
    ctx.save();
    ctx.fillStyle = canBuild ? 'rgba(0,255,136,0.18)' : 'rgba(255,50,50,0.18)';
    ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
    ctx.strokeStyle = canBuild ? 'rgba(0,255,136,0.85)' : 'rgba(255,50,50,0.85)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);
    ctx.restore();
  }

  _drawRangeCircle(ctx, tower) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(tower.x, tower.y, tower.range, 0, Math.PI * 2);
    ctx.fillStyle   = 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth   = 1;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  _drawTower(ctx, tower, selected) {
    const { x, y, angle, level } = tower;
    const glowBlur = 12 + level * 6;

    ctx.save();

    // Range highlight when selected
    if (selected) {
      ctx.beginPath();
      ctx.arc(x, y, tower.range, 0, Math.PI * 2);
      ctx.strokeStyle = tower.glowColor;
      ctx.globalAlpha = 0.2;
      ctx.lineWidth   = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Platform base with glow
    ctx.shadowColor = tower.glowColor;
    ctx.shadowBlur  = selected ? glowBlur + 10 : glowBlur;
    ctx.fillStyle   = selected ? '#ffffff' : tower.color;
    const ps = 14 + level * 3;
    this._drawDiamond(ctx, x, y, ps);

    // Barrel
    ctx.shadowBlur = 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = tower.color;
    const blen = 14 + level * 3;
    ctx.fillRect(2, -3, blen, 6);
    // Muzzle flash
    if (tower.muzzleFlash > 0) {
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur  = 20;
      ctx.fillStyle   = '#ffffff';
      ctx.fillRect(blen + 2, -4, 7, 8);
    }
    ctx.restore();

    ctx.restore();

    // Level pips (no shadow needed)
    for (let i = 0; i < tower.level; i++) {
      ctx.fillStyle = tower.glowColor;
      ctx.beginPath();
      ctx.arc(x - 6 + i * 6, y + 16, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawDiamond(ctx, x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x,          y - size);
    ctx.lineTo(x + size,   y);
    ctx.lineTo(x,          y + size);
    ctx.lineTo(x - size,   y);
    ctx.closePath();
    ctx.fill();
  }

  _drawEnemy(ctx, enemy) {
    const { x, y, type, hitFlash } = enemy;
    const size = enemy.size;

    ctx.save();

    // Status rings
    if (enemy.statusEffects?.stun?.timer > 0) {
      ctx.strokeStyle = '#ffee00';
      ctx.lineWidth   = 2;
      ctx.beginPath(); ctx.arc(x, y, size + 6, 0, Math.PI * 2); ctx.stroke();
    }
    if (enemy.statusEffects?.slow) {
      ctx.fillStyle = 'rgba(68,170,255,0.28)';
      ctx.beginPath(); ctx.arc(x, y, size + 4, 0, Math.PI * 2); ctx.fill();
    }
    if (enemy.statusEffects?.burn) {
      ctx.strokeStyle = '#ff6600';
      ctx.lineWidth   = 1.5;
      ctx.beginPath(); ctx.arc(x, y, size + 5, 0, Math.PI * 2); ctx.stroke();
    }

    // Body with glow
    ctx.shadowColor = hitFlash > 0 ? '#ffffff' : enemy.glowColor;
    ctx.shadowBlur  = hitFlash > 0 ? 24 : 12;
    ctx.fillStyle   = hitFlash > 0 ? '#ffffff' : enemy.color;
    this._drawEnemyShape(ctx, type, x, y, size, enemy.angle);

    ctx.restore();

    // HP bar (no shadow)
    ctx.save();
    const bw = Math.max(size * 2.8, 30), bh = 4;
    const bx = x - bw / 2, by = y - size - 12;
    ctx.fillStyle = '#111';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#222'; ctx.fillRect(bx, by, bw, bh);
    const ratio = enemy.hpRatio();
    ctx.fillStyle = ratio > 0.6 ? COLORS.HP_HIGH : ratio > 0.3 ? COLORS.HP_MID : COLORS.HP_LOW;
    ctx.fillRect(bx, by, bw * ratio, bh);
    ctx.restore();

    // Healer cross
    if (type === 'HEALER') {
      ctx.save();
      ctx.fillStyle = 'rgba(255,136,204,0.9)';
      ctx.fillRect(x - 1.5, y - 6, 3, 12);
      ctx.fillRect(x - 6, y - 1.5, 12, 3);
      ctx.restore();
    }

    // Boss name
    if (enemy.isBoss) {
      ctx.save();
      ctx.font        = 'bold 10px monospace';
      ctx.fillStyle   = '#ffaa00';
      ctx.textAlign   = 'center';
      ctx.fillText(enemy.name.toUpperCase(), x, by - 4);
      ctx.restore();
    }
  }

  _drawEnemyShape(ctx, type, x, y, size, angle) {
    switch (type) {
      case 'GRUNT': {
        ctx.beginPath();
        ctx.moveTo(x,          y - size);
        ctx.lineTo(x + size,   y);
        ctx.lineTo(x,          y + size);
        ctx.lineTo(x - size,   y);
        ctx.closePath(); ctx.fill();
        break;
      }
      case 'SPEEDER': {
        ctx.save();
        ctx.translate(x, y); ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(size * 1.5, 0);
        ctx.lineTo(-size,      -size * 0.65);
        ctx.lineTo(-size,       size * 0.65);
        ctx.closePath(); ctx.fill();
        ctx.restore();
        break;
      }
      case 'ARMORED': {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a  = (Math.PI / 3) * i - Math.PI / 6;
          const px = x + size * Math.cos(a);
          const py = y + size * Math.sin(a);
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
        // Armor cross-hatch overlay
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'HEALER': {
        ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'BEHEMOTH': {
        // Large square
        ctx.fillRect(x - size, y - size, size * 2, size * 2);
        // Dark inner core
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(x - size * 0.5, y - size * 0.5, size, size);
        ctx.restore();
        break;
      }
    }
  }

  _drawProjectile(ctx, p) {
    ctx.save();

    if (p.type === 'LASER_BEAM') {
      const alpha = Math.min(1, (p.lifetime ?? 0) / 0.05);
      ctx.shadowColor = p.glowColor;
      ctx.shadowBlur  = 14;
      ctx.strokeStyle = p.color;
      ctx.lineWidth   = 2.5;
      ctx.globalAlpha = alpha;
      ctx.lineCap     = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x2 ?? p.x, p.y2 ?? p.y);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (p.type === 'TESLA_ARC') {
      if (!p.chainPoints || p.chainPoints.length < 2) { ctx.restore(); return; }
      const alpha = Math.min(1, (p.lifetime ?? 0) / 0.08);
      ctx.shadowColor = p.glowColor;
      ctx.shadowBlur  = 18;
      ctx.strokeStyle = p.color;
      ctx.lineWidth   = 2;
      ctx.globalAlpha = alpha;
      ctx.lineCap     = 'round';
      for (let i = 0; i < p.chainPoints.length - 1; i++) {
        const a = p.chainPoints[i], b = p.chainPoints[i + 1];
        const mx = (a.x + b.x) / 2 + (Math.random() - 0.5) * 22;
        const my = (a.y + b.y) / 2 + (Math.random() - 0.5) * 22;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Homing projectile — main dot
    ctx.shadowColor = p.glowColor;
    ctx.shadowBlur  = 12;
    ctx.fillStyle   = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();

    // Motion trail (drawn without shadow to avoid performance hit)
    ctx.shadowBlur  = 0;
    const dx = p.x - (p.prevX ?? p.x);
    const dy = p.y - (p.prevY ?? p.y);
    if (Math.hypot(dx, dy) > 1) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth   = p.radius * 0.9;
      ctx.globalAlpha = 0.35;
      ctx.lineCap     = 'round';
      ctx.beginPath();
      ctx.moveTo(p.prevX ?? p.x, p.prevY ?? p.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawIdleHint(ctx) {
    ctx.save();
    const cx = GAME_WIDTH / 2, cy = GAME_HEIGHT / 2;
    ctx.font        = '13px monospace';
    ctx.textAlign   = 'center';
    ctx.fillStyle   = 'rgba(100,140,255,0.7)';
    ctx.fillText('← Select a tower from the panel, then click to place it', cx, cy - 12);
    ctx.fillStyle   = 'rgba(100,140,255,0.4)';
    ctx.fillText('Press SPACE or click ▶ Send Wave when ready', cx, cy + 12);
    ctx.restore();
  }

  _drawParticle(ctx, p) {
    ctx.save();
    ctx.globalAlpha = p.alpha();
    ctx.fillStyle   = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.5, p.radius * p.alpha()), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
