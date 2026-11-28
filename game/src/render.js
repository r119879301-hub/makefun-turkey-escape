// 渲染：全部 Canvas 手绘——农场场景、火鸡、农民、障碍物、HUD、标题与结束画面。
// 这里只画画，不改任何游戏状态；画面元素都从 world 里读。
import { W, H, GROUND_Y, WIN_DISTANCE, START_HEARTS, DASH_COOLDOWN, clamp } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(world) {
    // 天空
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#7ec3ee');
    sky.addColorStop(0.62, '#bfe3f5');
    sky.addColorStop(0.63, '#8fc96b');
    sky.addColorStop(1, '#6db35a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // 太阳
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(830, 78, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,.35)';
    ctx.beginPath(); ctx.arc(830, 78, 58, 0, Math.PI * 2); ctx.fill();
    // 云
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    for (const c of world.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 46 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 30 * c.s, c.y + 6, 34 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - 32 * c.s, c.y + 7, 30 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 远处谷仓与栅栏
    drawBarn(90, 300, 1);
    drawBarn(700, 318, 0.8);
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 400); ctx.lineTo(W, 400); ctx.moveTo(0, 420); ctx.lineTo(W, 420); ctx.stroke();
    ctx.fillStyle = '#8a5a2b';
    for (let x = 20; x < W; x += 90) ctx.fillRect(x, 392, 8, 36);
    // 南瓜地
    for (const p of world.pumpkins) drawPumpkin(p.x, 436, p.s);
    // 地面
    ctx.fillStyle = '#9c6b33';
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = '#7d5226';
    ctx.fillRect(0, GROUND_Y, W, 6);
    ctx.fillStyle = 'rgba(0,0,0,.08)';
    for (let x = (world.frame * 0.5) % 46; x < W; x += 46) ctx.fillRect(x, GROUND_Y + 26, 22, 4);
    // 落叶
    for (const l of world.leaves) {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(Math.sin(world.frame / 30 + l.sway) * 0.6);
      ctx.fillStyle = ['#e67e22', '#d35400', '#f1c40f'][Math.floor(l.sway) % 3];
      ctx.beginPath();
      ctx.ellipse(0, 0, l.s, l.s * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBarn(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#b03a2e';
    ctx.fillRect(0, 0, 130, 84);            // 墙
    ctx.fillStyle = '#7e2a20';
    ctx.beginPath();                         // 屋顶
    ctx.moveTo(-12, 4); ctx.lineTo(65, -42); ctx.lineTo(142, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    ctx.fillRect(48, 34, 34, 50);           // 门
    ctx.strokeStyle = '#7e2a20';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(48, 34); ctx.lineTo(82, 84); ctx.moveTo(82, 34); ctx.lineTo(48, 84); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillRect(16, 18, 20, 20);
    ctx.fillRect(94, 18, 20, 20);
    ctx.restore();
  }

  function drawPumpkin(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#e67e22';
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-8, 0, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, 0, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#27ae60';
    ctx.fillRect(-2, -16, 4, 8);
    ctx.fillStyle = '#2c1a08';
    ctx.fillRect(-6, -3, 3, 3);
    ctx.fillRect(4, -3, 3, 3);
    ctx.restore();
  }

  // 火鸡：棕色羽毛、红色肉垂、黄色喙、扇形尾羽；腿摆动、羽毛抖动。
  function drawTurkey(x, y, phase, crouch, hidden) {
    ctx.save();
    ctx.translate(x, y);
    const legSwing = Math.sin(phase) * 7;
    // 扇形尾羽
    ctx.fillStyle = '#8a5a2b';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.38);
      ctx.translate(0, -6);
      ctx.beginPath();
      ctx.ellipse(-16, -22, 7, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#a06a35' : '#8a5a2b';
      ctx.restore();
    }
    // 腿（奔跑摆动）
    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(6, -8); ctx.lineTo(6 + legSwing, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -8); ctx.lineTo(20 - legSwing, 0); ctx.stroke();
    // 身体
    ctx.fillStyle = '#a06a35';
    ctx.beginPath(); ctx.ellipse(14, -28, 26, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c98d4b';                                        // 肚皮
    ctx.beginPath(); ctx.ellipse(20, -22, 16, 15, 0, 0, Math.PI * 2); ctx.fill();
    // 翅膀（抖动）
    ctx.fillStyle = '#7d4e24';
    ctx.save();
    ctx.translate(8, -32);
    ctx.rotate(Math.sin(phase * 1.4) * 0.25 - 0.3);
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 脖子与头
    ctx.fillStyle = '#a06a35';
    ctx.fillRect(28, -52, 12, 26);
    ctx.fillStyle = '#d9a05b';
    ctx.beginPath(); ctx.arc(34, -56, 13, 0, Math.PI * 2); ctx.fill();
    // 红色肉垂
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath(); ctx.ellipse(36, -44, 4, 7, 0.3, 0, Math.PI * 2); ctx.fill();
    // 黄色喙
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath(); ctx.moveTo(44, -58); ctx.lineTo(58, -54); ctx.lineTo(44, -50); ctx.closePath(); ctx.fill();
    // 眼睛
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(36, -60, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(37.5, -60, 2.2, 0, Math.PI * 2); ctx.fill();
    // 蹲下时压低身体
    if (crouch) {
      ctx.fillStyle = 'rgba(0,0,0,.15)';
      ctx.beginPath(); ctx.ellipse(14, 2, 30, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    // 躲藏时画干草遮挡
    if (hidden) {
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.moveTo(-6 + i * 8, -6);
        ctx.lineTo(-2 + i * 8, -34 - (i % 3) * 6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 农民：草帽、格子衫、胡子，向前伸手抓。
  function drawFarmer(x, y, phase) {
    ctx.save();
    ctx.translate(x, y);
    const sw = Math.sin(phase) * 6;
    // 腿
    ctx.strokeStyle = '#2c3e50';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(22, -42); ctx.lineTo(22 + sw, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, -42); ctx.lineTo(40 - sw, 0); ctx.stroke();
    // 格子衫身体
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(12, -78, 40, 38);
    ctx.strokeStyle = '#f5e6c8';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(12, -68 + i * 12); ctx.lineTo(52, -68 + i * 12); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(26, -78); ctx.lineTo(26, -40); ctx.moveTo(40, -78); ctx.lineTo(40, -40); ctx.stroke();
    // 手臂（向前抓）
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(50, -70); ctx.lineTo(66, -58 + Math.sin(phase * 2) * 3); ctx.stroke();
    // 头与胡子
    ctx.fillStyle = '#f0c08c';
    ctx.beginPath(); ctx.arc(32, -86, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5230';
    ctx.beginPath(); ctx.ellipse(32, -76, 11, 6, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(36, -88, 2, 0, Math.PI * 2); ctx.fill();
    // 草帽
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath(); ctx.ellipse(32, -96, 24, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(32, -100, 13, 8, 0, Math.PI, 0); ctx.fill();
    ctx.restore();
  }

  function drawObstacle(o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.kind === 'fence') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(0, 8, 46, 6);
      ctx.fillRect(0, 28, 46, 6);
      ctx.fillRect(4, 0, 7, 52);
      ctx.fillRect(35, 0, 7, 52);
      ctx.fillStyle = '#a06a35';
      ctx.fillRect(4, 0, 7, 4);
      ctx.fillRect(35, 0, 7, 4);
    } else if (o.kind === 'hay') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath(); ctx.ellipse(31, 24, 31, 22, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#b57f1f';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath(); ctx.moveTo(8 + i * 9, 44); ctx.lineTo(12 + i * 9, 14); ctx.stroke();
      }
    } else if (o.kind === 'oven') {
      ctx.fillStyle = '#5d6d7e';
      ctx.fillRect(0, 0, 58, 66);
      ctx.fillStyle = '#2c3e50';
      ctx.fillRect(6, 8, 46, 26);            // 烤箱门
      ctx.fillStyle = '#ff8c1a';             // 火光
      ctx.beginPath(); ctx.ellipse(29, 21, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.ellipse(29, 21, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(20, 44, 18, 6);
    } else if (o.kind === 'knife') {
      ctx.fillStyle = '#95a5a6';
      ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(52, 6); ctx.lineTo(58, 14); ctx.lineTo(10, 34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6b3a1f';
      ctx.fillRect(52, 8, 18, 12);          // 刀柄
      ctx.fillStyle = '#e74c3c';
      ctx.beginPath(); ctx.moveTo(52, 2); ctx.lineTo(58, 8); ctx.lineTo(52, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7f8c8d';
      ctx.fillRect(0, 32, 70, 3);
    } else { // 泥坑
      ctx.fillStyle = '#6e4520';
      ctx.beginPath(); ctx.ellipse(42, 5, 42, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a5a2b';
      ctx.beginPath(); ctx.ellipse(42, 4, 32, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawItem(it) {
    const y = it.y + Math.sin(it.bob) * 4;
    ctx.save();
    ctx.translate(it.x, y);
    if (it.kind === 'corn') {
      ctx.fillStyle = '#27ae60';
      ctx.fillRect(-3, -16, 6, 8);          // 叶子
      ctx.fillStyle = '#f1c40f';
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d4a017';
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) ctx.fillRect(r * 5 - 1, c * 7 - 1, 2, 2);
      }
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 13, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d8c49a';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(4, 10); ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles(world) {
    for (const p of world.particles) {
      ctx.globalAlpha = clamp(p.life / 30, 0, 1);
      if (p.kind === 'star') {
        ctx.fillStyle = p.color;
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText('★', p.x, p.y);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // HUD：分数、距离、生命、冲刺冷却、进度条、农民威胁警告。
  function drawHUD(world, muted) {
    const p = world.player;
    ctx.save();
    ctx.fillStyle = 'rgba(30,20,10,.55)';
    ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = '#fff';
    ctx.font = "bold 20px 'Microsoft YaHei', sans-serif";
    ctx.textBaseline = 'middle';
    ctx.fillText('分数 ' + world.score, 16, 24);
    ctx.fillText('距离 ' + Math.floor(world.distance) + ' / ' + WIN_DISTANCE + ' 米', 190, 24);
    // 生命
    for (let i = 0; i < START_HEARTS; i++) {
      ctx.font = '22px sans-serif';
      ctx.fillStyle = i < world.hearts ? '#ff5a5a' : 'rgba(255,255,255,.25)';
      ctx.fillText('❤', 470 + i * 30, 24);
    }
    // 冲刺冷却
    const cdRatio = p.dashCd > 0 ? 1 - p.dashCd / DASH_COOLDOWN : 1;
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    ctx.fillRect(580, 16, 120, 12);
    ctx.fillStyle = cdRatio >= 1 ? '#4ecb71' : '#ffd23f';
    ctx.fillRect(580, 16, 120 * cdRatio, 12);
    ctx.fillStyle = '#fff';
    ctx.font = "14px 'Microsoft YaHei', sans-serif";
    ctx.fillText('冲刺 Shift' + (cdRatio >= 1 ? ' 就绪' : ''), 710, 24);
    // 静音提示
    ctx.fillStyle = muted ? '#ff8c1a' : 'rgba(255,255,255,.7)';
    ctx.fillText(muted ? '已静音 (M)' : 'M 静音', 850, 24);
    // 进度条
    ctx.fillStyle = 'rgba(255,255,255,.3)';
    ctx.fillRect(16, 54, 300, 8);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(16, 54, 300 * clamp(world.distance / WIN_DISTANCE, 0, 1), 8);
    ctx.fillStyle = '#fff';
    ctx.font = "13px 'Microsoft YaHei', sans-serif";
    ctx.fillText('逃往自由 ▶', 326, 59);
    // 农民威胁警告
    if (world.farmer.threat > 55) {
      ctx.fillStyle = world.farmer.threat > 80 ? '#ff3b30' : '#ff8c1a';
      ctx.font = "bold 18px 'Microsoft YaHei', sans-serif";
      ctx.fillText('⚠ 农民快追上来了！快跑 / 冲刺 / 捡玉米拉开距离', 330, 92);
    }
    // 躲藏提示
    if (p.hidden) {
      ctx.fillStyle = '#4ecb71';
      ctx.font = "bold 16px 'Microsoft YaHei', sans-serif";
      ctx.fillText('躲在干草堆里……农民看不见你', 330, 118);
    }
    ctx.restore();
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(20,12,6,.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = "bold 62px 'Microsoft YaHei', sans-serif";
    ctx.fillText('火鸡大逃亡', W / 2, 130);
    ctx.fillStyle = '#fff';
    ctx.font = "bold 26px 'Microsoft YaHei', sans-serif";
    ctx.fillText('TURKEY ESCAPE', W / 2, 172);
    // 示意火鸡
    drawTurkey(W / 2 - 30, 330, world.frame * 0.08, false, false);
    ctx.fillStyle = '#fff';
    ctx.font = "19px 'Microsoft YaHei', sans-serif";
    ctx.fillText('扮演火鸡，逃离感恩节晚餐！跑满 1500 米就自由啦', W / 2, 380);
    ctx.font = "16px 'Microsoft YaHei', sans-serif";
    ctx.fillText('←/→ 或 A/D 移动　　↑/W/空格/点击 跳跃　　↓/S 蹲下躲进干草堆', W / 2, 414);
    ctx.fillText('Shift 冲刺（0.5 秒无敌）　　M 静音　　玉米 +100 分　羽毛 +50 分', W / 2, 440);
    ctx.fillText('小心栅栏、烤箱、餐刀和泥坑——被撞到或被农民追上都会掉 1 颗心', W / 2, 466);
    // 开始按钮（脉动）
    const pulse = 1 + Math.sin(world.frame / 18) * 0.04;
    ctx.save();
    ctx.translate(W / 2, 505);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.roundRect(-110, -20, 220, 40, 20);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = "bold 20px 'Microsoft YaHei', sans-serif";
    ctx.textBaseline = 'middle';
    ctx.fillText('开始逃亡 ▶', 0, 1);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  function drawEnd(world, win) {
    ctx.fillStyle = win ? 'rgba(20,60,20,.55)' : 'rgba(40,10,10,.6)';
    ctx.fillRect(0, 0, W, H);
    if (win) {
      for (const c of world.confetti) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
        ctx.restore();
      }
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = win ? '#ffd23f' : '#ff6b5e';
    ctx.font = "bold 56px 'Microsoft YaHei', sans-serif";
    ctx.fillText(win ? '🎉 成功逃脱！' : '😢 被抓住了！', W / 2, 190);
    ctx.fillStyle = '#fff';
    ctx.font = "22px 'Microsoft YaHei', sans-serif";
    ctx.fillText(win ? '火鸡自由了！感恩节晚餐没有你～' : '农民把你带回了农场……再试一次吧！', W / 2, 240);
    ctx.font = "bold 26px 'Microsoft YaHei', sans-serif";
    ctx.fillText('分数 ' + world.score + '　　距离 ' + Math.floor(world.distance) + ' 米', W / 2, 300);
    if (win) ctx.fillText('用时 ' + Math.floor(world.frame / 60) + ' 秒', W / 2, 340);
    const pulse = 1 + Math.sin(world.frame / 18) * 0.04;
    ctx.save();
    ctx.translate(W / 2, 410);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.roundRect(-110, -20, 220, 40, 20);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = "bold 20px 'Microsoft YaHei', sans-serif";
    ctx.textBaseline = 'middle';
    ctx.fillText('再玩一次 ↻', 0, 1);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.font = "15px 'Microsoft YaHei', sans-serif";
    ctx.fillText('按 Enter 或点击重开', W / 2, 470);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  // 主入口：按画面画整帧。world 是 createWorld 的 state，screen 是四个画面之一。
  function draw(world, screen, opts) {
    const muted = !!(opts && opts.muted);
    ctx.save();
    if (world.shake > 0.5) {
      ctx.translate((Math.random() * 2 - 1) * world.shake * 0.5, (Math.random() * 2 - 1) * world.shake * 0.5);
    }
    drawBackground(world);
    if (screen === SCREEN_TITLE) {
      drawTitle(world);
      ctx.restore();
      return;
    }
    const p = world.player;
    const f = world.farmer;
    // 农民（左侧追赶，带阴影）
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath();
    ctx.ellipse(f.x + 32, GROUND_Y + 2, 34, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFarmer(f.x, GROUND_Y, f.phase);
    // 障碍与收集物
    for (const o of world.obstacles) drawObstacle(o);
    for (const it of world.items) drawItem(it);
    // 火鸡（受伤无敌时半透明闪烁，但始终可见；冲刺时拖影）
    if (p.dashTime > 0) {
      ctx.globalAlpha = 0.35;
      drawTurkey(p.x - 26, p.y + p.h, p.runPhase, p.crouch, false);
      ctx.globalAlpha = 1;
    }
    const blink = p.invincible > 0 && Math.floor(world.frame / 5) % 2 === 0;
    ctx.globalAlpha = blink ? 0.35 : 1;
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath();
    ctx.ellipse(p.x + 28, GROUND_Y + 2, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawTurkey(p.x, p.y + p.h, p.runPhase, p.crouch, p.hidden);
    ctx.globalAlpha = 1;
    drawParticles(world);
    drawHUD(world, muted);
    if (screen === SCREEN_OVER) drawEnd(world, false);
    if (screen === SCREEN_WIN) drawEnd(world, true);
    ctx.restore();
  }

  return { draw };
}
