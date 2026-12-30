// The rival skip. It does not cheat with perfect physics: it samples a
// spread of candidate shots (draw, guard, takeout, freeze), simulates each
// on a scratch copy of the end, scores the resulting position, and plays
// the best with a little human wobble added.

import { SHEET, THROW } from "./config.js";
import { makeStone, launchStone, stepStone, collideStones, applySheetRules, anyMoving, scoreEnd } from "./physics.js";

function cloneStones(stones) {
  return stones.filter((s) => !s.removed).map((s) => ({ ...s, moving: false, vx: 0, vy: 0 }));
}

// Play one simulated delivery to rest and return the resulting stones.
function simulateThrow(stones, angle, power, spin) {
  const sim = cloneStones(stones);
  const thrown = makeStone("ai", SHEET.hackX, SHEET.houseY);
  launchStone(thrown, angle, power, spin);
  sim.push(thrown);
  for (let tick = 0; tick < 120 * 12 && anyMoving(sim); tick++) {
    for (const s of sim) stepStone(s, false);
    for (let i = 0; i < sim.length; i++) {
      for (let j = i + 1; j < sim.length; j++) collideStones(sim[i], sim[j]);
    }
    for (const s of sim) applySheetRules(s);
  }
  return sim;
}

// How good is this position for the AI? Holding shot stone is king; extra
// counting stones, guards in front of its own stones and removing the
// player's stones all add up.
export function evaluatePosition(stones) {
  const result = scoreEnd(stones);
  let value = 0;
  if (result.winner === "ai") value += 100 + result.points * 45;
  if (result.winner === "player") value -= 100 + result.points * 45;

  for (const s of stones) {
    if (s.removed) continue;
    const dist = Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY);
    const inHouse = dist <= SHEET.rings[0];
    if (s.team === "ai") {
      if (inHouse) value += Math.max(0, 40 - dist * 0.22);
      // A guard: in front of the house, roughly on the centre line.
      if (s.x > SHEET.hogX && s.x < SHEET.houseX - SHEET.rings[0] &&
          Math.abs(s.y - SHEET.houseY) < 90) value += 14;
    } else if (inHouse) {
      value -= Math.max(0, 34 - dist * 0.2);
    }
  }
  return value;
}

function candidateShots(stones, context) {
  const shots = [];
  const baseAngle = (targetY) => Math.atan2(targetY - SHEET.houseY, SHEET.houseX - SHEET.hackX);

  // Draws to spots in the house, with both curls and a range of weights.
  for (const spin of [-1, 0, 1]) {
    for (const power of [288, 300, 310, 322, 338]) {
      for (const dy of [-70, -30, 0, 30, 70]) {
        shots.push({ kind: "draw", angle: baseAngle(SHEET.houseY + dy) - spin * 0.045, power, spin });
      }
    }
  }
  // Guards in front of the house — favoured when protecting a lead or when
  // the AI does not hold the hammer.
  const guardWeight = context.aiLeads || !context.aiHasHammer ? 1.6 : 0.7;
  for (const spin of [-1, 1]) {
    for (const power of [252, 264, 278]) {
      for (const dy of [-55, 0, 55]) {
        shots.push({ kind: "guard", angle: baseAngle(SHEET.houseY + dy) - spin * 0.04, power, spin, bonus: 10 * guardWeight });
      }
    }
  }
  // Takeouts and freezes on every player stone in or near the house.
  for (const target of stones) {
    if (target.removed || target.team !== "player") continue;
    const dist = Math.hypot(target.x - SHEET.houseX, target.y - SHEET.houseY);
    if (dist > SHEET.rings[0] + 60) continue;
    const aim = Math.atan2(target.y - SHEET.houseY, target.x - SHEET.hackX);
    for (const spin of [-1, 0, 1]) {
      shots.push({ kind: "takeout", angle: aim - spin * 0.03, power: 470, spin });
      shots.push({ kind: "takeout", angle: aim - spin * 0.03, power: 560, spin });
      shots.push({ kind: "freeze", angle: aim - spin * 0.04, power: 326, spin });
    }
  }
  return shots;
}

// Choose the AI's delivery. Returns { angle, power, spin, kind }.
export function chooseAiShot(stones, context = {}) {
  let best = null;
  let bestValue = -Infinity;
  for (const shot of candidateShots(stones, context)) {
    const after = simulateThrow(stones, shot.angle, shot.power, shot.spin);
    const value = evaluatePosition(after) + (shot.bonus || 0) + Math.random() * 4;
    if (value > bestValue) { bestValue = value; best = shot; }
  }
  // Human wobble: the rival is good, not a robot.
  const wobble = context.difficulty === "easy" ? 0.012 : 0.006;
  return {
    kind: best.kind,
    angle: best.angle + (Math.random() - 0.5) * 2 * wobble,
    power: Math.min(THROW.maxPower, Math.max(THROW.minPower,
      best.power * (1 + (Math.random() - 0.5) * 0.03))),
    spin: best.spin,
  };
}
