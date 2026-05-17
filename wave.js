import { WAVE_DEFINITIONS } from './constants.js';
import { EnemyFactory } from './enemy.js';

export class WaveManager {
  constructor(difficultyDef = null) {
    this.diff               = difficultyDef;
    this.waveNumber         = 0;
    this.spawnQueue         = [];
    this.clock              = 0;
    this.active             = false;
    this.betweenWaveTimer   = 1;
    this.BETWEEN_WAVE_DELAY = 5;
    this.finished           = false;
  }

  get timeUntilNextWave() {
    return this.active ? 0 : Math.max(0, this.betweenWaveTimer);
  }

  startNextWave(game) {
    this.waveNumber++;
    this.clock = 0;
    this.active = true;
    this.spawnQueue = [];

    const def = this._getDefinition(this.waveNumber);
    const bannerText = def.boss
      ? `⚠ WAVE ${this.waveNumber} — BOSS`
      : `WAVE ${this.waveNumber}`;
    game.ui.showWaveBanner(bannerText, !!def.boss);

    let t = 0;
    for (const group of def.groups) {
      for (let i = 0; i < group.count; i++) {
        this.spawnQueue.push({ type: group.type, spawnAt: t });
        t += group.interval;
      }
      t += 1.5;
    }
    this.spawnQueue.sort((a, b) => a.spawnAt - b.spawnAt);
  }

  update(dt, game) {
    if (this.finished) return;

    if (!this.active) {
      this.betweenWaveTimer -= dt;
      if (this.betweenWaveTimer <= 0) this.startNextWave(game);
      return;
    }

    this.clock += dt;

    while (this.spawnQueue.length && this.spawnQueue[0].spawnAt <= this.clock) {
      const entry = this.spawnQueue.shift();
      game.enemies.push(EnemyFactory.create(entry.type, game.path, this.diff));
    }

    if (!this.spawnQueue.length && game.enemies.length === 0) {
      this.active = false;
      this.betweenWaveTimer = this.BETWEEN_WAVE_DELAY;
      // End-of-wave bonus also scales with difficulty reward multiplier
      const rewardMult = this.diff?.goldRewardMult ?? 1;
      game.gold  += Math.ceil((25 + this.waveNumber * 3) * rewardMult);
      game.score += Math.ceil(500 * this.waveNumber * (game.scoreMult ?? 1));
      game.ui.refresh();
    }
  }

  sendEarly(game) {
    if (!this.active) this.betweenWaveTimer = 0;
  }

  _getDefinition(n) {
    // Base definition from table or procedural
    let def;
    const idx = n - 1;
    if (idx < WAVE_DEFINITIONS.length) {
      def = WAVE_DEFINITIONS[idx];
    } else {
      const base  = WAVE_DEFINITIONS[WAVE_DEFINITIONS.length - 1];
      const extra = n - WAVE_DEFINITIONS.length;
      const scale = 1 + extra * 0.12;
      def = {
        boss: (n % 5 === 0),
        groups: base.groups.map(g => ({
          ...g,
          count: Math.ceil(g.count * scale),
        })),
      };
    }

    // Difficulty scaling: more enemies, tighter intervals
    const mult = this.diff?.waveCountMult ?? 1;
    if (mult !== 1) {
      def = {
        ...def,
        groups: def.groups.map(g => ({
          ...g,
          count:    Math.ceil(g.count * mult),
          // sqrt scaling keeps wave duration sane while still denser
          interval: +(g.interval / Math.sqrt(mult)).toFixed(3),
        })),
      };
    }

    return def;
  }
}
