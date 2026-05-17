import { CELL_SIZE, COLS, ROWS, COLORS, GAME_WIDTH, GAME_HEIGHT, TOWER_DEFS, DEPLOYABLE_DEFS } from './constants.js';

export class Renderer {
  constructor(bgCtx, fgCtx) {
    this.bgCtx = bgCtx;
    this.fgCtx = fgCtx;
  }

  // ── Background (drawn once) ──────────────────────────────────────────────────
  drawBackground(grid, path) {
    const ctx = this.bgCtx;
    ctx.save();
    ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
    ctx.fillStyle = COLORS.BG;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this._drawGridLines(ctx, grid);
    this._drawPathLane(ctx, path);
    this._drawHexDecor(ctx);
    ctx.restore();
  }

  _drawGridLines(ctx, grid) {
    ctx.save();
    ctx.strokeStyle = COLORS.GRID_LINE; ctx.lineWidth = 0.5; ctx.globalAlpha = 0.75;
    for (let c = 0; c <= COLS; c++) {
      ctx.beginPath(); ctx.moveTo(c * CELL_SIZE, 0); ctx.lineTo(c * CELL_SIZE, GAME_HEIGHT); ctx.stroke();
    }
    for (let r = 0; r <= ROWS; r++) {
      ctx.beginPath(); ctx.moveTo(0, r * CELL_SIZE); ctx.lineTo(GAME_WIDTH, r * CELL_SIZE); ctx.stroke();
    }
    ctx.restore();
  }

  _drawPathLane(ctx, path) {
    if (!path.points || path.points.length < 2) return;
    ctx.save();
    ctx.lineCap = 'square'; ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(path.points[0].x, path.points[0].y);
    for (let i = 1; i < path.points.length; i++) ctx.lineTo(path.points[i].x, path.points[i].y);
    ctx.lineWidth = CELL_SIZE * 0.9; ctx.strokeStyle = COLORS.PATH; ctx.stroke();
    ctx.lineWidth = CELL_SIZE * 0.3; ctx.strokeStyle = COLORS.PATH_MID; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(path.points[0].x, path.points[0].y);
    for (let i = 1; i < path.points.length; i++) ctx.lineTo(path.points[i].x, path.points[i].y);
    ctx.shadowColor = COLORS.PATH_GLOW; ctx.shadowBlur = 18;
    ctx.strokeStyle = COLORS.PATH_EDGE; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  _drawHexDecor(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.12; ctx.strokeStyle = '#5577ff'; ctx.lineWidth = 1;
    const s = 14;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cx = c * CELL_SIZE + CELL_SIZE / 2;
        const cy = r * CELL_SIZE + CELL_SIZE / 2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6;
          i === 0 ? ctx.moveTo(cx + s * Math.cos(a), cy + s * Math.sin(a))
                  : ctx.lineTo(cx + s * Math.cos(a), cy + s * Math.sin(a));
        }
        ctx.closePath(); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ── Per-frame render ─────────────────────────────────────────────────────────
  render(game) {
    const ctx = this.fgCtx;
    const t   = Date.now() * 0.001;
    ctx.save();
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    if (game.hoverCell && (game.selectedTowerType || game.selectedDeployableType))
      this._drawCellHighlight(ctx, game.hoverCell, game.grid.canBuild(game.hoverCell.col, game.hoverCell.row));

    if (game.selectedTower) {
      this._drawRangeCircle(ctx, game.selectedTower, true);
    } else if (game.settings?.rangeOnHover && game.hoverTower) {
      this._drawRangeCircle(ctx, game.hoverTower, false);
    }

    for (const t2 of game.towers)      this._drawTower(ctx, t2, t2 === game.selectedTower, t);
    for (const d  of game.deployables) this._drawDeployable(ctx, d, t);
    for (const e  of game.enemies)     this._drawEnemy(ctx, e, t);
    for (const p  of game.projectiles) this._drawProjectile(ctx, p);
    for (const p  of game.particles)   this._drawParticle(ctx, p);

    if (!game.waveManager.active && game.waveManager.waveNumber === 0 && game.towers.length === 0)
      this._drawIdleHint(ctx);

    ctx.restore();
  }

  // ── Shared helpers ───────────────────────────────────────────────────────────
  _drawCellHighlight(ctx, cell, canBuild) {
    const x = cell.col * CELL_SIZE, y = cell.row * CELL_SIZE;
    ctx.save();
    ctx.fillStyle   = canBuild ? 'rgba(0,255,136,0.15)' : 'rgba(255,50,50,0.15)';
    ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
    ctx.strokeStyle = canBuild ? 'rgba(0,255,136,0.9)' : 'rgba(255,50,50,0.9)';
    ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);
    ctx.restore();
  }

  _drawRangeCircle(ctx, tower, selected) {
    ctx.save();
    ctx.beginPath(); ctx.arc(tower.x, tower.y, tower.range, 0, Math.PI * 2);
    ctx.fillStyle = selected ? 'rgba(255,255,255,0.03)' : tower.color + '0d';
    ctx.fill();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = selected ? 'rgba(255,255,255,0.25)' : tower.color + '66';
    ctx.lineWidth = 1; ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  _drawLevelArcs(ctx, x, y, r, level, glowColor) {
    for (let i = 0; i < level; i++) {
      const a0 = Math.PI * 0.62 + i * (Math.PI * 0.38);
      ctx.save();
      ctx.strokeStyle = glowColor; ctx.shadowColor = glowColor; ctx.shadowBlur = 8;
      ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y, r + 6, a0, a0 + Math.PI * 0.24); ctx.stroke();
      ctx.restore();
    }
  }

  _hexPath(ctx, cx, cy, r, startAngle = -Math.PI / 6) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + startAngle;
      i === 0 ? ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
              : ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    ctx.closePath();
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // TOWER DRAWING
  // ══════════════════════════════════════════════════════════════════════════════

