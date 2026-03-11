/**
 * GameController — 游戏主控制器
 *
 * ── 时空回退设计（修正版）──
 *
 * 【核心原则】
 *   每一帧，所有活着的 + 刚死掉的对象都必须在同一帧号上存一次快照，
 *   这样倒退时按帧号弹出，各对象缓冲区完全对齐，不会错位。
 *
 * 【全局帧快照 _globalFrames[i]】
 *   存储该帧结束时的"场景清单"：
 *     { score, timeLeft, spawnTimer, spawnInterval,
 *       coins:     [ref, ref, ...],   ← 该帧结束时场景里还活着的 coin
 *       allCoins:  [ref, ref, ...],   ← 该帧里存在过的全部 coin（含刚死的）
 *       particles: [ref, ...],
 *       allParticles: [ref, ...] }
 *
 * 【saveHistory 时机】
 *   在 _update 末尾、filter 之前：
 *     对所有活着的 + 刚死掉（alive=false）的对象各调一次 saveHistory()，
 *     确保每帧每个对象都压了一帧，缓冲区帧号严格对齐。
 *
 * 【restoreHistory 时机】
 *   倒退时对 frame.allCoins 里的每一个 ref 都调 restoreHistory()，
 *   然后把 frame.coins（该帧结束时活着的）重建为 this.coins。
 *   这样 alive 状态、位置、spin 全部精确回到那一帧末尾。
 */
class GameController {
  static REWIND_K   = 5;
  static HISTORY_FPS = 60;

  constructor(canvas, options = {}) {
    this.canvas   = canvas;
    this.duration = options.duration ?? 30;
    this.onEnd    = options.onEnd    ?? (() => {});

    this.renderer = new GameLayerRenderer(canvas);
    this.input    = new InputManager();

    this._state  = 'idle';
    this._rafId  = null;
    this._lastTs = 0;

    this.score     = 0;
    this.timeLeft  = this.duration;
    this.coins     = [];      // 当前帧活着的金币
    this.particles = [];
    this.player    = null;

    this._coinSpawnTimer    = 0;
    this._coinSpawnInterval = 0.8;

    // ── 时空回退 ──
    const maxFrames        = GameController.REWIND_K * GameController.HISTORY_FPS;
    this._maxHistFrames    = maxFrames;
    this._globalFrames     = new Array(maxFrames);
    this._globalFrameHead  = 0;
    this._globalFrameLen   = 0;
    this.isRewinding       = false;

    // 用于跨帧追踪"本帧存在过的全部对象"（含刚死的）
    // 每帧 _update 开始前重置，_update 结束前存快照时使用
    this._frameAllCoins     = [];
    this._frameAllParticles = [];
  }

  // ─── 公共接口 ────────────────────────────────────────────

  start() {
    if (this._state === 'playing') return;
    this._reset();
    this._state = 'playing';
    this.input.mount();
    this._lastTs = performance.now();
    this._rafId  = requestAnimationFrame(this._loop.bind(this));
  }

  stop() { this._endGame(); }

  // ─── 私有方法 ─────────────────────────────────────────────

  _reset() {
    const W = this.canvas.width;

    this.score     = 0;
    this.timeLeft  = this.duration;
    this.coins     = [];
    this.particles = [];
    this._coinSpawnTimer    = 0;
    this._coinSpawnInterval = 0.8;
    this._frameAllCoins     = [];
    this._frameAllParticles = [];

    this._globalFrameHead = 0;
    this._globalFrameLen  = 0;
    this.isRewinding      = false;

    this.player = new Player(W / 2, this.canvas.height - 48, W);
  }

  _loop(timestamp) {
    if (this._state !== 'playing') return;

    const dt = Math.min((timestamp - this._lastTs) / 1000, 0.05);
    this._lastTs = timestamp;

    if (this.input.isRewind() && this._globalFrameLen > 0) {
      this.isRewinding = true;
      this._rewind(dt);
    } else {
      this.isRewinding = false;
      this._update(dt);
    }

    this._render();
    this._rafId = requestAnimationFrame(this._loop.bind(this));
  }

  // ══════════════════════════════════════════════════════════
  //  正向更新
  // ══════════════════════════════════════════════════════════
  _update(dt) {
    // 本帧开始：记录"当前帧存在的全部对象"初始集合（活着的）
    // 后续若有新生成的对象会在本帧末尾一并纳入
    this._frameAllCoins     = [...this.coins];
    this._frameAllParticles = [...this.particles];

    // 更新计时
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      // 保存最后一帧再结束
      this._saveFrameHistory();
      this._endGame();
      return;
    }

    // 玩家更新
    this.player.update(dt, this.input);

    // 金币生成
    this._coinSpawnTimer += dt;
    const elapsed = this.duration - this.timeLeft;
    this._coinSpawnInterval = Math.max(0.25, 0.8 - elapsed * 0.012);

    if (this._coinSpawnTimer >= this._coinSpawnInterval) {
      this._coinSpawnTimer = 0;
      this._spawnCoin();
      // 新生成的金币也要纳入本帧追踪
      this._frameAllCoins.push(this.coins[this.coins.length - 1]);
    }

