import { CELL_SIZE, COLS, ROWS, PATH_WAYPOINTS } from './constants.js';

export class Grid {
  constructor() {
    // 0 = buildable, 1 = path, 2 = has tower
    this.cells = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
    this._markPathCells();
  }

  _markPathCells() {
    for (let i = 0; i < PATH_WAYPOINTS.length - 1; i++) {
      const a = PATH_WAYPOINTS[i];
      const b = PATH_WAYPOINTS[i + 1];
      const dc = Math.sign(b.col - a.col);
      const dr = Math.sign(b.row - a.row);
      let c = a.col, r = a.row;
      while (c !== b.col || r !== b.row) {
        this.cells[r][c] = 1;
        c += dc;
        r += dr;
      }
      this.cells[b.row][b.col] = 1;
    }
  }

  canBuild(col, row) {
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return false;
    return this.cells[row][col] === 0;
  }

  placeTower(col, row) { this.cells[row][col] = 2; }
  removeTower(col, row) { this.cells[row][col] = 0; }

  isPath(col, row) { return this.cells[row]?.[col] === 1; }

  // pixel → col/row
  pixelToCell(px, py) {
    return { col: Math.floor(px / CELL_SIZE), row: Math.floor(py / CELL_SIZE) };
  }

  // col/row → pixel center
  cellCenter(col, row) {
    return {
      x: col * CELL_SIZE + CELL_SIZE / 2,
      y: row * CELL_SIZE + CELL_SIZE / 2,
    };
  }
}
