export class Particle {
  constructor(x, y, color, speed, radius, lifetime) {
    this.x        = x;
    this.y        = y;
    this.color    = color;
    this.radius   = radius;
    this.lifetime = lifetime;
    this.maxLife  = lifetime;
    this.dead     = false;

    const angle = Math.random() * Math.PI * 2;
    const spd   = speed * (0.5 + Math.random() * 0.5);
    this.vx = Math.cos(angle) * spd;
    this.vy = Math.sin(angle) * spd;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.9;
    this.vy *= 0.9;
    this.lifetime -= dt;
    if (this.lifetime <= 0) this.dead = true;
  }

  alpha() { return Math.max(0, this.lifetime / this.maxLife); }
}
