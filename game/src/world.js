// 世界：火鸡、农民、障碍物、收集物、粒子的全部状态与更新规则。
// 渲染不归这里管，world 只算数；主循环每步喂一个输入快照进来。
// phase：'ready'（标题背景）| 'playing'（进行中）| 'over'（被抓）| 'win'（逃脱）。
import {
  W, H, GROUND_Y, GRAVITY, JUMP_V, WIN_DISTANCE, START_HEARTS,
  DASH_TIME, DASH_COOLDOWN, INVINCIBLE_TIME, BASE_SPEED, OBSTACLE_KINDS,
  speedAt, rand, clamp,
} from './config.js';

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(rng) {
  const random = rng || Math.random;
  const world = {
    phase: 'ready',
    frame: 0,
    score: 0,
    distance: 0,
    hearts: START_HEARTS,
    speed: BASE_SPEED,
    spawnTimer: 50,
    collectTimer: 90,
    shake: 0,
    gobbleTimer: 0,
    player: null,
    farmer: null,
    obstacles: [],
    items: [],
    particles: [],
    confetti: [],
    clouds: [],
    leaves: [],
    pumpkins: [],
  };

  function freshPlayer() {
    return {
      x: 170, y: GROUND_Y - 62, w: 58, h: 62,
      vy: 0, onGround: true, crouch: false, hidden: false,
      dashTime: 0, dashCd: 0, invincible: 0, runPhase: 0,
    };
  }

  function reset() {
    world.phase = 'ready';
    world.frame = 0;
    world.score = 0;
    world.distance = 0;
    world.hearts = START_HEARTS;
    world.speed = BASE_SPEED;
    world.spawnTimer = 50;
    world.collectTimer = 90;
    world.shake = 0;
    world.gobbleTimer = 0;
    world.obstacles = [];
    world.items = [];
    world.particles = [];
    world.confetti = [];
    world.player = freshPlayer();
    world.farmer = { x: -90, w: 64, h: 96, phase: 0, threat: 0 };
    world.clouds = [];
    world.leaves = [];
    world.pumpkins = [];
    for (let i = 0; i < 5; i++) world.clouds.push({ x: rand(0, W, random), y: rand(30, 130, random), s: rand(0.7, 1.3, random), v: rand(0.2, 0.5, random) });
    for (let i = 0; i < 22; i++) world.leaves.push({ x: rand(0, W, random), y: rand(0, H, random), vy: rand(0.4, 1.1, random), sway: rand(0, 6.28, random), s: rand(5, 9, random) });
    for (let i = 0; i < 7; i++) world.pumpkins.push({ x: rand(0, W, random), s: rand(0.8, 1.3, random) });
  }

  // 开始一局：状态清零，进入进行中。
  function start() {
    reset();
    world.phase = 'playing';
  }

  // 截图兜底：强制进入被抓状态（真实的结束分支，不是画一张假图）。
  function forceCaught() {
    world.hearts = 0;
    world.phase = 'over';
  }

  function burst(x, y, n, color, kind) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2, random), v = rand(1, 4.5, random);
      world.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1,
        life: rand(25, 45, random), color, size: rand(3, 7, random), kind: kind || 'dot',
      });
    }
  }

  function spawnObstacle() {
    const kind = OBSTACLE_KINDS[Math.floor(random() * OBSTACLE_KINDS.length)];
    const x = W + 60;
    if (kind === 'fence') world.obstacles.push({ kind, x, y: GROUND_Y - 52, w: 46, h: 52, passed: false });
    else if (kind === 'hay') world.obstacles.push({ kind, x, y: GROUND_Y - 46, w: 62, h: 46, passed: false });
    else if (kind === 'oven') world.obstacles.push({ kind, x, y: GROUND_Y - 66, w: 58, h: 66, passed: false });
    else if (kind === 'knife') world.obstacles.push({ kind, x, y: GROUND_Y - 34, w: 70, h: 34, passed: false });
    else world.obstacles.push({ kind, x, y: GROUND_Y - 10, w: 84, h: 10, passed: false }); // 泥坑：踩中减速
  }

  function spawnItem() {
    const kind = random() < 0.62 ? 'corn' : 'feather';
    world.items.push({
      kind, x: W + 40,
      y: kind === 'corn' ? GROUND_Y - rand(60, 130, random) : GROUND_Y - rand(90, 170, random),
      taken: false, bob: rand(0, 6.28, random),
    });
  }

  // 受伤：扣 1 命、无敌帧、农民逼近；命归零则被抓。
  function hurtPlayer(sfx) {
    const p = world.player;
    if (p.invincible > 0 || p.dashTime > 0) return;
    world.hearts -= 1;
    p.invincible = INVINCIBLE_TIME;
    world.shake = 12;
    sfx.hurt();
    world.farmer.threat = Math.min(100, world.farmer.threat + 26);
    burst(p.x + 30, p.y + 10, 12, '#fff06a', 'star');
    if (world.hearts <= 0) {
      world.phase = 'over';
      sfx.lose();
      world.shake = 14;
      burst(p.x + 30, p.y + 30, 26, '#ffcf3f');
    }
  }

  function tryDash(sfx) {
    const p = world.player;
    if (p.dashCd > 0 || p.dashTime > 0) return;
    p.dashTime = DASH_TIME;
    p.dashCd = DASH_COOLDOWN;
    sfx.dash();
    for (let i = 0; i < 10; i++) {
      world.particles.push({
        x: p.x + rand(0, 40, random), y: GROUND_Y - rand(0, 10, random),
        vx: rand(-3, -1, random), vy: rand(-1, 0.5, random),
        life: 30, color: '#d8c49a', size: rand(3, 6, random), kind: 'dust',
      });
    }
  }

  // 背景永远在动：云、落叶、南瓜地滚动，标题画面也有生气。
  function animateBackground() {
    for (const c of world.clouds) {
      c.x -= c.v;
      if (c.x < -120) { c.x = W + 40; c.y = rand(30, 130, random); }
    }
    for (const l of world.leaves) {
      l.y += l.vy;
      l.x += Math.sin(world.frame / 40 + l.sway) * 0.6;
      if (l.y > H) { l.y = -10; l.x = rand(0, W, random); }
    }
    for (const p of world.pumpkins) {
      p.x -= 0.4;
      if (p.x < -40) p.x = W + 30;
    }
    if (world.shake > 0) world.shake *= 0.88;
  }

  // 推进一帧：input 为 {left, right, down, jump, dash}，sfx 为音效对象。
  function update(input, sfx) {
    world.frame += 1;
    animateBackground();

    // 胜利彩带只在逃脱画面飘落。
    if (world.phase === 'win') {
      for (const c of world.confetti) { c.x += c.vx; c.y += c.vy; c.rot += c.vr; c.life -= 1; }
      world.confetti = world.confetti.filter((c) => c.life > 0 && c.y < H + 20);
      return;
    }
    if (world.phase !== 'playing') return;

    const p = world.player;
    world.speed = speedAt(world.distance);
    const moveSpeed = p.dashTime > 0 ? world.speed * 1.9 : world.speed;
    world.distance += moveSpeed * 0.055;                 // 米
    world.score += Math.floor(moveSpeed * 0.12);         // 奔跑得分

    // 左右移动
    if (input.left) p.x -= 3.4;
    if (input.right) p.x += 3.4;
    p.x = clamp(p.x, 60, W - 260);

    // 蹲下 / 躲藏：按住下键且贴着干草堆时隐身，农民无法逼近。
    p.crouch = !!input.down;
    p.hidden = false;
    if (p.crouch && p.onGround) {
      const nearHay = world.obstacles.some((o) => o.kind === 'hay' && Math.abs(o.x - p.x) < 90);
      if (nearHay) {
        p.hidden = true;
        world.farmer.threat = Math.max(0, world.farmer.threat - 1.2);
        if (world.frame % 40 === 0) sfx.hide();
      }
    }

    // 跳跃与冲刺（边沿触发，由 input 快照带来）
    if (input.jump && p.onGround && !p.crouch) {
      p.vy = JUMP_V;
      p.onGround = false;
      sfx.jump();
    }
    if (input.dash) tryDash(sfx);
    p.vy += GRAVITY;
    p.y += p.vy;
    if (p.y >= GROUND_Y - p.h) {
      p.y = GROUND_Y - p.h;
      p.vy = 0;
      p.onGround = true;
    }

    // 冲刺与无敌计时
    if (p.dashTime > 0) p.dashTime -= 1;
    if (p.dashCd > 0) p.dashCd -= 1;
    if (p.invincible > 0) p.invincible -= 1;
    p.runPhase += moveSpeed * 0.06;

    // 生成障碍与收集物，间隔随距离缩短
    world.spawnTimer -= moveSpeed;
    if (world.spawnTimer <= 0) {
      spawnObstacle();
      world.spawnTimer = rand(300, 430, random) - Math.min(90, world.distance / 18);
    }
    world.collectTimer -= moveSpeed;
    if (world.collectTimer <= 0) {
      spawnItem();
      world.collectTimer = rand(120, 260, random);
    }

    // 障碍移动与碰撞
    const pBox = {
      x: p.x + 8, y: p.y + (p.crouch ? 18 : 6),
      w: p.w - 16, h: p.h - (p.crouch ? 24 : 6),
    };
    for (const o of world.obstacles) {
      o.x -= moveSpeed;
      if (!o.passed && o.x + o.w < p.x) { o.passed = true; world.score += 25; } // 成功越过 +25
      const oBox = { x: o.x + 4, y: o.y + 4, w: o.w - 8, h: o.h - 4 };
      if (o.kind === 'mud') {
        // 泥坑不扣命，只减速并溅泥
        if (rectsOverlap(pBox, oBox) && p.onGround) {
          world.speed = Math.max(2.6, world.speed - 0.02);
          if (world.frame % 20 === 0) {
            world.particles.push({
              x: p.x + 20, y: GROUND_Y - 4, vx: rand(-1, 1, random), vy: rand(-2, -0.5, random),
              life: 25, color: '#7a5230', size: rand(3, 6, random), kind: 'dust',
            });
          }
        }
        continue;
      }
      if (p.hidden) continue;                    // 躲进干草堆时不被撞
      if (rectsOverlap(pBox, oBox)) hurtPlayer(sfx);
      if (world.phase !== 'playing') return;     // 被抓后本帧到此为止
    }
    world.obstacles = world.obstacles.filter((o) => o.x > -120);

    // 收集物：玉米 +100、羽毛 +50，顺带把农民甩开一点
    for (const it of world.items) {
      it.x -= moveSpeed;
      it.bob += 0.12;
      const iy = it.y + Math.sin(it.bob) * 4;
      if (!it.taken && rectsOverlap(pBox, { x: it.x - 14, y: iy - 14, w: 28, h: 28 })) {
        it.taken = true;
        if (it.kind === 'corn') { world.score += 100; world.farmer.threat = Math.max(0, world.farmer.threat - 5); }
        else { world.score += 50; world.farmer.threat = Math.max(0, world.farmer.threat - 3); }
        sfx.coin();
        burst(it.x, iy, 8, '#ffd23f');
      }
    }
    world.items = world.items.filter((it) => it.x > -40 && !it.taken);

    // 农民逼近：威胁值随时间缓慢上升，跑得快、捡东西、躲藏都能拉开。
    const f = world.farmer;
    f.threat = clamp(f.threat + 0.07 - (moveSpeed - BASE_SPEED) * 0.06, 0, 100);
    f.x = -90 + f.threat * 2.1 + Math.sin(world.frame / 12) * 3;
    f.phase += moveSpeed * 0.05;
    if (f.threat >= 100) {
      f.threat = 0;
      if (p.invincible <= 0 && p.dashTime <= 0) {
        world.hearts -= 1;
        p.invincible = INVINCIBLE_TIME;
        world.shake = 12;
        sfx.hurt();
        burst(p.x + 30, p.y + 10, 12, '#fff06a', 'star');
        if (world.hearts <= 0) {
          world.phase = 'over';
          sfx.lose();
          world.shake = 14;
          burst(p.x + 30, p.y + 30, 26, '#ffcf3f');
        }
      }
    }

    // 粒子更新
    for (const pt of world.particles) { pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.08; pt.life -= 1; }
    world.particles = world.particles.filter((pt) => pt.life > 0);

    // 火鸡偶尔咯咯叫
    world.gobbleTimer += 1;
    if (world.gobbleTimer > 420) { world.gobbleTimer = 0; sfx.gobble(); }

    // 胜利：跑满 1500 米，撒彩带
    if (world.distance >= WIN_DISTANCE) {
      world.phase = 'win';
      sfx.win();
      for (let i = 0; i < 160; i++) {
        world.confetti.push({
          x: rand(0, W, random), y: rand(-H, 0, random),
          vx: rand(-1.2, 1.2, random), vy: rand(1.5, 3.5, random),
          life: rand(200, 400, random),
          color: ['#ff5a5a', '#ffd23f', '#4ecb71', '#4ea8ff', '#c77dff'][i % 5],
          size: rand(5, 10, random), rot: rand(0, 6.28, random), vr: rand(-0.1, 0.1, random),
        });
      }
    }
  }

  reset();
  return { state: world, reset, start, update, forceCaught };
}
