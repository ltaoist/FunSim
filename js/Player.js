/**
 * Player — 玩家控制的接金币角色
 * 外形：像素风小人（头、身、臂、腿）
 * 逻辑：左右移动，边界碰撞，有一个"接球篮"区域
 */
class Player extends Sprite {
  /**
   * @param {number} x       初始中心 X
   * @param {number} y       初始中心 Y（脚底）
   * @param {number} canvasW 画布宽度，用于边界限制
   */
  constructor(x, y, canvasW) {
    const W = 44, H = 64;
    // maxHistoryFrames 由外部（GameController）统一设置，这里先用默认值
    super(x, y - H / 2, W, H);
    this.canvasW = canvasW;
    this.speed   = 320;       // px/s
    this.facing  = 1;         // 1=右, -1=左
    this.legAnim = 0;         // 腿部动画计时器

    // 接球篮：宽度比角色稍大，位于头顶
    this.catchWidth  = 60;
    this.catchHeight = 18;

    // 接到金币时的闪光帧数
    this.catchFlash = 0;

    // 走路动画状态
    this.isMoving = false;
  }

  /**
   * @param {number}       dt
   * @param {InputManager} input
   */
  update(dt, input) {
    this.isMoving = false;
    if (input.isLeft()) {
      this.vx = -this.speed;
      this.facing = -1;
      this.isMoving = true;
    } else if (input.isRight()) {
      this.vx = this.speed;
      this.facing = 1;
      this.isMoving = true;
    } else {
      this.vx = 0;
    }

    super.update(dt);

    // 边界限制
    const half = this.width / 2;
    if (this.x < half) this.x = half;
    if (this.x > this.canvasW - half) this.x = this.canvasW - half;

    // 腿部动画
    if (this.isMoving) {
      this.legAnim += dt * 8;
    } else {
      this.legAnim = 0;
    }

    if (this.catchFlash > 0) this.catchFlash -= dt;
  }

  /** 通知角色接到了金币 */
  onCatch() {
    this.catchFlash = 0.25;
  }

  // ── 时空回退：快照覆盖 ──────────────────────────────────
  _snapshot() {
    return {
      ...super._snapshot(),
      facing:    this.facing,
      legAnim:   this.legAnim,
      catchFlash: this.catchFlash,
      isMoving:  this.isMoving,
    };
  }
  _applySnapshot(s) {
    super._applySnapshot(s);
    this.facing    = s.facing;
    this.legAnim   = s.legAnim;
    this.catchFlash = s.catchFlash;
    this.isMoving  = s.isMoving;
  }

  /** 接球篮的碰撞矩形（中心坐标） */
  get catchBounds() {
    return {
      x: this.x,
      y: this.bounds.top - this.catchHeight / 2,
      width:  this.catchWidth,
      height: this.catchHeight,
    };
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.facing, 1);

    const flash = this.catchFlash > 0;
    const skinColor  = flash ? '#ffe0b0' : '#FDBCB4';
    const bodyColor  = flash ? '#ffe066' : '#4A90D9';
    const pantsColor = '#2c3e6b';
    const shoeColor  = '#222';

    const legSwing = this.isMoving ? Math.sin(this.legAnim) * 14 : 0;

    // === 腿（左右交替） ===
    ctx.strokeStyle = pantsColor;
    ctx.lineWidth   = 8;
    ctx.lineCap     = 'round';

    // 左腿
    ctx.beginPath();
    ctx.moveTo(-7, 12);
    ctx.lineTo(-7 + legSwing * 0.5, 32);
    ctx.stroke();
    // 左鞋
    ctx.fillStyle = shoeColor;
    ctx.beginPath();
    ctx.ellipse(-7 + legSwing * 0.5, 33, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 右腿
    ctx.beginPath();
    ctx.moveTo(7, 12);
    ctx.lineTo(7 - legSwing * 0.5, 32);
    ctx.stroke();
    // 右鞋
    ctx.beginPath();
    ctx.ellipse(7 - legSwing * 0.5, 33, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // === 身体 ===
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.roundRect(-12, -10, 24, 24, 4);
    ctx.fill();

    // 身体高光
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.roundRect(-10, -8, 10, 10, 3);
    ctx.fill();

    // === 手臂 ===
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth   = 7;
    ctx.lineCap     = 'round';
    const armSwing = this.isMoving ? Math.sin(this.legAnim + Math.PI) * 14 : 0;

    // 左臂
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(-20, 8 + armSwing);
    ctx.stroke();
    // 左手
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(-20, 8 + armSwing, 4, 0, Math.PI * 2);
    ctx.fill();

    // 右臂
    ctx.beginPath();
    ctx.moveTo(12, -4);
    ctx.lineTo(20, 8 - armSwing);
    ctx.stroke();
    // 右手
    ctx.beginPath();
    ctx.arc(20, 8 - armSwing, 4, 0, Math.PI * 2);
    ctx.fill();

    // === 头 ===
    // 脖子
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.rect(-4, -16, 8, 7);
    ctx.fill();

    // 头部
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.ellipse(0, -26, 14, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // 帽子（棒球帽）
    const hatColor  = '#e74c3c';
    const hatDark   = '#c0392b';

    // 帽檐（椭圆形，向右伸出）
    ctx.fillStyle = hatDark;
    ctx.beginPath();
    ctx.ellipse(6, -35, 18, 5, 0.18, 0, Math.PI * 2);
    ctx.fill();

    // 帽身（圆弧顶）
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.moveTo(-14, -35);
    ctx.lineTo(14, -35);
    ctx.bezierCurveTo(14, -35, 16, -56, 0, -58);
    ctx.bezierCurveTo(-16, -56, -14, -35, -14, -35);
    ctx.closePath();
    ctx.fill();

    // 帽身侧面分隔线
    ctx.strokeStyle = hatDark;
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(-14, -35);
    ctx.bezierCurveTo(-14, -35, -16, -56, 0, -58);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, -35);
    ctx.bezierCurveTo(14, -35, 16, -56, 0, -58);
    ctx.stroke();

    // 帽顶纽扣
    ctx.fillStyle = hatDark;
    ctx.beginPath();
    ctx.arc(0, -58, 3, 0, Math.PI * 2);
    ctx.fill();

    // 帽身高光
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(-4, -37);
    ctx.bezierCurveTo(-4, -37, -6, -52, -1, -55);
    ctx.bezierCurveTo(3, -52, 2, -37, 2, -37);
    ctx.closePath();
    ctx.fill();

    // 帽檐底部阴影线
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.ellipse(6, -35, 18, 5, 0.18, Math.PI, Math.PI * 2);
    ctx.stroke();

    // 眼睛（左、右各一个）
    ctx.fillStyle = '#333';
    // 右眼（面朝右侧，靠近外侧）
    ctx.beginPath();
    ctx.arc(6, -28, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // 左眼（靠近中线）
    ctx.beginPath();
    ctx.arc(-3, -28, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // 眼白高光（双眼）
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(7, -29, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-2, -29, 1, 0, Math.PI * 2);
    ctx.fill();

    // 嘴巴
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(4, -23, 4, 0.1, Math.PI - 0.1);
    ctx.stroke();

    ctx.restore();

    // 接球篮（接金币的实际碰撞区域，只在 flash 时显示提示）
    if (flash) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 220, 0, 0.8)';
      ctx.lineWidth   = 2;
      ctx.setLineDash([4, 3]);
      const cb = this.catchBounds;
      ctx.strokeRect(
        cb.x - cb.width / 2,
        cb.y - cb.height / 2,
        cb.width,
        cb.height
      );
      ctx.restore();
    }
  }
}
