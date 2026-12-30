// Curling Clash 0.2 — sheet geometry, physics constants and challenge layouts.
// The sheet is drawn landscape: hack on the left, house on the right, so a
// desktop screenshot shows the whole end at a glance.

export const VIEW = { width: 1180, height: 720 };

export const SHEET = {
  left: 70,            // back line behind the hack
  right: 1110,         // back line behind the house
  top: 92,             // side line
  bottom: 628,         // side line
  hackX: 150,          // where every stone is released
  hogX: 430,           // hog line: a stone stopping short of it is removed
  houseX: 920,         // centre of the house (the button / tee)
  houseY: 360,
  rings: [150, 108, 66, 26], // outer ring radii, 12ft / 8ft / 4ft / button
};

export const STONE = {
  radius: 17,
  friction: 62,        // px/s^2 of ice friction at full slide
  curlRate: 13,        // lateral px/s^2 at full spin once the stone is slow
  restSpeed: 6,        // below this a stone is considered stopped
  restitution: 0.92,   // stone-on-stone bounce
};

export const THROW = {
  minPower: 120,       // release speed range in px/s
  maxPower: 640,
  drawSpeed: 310,      // speed that stops on the button with no sweeping
  maxDrag: 260,        // drag length that means full power
  maxAngle: 0.42,      // radians of aim either side of straight
};

export const SWEEP = {
  frictionCut: 0.16,   // sweeping removes this share of friction (~15% farther)
  curlCut: 0.45,       // ... and this share of curl, so the line straightens
  maxSpeed: 390,       // a stone faster than this cannot be swept
  trailLife: 1.6,      // seconds a brush mark stays visible on the ice
};

export const MATCH = {
  quickEnds: 2,
  quickStones: 3,      // stones per team per end in quick mode
  fullEnds: 4,
  fullStones: 4,
};

export const TEAMS = {
  player: { name: "You", nameZh: "你", color: "#f5b921", dark: "#9a6d05", light: "#ffe08a" },
  ai: { name: "Rival", nameZh: "对手", color: "#d23b3b", dark: "#7c1d1d", light: "#ff9a9a" },
};

// Ten challenge layouts. Each lists preset stones as [team, dx, dy] offsets
// from the button; the player throws the stones that remain and must finish
// holding the shot stone (closest to the button) to clear the challenge.
export const CHALLENGES = [
  { name: "First Draw", nameZh: "初次进营", stones: [], throws: 1, tip: "Stop one stone in the house." },
  { name: "Beat the Red", nameZh: "压过红壶", stones: [["ai", -46, 30]], throws: 1, tip: "Finish closer than the red stone." },
  { name: "Around the Guard", nameZh: "绕过守卫", stones: [["ai", -215, -6]], throws: 1, tip: "Curl around the guard with spin." },
  { name: "The Takeout", nameZh: "击出", stones: [["ai", 8, -10]], throws: 1, tip: "Knock the red stone out of the house." },
  { name: "Freeze to It", nameZh: "贴壶", stones: [["ai", -30, 44]], throws: 1, tip: "Stop touching the red stone, closer in." },
  { name: "Two Guards", nameZh: "双守卫", stones: [["ai", -225, -58], ["ai", -225, 58]], throws: 2, tip: "Thread the gap between the guards." },
  { name: "Buried Shot", nameZh: "深埋", stones: [["ai", -12, 0], ["player", -95, -70]], throws: 1, tip: "The shot stone is buried. Dig it out." },
  { name: "Split the House", nameZh: "分营", stones: [["ai", -60, -62], ["ai", -60, 62]], throws: 2, tip: "Take the middle and hold it." },
  { name: "Last Stone Drama", nameZh: "最后一壶", stones: [["ai", -38, -22], ["player", -70, 48], ["ai", 52, 40]], throws: 1, tip: "One stone to steal the end." },
  { name: "The Button", nameZh: "圆心", stones: [["ai", -120, 0]], throws: 1, tip: "Stop within a stone of the button." },
];

export const STRINGS = {
  en: {
    title: "Curling Clash",
    subtitle: "Drag to throw · spin to curl · sweep to stretch",
    end: "End", hammer: "Hammer", score: "Score", stonesLeft: "Stones",
    yourThrow: "Your throw — drag back from the yellow stone",
    aiThinking: "Rival is lining up…",
    sweeping: "Sweep! Wiggle the mouse or hold SPACE",
    spinLeft: "Curl left", spinRight: "Curl right", straight: "Straight",
    quick: "Quick match", full: "Full match", challenges: "Challenges",
    newMatch: "New match", mute: "Sound", lang: "中文",
    endWon: "You take the end", endLost: "Rival takes the end", blankEnd: "Blank end — hammer stays",
    matchWon: "You win the match!", matchLost: "Rival wins the match", matchDraw: "A drawn match",
    challengeClear: "Challenge cleared!", challengeFail: "Not this time — try again",
    heavy: "Heavy", light: "Light", perfect: "On the button!",
    keys: "Mouse: drag & release · A/D: spin · SPACE: sweep · ←/→: fine aim · ↑/↓: power",
  },
  zh: {
    title: "冰壶对决",
    subtitle: "拖拽投壶 · 旋转走弧线 · 刷冰延程",
    end: "局", hammer: "后手", score: "比分", stonesLeft: "余壶",
    yourThrow: "轮到你了——按住黄色冰壶往后拖",
    aiThinking: "对手正在瞄准…",
    sweeping: "刷冰！快速左右晃鼠标或按住空格",
    spinLeft: "向左弯", spinRight: "向右弯", straight: "直行",
    quick: "快速赛", full: "完整赛", challenges: "挑战关卡",
    newMatch: "新比赛", mute: "声音", lang: "EN",
    endWon: "你拿下这一局", endLost: "对手拿下这一局", blankEnd: "空局——后手不变",
    matchWon: "你赢了整场比赛！", matchLost: "对手赢了整场比赛", matchDraw: "平局",
    challengeClear: "挑战成功！", challengeFail: "差一点——再试一次",
    heavy: "重了", light: "轻了", perfect: "正中圆心！",
    keys: "鼠标拖拽松手投壶 · A/D 旋转 · 空格刷冰 · ←/→ 微调方向 · ↑/↓ 力度",
  },
};
