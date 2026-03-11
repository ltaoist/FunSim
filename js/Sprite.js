/**
 * Sprite — 所有游戏对象的基类
 * 封装位置、尺寸、速度、存活状态等公共属性，
 * 并定义 update(dt) / draw(ctx) 的通用接口。
 *
 * ── 时空回退支持 ──
 * 每帧调用 saveHistory() 将当前状态压入环形缓冲区；
 * 倒退时调用 restoreHistory() 弹出最近一帧状态。
 * 子类通过覆盖 _snapshot() / _applySnapshot(s) 来
 * 扩展需要保存的额外字段。
 */
class Sprite {
  /**
   * @param {number} x      初始 X 坐标（中心点）
   * @param {number} y      初始 Y 坐标（中心点）
   * @param {number} width  宽度
   * @param {number} height 高度
   * @param {number} [maxHistoryFrames=1800]  最多保留帧数（60fps × K秒）
   */
  constructor(x, y, width, height, maxHistoryFrames = 1800) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.vx = 0;          // 水平速度 px/s
    this.vy = 0;          // 垂直速度 px/s
    this.alive = true;    // false 时将被从场景中移除

    // 环形缓冲区
    this._histBuf  = new Array(maxHistoryFrames);
    this._histHead = 0;   // 下一次写入位置
    this._histLen  = 0;   // 当前有效帧数
    this._histMax  = maxHistoryFrames;
  }

  // ─── 快照接口（子类可覆盖） ───────────────────────────────

  /**
   * 返回当前状态的快照对象。
   * 子类覆盖时应先调用 super._snapshot() 再合并自有字段。
   * @returns {object}
   */
  _snapshot() {
    return { x: this.x, y: this.y, vx: this.vx, vy: this.vy, alive: this.alive };
  }

  /**
   * 将快照对象的字段还原到 this。
   * 子类覆盖时应先调用 super._applySnapshot(s) 再还原自有字段。
   * @param {object} s
   */
  _applySnapshot(s) {
    this.x     = s.x;
    this.y     = s.y;
    this.vx    = s.vx;
    this.vy    = s.vy;
    this.alive = s.alive;
  }

  /** 保存当前帧快照（每帧正向逻辑结束后由 GameController 调用） */
  saveHistory() {
    this._histBuf[this._histHead] = this._snapshot();
    this._histHead = (this._histHead + 1) % this._histMax;
    if (this._histLen < this._histMax) this._histLen++;
  }

  /**
   * 弹出最近一帧快照并还原（倒退时由 GameController 调用）。
   * @returns {boolean} 是否还有更早的历史
   */
  restoreHistory() {
    if (this._histLen === 0) return false;
    this._histHead = (this._histHead - 1 + this._histMax) % this._histMax;
    this._histLen--;
    this._applySnapshot(this._histBuf[this._histHead]);
    return this._histLen > 0;
  }

  /** 清空历史缓冲区 */
  clearHistory() {
    this._histLen  = 0;
    this._histHead = 0;
  }

  // ─── 通用逻辑 ────────────────────────────────────────────

  /** 逻辑更新，子类覆盖
   * @param {number} dt 距上帧的秒数
   */
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  /** 渲染，子类覆盖
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {}

  /** 轴对齐包围盒碰撞检测 */
  collidesWith(other) {
    return (
      Math.abs(this.x - other.x) < (this.width + other.width) / 2 &&
      Math.abs(this.y - other.y) < (this.height + other.height) / 2
    );
  }

  /** 获取包围盒（左、上、右、下） */
  get bounds() {
    return {
      left:   this.x - this.width  / 2,
      right:  this.x + this.width  / 2,
      top:    this.y - this.height / 2,
      bottom: this.y + this.height / 2,
    };
  }
}
