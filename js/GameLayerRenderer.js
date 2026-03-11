/**
 * GameLayerRenderer — 负责将所有游戏元素绘制到 Canvas
 *
 * 渲染分层（从后到前）：
 *   1. 背景（天空渐变 + 云朵 + 星星）
 *   2. 地面
 *   3. Coins
 *   4. Particles
 *   5. Player
 *   6. HUD（分数、倒计时、进度条）
 */
class GameLayerRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d');
    this.W      = canvas.width;
    this.H      = canvas.height;

    // 预生成云朵数据
    this._clouds = Array.from({ length: 5 }, () => ({
      x:  Math.random() * this.W,
      y:  30 + Math.random() * 120,
      r:  28 + Math.random() * 28,
      vx: 6 + Math.random() * 10,
    }));

    // 预生成星星数据
    this._stars = Array.from({ length: 60 }, () => ({
      x:     Math.random() * this.W,
      y:     Math.random() * this.H * 0.65,
      r:     0.5 + Math.random() * 1.5,
      alpha: 0.3 + Math.random() * 0.7,
    }));

    this._scorePopups = [];  // { x, y, text, life, maxLife, color }
  }

  /**
   * 每帧更新云朵位置
   * @param {number} dt
   */
  updateBackground(dt) {
    for (const c of this._clouds) {
      c.x += c.vx * dt;
      if (c.x - c.r * 2.5 > this.W) c.x = -c.r * 2.5;
    }
    // 更新分数弹出
    for (const p of this._scorePopups) {
      p.y   -= 55 * dt;
      p.life -= dt;
    }
    this._scorePopups = this._scorePopups.filter(p => p.life > 0);
  }

  /**
   * 产生一个分数弹出动画
   * @param {number} x
   * @param {number} y
   * @param {number} value
   * @param {string} color
   */
  addScorePopup(x, y, value, color = '#FFD700') {
    this._scorePopups.push({
      x, y, text: `+${value}`, color,
      life: 0.85, maxLife: 0.85,
    });
  }

  /** 主渲染入口 */
  render(state) {
    const { ctx, W, H } = this;

    this._drawBackground(ctx, W, H);
    this._drawGround(ctx, W, H);
    this._drawSprites(ctx, state.coins);
    this._drawSprites(ctx, state.particles);
    state.player.draw(ctx);
    this._drawScorePopups(ctx);

    // 时空回退：叠加全屏滤镜
    if (state.isRewinding) {
      this._drawRewindOverlay(ctx, W, H, state.rewindRatio);
    }

    this._drawHUD(ctx, W, state);
  }

  /** 时空回退全屏蓝紫色滤镜 + 扫描线 */
  _drawRewindOverlay(ctx, W, H, rewindRatio) {
    // 蓝紫色调半透明蒙层
    ctx.save();
    ctx.fillStyle = 'rgba(80, 40, 180, 0.22)';
    ctx.fillRect(0, 0, W, H);

    // 边缘暗角
    const vignette = ctx.createRadialGradient(W/2, H/2, H*0.25, W/2, H/2, H*0.75);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(40,0,100,0.45)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    // 水平扫描线
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#000';
    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 2);
    }

    // 闪烁噪点（随机小白点）
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 60; i++) {
      ctx.fillRect(
        Math.random() * W, Math.random() * H,
        Math.random() * 3 + 1, Math.random() * 3 + 1
      );
    }
    ctx.restore();
  }

  // ─── 私有方法 ─────────────────────────────────────────────

  _drawBackground(ctx, W, H) {
    // 天空渐变
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.75);
    sky.addColorStop(0,   '#0d1b3e');
    sky.addColorStop(0.5, '#1a3a6e');
    sky.addColorStop(1,   '#2d6a9f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 星星
    for (const s of this._stars) {
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 云朵
    for (const c of this._clouds) {
      this._drawCloud(ctx, c.x, c.y, c.r);
    }
  }

  _drawCloud(ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(x,       y,       r,       0, Math.PI * 2);
    ctx.arc(x + r,   y - r*0.3, r*0.75, 0, Math.PI * 2);
    ctx.arc(x - r,   y + r*0.1, r*0.6,  0, Math.PI * 2);
    ctx.arc(x + r*2, y + r*0.1, r*0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawGround(ctx, W, H) {
    const groundH = 48;
    const groundY = H - groundH;

    // 草地
    const grd = ctx.createLinearGradient(0, groundY, 0, H);
    grd.addColorStop(0, '#3a7d44');
    grd.addColorStop(0.3, '#2d6435');
    grd.addColorStop(1, '#1a3d20');
    ctx.fillStyle = grd;
    ctx.fillRect(0, groundY, W, groundH);

    // 草地顶部高光
    ctx.fillStyle = '#4a9955';
    ctx.fillRect(0, groundY, W, 5);

    // 地面纹理线
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1;
    for (let i = 0; i < W; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, groundY + 10);
      ctx.lineTo(i + 10, groundY + 25);
      ctx.stroke();
    }
  }

  _drawSprites(ctx, sprites) {
    for (const s of sprites) {
      if (s.alive) s.draw(ctx);
    }
  }

  _drawScorePopups(ctx) {
    for (const p of this._scorePopups) {
      const alpha = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha  = alpha;
      ctx.fillStyle    = p.color;
      ctx.font         = 'bold 22px sans-serif';
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor  = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur   = 4;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }

  _drawHUD(ctx, W, state) {
    const { score, timeLeft, totalTime } = state;
    const ratio = Math.max(0, timeLeft / totalTime);

    // ── 顶部半透明 HUD 条 ──
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(10, 10, W - 20, 52, 10);
    ctx.fill();

    // 进度条背景
    const barX = 14, barY = 42, barW = W - 28, barH = 10;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 5);
    ctx.fill();

    // 进度条填充（颜色随时间变化）
    const barColor = ratio > 0.5
      ? `hsl(${120 * ratio * 2}, 80%, 55%)`
      : `hsl(${120 * ratio * 2}, 80%, 55%)`;
    ctx.fillStyle = barColor;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * ratio, barH, 5);
    ctx.fill();

    // 倒计时文字
    ctx.fillStyle    = timeLeft <= 5 ? '#ff5555' : '#ffffff';
    ctx.font         = `bold ${timeLeft <= 5 ? '22' : '18'}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'middle';
    ctx.shadowColor  = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur   = 6;
    ctx.fillText(`${Math.ceil(timeLeft)}s`, 20, 26);

    // 分数
    ctx.fillStyle    = '#FFD700';
    ctx.font         = `bold 20px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.textAlign    = 'right';
    ctx.fillText(`金币: ${score}`, W - 20, 26);

    ctx.restore();

    // ── 时空回退能量条（底部） ──
    const rewindRatio = Math.min(1, state.rewindRatio ?? 0);
    this._drawRewindBar(ctx, W, this.H, rewindRatio, state.isRewinding);
  }

  /** 底部时空回退能量条 */
  _drawRewindBar(ctx, W, H, ratio, isRewinding) {
    const barH  = 8;
    const barY  = H - barH - 4;
    const barW  = W - 20;
    const barX  = 10;

    ctx.save();

    // 背景
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 4);
    ctx.fill();

    // 能量填充（蓝紫渐变）
    if (ratio > 0) {
      const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0, isRewinding ? '#a78bfa' : '#6d28d9');
      grad.addColorStop(1, isRewinding ? '#c4b5fd' : '#8b5cf6');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW * ratio, barH, 4);
      ctx.fill();

      // 倒退时描边闪烁
      if (isRewinding) {
        ctx.strokeStyle = 'rgba(200,180,255,0.7)';
        ctx.lineWidth   = 1.5;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW * ratio, barH, 4);
        ctx.stroke();
      }
    }

    // 图标 + 文字
    ctx.fillStyle    = isRewinding ? '#c4b5fd' : '#9ca3af';
    ctx.font         = `bold 11px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'bottom';
    ctx.shadowBlur   = 0;
    const label = isRewinding ? '⏪ 时空回退中...' : '⏪ Space / R  时空回退';
    ctx.fillText(label, barX, barY - 2);

    ctx.restore();
  }
}