  _drawTower(ctx, tower, selected, t) {
    switch (tower.type) {
      case 'LASER':        this._drawLaserTower(ctx, tower, selected, t);        break;
      case 'PLASMA':       this._drawPlasmaTower(ctx, tower, selected, t);       break;
      case 'MISSILE':      this._drawMissileTower(ctx, tower, selected, t);      break;
      case 'CRYO':         this._drawCryoTower(ctx, tower, selected, t);         break;
      case 'TESLA':        this._drawTeslaTower(ctx, tower, selected, t);        break;
      case 'RAILGUN':      this._drawRailgunTower(ctx, tower, selected, t);      break;
      case 'FLAMETHROWER': this._drawFlamethrowerTower(ctx, tower, selected, t); break;
    }
  }

  // ── LASER — hexagonal platform, twin/triple needle barrels ──────────────────
  _drawLaserTower(ctx, tower, selected, t) {
    const { x, y, angle, level, color, glowColor, muzzleFlash } = tower;
    const baseR = 11 + level * 1.5;

    ctx.save();
    // Outer glow ring
    ctx.beginPath(); ctx.arc(x, y, baseR + 8, 0, Math.PI * 2);
    ctx.strokeStyle = glowColor; ctx.globalAlpha = selected ? 0.3 : 0.1; ctx.lineWidth = 1; ctx.stroke();
    ctx.globalAlpha = 1;

    // Hex base
    ctx.shadowColor = glowColor; ctx.shadowBlur = selected ? 24 : 12;
    this._hexPath(ctx, x, y, baseR + 1);
    ctx.fillStyle = '#06061e'; ctx.fill();
    ctx.strokeStyle = selected ? '#ffffff' : color; ctx.lineWidth = 1.5; ctx.stroke();

    // Energy nodes at alternating hex vertices
    for (let i = 0; i < 6; i += 2) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      ctx.fillStyle = color; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.arc(x + (baseR + 1) * Math.cos(a), y + (baseR + 1) * Math.sin(a), 2.2, 0, Math.PI * 2); ctx.fill();
    }

    // Weapon (rotates)
    const blen = 13 + level * 3;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = color; ctx.shadowColor = glowColor; ctx.shadowBlur = 8;

    if (level === 1) {
      ctx.fillRect(4, -1.5, blen, 3);
    } else if (level === 2) {
      ctx.fillRect(4, -4.2, blen, 2.5); ctx.fillRect(4, 1.7, blen, 2.5);
    } else {
      ctx.fillRect(4, -5.5, blen, 2.2); ctx.fillRect(4, -1.1, blen, 2.2); ctx.fillRect(4, 3.3, blen, 2.2);
    }

