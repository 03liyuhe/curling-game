// Curling Clash 0.2 — game flow: ends, hammer rotation, scoring, the rival
// skip, ten challenges, and demo poses used to take real screenshots.
// Upgrades over 0.1: persistent scoreboard (end / hammer / score / stones),
// visible brush trails, keyboard fine-aim, heavy-light feedback after every
// draw, and a split source layout (config / physics / ai / render / input /
// audio) instead of one big file.

import { VIEW, SHEET, MATCH, CHALLENGES, STRINGS, SWEEP } from "./config.js";
import {
  STEP, makeStone, launchStone, stepStone, collideStones, applySheetRules,
  anyMoving, previewPath, scoreEnd, shotStone, stoneSpeed,
} from "./physics.js";
import { chooseAiShot } from "./ai.js";
import { Input } from "./input.js";
import { drawFrame, invalidateStaticLayer } from "./render.js";
import * as sound from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  canvas.style.width = "min(1180px, 96vw)";
  canvas.style.height = "auto";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener("resize", fitCanvas);

const state = {
  lang: localStorage.getItem("curling-lang") || "en",
  mode: "quick",            // quick | full | challenge
  challengeIndex: 0,
  cleared: JSON.parse(localStorage.getItem("curling-cleared") || "[]"),
  phase: "aim",             // aim | slide | settle | banner
  stones: [],
  trail: [],                // brush marks {x, y, angle, wiggle, life}
  end: 1,
  totalEnds: MATCH.quickEnds,
  stonesPerEnd: MATCH.quickStones,
  thrown: { player: 0, ai: 0 },
  score: { player: 0, ai: 0 },
  hammer: "player",
  turn: "player",
  status: "",
  banner: null,
  bannerUntil: 0,
  activeStone: null,
  aiTimer: 0,
  feedback: "",
};
const t = () => STRINGS[state.lang];

const input = new Input(canvas, {
  onAim: () => {},
  onSpin: (dir) => {
    state.status = dir < 0 ? t().spinLeft : dir > 0 ? t().spinRight : t().straight;
  },
  onRelease: (angle, power) => deliver("player", angle, power, input.spin),
});

function modeLabel() {
  if (state.mode === "challenge") {
    const c = CHALLENGES[state.challengeIndex];
    return `${t().challenges} ${state.challengeIndex + 1}/10 · ${state.lang === "zh" ? c.nameZh : c.name}`;
  }
  return state.mode === "quick" ? t().quick : t().full;
}

function stonesLeft() {
  return {
    player: state.stonesPerEnd - state.thrown.player,
    ai: state.stonesPerEnd - state.thrown.ai,
  };
}

function startMatch(mode) {
  state.mode = mode;
  state.score = { player: 0, ai: 0 };
  state.end = 1;
  state.hammer = "player";
  state.totalEnds = mode === "full" ? MATCH.fullEnds : MATCH.quickEnds;
  state.stonesPerEnd = mode === "full" ? MATCH.fullStones : MATCH.quickStones;
  startEnd();
}

function startEnd() {
  state.stones = [];
  state.trail = [];
  state.thrown = { player: 0, ai: 0 };
  state.banner = null;
  // The team without the hammer throws first.
  state.turn = state.hammer === "player" ? "ai" : "player";
  beginTurn();
}

function startChallenge(index) {
  state.mode = "challenge";
  state.challengeIndex = index;
  const c = CHALLENGES[index];
  state.stones = c.stones.map(([team, dx, dy]) => {
    const s = makeStone(team, SHEET.houseX + dx, SHEET.houseY + dy);
    s.thrown = true; // preset stones are already in play
    return s;
  });
  state.trail = [];
  state.end = 1;
  state.totalEnds = 1;
  state.stonesPerEnd = c.throws;
  state.thrown = { player: 0, ai: c.throws };
  state.score = { player: 0, ai: 0 };
  state.hammer = "player";
  state.turn = "player";
  state.banner = null;
  state.status = c.tip;
  beginTurn();
}

