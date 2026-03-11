/**
 * InputManager — 统一管理键盘输入
 * 支持方向键、WASD、AD 控制左右移动。
 * 通过 isLeft() / isRight() 供游戏逻辑轮询。
 */
class InputManager {
  constructor() {
    this._keys = new Set();
    this._onKeyDown = (e) => {
      this._keys.add(e.code);
      // 防止方向键滚动页面
      if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)) {
        e.preventDefault();
      }
    };
    this._onKeyUp = (e) => {
      this._keys.delete(e.code);
    };
  }

  /** 挂载事件监听 */
  mount() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup',   this._onKeyUp);
  }

  /** 卸载事件监听（游戏结束时调用） */
  unmount() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup',   this._onKeyUp);
    this._keys.clear();
  }

  isLeft()   { return this._keys.has('ArrowLeft')  || this._keys.has('KeyA'); }
  isRight()  { return this._keys.has('ArrowRight') || this._keys.has('KeyD'); }
  /** 按住 Space 或 R 键触发时空回退 */
  isRewind() { return this._keys.has('Space') || this._keys.has('KeyR'); }

  /** 清空所有按键状态 */
  reset() { this._keys.clear(); }
}
