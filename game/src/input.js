// 键盘 + 鼠标输入：方向键/WASD 移动，空格/上键/点击跳跃，Shift 冲刺，
// 下键蹲下躲藏，Enter 确认（开始/重开），M 静音。
// 跳跃、冲刺、确认是“边沿触发”：按下那一帧为 true，主循环取走后即清零，
// 这样按住不放不会连跳；方向键是“持续状态”，按住一直有效。

export function createInput(canvas) {
  const keys = {};
  let jumpQueued = false;
  let dashQueued = false;
  let confirmQueued = false;
  let muteQueued = false;

  function pressJump() { jumpQueued = true; }
  function pressConfirm() { confirmQueued = true; }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'Enter' || e.key === ' ') pressConfirm();
    if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w' || e.key === ' ') pressJump();
    if (e.key === 'Shift') dashQueued = true;
    if (e.key.toLowerCase() === 'm') muteQueued = true;
  });
  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });
  canvas.addEventListener('mousedown', () => {
    pressConfirm();
    pressJump();
  });

  return {
    // 持续状态
    left() { return !!(keys.arrowleft || keys.a); },
    right() { return !!(keys.arrowright || keys.d); },
    down() { return !!(keys.arrowdown || keys.s); },
    // 边沿触发：取走即清零
    consumeJump() { const v = jumpQueued; jumpQueued = false; return v; },
    consumeDash() { const v = dashQueued; dashQueued = false; return v; },
    consumeConfirm() { const v = confirmQueued; confirmQueued = false; return v; },
    consumeMuteToggle() { const v = muteQueued; muteQueued = false; return v; },
    // 一帧的输入快照，供世界推进使用
    snapshot() {
      return {
        left: this.left(),
        right: this.right(),
        down: this.down(),
        jump: this.consumeJump(),
        dash: this.consumeDash(),
      };
    },
  };
}