    if (muzzleFlash > 0) {
      const al = muzzleFlash / 0.08;
      ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 24; ctx.fillStyle = '#ffffff'; ctx.globalAlpha = al;
      const tips = level === 1 ? [0] : level === 2 ? [-2.85, 2.85] : [-4.4, 0, 4.4];
      for (const dy of tips) { ctx.beginPath(); ctx.arc(blen + 5, dy, 4, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();

    this._drawLevelArcs(ctx, x, y, baseR, level, glowColor);
    ctx.restore();
  }

  // ── PLASMA — armored circular base, heavy chunky cannon ─────────────────────
  _drawPlasmaTower(ctx, tower, selected, t) {
    const { x, y, angle, level, color, glowColor, muzzleFlash } = tower;
    const baseR = 12 + level * 1.5;

    ctx.save();
    ctx.shadowColor = glowColor; ctx.shadowBlur = selected ? 26 : 14;

    // Armored plate segments
    const plateCount = 4 + level;
    for (let i = 0; i < plateCount; i++) {
      const a0 = (Math.PI * 2 / plateCount) * i + 0.1;
      const a1 = (Math.PI * 2 / plateCount) * (i + 1) - 0.1;
      ctx.beginPath(); ctx.arc(x, y, baseR + 2, a0, a1);
      ctx.arc(x, y, baseR - 3, a1, a0, true); ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? color : color + 'bb';
      ctx.fill();
    }

    // Inner circle
    ctx.beginPath(); ctx.arc(x, y, baseR - 4, 0, Math.PI * 2);
    ctx.fillStyle = '#080818'; ctx.fill();
    ctx.strokeStyle = selected ? '#ffffff' : color; ctx.lineWidth = 1.5; ctx.stroke();

    // Level 3: inner glow ring
    if (level === 3) {
      ctx.beginPath(); ctx.arc(x, y, baseR - 7, 0, Math.PI * 2);
      ctx.strokeStyle = glowColor; ctx.lineWidth = 1; ctx.globalAlpha = 0.5; ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Weapon
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = color; ctx.shadowColor = glowColor; ctx.shadowBlur = 10;

    const blen = 10 + level * 3;
    if (level === 1) {
      ctx.fillRect(3, -4, blen, 8);
    } else if (level === 2) {
      ctx.fillRect(3, -5, blen, 10);
      // Energy band mid-barrel
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.35;
      ctx.fillRect(3 + blen * 0.45, -5, 4, 10);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillRect(3, -6.5, blen, 5.5);
      ctx.fillRect(3, 1,    blen, 5.5);
    }

    // Orb at tip
    const orbR = 4 + level;
    const orbOffset = level === 3 ? [[-6, blen + orbR], [6, blen + orbR]] : [[0, blen + orbR]];
    ctx.fillStyle = color; ctx.shadowColor = glowColor; ctx.shadowBlur = 18;
    for (const [dy, ox] of orbOffset) {
      ctx.beginPath(); ctx.arc(ox, dy, orbR, 0, Math.PI * 2); ctx.fill();
    }

    if (muzzleFlash > 0) {
      const al = muzzleFlash / 0.08;
      ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 28; ctx.globalAlpha = al;
      for (const [dy, ox] of orbOffset) { ctx.beginPath(); ctx.arc(ox, dy, orbR + 3, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();

    this._drawLevelArcs(ctx, x, y, baseR, level, glowColor);
    ctx.restore();
  }

  // ── MISSILE — rectangular platform, tube cluster ─────────────────────────────
  _drawMissileTower(ctx, tower, selected, t) {
    const { x, y, angle, level, color, glowColor, muzzleFlash } = tower;
    const baseR = 11 + level * 1.5;

    ctx.save();
    ctx.shadowColor = glowColor; ctx.shadowBlur = selected ? 22 : 11;

    // Rectangular base (slightly wider than tall)
    const bw = baseR * 2 + 2, bh = baseR * 1.5 + 2;
    ctx.fillStyle = '#07071a'; ctx.strokeStyle = selected ? '#ffffff' : color; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, 3);
    ctx.fill(); ctx.stroke();

    // Corner bolts
    ctx.fillStyle = color; ctx.shadowBlur = 4;
    for (const [dx, dy] of [[-bw/2+4, -bh/2+4], [bw/2-4, -bh/2+4], [-bw/2+4, bh/2-4], [bw/2-4, bh/2-4]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 2, 0, Math.PI * 2); ctx.fill();
    }

    // Weapon (rotates)
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);

    const tubeW = 5, tubeH = 8, gap = 1;
    const configs = [
      [[-tubeH/2, 0]],
      [[-tubeH/2, -tubeW-gap/2], [-tubeH/2, tubeW+gap/2]],
      [[-tubeH/2, -tubeW*1.6], [-tubeH/2, 0], [-tubeH/2, tubeW*1.6]],
    ];
    const rows = configs[level - 1];

    for (const [rx, ry] of rows) {
      // Tube outer
      ctx.fillStyle = color + 'cc'; ctx.shadowColor = glowColor; ctx.shadowBlur = 6;
      ctx.fillRect(rx, ry - tubeW / 2, tubeH, tubeW);
      // Tube inner dark barrel
      ctx.fillStyle = '#02020c';
      ctx.fillRect(rx + 1, ry - tubeW / 2 + 1, tubeH - 2, tubeW - 2);
      // Tube opening (circle at front)
      ctx.fillStyle = '#02020c';
      ctx.beginPath(); ctx.arc(rx + tubeH, ry, tubeW * 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(rx + tubeH, ry, tubeW * 0.35, 0, Math.PI * 2); ctx.stroke();
    }

    if (level === 3) {
      // Targeting sensor bar
      ctx.fillStyle = color; ctx.globalAlpha = 0.6;
      ctx.fillRect(tubeH + 2, -tubeW * 1.6 - 2, 3, tubeW * 3.2 + 4);
      ctx.globalAlpha = 1;
    }

    if (muzzleFlash > 0) {
      const al = muzzleFlash / 0.08;
      ctx.fillStyle = '#ff4488'; ctx.shadowColor = color; ctx.shadowBlur = 22; ctx.globalAlpha = al;
      for (const [rx, ry] of rows) { ctx.beginPath(); ctx.arc(rx + tubeH + 3, ry, 5, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();

    this._drawLevelArcs(ctx, x, y, baseR, level, glowColor);
    ctx.restore();
  }

  // ── CRYO — octagonal ice platform, crystal emitter ──────────────────────────
  _drawCryoTower(ctx, tower, selected, t) {
    const { x, y, angle, level, color, glowColor, muzzleFlash } = tower;
    const baseR = 11 + level * 1.5;

    ctx.save();
    ctx.shadowColor = glowColor; ctx.shadowBlur = selected ? 22 : 11;

    // Octagonal base
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i + Math.PI / 8;
      i === 0 ? ctx.moveTo(x + baseR * Math.cos(a), y + baseR * Math.sin(a))
              : ctx.lineTo(x + baseR * Math.cos(a), y + baseR * Math.sin(a));
    }
    ctx.closePath();
    ctx.fillStyle = '#050a1c'; ctx.fill();
    ctx.strokeStyle = selected ? '#ffffff' : color; ctx.lineWidth = 1.5; ctx.stroke();

    // Ice crystal decorations at cardinal points
    ctx.shadowBlur = 6;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i + Math.PI / 8;
      const nx = x + baseR * Math.cos(a), ny = y + baseR * Math.sin(a);
      ctx.strokeStyle = color; ctx.lineWidth = 1;
      // small shard lines
      ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(nx + Math.cos(a) * 4, ny + Math.sin(a) * 4); ctx.stroke();
    }

    // Frost ring (level 3)
    if (level === 3) {
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = glowColor; ctx.globalAlpha = 0.4; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, baseR + 5, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }

    // Weapon (rotates)
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = color; ctx.shadowColor = glowColor; ctx.shadowBlur = 12;

    // Central crystal shard (pointed)
    const sLen = 10 + level * 4, sW = 3 + level;
    this._drawCrystalShard(ctx, sLen + 5, 0, sLen, sW, color);

    // Flanking shards at L2/L3
    if (level >= 2) {
      this._drawCrystalShard(ctx, sLen - 2, -sW * 2.2, sLen * 0.65, sW * 0.6, color + 'cc');
      this._drawCrystalShard(ctx, sLen - 2,  sW * 2.2, sLen * 0.65, sW * 0.6, color + 'cc');
    }
    if (level === 3) {
      this._drawCrystalShard(ctx, sLen - 6, -sW * 4, sLen * 0.45, sW * 0.45, color + '88');
      this._drawCrystalShard(ctx, sLen - 6,  sW * 4, sLen * 0.45, sW * 0.45, color + '88');
    }

    if (muzzleFlash > 0) {
      const al = muzzleFlash / 0.08;
      ctx.fillStyle = '#aaddff'; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 20; ctx.globalAlpha = al;
      ctx.beginPath(); ctx.arc(sLen + 5, 0, sW + 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    this._drawLevelArcs(ctx, x, y, baseR, level, glowColor);
    ctx.restore();
  }

  _drawCrystalShard(ctx, tipX, cy, length, halfW, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(tipX, cy);                   // tip
    ctx.lineTo(tipX - length * 0.35, cy - halfW);
    ctx.lineTo(tipX - length, cy - halfW * 0.5);
    ctx.lineTo(tipX - length, cy + halfW * 0.5);
    ctx.lineTo(tipX - length * 0.35, cy + halfW);
    ctx.closePath(); ctx.fill();
  }

  // ── TESLA — circular coil base, arc nodes ───────────────────────────────────
  _drawTeslaTower(ctx, tower, selected, t) {
    const { x, y, angle, level, color, glowColor, muzzleFlash } = tower;
    const baseR = 11 + level * 1.5;

    ctx.save();
    ctx.shadowColor = glowColor; ctx.shadowBlur = selected ? 24 : 12;

    // Outer coil ring
    ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, baseR + 2, 0, Math.PI * 2); ctx.stroke();

    // Concentric coil lines
    for (let i = 0; i < level; i++) {
      ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.globalAlpha = 0.25 + i * 0.1;
      ctx.beginPath(); ctx.arc(x, y, baseR - 3 - i * 4, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Base fill
    ctx.beginPath(); ctx.arc(x, y, baseR, 0, Math.PI * 2);
    ctx.fillStyle = '#06041a'; ctx.fill();
    ctx.strokeStyle = selected ? '#ffffff' : color; ctx.lineWidth = 1.5; ctx.stroke();

    // Spark nodes at cardinal positions
    const nodeCount = 2 + level;
    for (let i = 0; i < nodeCount; i++) {
      const a  = (Math.PI * 2 / nodeCount) * i + t * 0.8;
      const nr = baseR - 4;
      ctx.fillStyle = color; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(x + nr * Math.cos(a), y + nr * Math.sin(a), 2.5, 0, Math.PI * 2); ctx.fill();
    }

    // Weapon (rotates) — central sphere + arc arms
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.shadowColor = glowColor; ctx.shadowBlur = 16;

    // Central sphere
    const sphereR = 4 + level * 1.2;
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, sphereR);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, color);
    grad.addColorStop(1, glowColor + '00');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, sphereR, 0, Math.PI * 2); ctx.fill();

    // Arm nodes (extend forward)
    const nodePositions = level === 1 ? [[sphereR + 7, 0]] :
                          level === 2 ? [[sphereR + 7, 0], [sphereR + 7, 8], [sphereR + 7, -8]] :
                                       [[sphereR + 9, 0], [sphereR + 9, 10], [sphereR + 9, -10], [sphereR + 7, 16], [sphereR + 7, -16]];
    ctx.fillStyle = color; ctx.shadowBlur = 12;
    for (const [nx, ny] of nodePositions) {
      ctx.strokeStyle = color + '88'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(nx, ny); ctx.stroke();
      ctx.beginPath(); ctx.arc(nx, ny, 3, 0, Math.PI * 2); ctx.fill();
    }

    if (muzzleFlash > 0) {
      const al = muzzleFlash / 0.08;
      ctx.fillStyle = '#dd88ff'; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 30; ctx.globalAlpha = al;
      for (const [nx, ny] of nodePositions) { ctx.beginPath(); ctx.arc(nx, ny, 6, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();

    this._drawLevelArcs(ctx, x, y, baseR, level, glowColor);
    ctx.restore();
  }

  // ── RAILGUN — long platform, single thick piercing barrel ───────────────────
  _drawRailgunTower(ctx, tower, selected, t) {
    const { x, y, angle, level, color, glowColor, muzzleFlash } = tower;
    const baseR = 12 + level * 1.5;

    ctx.save();
    ctx.shadowColor = glowColor; ctx.shadowBlur = selected ? 28 : 14;

    // Rectangular platform base
    const bw = baseR * 2 + 4, bh = baseR * 1.4 + 2;
    ctx.fillStyle = '#060614'; ctx.strokeStyle = selected ? '#ffffff' : color; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, 4);
    ctx.fill(); ctx.stroke();

    // Side rail details
    ctx.strokeStyle = glowColor + '55'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - bw / 2 + 4, y - bh / 2 + 4);
    ctx.lineTo(x + bw / 2 - 4, y - bh / 2 + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - bw / 2 + 4, y + bh / 2 - 4);
    ctx.lineTo(x + bw / 2 - 4, y + bh / 2 - 4);
    ctx.stroke();

    // Barrel (rotates, gets longer with level)
    const barrelLen = 18 + level * 8;
    const barrelW   = 4 + level * 0.5;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = color; ctx.shadowColor = glowColor; ctx.shadowBlur = 12;

    // Barrel body — thick rectangular
    ctx.fillRect(2, -barrelW / 2, barrelLen, barrelW);
    // Barrel highlight stripe
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.18;
    ctx.fillRect(2, -barrelW / 2, barrelLen, barrelW * 0.3);
    ctx.globalAlpha = 1;

    // Charging orb behind barrel (at base)
    ctx.fillStyle = glowColor; ctx.shadowColor = glowColor; ctx.shadowBlur = 20;
    const orbR = 4 + level * 1.2;
    const orbPulse = 1 + Math.sin(t * 4) * 0.15;
    ctx.beginPath(); ctx.arc(-orbR * 0.8, 0, orbR * orbPulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.arc(-orbR * 0.8, 0, orbR * 0.35 * orbPulse, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    if (muzzleFlash > 0) {
      const al = muzzleFlash / 0.08;
      ctx.fillStyle = '#ffcc88'; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 35; ctx.globalAlpha = al;
      ctx.beginPath(); ctx.arc(barrelLen + 4, 0, barrelW + 3, 0, Math.PI * 2); ctx.fill();
      // Muzzle flash line along barrel
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = barrelW * 0.6; ctx.globalAlpha = al * 0.5;
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(barrelLen + 4, 0); ctx.stroke();
    }
    ctx.restore();

    this._drawLevelArcs(ctx, x, y, baseR, level, glowColor);
    ctx.restore();
  }

  // ── FLAMETHROWER — wide stubby base, fan-shaped nozzle ──────────────────────
  _drawFlamethrowerTower(ctx, tower, selected, t) {
    const { x, y, angle, level, color, glowColor, muzzleFlash } = tower;
    const baseR = 12 + level * 1.5;

    ctx.save();
    ctx.shadowColor = glowColor; ctx.shadowBlur = selected ? 24 : 12;

    // Wide circular base
    ctx.beginPath(); ctx.arc(x, y, baseR + 2, 0, Math.PI * 2);
    ctx.fillStyle = '#080808'; ctx.fill();
    ctx.strokeStyle = selected ? '#ffffff' : color; ctx.lineWidth = 1.5; ctx.stroke();

    // Heat vents around base
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const vx = x + (baseR - 2) * Math.cos(a);
      const vy = y + (baseR - 2) * Math.sin(a);
      ctx.fillStyle = i % 2 === 0 ? glowColor : '#333';
      ctx.beginPath(); ctx.arc(vx, vy, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    // Barrel and nozzle (rotates)
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = color; ctx.shadowColor = glowColor; ctx.shadowBlur = 10;

    // Short wide barrel
    const barrelLen = 10 + level * 2;
    const barrelH   = 6 + level;
    ctx.fillRect(2, -barrelH / 2, barrelLen, barrelH);

    // Fan-shaped nozzle at tip
    const fanSpread = (0.45 + level * 0.08);
    ctx.fillStyle = color + 'cc';
    ctx.beginPath();
    ctx.moveTo(barrelLen + 2, 0);
    ctx.arc(barrelLen + 2, 0, barrelH + level * 2, -fanSpread, fanSpread);
    ctx.closePath(); ctx.fill();

    // Fuel tank behind barrel
    ctx.fillStyle = color + '99'; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.ellipse(-baseR * 0.45, 0, baseR * 0.35, baseR * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(-baseR * 0.45, 0, baseR * 0.35, baseR * 0.22, 0, 0, Math.PI * 2); ctx.stroke();

    // Fire particles from nozzle when active
    if (muzzleFlash > 0) {
      const al = muzzleFlash / 0.08;
      ctx.shadowColor = '#ff8800'; ctx.shadowBlur = 30; ctx.globalAlpha = al;
      // Inner hot core
      ctx.fillStyle = '#ffff88';
      ctx.beginPath(); ctx.arc(barrelLen + 6, 0, barrelH * 0.6, 0, Math.PI * 2); ctx.fill();
      // Outer flame
      ctx.fillStyle = '#ff6600'; ctx.globalAlpha = al * 0.7;
      ctx.beginPath();
      ctx.moveTo(barrelLen + 2, 0);
      ctx.arc(barrelLen + 2, 0, barrelH + level * 3 + 4, -fanSpread * 1.4, fanSpread * 1.4);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    this._drawLevelArcs(ctx, x, y, baseR, level, glowColor);
    ctx.restore();
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // DEPLOYABLE DRAWING
  // ══════════════════════════════════════════════════════════════════════════════

  _drawDeployable(ctx, dep, t) {
    if (dep.dead) return;
    ctx.save();
    switch (dep.type) {
      case 'MINE':    this._drawMine(ctx, dep, t);    break;
      case 'BARRIER': this._drawBarrier(ctx, dep, t); break;
      case 'GRENADE': this._drawGrenade(ctx, dep, t); break;
    }
    ctx.restore();
  }

  _drawMine(ctx, dep, t) {
    const { x, y, color, glowColor, exploding, explodeTimer } = dep;

    if (exploding) {
      const prog = 1 - explodeTimer / 0.4;
      const r = 20 + prog * 60;
      ctx.save();
      ctx.globalAlpha = (1 - prog) * 0.8;
      ctx.fillStyle = '#ff8800';
      ctx.shadowColor = '#ff4400'; ctx.shadowBlur = 30;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = (1 - prog) * 0.4;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, r * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    ctx.shadowColor = glowColor; ctx.shadowBlur = 10;

    // Circular body with warning stripes
    ctx.fillStyle = '#222200';
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();

    // Warning stripe segments
    ctx.save(); ctx.clip();
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.globalAlpha = 0.35;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 2, y + Math.sin(a) * 2);
      ctx.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
      ctx.stroke();
    }
    ctx.restore();

    // Blinking red light
    const blink = Math.sin(t * 5) > 0;
    ctx.fillStyle = blink ? '#ff2200' : '#660000';
    ctx.shadowColor = '#ff0000'; ctx.shadowBlur = blink ? 12 : 3;
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  }

  _drawBarrier(ctx, dep, t) {
    const { x, y, color, glowColor, hp, maxHp, exploding, explodeTimer } = dep;

    if (exploding) {
      const prog = 1 - explodeTimer / 0.3;
      ctx.globalAlpha = 1 - prog;
      ctx.fillStyle = glowColor;
      ctx.shadowColor = glowColor; ctx.shadowBlur = 20;
      ctx.fillRect(x - 6, y - 28, 12, 56);
      return;
    }

    const hpRatio = maxHp > 0 ? hp / maxHp : 1;
    const height = 48;
    const width  = 10;

    ctx.save();
    ctx.shadowColor = glowColor; ctx.shadowBlur = 18;

    // Force field body
    ctx.globalAlpha = 0.25 + hpRatio * 0.35;
    ctx.fillStyle = color;
    ctx.fillRect(x - width / 2, y - height / 2, width, height);

    // Animated energy ripple lines
    ctx.globalAlpha = 0.5 * hpRatio;
    ctx.strokeStyle = glowColor; ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const yOffset = ((t * 30 + i * 12) % height) - height / 2;
      const lineAlpha = Math.abs(Math.sin((t * 2 + i * 0.8))) * 0.6;
      ctx.globalAlpha = lineAlpha * hpRatio;
      ctx.beginPath();
      ctx.moveTo(x - width / 2, y + yOffset);
      ctx.lineTo(x + width / 2, y + yOffset);
      ctx.stroke();
    }

    // Outer border
    ctx.globalAlpha = 0.7 * hpRatio;
    ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    ctx.strokeRect(x - width / 2, y - height / 2, width, height);
    ctx.globalAlpha = 1;

    // HP bar
    const barW = 24, barH = 3;
    const bx = x - barW / 2, by = y + height / 2 + 4;
    ctx.fillStyle = '#0a0a18'; ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = '#181828'; ctx.fillRect(bx, by, barW, barH);
    const hpColor = hpRatio > 0.6 ? COLORS.HP_HIGH : hpRatio > 0.3 ? COLORS.HP_MID : COLORS.HP_LOW;
    ctx.fillStyle = hpColor;
    ctx.fillRect(bx, by, barW * hpRatio, barH);

    ctx.restore();
  }

  _drawGrenade(ctx, dep, t) {
    const { x, y, color, glowColor, timer, exploding, explodeTimer } = dep;
    const def = { fuseTime: 3.0 }; // from DEPLOYABLE_DEFS.GRENADE

    if (exploding) {
      const prog = 1 - explodeTimer / 0.4;
      const r = 15 + prog * 80;
      ctx.save();
      ctx.globalAlpha = (1 - prog) * 0.85;
      ctx.fillStyle = '#88ff44';
      ctx.shadowColor = '#55cc22'; ctx.shadowBlur = 25;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = (1 - prog) * 0.4;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, r * 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    const fuseRatio = Math.min(1, timer / def.fuseTime);
    const nearExplosion = fuseRatio > 0.7;
    const blink = nearExplosion && (timer % 0.3 < 0.15);

    ctx.shadowColor = glowColor; ctx.shadowBlur = blink ? 20 : 8;

    // Grenade body
    ctx.fillStyle = blink ? '#aaffaa' : color;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#336622'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke();

    // Detail lines on body
    ctx.strokeStyle = '#224411'; ctx.lineWidth = 1; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5); ctx.stroke();
    ctx.globalAlpha = 1;

    // Fuse wire at top (shortens as timer counts up)
    const fuseLength = 10 * (1 - fuseRatio);
    if (fuseLength > 0.5) {
      ctx.strokeStyle = '#aa8833'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y - 9);
      ctx.quadraticCurveTo(x + 5, y - 9 - fuseLength * 0.5, x + 3, y - 9 - fuseLength);
      ctx.stroke();
      // Spark at fuse end
      ctx.fillStyle = blink ? '#ffff00' : '#ff8800';
      ctx.shadowColor = '#ff8800'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(x + 3, y - 9 - fuseLength, 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // ENEMY DRAWING
  // ══════════════════════════════════════════════════════════════════════════════

  _drawEnemy(ctx, enemy, t) {
    const { x, y, type, hitFlash, angle } = enemy;
    const size = enemy.size;
    const flash = hitFlash > 0;
    const c  = flash ? '#ffffff' : enemy.color;
    const gc = flash ? '#ffffff' : enemy.glowColor;

    ctx.save();

    // Status rings
    if (enemy.statusEffects?.stun?.timer > 0) {
      ctx.strokeStyle = '#ffee00'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, size + 7, 0, Math.PI * 2); ctx.stroke();
      // stun sparks
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i + t * 4;
        ctx.fillStyle = '#ffee00';
        ctx.beginPath(); ctx.arc(x + (size + 7) * Math.cos(a), y + (size + 7) * Math.sin(a), 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (enemy.statusEffects?.slow) {
      ctx.fillStyle = 'rgba(68,170,255,0.22)';
      ctx.beginPath(); ctx.arc(x, y, size + 5, 0, Math.PI * 2); ctx.fill();
    }
    if (enemy.statusEffects?.burn) {
      ctx.strokeStyle = '#ff6600'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, size + 5, 0, Math.PI * 2); ctx.stroke();
    }

    // Per-type shape
    switch (type) {
      case 'GRUNT':    this._drawGrunt(ctx, x, y, size, c, gc, angle, t, flash); break;
      case 'SPEEDER':  this._drawSpeeder(ctx, x, y, size, c, gc, angle, t, flash); break;
      case 'ARMORED':  this._drawArmored(ctx, x, y, size, c, gc, angle, t, flash); break;
      case 'HEALER':   this._drawHealer(ctx, x, y, size, c, gc, angle, t, flash); break;
      case 'BEHEMOTH': this._drawBehemoth(ctx, x, y, size, c, gc, angle, t, flash); break;
    }

    ctx.restore();

    // HP bar
    this._drawHpBar(ctx, enemy, x, y, size);

    // Boss name tag
    if (enemy.isBoss) {
      ctx.save();
      ctx.font = 'bold 10px monospace'; ctx.fillStyle = '#ffaa00'; ctx.textAlign = 'center';
      ctx.fillText(enemy.name.toUpperCase(), x, y - size - 16);
      ctx.restore();
    }
  }

  _drawHpBar(ctx, enemy, x, y, size) {
    const bw = Math.max(size * 2.8, 30), bh = 4;
    const bx = x - bw / 2, by = y - size - 12;
    ctx.save();
    ctx.fillStyle = '#0a0a18'; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#181828'; ctx.fillRect(bx, by, bw, bh);
    const ratio = enemy.hpRatio();
    ctx.fillStyle = ratio > 0.6 ? COLORS.HP_HIGH : ratio > 0.3 ? COLORS.HP_MID : COLORS.HP_LOW;
    ctx.fillRect(bx, by, bw * ratio, bh);
    ctx.restore();
  }

  // ── Void Crawler (GRUNT) — spider-like, animated crawling legs ───────────────
  _drawGrunt(ctx, x, y, size, c, gc, angle, t, flash) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.shadowColor = gc; ctx.shadowBlur = flash ? 22 : 11;

    // Animated crawling legs — 3 pairs, opposite phase L/R, adjacent pairs offset by 2π/3
    ctx.strokeStyle = c; ctx.lineWidth = 1.2;
    const baseFreq = t * 7;
    const legOffsets = [-size * 0.4, 0, size * 0.4];
    for (let pairIdx = 0; pairIdx < 3; pairIdx++) {
      const lx = legOffsets[pairIdx];
      const phaseOffset = pairIdx * (Math.PI * 2 / 3);
      // Right leg (top in local coords = negative y)
      const rightSweep = Math.sin(baseFreq + phaseOffset) * size * 0.5;
      // Left leg opposite phase
      const leftSweep  = Math.sin(baseFreq + phaseOffset + Math.PI) * size * 0.5;

      // Upper legs (right side = -y in local coords)
      ctx.beginPath();
      ctx.moveTo(lx, -size * 0.45);
      ctx.lineTo(lx + size * 0.28, -size * 0.9 + rightSweep);
      ctx.stroke();
      // Lower legs (left side = +y in local coords)
      ctx.beginPath();
      ctx.moveTo(lx, size * 0.45);
      ctx.lineTo(lx + size * 0.28, size * 0.9 + leftSweep);
      ctx.stroke();
    }

    // Body ellipse
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(0, 0, size * 1.15, size * 0.65, 0, 0, Math.PI * 2); ctx.fill();

    // Circuit lines on body
    ctx.strokeStyle = gc + '99'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-size * 0.4, 0); ctx.lineTo(size * 0.4, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -size * 0.35); ctx.lineTo(0, size * 0.35); ctx.stroke();

    // Glowing core
    ctx.fillStyle = gc; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.3, 0, Math.PI * 2); ctx.fill();

    // Head / sensor nub at front
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.75; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.arc(size * 1.05, 0, size * 0.28, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  // ── Phase Runner (SPEEDER) — dart, pulsing thruster + afterburner ─────────────
  _drawSpeeder(ctx, x, y, size, c, gc, angle, t, flash) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.shadowColor = gc; ctx.shadowBlur = flash ? 22 : 15;

    // Swept fins
    ctx.fillStyle = c; ctx.globalAlpha = 0.65;
    ctx.beginPath(); ctx.moveTo(-size * 0.3, -size * 0.45); ctx.lineTo(-size * 1.1, -size * 1.05); ctx.lineTo(-size * 0.95, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-size * 0.3,  size * 0.45); ctx.lineTo(-size * 1.1,  size * 1.05); ctx.lineTo(-size * 0.95, 0); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;

    // Main dart body
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(size * 1.6, 0);
    ctx.lineTo(0, -size * 0.52);
    ctx.lineTo(-size * 0.85, 0);
    ctx.lineTo(0, size * 0.52);
    ctx.closePath(); ctx.fill();

    // Cockpit highlight
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.5; ctx.shadowBlur = 5;
    ctx.beginPath(); ctx.ellipse(size * 0.7, 0, size * 0.32, size * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    // Thruster glow — pulses with sin(t*14)
    const thrusterAlpha = 0.6 + Math.sin(t * 14) * 0.4;
    ctx.fillStyle = '#ffcc00'; ctx.shadowColor = '#ff8800'; ctx.shadowBlur = 20; ctx.globalAlpha = thrusterAlpha;
    ctx.beginPath(); ctx.ellipse(-size * 0.9, 0, size * 0.22, size * 0.16, 0, 0, Math.PI * 2); ctx.fill();

    // Afterburner shimmer lines trailing behind
    ctx.globalAlpha = thrusterAlpha * 0.5;
    ctx.strokeStyle = '#ff8800'; ctx.lineWidth = 1; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const shimmerOff = (Math.sin(t * 14 + i * 1.2) * 0.5 + 0.5) * size * 0.15;
      const yOff = (i - 1) * size * 0.12;
      const shimmerLen = size * (0.6 + i * 0.15);
      ctx.beginPath();
      ctx.moveTo(-size * 0.9, yOff);
      ctx.lineTo(-size * 0.9 - shimmerLen - shimmerOff, yOff);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // ── Iron Scarab (ARMORED) — hex beetle, oscillating armor + pulsing core ─────
  _drawArmored(ctx, x, y, size, c, gc, angle, t, flash) {
    ctx.save(); ctx.translate(x, y);
    ctx.shadowColor = gc; ctx.shadowBlur = flash ? 22 : 9;

    // Subtly oscillating/rotating outer armor hex
    const hexRotate = Math.sin(t * 2.5) * 0.04;
    ctx.save(); ctx.rotate(hexRotate);
    ctx.fillStyle = c;
    this._hexPath(ctx, 0, 0, size); ctx.fill();
    ctx.strokeStyle = '#000000'; ctx.lineWidth = 2; ctx.shadowBlur = 0;
    this._hexPath(ctx, 0, 0, size); ctx.stroke();
    ctx.restore();

    // Inner dark shell
    ctx.fillStyle = '#060618'; ctx.globalAlpha = 0.55;
    this._hexPath(ctx, 0, 0, size * 0.62); ctx.fill();
    ctx.globalAlpha = 1;

    // Rivets at vertices
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.45;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      ctx.beginPath(); ctx.arc(size * Math.cos(a), size * Math.sin(a), 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Pulsing reactor core
    const corePulse = size * 0.22 + Math.sin(t * 2.5) * size * 0.04;
    ctx.fillStyle = gc; ctx.shadowColor = gc; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(0, 0, corePulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.7; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.arc(0, 0, corePulse * 0.45, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  // ── Synapse Drone (HEALER) — spinning rotors + heal pulse ring ───────────────
  _drawHealer(ctx, x, y, size, c, gc, angle, t, flash) {
    ctx.save(); ctx.translate(x, y);
    ctx.shadowColor = gc; ctx.shadowBlur = flash ? 22 : 13;

    // Expand-and-fade heal pulse ring
    const pulsePhase = (t * 0.8) % 1;
    const pulseR = size + 6 + pulsePhase * size * 1.8;
    const pulseAlpha = (1 - pulsePhase) * 0.4;
    ctx.beginPath(); ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
    ctx.strokeStyle = gc; ctx.globalAlpha = pulseAlpha; ctx.lineWidth = 2; ctx.stroke();
    ctx.globalAlpha = 1;

    // Spinning rotor arms (use t for continuous spin)
    ctx.save(); ctx.rotate(t * 1.8);
    ctx.strokeStyle = c; ctx.lineWidth = 1.8;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i;
      const ex = Math.cos(a) * size, ey = Math.sin(a) * size;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * size * 0.38, Math.sin(a) * size * 0.38); ctx.lineTo(ex, ey); ctx.stroke();
      // Rotor blade
      ctx.fillStyle = c; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * size * 1.05, Math.sin(a) * size * 1.05, size * 0.38, size * 0.13, a, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Central body
    ctx.fillStyle = c; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.62, 0, Math.PI * 2); ctx.fill();

    // Medical cross
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.9; ctx.shadowBlur = 4;
    ctx.fillRect(-size * 0.13, -size * 0.42, size * 0.26, size * 0.84);
    ctx.fillRect(-size * 0.42, -size * 0.13, size * 0.84, size * 0.26);
    ctx.globalAlpha = 1;

    // Static pulsing ring
    const staticPulseR = size + 4 + Math.sin(t * 3) * 2;
    ctx.beginPath(); ctx.arc(0, 0, staticPulseR, 0, Math.PI * 2);
    ctx.strokeStyle = gc; ctx.globalAlpha = 0.3 + Math.sin(t * 3) * 0.15; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.restore();
  }

  // ── Titan Construct (BEHEMOTH) — boss with 4 orbital cannon nodes ─────────────
  _drawBehemoth(ctx, x, y, size, c, gc, angle, t, flash) {
    ctx.save(); ctx.translate(x, y);
    ctx.shadowColor = gc; ctx.shadowBlur = flash ? 36 : 22;

    // Slow rotating outer dashed ring with 4 orbital cannon nodes
    ctx.save(); ctx.rotate(t * 0.35);
    ctx.setLineDash([8, 5]);
    ctx.strokeStyle = gc; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.45;
    ctx.beginPath(); ctx.arc(0, 0, size * 1.42, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;

    // 4 orbital cannon dots on the ring
    ctx.shadowColor = gc; ctx.shadowBlur = 12;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i;
      const nx = Math.cos(a) * size * 1.42;
      const ny = Math.sin(a) * size * 1.42;
      ctx.fillStyle = gc;
      ctx.beginPath(); ctx.arc(nx, ny, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.arc(nx, ny, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Main body (square)
    ctx.fillStyle = c;
    ctx.fillRect(-size, -size, size * 2, size * 2);

    // Inner dark core
    ctx.fillStyle = '#020210';
    ctx.fillRect(-size * 0.55, -size * 0.55, size * 1.1, size * 1.1);

    // Corner armor wedges
    const ps = size * 0.52;
    ctx.fillStyle = c; ctx.shadowBlur = 5;
    for (const [sx, sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]) {
      ctx.beginPath();
      ctx.moveTo(sx * size, sy * size);
      ctx.lineTo(sx * (size - ps), sy * size);
      ctx.lineTo(sx * size, sy * (size - ps));
      ctx.closePath(); ctx.fill();
    }

    // Body grid lines
    ctx.strokeStyle = gc + '33'; ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * size * 0.5, -size * 0.55); ctx.lineTo(i * size * 0.5, size * 0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-size * 0.55, i * size * 0.5); ctx.lineTo(size * 0.55, i * size * 0.5); ctx.stroke();
    }

    // Glowing reactor ring + core
    ctx.strokeStyle = gc; ctx.lineWidth = 2; ctx.shadowColor = gc; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.35, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = gc; ctx.shadowBlur = 28;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.85; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.09, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  // ── Projectiles ──────────────────────────────────────────────────────────────
  _drawProjectile(ctx, p) {
    ctx.save();

    if (p.type === 'LASER_BEAM') {
      const alpha = Math.min(1, (p.lifetime ?? 0) / 0.05);
      ctx.shadowColor = p.glowColor; ctx.shadowBlur = 14;
      ctx.strokeStyle = p.color; ctx.lineWidth = 2.5; ctx.globalAlpha = alpha; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2 ?? p.x, p.y2 ?? p.y); ctx.stroke();
      ctx.restore(); return;
    }

    if (p.type === 'RAILGUN_BEAM') {
      const alpha = Math.min(1, (p.lifetime ?? 0) / 0.06);
      ctx.shadowColor = p.glowColor; ctx.shadowBlur = 20;
      // Thick bright beam
      ctx.strokeStyle = p.color; ctx.lineWidth = 4; ctx.globalAlpha = alpha * 0.9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2 ?? p.x, p.y2 ?? p.y); ctx.stroke();
      // Bright white core
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.globalAlpha = alpha * 0.6;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2 ?? p.x, p.y2 ?? p.y); ctx.stroke();
      ctx.restore(); return;
    }

    if (p.type === 'TESLA_ARC') {
      if (!p.chainPoints || p.chainPoints.length < 2) { ctx.restore(); return; }
      const alpha = Math.min(1, (p.lifetime ?? 0) / 0.08);
      ctx.shadowColor = p.glowColor; ctx.shadowBlur = 18;
      ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.globalAlpha = alpha; ctx.lineCap = 'round';
      for (let i = 0; i < p.chainPoints.length - 1; i++) {
        const a = p.chainPoints[i], b = p.chainPoints[i + 1];
        const mx = (a.x + b.x) / 2 + (Math.random() - 0.5) * 22;
        const my = (a.y + b.y) / 2 + (Math.random() - 0.5) * 22;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
      }
      ctx.restore(); return;
    }

    ctx.shadowColor = p.glowColor; ctx.shadowBlur = 12; ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    const dx = p.x - (p.prevX ?? p.x), dy = p.y - (p.prevY ?? p.y);
    if (Math.hypot(dx, dy) > 1) {
      ctx.strokeStyle = p.color; ctx.lineWidth = p.radius * 0.9; ctx.globalAlpha = 0.35; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.prevX ?? p.x, p.prevY ?? p.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.restore();
  }

  _drawParticle(ctx, p) {
    ctx.save();
    ctx.globalAlpha = p.alpha(); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, p.radius * p.alpha()), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  _drawIdleHint(ctx) {
    ctx.save();
    const cx = GAME_WIDTH / 2, cy = GAME_HEIGHT / 2;
    ctx.font = '13px monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(100,140,255,0.65)'; ctx.fillText('← Select a tower from the panel, then click to place it', cx, cy - 12);
    ctx.fillStyle = 'rgba(100,140,255,0.35)'; ctx.fillText('Press SPACE or click ▶ Send Wave when ready', cx, cy + 12);
    ctx.restore();
  }
}
