// 主循环与状态机：标题 / 进行中 / 被抓 / 逃脱四个画面，固定 1/60 秒步进。
// ?shot=start|play|end（可加 &seed=N）不进入循环，而是把真实世界向前推演到
// 对应场景、画两遍、置 window.__shotReady，专供截图使用。
import { STEP, mulberry32 } from './config.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { sfx, isMuted, setMuted, toggleMute } from './audio.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN } from './render.js';

// 截图自动驾驶：前方有危险障碍就跳，农民逼太近就冲刺，平时靠右跑。
// slip 是“手滑”概率：对每个障碍物只掷一次骰子，掷输了就全程不跳它，
// 挨一两次撞、让农民逼近，进行中的一局才像真人玩的样子，而不是全程无伤。
// slipped 记下手滑过的障碍物，同一障碍物不会反复掷骰子。
function autopilot(world, slip, rng, slipped) {
  const p = world.state.player;
  const input = { left: false, right: p.x < 210, down: false, jump: false, dash: false };
  let nearest = null;
  for (const o of world.state.obstacles) {
    if (o.kind === 'mud') continue;
    if (o.x > p.x && o.x < p.x + 110 && (nearest === null || o.x < nearest.x)) nearest = o;
  }
  if (nearest && !slipped.has(nearest)) {
    if (rng() < slip) slipped.add(nearest);
    else if (p.onGround && !p.crouch) input.jump = true;
  }
  if (world.state.farmer.threat > 70 && p.dashCd === 0) input.dash = true;
  return input;
}
const IDLE_INPUT = { left: false, right: false, down: false, jump: false, dash: false };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const world = createWorld(mulberry32(seed));
const renderer = createRenderer(canvas);

// 按名字把世界推演到截图场景，返回要画的画面。
function stageShot(name) {
  if (name !== 'play' && name !== 'end') {
    // 标题：背景动 5 秒，火鸡在画面中央待命。
    for (let i = 0; i < 5 / STEP; i += 1) world.update(IDLE_INPUT, sfx);
    return SCREEN_TITLE;
  }
  if (name === 'play') {
    // 进行中：自动驾驶跑约 26 秒，中途数值、障碍、农民、HUD 齐全。
    // 手滑 12%，让农民有机会逼近，画面里能看到他在追。
    const slipRng = mulberry32(seed + 7);
    const slipped = new Set();
    // 抓拍时机：跑满 26 秒，或者农民威胁值冲到 45 以上（他已经追进画面）
    // 且跑了 150 米开外——这样进行图里一定能看到农民在追。
    const playUntil = () => {
      for (let i = 0; i < 26 / STEP; i += 1) {
        world.update(autopilot(world, 0.12, slipRng, slipped), sfx);
        if (world.state.phase !== 'playing') return;
        if (world.state.farmer.threat >= 50 && world.state.distance > 200) {
          // 抓拍前再跑 25 帧，让火鸡从刚撞到的障碍物后面走出来，画面干净。
          for (let j = 0; j < 25; j += 1) {
            world.update(autopilot(world, 0.12, slipRng, slipped), sfx);
            if (world.state.phase !== 'playing') return;
          }
          return;
        }
      }
    };
    world.start();
    playUntil();
    if (world.state.phase === 'over') {
      // 万一被抓，重开一局再跑一次，保证 play 图是进行中。
      world.start();
      playUntil();
    }
    return world.state.phase === 'win' ? SCREEN_WIN : SCREEN_PLAY;
  }
  // 结束：不跳不躲，硬吃障碍直到被抓；超时则直接走被抓分支。
  world.start();
  for (let i = 0; i < 5000; i += 1) {
    world.update(IDLE_INPUT, sfx);
    if (world.state.phase === 'over') break;
  }
  if (world.state.phase === 'playing') world.forceCaught();
  return world.state.phase === 'win' ? SCREEN_WIN : SCREEN_OVER;
}

function runShot(name) {
  setMuted(true); // 截图不发声
  const screen = stageShot(name);
  // 供截图脚本核对：本局的分数、距离、生命与农民威胁值。
  window.__shotInfo = {
    screen,
    score: world.state.score,
    distance: Math.floor(world.state.distance),
    hearts: world.state.hearts,
    threat: Math.round(world.state.farmer.threat),
  };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen, { muted: true });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const MAX_FRAME = 0.25; // 单帧最长补算 0.25 秒，卡顿不快进
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    world.start();
    screen = SCREEN_PLAY;
    sfx.gobble();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    if (input.consumeMuteToggle()) toggleMute();
    // 确认键：标题/结束画面开始或重开，进行中则跳跃
    if (input.consumeConfirm()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN) startGame();
    }

    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        if (screen === SCREEN_TITLE) {
          world.update(IDLE_INPUT, sfx);
        } else {
          world.update(input.snapshot(), sfx);
          if (world.state.phase === 'over') screen = SCREEN_OVER;
          else if (world.state.phase === 'win') screen = SCREEN_WIN;
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      // 结束画面也要推进世界（彩带飘落、背景流动），但不再接受移动输入
      world.update(IDLE_INPUT, sfx);
    }
    renderer.draw(world.state, screen, { muted: isMuted() });
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