    // 更新金币 + 碰撞
    const groundY = this.canvas.height - 48;
    for (const coin of this.coins) {
      coin.update(dt);

      if (coin.y - coin.radius > groundY) {
        coin.alive = false;
        continue;
      }

      if (coin.alive) {
        const cb  = this.player.catchBounds;
        const inX = Math.abs(coin.x - cb.x) < (cb.width  / 2 + coin.radius);
        const inY = Math.abs(coin.y - cb.y) < (cb.height / 2 + coin.radius);
        if (inX && inY) {
          this.score += coin.value;
          this.player.onCatch();
          this._spawnParticles(coin.x, coin.y, coin.cfg.glow, 10);
          this.renderer.addScorePopup(coin.x, coin.y - coin.radius - 10, coin.value, coin.cfg.color);
          coin.alive = false;
        }
      }
    }

    // 更新粒子
    for (const p of this.particles) {
      p.update(dt);
    }

    // ── 关键：在 filter 之前，对本帧所有对象（含刚死的）存快照 ──
    this._saveFrameHistory();

    // 移除死亡对象（filter 在快照之后）
    this.coins     = this.coins.filter(c => c.alive);
    this.particles = this.particles.filter(p => p.alive);

    // 更新背景
    this.renderer.updateBackground(dt);
  }

  // ══════════════════════════════════════════════════════════
  //  帧快照：在 filter 之前统一保存
  // ══════════════════════════════════════════════════════════
  _saveFrameHistory() {
    // 1. 所有 Sprite 各自压栈（含 alive=false 的）
    this.player.saveHistory();

    // _frameAllCoins 含新生成 + 旧有（可能含刚死的）
    const uniqueCoins = [...new Set(this._frameAllCoins)];
    for (const c of uniqueCoins) c.saveHistory();

    const uniqueParticles = [...new Set(this._frameAllParticles)];
    for (const p of uniqueParticles) p.saveHistory();

    // 2. 全局帧快照
    //    coins      = 本帧末尾还活着的（filter 之前 alive=true）
    //    allCoins   = 本帧存在过的全部（用于倒退时精确恢复每个对象）
    const frame = {
      score:             this.score,
      timeLeft:          this.timeLeft,
      coinSpawnTimer:    this._coinSpawnTimer,
      coinSpawnInterval: this._coinSpawnInterval,
      coins:     this.coins.filter(c => c.alive).map(c => c),   // 本帧活着的
      allCoins:  uniqueCoins,                                    // 本帧存在过的
      particles: this.particles.filter(p => p.alive).map(p => p),
      allParticles: uniqueParticles,
    };

    this._globalFrames[this._globalFrameHead] = frame;
    this._globalFrameHead = (this._globalFrameHead + 1) % this._maxHistFrames;
    if (this._globalFrameLen < this._maxHistFrames) this._globalFrameLen++;
  }

  // ══════════════════════════════════════════════════════════
  //  时空回退
  // ══════════════════════════════════════════════════════════
  _rewind(dt) {
    const framesToPop = Math.max(1, Math.round(dt * GameController.HISTORY_FPS));
    for (let i = 0; i < framesToPop; i++) {
      if (this._globalFrameLen === 0) break;
      this._popHistoryFrame();
    }
    this.renderer.updateBackground(-dt);
  }

  _popHistoryFrame() {
    if (this._globalFrameLen === 0) return;

    // 移动 head 指向本次要读的帧
    this._globalFrameHead = (this._globalFrameHead - 1 + this._maxHistFrames) % this._maxHistFrames;
    this._globalFrameLen--;

    const frame = this._globalFrames[this._globalFrameHead];

    // ── 恢复标量 ──
    this.score              = frame.score;
    this.timeLeft           = frame.timeLeft;
    this._coinSpawnTimer    = frame.coinSpawnTimer;
    this._coinSpawnInterval = frame.coinSpawnInterval;

    // ── 恢复玩家 ──
    this.player.restoreHistory();

    // ── 恢复金币 ──
    // 对本帧存在过的每一枚金币恢复它的状态（含 alive 字段）
    for (const c of frame.allCoins) {
      c.restoreHistory();
    }
    // 场景里的活跃列表 = 该帧末尾活着的金币
    this.coins = [...frame.coins];

    // ── 恢复粒子 ──
    for (const p of frame.allParticles) {
      p.restoreHistory();
    }
    this.particles = [...frame.particles];
  }

  // ══════════════════════════════════════════════════════════
  //  渲染
  // ══════════════════════════════════════════════════════════
  _render() {
    this.renderer.render({
      player:      this.player,
      coins:       this.coins,
      particles:   this.particles,
      score:       this.score,
      timeLeft:    this.timeLeft,
      totalTime:   this.duration,
      isRewinding: this.isRewinding,
      rewindRatio: this._globalFrameLen / this._maxHistFrames,
    });
  }

  // ══════════════════════════════════════════════════════════
  //  工厂方法
  // ══════════════════════════════════════════════════════════
  _spawnCoin() {
    const W = this.canvas.width;
    const elapsed = this.duration - this.timeLeft;

    let type = 'normal';
    const r = Math.random();
    if (elapsed > 10 && r < 0.10)     type = 'gold';
    else if (elapsed > 5 && r < 0.22) type = 'silver';

    const cfg  = Coin.TYPES[type];
    const x    = cfg.radius + Math.random() * (W - cfg.radius * 2);
    const coin = new Coin(x, -cfg.radius, type);
    this.coins.push(coin);
  }

  _spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const p = new Particle(x, y, color);
      this.particles.push(p);
      this._frameAllParticles.push(p);  // 立即纳入本帧追踪
    }
  }

  _endGame() {
    if (this._state === 'ended') return;
    this._state = 'ended';
    cancelAnimationFrame(this._rafId);
    this.input.unmount();
    this._render();
    this.onEnd(this.score);
  }
}