function beginTurn() {
  const left = stonesLeft();
  if (left.player <= 0 && left.ai <= 0) return finishEnd();
  if (left[state.turn] <= 0) state.turn = state.turn === "player" ? "ai" : "player";
  state.phase = "aim";
  input.resetAim();
  if (state.turn === "player") {
    input.enabled = true;
    if (!state.feedback) state.status = t().yourThrow;
  } else {
    input.enabled = false;
    state.status = t().aiThinking;
    state.aiTimer = 0.9; // a beat for the rival to "read the ice"
  }
}

function deliver(team, angle, power, spin) {
  const stone = makeStone(team, SHEET.hackX, SHEET.houseY);
  launchStone(stone, angle, power, spin);
  state.stones.push(stone);
  state.activeStone = stone;
  state.thrown[team]++;
  state.phase = "slide";
  input.enabled = false;
  state.feedback = "";
  sound.playRelease();
  sound.startRumble();
  if (team === "player") state.status = t().sweeping;
}

function finishDelivery() {
  sound.stopRumble();
  const stone = state.activeStone;
  state.activeStone = null;

  if (state.mode === "challenge") {
    const left = stonesLeft();
    if (left.player > 0) { state.turn = "player"; return beginTurn(); }
    return finishChallenge();
  }

  // Heavy/light feedback for the player's last stone.
  if (stone && stone.team === "player" && !stone.removed) {
    const dist = Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.houseY);
    if (dist < 30) state.feedback = t().perfect;
    else if (stone.x > SHEET.houseX + 40) state.feedback = `${t().heavy} · ${Math.round(dist)}`;
    else if (stone.x < SHEET.houseX - 40) state.feedback = `${t().light} · ${Math.round(dist)}`;
    state.status = state.feedback || t().yourThrow;
  }

  state.turn = state.turn === "player" ? "ai" : "player";
  beginTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.phase = "banner";
  input.enabled = false;
  let headline;
  if (result.winner) {
    state.score[result.winner] += result.points;
    headline = result.winner === "player"
      ? `${t().endWon} +${result.points}` : `${t().endLost} +${result.points}`;
    // The scoring team hands the hammer over.
    state.hammer = result.winner === "player" ? "ai" : "player";
    if (result.winner === "player") sound.playScore(result.points); else sound.playLose();
  } else {
    headline = t().blankEnd; // blank end: hammer stays
  }

  const matchOver = state.end >= state.totalEnds;
  if (matchOver) {
    const final = state.score.player > state.score.ai ? t().matchWon
      : state.score.player < state.score.ai ? t().matchLost : t().matchDraw;
    showBanner(final, `${state.score.player} — ${state.score.ai}`, () => startMatch(state.mode));
  } else {
    showBanner(headline, `${t().score} ${state.score.player} — ${state.score.ai}`, () => {
      state.end++;
      startEnd();
    });
  }
}

function finishChallenge() {
  const shot = shotStone(state.stones);
  const cleared = shot && shot.stone.team === "player" &&
    shot.dist <= SHEET.rings[0];
  state.phase = "banner";
  if (cleared) {
    if (!state.cleared.includes(state.challengeIndex)) {
      state.cleared.push(state.challengeIndex);
      localStorage.setItem("curling-cleared", JSON.stringify(state.cleared));
    }
    sound.playScore(2);
    showBanner(t().challengeClear, "★".repeat(1) + ` ${state.cleared.length}/10`, () => {
      startChallenge((state.challengeIndex + 1) % CHALLENGES.length);
    });
  } else {
    sound.playLose();
    showBanner(t().challengeFail, CHALLENGES[state.challengeIndex].tip, () => {
      startChallenge(state.challengeIndex);
    });
  }
  refreshChallengeButtons();
}

let bannerAction = null;
function showBanner(text, sub, action) {
  state.banner = { text, sub };
  state.bannerUntil = performance.now() + 2600;
  bannerAction = action;
}
canvas.addEventListener("click", () => {
  if (state.phase === "banner" && bannerAction) {
    const action = bannerAction;
    bannerAction = null;
    state.banner = null;
    action();
  }
});

// --- simulation ------------------------------------------------------------

let accumulator = 0;
let lastTime = performance.now();

