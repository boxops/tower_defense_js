import { Game } from './game.js';

const bgCanvas = document.getElementById('canvas-bg');
const fgCanvas = document.getElementById('canvas-fg');

// Expose globally so HTML button onclick attributes can call it
window.game = new Game(bgCanvas, fgCanvas);
