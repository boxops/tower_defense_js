import { CELL_SIZE, PATH_WAYPOINTS } from './constants.js';

export class Path {
  constructor() {
    // Convert grid waypoints to pixel centers
    this.points = PATH_WAYPOINTS.map(w => ({
      x: w.col * CELL_SIZE + CELL_SIZE / 2,
      y: w.row * CELL_SIZE + CELL_SIZE / 2,
    }));

    // Precompute segment data for O(1) getPosition
    this.segments = [];
    this.totalLength = 0;

    for (let i = 0; i < this.points.length - 1; i++) {
      const a = this.points[i];
      const b = this.points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      this.segments.push({
        startDist: this.totalLength,
        len,
        dx: dx / len,  // unit vector
        dy: dy / len,
        ox: a.x,
        oy: a.y,
      });
      this.totalLength += len;
    }

    // Entry pixel position (used to spawn enemies)
    this.entryX = this.points[0].x;
    this.entryY = this.points[0].y;
  }

  // progress: 0.0 (entry) → 1.0 (exit)
  getPosition(progress) {
    const dist = Math.max(0, Math.min(1, progress)) * this.totalLength;
    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      const end = seg.startDist + seg.len;
      if (dist <= end || i === this.segments.length - 1) {
        const t = (dist - seg.startDist) / seg.len;
        return {
          x: seg.ox + seg.dx * seg.len * t,
          y: seg.oy + seg.dy * seg.len * t,
        };
      }
    }
    // Fallback: return exit
    const last = this.points[this.points.length - 1];
    return { x: last.x, y: last.y };
  }

  // Returns angle (radians) of movement direction at given progress
  getAngle(progress) {
    const dist = Math.max(0, Math.min(0.9999, progress)) * this.totalLength;
    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      const end = seg.startDist + seg.len;
      if (dist <= end || i === this.segments.length - 1) {
        return Math.atan2(seg.dy, seg.dx);
      }
    }
    return 0;
  }
}
