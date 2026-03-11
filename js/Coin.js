/**
 * Coin — 从天而降的金币
 * 支持三种稀有度：normal / silver / gold
 * 各有不同颜色、分值和下落速度
 */
class Coin extends Sprite {
  static TYPES = {
    normal: { color: '#FFD700', glow: '#FFA500', value: 1,  radius: 14, speed: [120, 200] },
    silver: { color: '#C0C0C0', glow: '#A0A0B0', value: 3,  radius: 13, speed: [160, 240] },
    gold:   { color: '#FF8C00', glow: '#FF4500', value: 5,  radius: 16, speed: [80,  150] },
  };

  /**
   * @param {number} x
   * @param {number} y  初始 y（通常为 -radius）
   * @param {string} type  'normal' | 'silver' | 'gold'
   */
  constructor(x, y, type = 'normal') {
    const cfg = Coin.TYPES[type];
    super(x, y, cfg.radius * 2, cfg.radius * 2);
    this.type   = type;
    this.cfg    = cfg;
    this.radius = cfg.radius;
    this.value  = cfg.value;
    this.vy     = cfg.speed[0] + Math.random() * (cfg.speed[1] - cfg.speed[0]);
    this.spin   = 0;        // 旋转角（模拟立体翻转）
    this.spinSpeed = (Math.random() > 0.5 ? 1 : -1) * (2 + Math.random() * 4);
  }

  update(dt) {
    super.update(dt);
    this.spin += this.spinSpeed * dt;
  }

  // ── 时空回退：快照覆盖 ──────────────────────────────────
  _snapshot() {
    return { ...super._snapshot(), spin: this.spin };
  }
  _applySnapshot(s) {
    super._applySnapshot(s);
    this.spin = s.spin;
  }

  draw(ctx) {
    const { x, y, radius, spin, cfg } = this;
    const scaleX = Math.cos(spin);   // 投影实现"硬币翻转"效果

    ctx.save();
    ctx.translate(x, y);

    // 外部光晕
    const grd = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.4);
    grd.addColorStop(0, cfg.glow + '66');
    grd.addColorStop(1, 'transparent');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.4, radius * 1.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 硬币本体（用 scaleX 模拟翻转）
    ctx.scale(scaleX, 1);

    // 阴影
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(3, 4, radius, radius * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // 主体
    const grad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 0, 0, 0, radius);
    grad.addColorStop(0, lightenColor(cfg.color, 40));
    grad.addColorStop(0.6, cfg.color);
    grad.addColorStop(1, darkenColor(cfg.color, 30));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // 边缘描边
    ctx.strokeStyle = darkenColor(cfg.color, 20);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 高光
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-radius * 0.3, -radius * 0.3, radius * 0.38, radius * 0.25, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // 面值符号
    ctx.scale(1 / scaleX, 1); // 恢复 scale，防止文字变形
    if (Math.abs(scaleX) > 0.2) {
      ctx.fillStyle = darkenColor(cfg.color, 50);
      ctx.font = `bold ${radius * 0.85}px serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      const label = this.type === 'gold' ? '★' : (this.type === 'silver' ? '●' : '¥');
      ctx.fillText(label, 0, 1);
    }

    ctx.restore();
  }
}

/* ——— 工具函数 ——— */
function lightenColor(hex, amount) {
  return shiftColor(hex, amount);
}
function darkenColor(hex, amount) {
  return shiftColor(hex, -amount);
}
function shiftColor(hex, amount) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}
