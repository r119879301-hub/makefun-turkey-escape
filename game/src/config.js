// 火鸡大逃亡的全部常量：画布尺寸、物理、难度曲线与胜利目标。
// 改数值只改这里，不用翻游戏逻辑。
export const W = 960;                  // 画布宽
export const H = 540;                  // 画布高
export const GROUND_Y = 452;           // 地面高度（火鸡脚底）
export const GRAVITY = 0.5;            // 重力（跳跃更从容，容错更大）
export const JUMP_V = -15;              // 跳跃初速度（腾空约 60 帧，最高约 225px）
export const WIN_DISTANCE = 1500;      // 胜利距离（米）
export const START_HEARTS = 3;         // 初始生命
export const DASH_TIME = 30;           // 冲刺持续帧数（约 0.5 秒）
export const DASH_COOLDOWN = 180;      // 冲刺冷却帧数（约 3 秒）
export const INVINCIBLE_TIME = 90;     // 受伤无敌帧（约 1.5 秒）
export const BASE_SPEED = 4.2;         // 基础奔跑速度
export const MAX_SPEED = 8.6;          // 最高奔跑速度
export const STEP = 1 / 60;            // 固定步长（秒），主循环按此推进世界

// 障碍物种类：栅栏、干草堆、烤箱、餐刀、泥坑
export const OBSTACLE_KINDS = ['fence', 'hay', 'oven', 'knife', 'mud'];

// 难度随距离上升：速度从 BASE_SPEED 线性涨到 MAX_SPEED，生成间隔同步缩短。
export function speedAt(distance) {
  return Math.min(MAX_SPEED, BASE_SPEED + distance / 320);
}

// 工具函数
export function rand(a, b, rng) {
  const r = rng ? rng() : Math.random();
  return a + r * (b - a);
}
export function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

// 可复现的伪随机数（mulberry32），截图模式用固定种子得到固定画面。
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
