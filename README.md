# Curling Clash · 冰壶对决 (v2)

![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)
![rank](https://make.fun/badge/best-curling-game-20261228-2125/03liyuhe/curling-game/rank.svg)
![reward](https://make.fun/badge/best-curling-game-20261228-2125/03liyuhe/curling-game/reward.svg)

Entry for the make.fun bounty [Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125).

A single-file browser curling game. No libraries, no external assets — open `index.html` in any modern browser (phone or desktop) and play.

单文件浏览器冰壶游戏，无外部库、无外部资源，用浏览器打开 `index.html` 即可游玩，手机和电脑都适配。

## How to play 玩法

- **Aim & throw 瞄准投壶** — Drag back from the yellow stone (mouse or touch); the guide line fades out (direction, not the answer) and the side bar shows power zones (green = draw weight, red = takeout). Release to throw.
  按住黄色冰壶往后拖瞄准，引导线后段渐隐（给方向不给答案），侧边力度条分绿/黄/红三区，松手投出。
- **Spin 旋转** — ↺ / ↻ buttons or A/D keys. Clockwise spin curls right, counter-clockwise left, mostly late as the stone slows — like real curling.
  用 ↺ ↻ 或 A/D 键加旋转：顺时针向右弯、逆时针向左弯，且主要在后段弯曲，和真实冰壶一致。
- **Sweep 刷冰** — While *your* stone slides, wiggle side to side fast, hold Space, or hold the Sweep button. Sweeping carries the stone ~15% farther and ~25% straighter; a fast takeout stone can't be swept.
  你的壶滑行时快速左右晃动、按住空格或刷冰按钮。刷冰让壶多滑约 15%、少弯约 25%；高速击出壶刷不动。
- **Rules 规则** — Stones touching a side line or passing the back line are out. A thrown stone that stops short of the red hog line without touching another stone is removed. Only stones in the house score; closest team scores one per stone closer than the opponent's best. 🔨 marks the hammer (last-stone advantage): the scoring team hands it over, a blank end keeps it.
  触边或越过后线出界；投出的壶未过红色 hog 线且未碰到其他壶会被移除。只有圆心区内的壶计分。🔨 是锤子（最后一投优势），得分方交出、空局保留。
- **Match 对局** — You vs AI. Quick mode (default): 2 ends, 3 stones each. Full mode: 4 ends, 4 stones each. The AI simulates candidate draws, guards, takeouts and freezes before choosing. Difficulty: Easy / Medium / Hard.
  你对 AI。快速模式（默认）2 局每局各 3 壶，完整模式 4 局各 4 壶。AI 会先模拟停位/守卫/击出/贴壶等候选投法再选。难度三档。
- **Challenges 挑战** — 10 preset layouts, one throw each, 1–3 stars per clear, progress saved in your browser.
  10 个定点局面，每关一投，过关得 1–3 星，进度保存在浏览器里。

First throws teach themselves: drag, then spin, then sweep. Bilingual UI (EN/中文), synthesized WebAudio sound with a mute button (🔊/🔇 or M), high-DPI rendering.
前三投逐投教学：拖投→旋转→刷冰。界面中英双语，WebAudio 合成音效带静音键，高清渲染。

## Run 运行

Open `index.html` directly, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Tech 技术

- One HTML file, Canvas 2D with a cached static ice layer and devicePixelRatio scaling.
- Fixed-timestep physics (1/120 s) shared by gameplay and the aim guide, so the predicted path matches the real one at any refresh rate.
- Hand-written physics: friction, late-bend spin curl with saturation, sweep model with speed gate, impulse collisions, hog/back/side-line rules.
- AI candidate generation + physics simulation + position evaluation (draw/guard/takeout/freeze), difficulty via aim-error distribution.
- Pure logic exposed as `window.CurlingLogic` / Node `module.exports`; 37 Node assertions cover physics, scoring, AI, sweep magnitude and out-of-bounds rules.
