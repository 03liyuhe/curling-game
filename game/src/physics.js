// Stone physics: fixed-timestep integration so the aim preview and the real
// throw follow the same path. Curl grows as the stone slows, the way a real
// curling stone bends late; sweeping cuts friction and straightens the line.

import { SHEET, STONE, SWEEP } from "./config.js";

export const STEP = 1 / 120; // fixed physics timestep, seconds

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,
    x, y,
    vx: 0, vy: 0,
    spin: 0,          // -1 curls left, +1 curls right, 0 straight
    angle: Math.random() * Math.PI * 2, // handle orientation, purely visual
    moving: false,
    removed: false,
    touched: false,   // has hit another stone (hog-line rule exemption)
    thrown: false,    // was delivered this end (preset stones are not)
    swept: 0,         // 0..1 how hard this stone is being swept right now
  };
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function launchStone(stone, angle, power, spin) {
  stone.vx = Math.cos(angle) * power;
  stone.vy = Math.sin(angle) * power;
  stone.spin = spin;
  stone.moving = true;
  stone.thrown = true;
  stone.touched = false;
}

// One fixed step for a single stone. `sweeping` is true while the player's
// brush is working this stone. Returns nothing; mutates the stone.
export function stepStone(stone, sweeping) {
  if (!stone.moving || stone.removed) return;
  const speed = stoneSpeed(stone);
  if (speed < STONE.restSpeed) {
    stone.vx = 0; stone.vy = 0; stone.moving = false;
    return;
  }
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;

  const canSweep = sweeping && speed < SWEEP.maxSpeed;
  stone.swept = canSweep ? Math.min(1, stone.swept + STEP * 6) : Math.max(0, stone.swept - STEP * 4);

  // Ice friction opposes travel; sweeping melts a film of water under the
  // stone, so it runs farther.
  const friction = STONE.friction * (1 - SWEEP.frictionCut * stone.swept);
  let ax = -ux * friction;
  let ay = -uy * friction;

  // Curl: lateral acceleration perpendicular to travel. It is weak while the
  // stone is fast and bites as it slows — the late bend real curlers play.
  const slowFactor = Math.max(0, 1 - speed / 420);
  const curl = STONE.curlRate * stone.spin * (0.25 + slowFactor) *
    (1 - SWEEP.curlCut * stone.swept);
  ax += -uy * curl;
  ay += ux * curl;

  stone.vx += ax * STEP;
  stone.vy += ay * STEP;
  stone.x += stone.vx * STEP;
  stone.y += stone.vy * STEP;
  stone.angle += stone.spin * STEP * 1.4;

  if (stoneSpeed(stone) < STONE.restSpeed) {
    stone.vx = 0; stone.vy = 0; stone.moving = false;
  }
}

// Elastic collision between two stones of equal mass: swap the velocity
// components along the line of centres, scaled by restitution.
export function collideStones(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = STONE.radius * 2;
  if (dist === 0 || dist >= minDist) return false;
  const nx = dx / dist;
  const ny = dy / dist;

  // Separate the overlap so stones never sit inside each other.
  const push = (minDist - dist) / 2;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;

  const relAlongNormal = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (relAlongNormal <= 0) return true; // already parting
  const impulse = relAlongNormal * STONE.restitution;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  a.moving = stoneSpeed(a) >= STONE.restSpeed;
  b.moving = stoneSpeed(b) >= STONE.restSpeed;
  a.touched = true;
  b.touched = true;
  // A struck stone keeps a whisper of the striker's spin.
  b.spin = a.spin * 0.35;
  return true;
}

// Out-of-bounds, real curling rules: touching a side line or crossing the
// back line removes the stone; a delivered stone that stops short of the
// hog line without touching anything is removed too.
export function applySheetRules(stone) {
  if (stone.removed) return;
  const r = STONE.radius;
  if (stone.y - r <= SHEET.top || stone.y + r >= SHEET.bottom) stone.removed = true;
  if (stone.x - r >= SHEET.right) stone.removed = true;
  if (!stone.moving && stone.thrown && !stone.touched && stone.x + r < SHEET.hogX) {
    stone.removed = true;
  }
}

export function anyMoving(stones) {
  return stones.some((s) => s.moving && !s.removed);
}

// Simulate a throw on a scratch copy to draw the aim preview. The preview
// fades out partway: it shows direction and curl, not the exact answer.
export function previewPath(angle, power, spin, maxPoints = 90) {
  const ghost = makeStone("player", SHEET.hackX, SHEET.houseY);
  launchStone(ghost, angle, power, spin);
  const points = [];
  for (let i = 0; i < 120 * 8 && ghost.moving; i++) {
    stepStone(ghost, false);
    if (i % 6 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (points.length >= maxPoints) break;
  }
  return points;
}

// Where would this throw stop if nothing were in the way? The AI uses this
// to pick weight; the scoreboard uses it for heavy/light feedback.
export function stoppingPoint(angle, power, spin, swept = false) {
  const ghost = makeStone("player", SHEET.hackX, SHEET.houseY);
  launchStone(ghost, angle, power, spin);
  for (let i = 0; i < 120 * 10 && ghost.moving; i++) stepStone(ghost, swept);
  return { x: ghost.x, y: ghost.y };
}

// Scoring: only stones in the house count; the team holding the closest
// stone scores one per stone closer than the opponent's best.
export function scoreEnd(stones) {
  const inHouse = stones
    .filter((s) => !s.removed)
    .map((s) => ({ stone: s, dist: Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY) }))
    .filter((e) => e.dist <= SHEET.rings[0] + STONE.radius)
    .sort((a, b) => a.dist - b.dist);
  if (inHouse.length === 0) return { winner: null, points: 0, counting: [] };
  const winner = inHouse[0].stone.team;
  const counting = [];
  for (const entry of inHouse) {
    if (entry.stone.team !== winner) break;
    counting.push(entry.stone);
  }
  return { winner, points: counting.length, counting };
}

export function shotStone(stones) {
  let best = null;
  let bestDist = Infinity;
  for (const s of stones) {
    if (s.removed) continue;
    const d = Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY);
    if (d < bestDist) { bestDist = d; best = s; }
  }
  return best ? { stone: best, dist: bestDist } : null;
}