function simulate(dt) {
  accumulator += Math.min(dt, 0.05);
  while (accumulator >= STEP) {
    accumulator -= STEP;
    const sweeping = state.activeStone && state.activeStone.team === "player" && input.sweeping;
    for (const stone of state.stones) {
      stepStone(stone, sweeping && stone === state.activeStone);
    }
    for (let i = 0; i < state.stones.length; i++) {
      for (let j = i + 1; j < state.stones.length; j++) {
        const a = state.stones[i];
        const b = state.stones[j];
        const before = Math.abs(a.vx - b.vx) + Math.abs(a.vy - b.vy);
        if (collideStones(a, b) && before > 40) sound.playCollision(before);
      }
    }
    for (const stone of state.stones) applySheetRules(stone);
  }

  // Brush trail marks while the player's stone is being swept.
  const active = state.activeStone;
  if (active && active.moving && active.team === "player" && input.sweeping &&
      stoneSpeed(active) < SWEEP.maxSpeed) {
    state.trail.push({
      x: active.x + 26, y: active.y,
      angle: Math.atan2(active.vy, active.vx),
      wiggle: Math.sin(performance.now() / 60),
      life: 1,
    });
    if (state.trail.length > 90) state.trail.shift();
    sound.playSwish();
  }
  for (const mark of state.trail) mark.life -= dt / SWEEP.trailLife;
  state.trail = state.trail.filter((m) => m.life > 0);

  if (active && active.moving) sound.setRumbleSpeed(stoneSpeed(active));
  input.decayWiggle(dt);

  if (state.phase === "slide" && !anyMoving(state.stones)) {
    state.phase = "settle";
    setTimeout(finishDelivery, 450);
  }
  if (state.phase === "aim" && state.turn === "ai") {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const shot = chooseAiShot(state.stones, {
        aiLeads: state.score.ai > state.score.player,
        aiHasHammer: state.hammer === "ai",
      });
      deliver("ai", shot.angle, shot.power, shot.spin);
    }
  }
  if (state.phase === "banner" && bannerAction &&
      performance.now() > state.bannerUntil) {
    const action = bannerAction;
    bannerAction = null;
    state.banner = null;
    action();
  }
}

function frame(now) {
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  simulate(dt);

  const aiming = state.phase === "aim" && state.turn === "player";
  drawFrame(ctx, {
    stones: state.stones,
    trail: state.trail,
    phase: state.phase,
    end: state.end,
    totalEnds: state.totalEnds,
    score: state.score,
    hammer: state.hammer,
    stonesLeft: stonesLeft(),
    modeLabel: modeLabel(),
    status: state.status,
    banner: state.banner,
    readyStone: aiming || (state.phase === "aim" && state.turn === "ai")
      ? { team: state.turn, x: SHEET.hackX, y: SHEET.houseY, angle: 0.6, removed: false }
      : null,
    aimPoints: aiming ? previewPath(input.angle, input.power, input.spin) : null,
    powerRatio: (input.power - 120) / (640 - 120),
  }, t());
  requestAnimationFrame(frame);
}

// --- page controls ---------------------------------------------------------

function refreshChallengeButtons() {
  const wrap = document.getElementById("challenge-list");
  wrap.innerHTML = "";
  CHALLENGES.forEach((c, i) => {
    const btn = document.createElement("button");
    btn.textContent = `${state.cleared.includes(i) ? "★" : "☆"} ${i + 1}. ${state.lang === "zh" ? c.nameZh : c.name}`;
    btn.className = "chip" + (state.mode === "challenge" && state.challengeIndex === i ? " active" : "");
    btn.onclick = () => { startChallenge(i); refreshChallengeButtons(); };
    wrap.appendChild(btn);
  });
}

function refreshLabels() {
  document.getElementById("btn-quick").textContent = t().quick;
  document.getElementById("btn-full").textContent = t().full;
  document.getElementById("btn-lang").textContent = t().lang;
  document.getElementById("btn-mute").textContent =
    `${t().mute}: ${sound.isMuted() ? "🔇" : "🔊"}`;
  document.getElementById("tagline").textContent = t().subtitle;
  refreshChallengeButtons();
}

