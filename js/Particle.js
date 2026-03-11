/**
 * Particle — 金币被接住时的爆炸粒子效果
 */
class Particle extends Sprite {
  /**
   * @param {number} x
   * @param {number} y
   * @param {string} color
   */
  constructor(x, y, color) {
    const size = 3 + Math.random() * 5;
    super(x, y, size, size);
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 160;
    this.vx      = Math.cos(angle) * speed;
    this.vy      = Math.sin(angle) * speed - 60;
    this.color   = color;
    this.alpha   = 1;
    this.gravity = 300;
    this.life    = 0.5 + Math.random() * 0.3;
    this.maxLife = this.life;
  }

  update(dt) {
    this.vy   += this.gravity * dt;
    super.update(dt);
    this.life -= dt;
    this.alpha = Math.max(0, this.life / this.maxLife);
    if (this.life <= 0) this.alive = false;
  }

  // ── 时空回退：快照覆盖 ──────────────────────────────────
  _snapshot() {
    return { ...super._snapshot(), alpha: this.alpha, life: this.life };
  }
  _applySnapshot(s) {
    super._applySnapshot(s);
    this.alpha = s.alpha;
    this.life  = s.life;
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle   = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.width / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
