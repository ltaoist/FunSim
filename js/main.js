/**
 * main.js — 游戏入口
 * 负责界面交互与 GameController 的启动/结束衔接。
 */
(function () {
  const canvas      = document.getElementById('gameCanvas');
  const overlay     = document.getElementById('overlay');
  const startBtn    = document.getElementById('startBtn');
  const scoreDisplay = document.getElementById('scoreDisplay');
  const finalScore  = document.getElementById('finalScore');
  const overlayH1   = overlay.querySelector('h1');
  const overlaySub  = overlay.querySelector('.subtitle');
  const overlayTip  = overlay.querySelector('.tip');

  let game = null;

  function onGameEnd(score) {
    // 展示结束界面
    overlayH1.textContent  = score >= 30 ? '太厉害了！' : score >= 15 ? '不错哦！' : '再来一局？';
    overlaySub.textContent = `游戏结束！共接到金币：`;
    finalScore.textContent  = score;
    scoreDisplay.style.display = 'block';
    startBtn.textContent = '再来一局';
    overlayTip.style.display = 'block';
    overlay.style.display = 'flex';

    // 加入结束动画
    overlay.style.animation = 'none';
    requestAnimationFrame(() => {
      overlay.style.animation = 'fadeIn 0.4s ease';
    });
  }

  startBtn.addEventListener('click', () => {
    overlay.style.display = 'none';

    game = new GameController(canvas, {
      duration: 30,
      onEnd: onGameEnd,
    });
    game.start();

    // 音效：用 WebAudioAPI 生成简单提示音
    playStartSound();
  });

  // ─── Web Audio 工具音效 ───────────────────────────────────
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx;
  }

  function playStartSound() {
    try {
      const ctx = getAudioCtx();
      [523, 659, 784].forEach((freq, i) => {
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = 'sine';
        const t = ctx.currentTime + i * 0.12;
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.start(t);
        osc.stop(t + 0.25);
      });
    } catch (e) { /* 静默失败 */ }
  }

  // 注入 overlay 淡入动画
  const style = document.createElement('style');
  style.textContent = `
    @keyframes fadeIn {
      from { opacity: 0; transform: scale(0.96); }
      to   { opacity: 1; transform: scale(1); }
    }
    #overlay { animation: fadeIn 0.4s ease; }
  `;
  document.head.appendChild(style);
})();