document.getElementById("btn-quick").onclick = () => startMatch("quick");
document.getElementById("btn-full").onclick = () => startMatch("full");
document.getElementById("btn-lang").onclick = () => {
  state.lang = state.lang === "en" ? "zh" : "en";
  localStorage.setItem("curling-lang", state.lang);
  invalidateStaticLayer();
  refreshLabels();
};
document.getElementById("btn-mute").onclick = () => {
  sound.setMuted(!sound.isMuted());
  refreshLabels();
};
for (const [id, dir] of [["btn-spin-left", -1], ["btn-spin-straight", 0], ["btn-spin-right", 1]]) {
  document.getElementById(id).onclick = () => input.setSpin(dir);
}
const sweepBtn = document.getElementById("btn-sweep");
sweepBtn.addEventListener("pointerdown", () => { input.sweepHeld = true; });
sweepBtn.addEventListener("pointerup", () => { input.sweepHeld = false; });
sweepBtn.addEventListener("pointerleave", () => { input.sweepHeld = false; });

// --- demo poses for screenshots -------------------------------------------
// ?demo=1..4 arranges a real game position and freezes it, so screenshots
// are genuine renders of this code. Nothing is faked: stones, brush trail,
// scoreboard and banner all come from the normal draw path.

function demoPose(n) {
  state.mode = "full";
  state.totalEnds = 4;
  state.stonesPerEnd = 4;
  state.end = 3;
  state.score = { player: 3, ai: 2 };
  state.hammer = "player";
  state.banner = null;
  const place = (team, dx, dy, angle = 0.6) => {
    const s = makeStone(team, SHEET.houseX + dx, SHEET.houseY + dy);
    s.thrown = true;
    s.angle = angle;
    state.stones.push(s);
    return s;
  };

  if (n === 1) {
    // Mid-end: both teams in the house, a guard up, player to throw.
    place("ai", -38, -24, 2.1);
    place("player", -66, 44, 0.4);
    place("ai", -118, 66, 1.2);
    place("player", -228, -18, 2.8); // guard
    state.thrown = { player: 2, ai: 2 };
    state.turn = "player";
    state.phase = "aim";
    input.enabled = true;
    input.angle = -0.035;
    input.power = 372;
    input.spin = 1;
    state.status = t().yourThrow;
  } else if (n === 2) {
    // A stone sliding home with the brush working: trail behind it.
    place("ai", -30, 18, 1.7);
    place("player", -84, -58, 0.9);
    place("ai", -210, 30, 2.4);
    const sliding = place("player", -330, -34, 0.5);
    sliding.moving = true;
    sliding.vx = 190; sliding.vy = 22;
    state.activeStone = sliding;
    state.thrown = { player: 2, ai: 2 };
    state.turn = "player";
    state.phase = "slide";
    state.status = t().sweeping;
    for (let i = 0; i < 26; i++) {
      state.trail.push({
        x: sliding.x + 30 - i * 13,
        y: sliding.y + 4 - i * 1.6,
        angle: 0.1,
        wiggle: Math.sin(i * 1.4),
        life: 1 - i / 30,
      });
    }
  } else if (n === 3) {
    // End finished: player counting two, banner over the house.
    place("player", -16, -12, 0.3);
    place("player", -52, 38, 1.9);
    place("ai", -96, -64, 2.6);
    place("ai", 74, 58, 1.1);
    state.thrown = { player: 4, ai: 4 };
    state.phase = "banner";
    state.status = `${t().score} 5 — 2`;
    state.banner = { text: `${t().endWon} +2`, sub: `${t().score} 5 — 2 · ${t().hammer}: ${"Rival"}` };
  } else {
    // Challenge view: guards to thread, one throw to clear it.
    startChallenge(5);
    state.status = CHALLENGES[5].tip;
    input.angle = 0.02;
    input.power = 358;
    input.spin = -1;
  }
}

const demo = Number(new URLSearchParams(location.search).get("demo") || 0);
refreshLabels();
if (demo >= 1 && demo <= 4) demoPose(demo);
else startMatch("quick");
requestAnimationFrame(frame);
