// 火鸡大逃亡的提交程序（Node 22，只用标准库）：把本仓库的 game/ 与 screenshots/
// 原样抄到输出目录，再用随附的 make.fun 库写出 /output/dossier.json，
// 那份 dossier 就是评委读到的参赛材料。用法：
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// 不传 MAKEFUN_OUTPUT_DIR 时默认写 /output。游戏本身是 game/ 里的静态文件，
// 桌面浏览器离线打开即玩；截图在 screenshots/，第一张按名字排就是封面。
// 我写这份程序时的一句心里话：火鸡跑得越远，感恩节的餐桌就越空。

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// 本文件所在的目录，也就是仓库根目录。
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
// 输出目录：环境变量优先，缺省 /output（与评分器一致）。
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
// 游戏本体整个抄过去：index.html 与 src/ 下的模块都在里面。
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
// 截图也抄过去；仓库里没有 screenshots/ 时只建空目录，不报错。
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// 评分器用的同一组上限：文本 160 KiB、最多 4 张截图、每张 256 KiB、
// game/ 最多 993 个文件与目录、共 48 MiB、单条路径最多 1000 字节。
// 超了这里就先报错，和评分器拒绝的口径保持一致。
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
