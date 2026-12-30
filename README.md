# Curling Clash · 冰壶对决 (0.2)

![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)
![rank](https://make.fun/badge/best-curling-game-20261228-2125/03liyuhe/curling-game/rank.svg)
![reward](https://make.fun/badge/best-curling-game-20261228-2125/03liyuhe/curling-game/reward.svg)

Entry for the make.fun bounty [Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125).

A complete browser curling game: you against a rival skip who reads the
end, guards a lead, and takes out your shot stone. Static files only, no
libraries, no network — serve `game/` and play in desktop Chrome.

完整的浏览器冰壶游戏：你对阵一位会读局面的对手——守卫、击出、贴壶样样来。
纯静态文件、无外部库、无网络请求，起个静态服务器打开 `game/` 即可游玩。

## How to play 玩法

- **Aim & throw 瞄准投壶** — Drag back from the yellow stone; the dotted
  preview fades out (direction, not the answer) and the side bar shows
  power zones: green draw weight, amber firm, red takeout. Release to throw.
  按住黄色冰壶往后拖，虚线预览后段渐隐（给方向不给答案），侧边力度条
  分绿（停位）/黄（坚决）/红（击出）三区，松手投出。
- **Spin 旋转** — A/D keys or the spin buttons. The stone bends late as it
  slows, like real curling; S throws straight. Arrow keys fine-tune aim
  and weight, Enter delivers.
  A/D 键或旋转按钮加旋，壶在后段才明显弯曲，和真实冰壶一致；S 直行。
  方向键微调瞄准与力度，回车投壶。
- **Sweep 刷冰** — While your stone slides, wiggle the mouse side to side,
  hold SPACE, or hold the Sweep button. Sweeping stretches the stone
  farther and straighter, and leaves a visible brush trail on the ice.
  A fast takeout stone cannot be swept.
  你的壶滑行时左右晃鼠标、按住空格或刷冰按钮。刷冰让壶滑得更远更直，
  并在冰面上留下可见的刷痕；高速击出壶刷不动。
- **Rules 规则** — Touching a side line or crossing the back line removes
  a stone; a delivery stopping short of the red hog line untouched is
  removed. Only stones in the house score, one per stone closer than the
  opponent's best. The hammer throws last: the scoring team hands it
  over, a blank end keeps it.
  触边或越后线出界；未过 hog 线且未碰壶的投壶被移除。只有营内壶计分。
  后手（锤子）最后投，得分方交出、空局保留。
- **Match 对局** — Quick: 2 ends, 3 stones each. Full: 4 ends, 4 stones
  each. The scoreboard always shows end, hammer, score and stones left.
  快速赛 2 局各 3 壶，完整赛 4 局各 4 壶。记分牌常驻显示局数、
  后手、比分与余壶。
- **Challenges 挑战** — 10 preset layouts: guards to thread, buried shot
  stones to dig out, one-stone steals. Clears are starred and saved.
  10 个定点局面：穿守卫、挖深埋、最后一壶偷分，过关星标保存。

Bilingual UI (EN/中文), procedural WebAudio sound (rumble, granite crack,
brush swish) with a mute button, high-DPI rendering.
界面中英双语，WebAudio 合成音效（滑行声、撞击声、刷冰声）带静音键，高清渲染。

## Run 运行

```sh
python3 -m http.server 8000 --directory game
# then visit http://localhost:8000
```

Hand-in program (writes game/, screenshots/ and dossier.json to the output):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout 源码结构

- `game/index.html` + `game/style.css` — page and chrome
- `game/src/config.js` — sheet geometry, physics constants, challenges, strings
- `game/src/physics.js` — fixed-timestep stone physics, collisions, rules, scoring
- `game/src/ai.js` — rival skip: candidate shots simulated and evaluated
- `game/src/render.js` — ice, house, stones, brush trail, scoreboard
- `game/src/input.js` — mouse drag aim, sweep wiggle, keyboard controls
- `game/src/audio.js` — procedural WebAudio sound, no audio files
- `game/src/main.js` — match flow, ends, hammer rotation, challenges
- `main.ts` + `vendor/makefun-game.ts` — hand-in program and dossier library
- `screenshots/` — real renders of the game (demo poses `?demo=1..4`)
