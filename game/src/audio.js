// 全部音效都用 WebAudio 合成，不加载任何音频文件；M 键静音。
// 每个音效就是一小段振荡器滑音，火鸡叫、跳跃、捡玉米各有各的音色。

let audioCtx = null;
let muted = false;

export function isMuted() {
  return muted;
}
export function setMuted(value) {
  muted = !!value;
}
export function toggleMute() {
  muted = !muted;
  return muted;
}

// 播放一个滑音：freq 起始频率，dur 秒，type 波形，vol 音量，slideTo 滑向的频率。
function beep(freq, dur, type, vol, slideTo) {
  if (muted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (e) {
    // 音频不可用时静默，不影响游戏。
  }
}

// 各场景音效：跳跃上扬、捡玉米两声叮、冲刺呼啸、受伤低鸣、躲藏轻响、
// 胜利上行琶音、失败下行、火鸡咯咯叫。
export const sfx = {
  jump() { beep(320, 0.15, 'square', 0.10, 620); },
  coin() {
    beep(880, 0.08, 'sine', 0.12);
    setTimeout(() => beep(1320, 0.12, 'sine', 0.12), 70);
  },
  dash() { beep(220, 0.25, 'sawtooth', 0.10, 880); },
  hurt() { beep(220, 0.3, 'sawtooth', 0.14, 70); },
  hide() { beep(520, 0.12, 'sine', 0.08, 340); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.14), i * 130)); },
  lose() { [400, 320, 240, 160].forEach((f, i) => setTimeout(() => beep(f, 0.25, 'triangle', 0.12), i * 150)); },
  gobble() { beep(180, 0.12, 'square', 0.08, 120); },
};
