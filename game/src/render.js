// All drawing: the ice sheet from above, the house, stones with handles,
// brush trails left by sweeping, the aim preview, and a scoreboard that
// always shows the end, the hammer and the score.

import { VIEW, SHEET, STONE, TEAMS, THROW } from "./config.js";
import { scoreEnd, shotStone } from "./physics.js";

const ICE_TOP = "#eef6fb";
const ICE_BOTTOM = "#d7e9f4";

let staticLayer = null; // cached sheet painting, rebuilt on language change

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paintSheet(ctx) {
  const grad = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  grad.addColorStop(0, ICE_TOP);
  grad.addColorStop(1, ICE_BOTTOM);
  ctx.fillStyle = grad;
  ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);

  // Pebble texture: deterministic speckle so the ice has grain.
  let seed = 1234567;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 900; i++) {
    const x = SHEET.left + rand() * (SHEET.right - SHEET.left);
    const y = SHEET.top + rand() * (SHEET.bottom - SHEET.top);
    ctx.fillRect(x, y, 2, 2);
  }
  // Faint skate arcs for character.
  ctx.strokeStyle = "rgba(160,195,220,0.35)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(200 + i * 130, SHEET.houseY + (i % 2 ? 150 : -150), 190, 0.2, 1.4);
    ctx.stroke();
  }

  // The house: blue, white, red rings around the button.
  const ringColors = ["#2f6fb4", "#ffffff", "#c93a3a", "#ffffff"];
  for (let i = 0; i < SHEET.rings.length; i++) {
    ctx.beginPath();
    ctx.arc(SHEET.houseX, SHEET.houseY, SHEET.rings[i], 0, Math.PI * 2);
    ctx.fillStyle = ringColors[i];
    ctx.fill();
    ctx.strokeStyle = "rgba(30,60,90,0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(SHEET.houseX, SHEET.houseY, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#17324d";
  ctx.fill();

  // Lines: centre line, tee line, hog line, back lines, side lines.
  ctx.strokeStyle = "rgba(23,50,77,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.left, SHEET.houseY); ctx.lineTo(SHEET.right, SHEET.houseY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHEET.houseX, SHEET.top); ctx.lineTo(SHEET.houseX, SHEET.bottom); ctx.stroke();
  ctx.strokeStyle = "#c93a3a";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(SHEET.hogX, SHEET.top); ctx.lineTo(SHEET.hogX, SHEET.bottom); ctx.stroke();
  ctx.strokeStyle = "rgba(23,50,77,0.8)";
  ctx.lineWidth = 3;
  ctx.strokeRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);

  // The hack: two footholds the thrower pushes from.
  ctx.fillStyle = "#17324d";
  roundRect(ctx, SHEET.hackX - 26, SHEET.houseY - 34, 12, 26, 4); ctx.fill();
  roundRect(ctx, SHEET.hackX - 26, SHEET.houseY + 8, 12, 26, 4); ctx.fill();

  ctx.fillStyle = "rgba(23,50,77,0.65)";
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("HOG LINE", SHEET.hogX, SHEET.top - 10);
  ctx.fillText("THE HOUSE", SHEET.houseX, SHEET.top - 10);
  ctx.fillText("HACK", SHEET.hackX - 8, SHEET.top - 10);
}

export function invalidateStaticLayer() { staticLayer = null; }

function ensureStaticLayer() {
  if (staticLayer) return staticLayer;
  staticLayer = document.createElement("canvas");
  staticLayer.width = VIEW.width;
  staticLayer.height = VIEW.height;
  paintSheet(staticLayer.getContext("2d"));
  return staticLayer;
}

// Brush trail: every sweep leaves a fading polished streak on the ice, so
// the screenshots show where the brush worked.
export function drawBrushTrail(ctx, trail) {
  for (const mark of trail) {
    const alpha = Math.max(0, mark.life) * 0.5;
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(mark.angle);
    ctx.fillStyle = `rgba(120,190,235,${alpha})`;
    roundRect(ctx, -16, -13, 32, 26, 9);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${alpha + 0.15})`;
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-13, i * 5);
      ctx.lineTo(13, i * 5 + mark.wiggle * 3);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawStone(ctx, stone, highlight) {
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  // Soft shadow.
  ctx.beginPath();
  ctx.ellipse(3, 5, STONE.radius, STONE.radius * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(20,45,70,0.28)";
  ctx.fill();
  // Granite body.
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE.radius);
  body.addColorStop(0, "#f4f6f8");
  body.addColorStop(0.55, "#c9d2da");
  body.addColorStop(1, "#8fa0ae");
  ctx.beginPath();
  ctx.arc(0, 0, STONE.radius, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "rgba(40,60,80,0.5)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Running band.
  ctx.beginPath();
  ctx.arc(0, 0, STONE.radius - 3.5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Coloured handle, rotated by the stone's spin.
  ctx.rotate(stone.angle);
  ctx.beginPath();
  ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
  ctx.fillStyle = team.color;
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  roundRect(ctx, -9, -3.4, 18, 6.8, 3.4);
  ctx.fillStyle = team.light;
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.stroke();
  ctx.restore();

  if (highlight) {
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE.radius + 6, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,190,30,0.95)";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawAimPreview(ctx, points, powerRatio) {
  if (points.length < 2) return;
  for (let i = 0; i < points.length; i++) {
    const fade = 1 - i / points.length;
    ctx.beginPath();
    ctx.arc(points[i].x, points[i].y, 3.5 * fade + 1, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(23,90,160,${0.75 * fade})`;
    ctx.fill();
  }
  // Power zones beside the hack: green draw weight, amber firm, red takeout.
  const barX = SHEET.hackX - 58;
  const barY = SHEET.houseY - 130;
  const barH = 260;
  const zones = [
    { from: 0, to: 0.45, color: "#3fae5a" },
    { from: 0.45, to: 0.72, color: "#f0a832" },
    { from: 0.72, to: 1, color: "#d23b3b" },
  ];
  for (const zone of zones) {
    ctx.fillStyle = zone.color;
    const y = barY + barH * (1 - zone.to);
    ctx.fillRect(barX, y, 14, barH * (zone.to - zone.from));
  }
  ctx.strokeStyle = "rgba(23,50,77,0.7)";
  ctx.lineWidth = 2;
  ctx.strokeRect(barX, barY, 14, barH);
  const markerY = barY + barH * (1 - powerRatio);
  ctx.fillStyle = "#17324d";
  ctx.beginPath();
  ctx.moveTo(barX - 4, markerY);
  ctx.lineTo(barX + 18, markerY - 7);
  ctx.lineTo(barX + 18, markerY + 7);
  ctx.closePath();
  ctx.fill();
}

// The scoreboard strip: end, hammer, score and stones remaining, always on
// screen in the sport's own spirit.
export function drawScoreboard(ctx, state, t) {
  ctx.fillStyle = "#12283d";
  ctx.fillRect(0, 0, VIEW.width, 62);
  ctx.fillStyle = "#f5b921";
  ctx.fillRect(0, 62, VIEW.width, 3);

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 25px system-ui, sans-serif";
  ctx.fillText(t.title, 22, 40);
  ctx.font = "500 14px system-ui, sans-serif";
  ctx.fillStyle = "#b9d2e6";
  ctx.fillText(state.modeLabel, 22, 58);

  const cells = [
    { label: t.end, value: `${state.end} / ${state.totalEnds}` },
    { label: TEAMS.player.name, value: String(state.score.player), color: TEAMS.player.color },
    { label: TEAMS.ai.name, value: String(state.score.ai), color: TEAMS.ai.color },
    { label: t.hammer, value: state.hammer === "player" ? "🔨 " + TEAMS.player.name : "🔨 " + TEAMS.ai.name },
    { label: t.stonesLeft, value: `${state.stonesLeft.player} · ${state.stonesLeft.ai}` },
  ];
  let x = 330;
  for (const cell of cells) {
    ctx.fillStyle = "#8fb4d4";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText(cell.label.toUpperCase(), x, 22);
    ctx.fillStyle = cell.color || "#ffffff";
    ctx.font = "800 24px system-ui, sans-serif";
    ctx.fillText(cell.value, x, 50);
    x += cell.label === t.hammer ? 190 : 128;
  }
}

export function drawStatusLine(ctx, state, t) {
  ctx.fillStyle = "#12283d";
  ctx.fillRect(0, VIEW.height - 56, VIEW.width, 56);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 19px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(state.status, 22, VIEW.height - 24);
  ctx.font = "500 13px system-ui, sans-serif";
  ctx.fillStyle = "#8fb4d4";
  ctx.textAlign = "right";
  ctx.fillText(t.keys, VIEW.width - 22, VIEW.height - 24);
}

export function drawBanner(ctx, text, subtext) {
  ctx.fillStyle = "rgba(10,28,45,0.72)";
  roundRect(ctx, VIEW.width / 2 - 330, VIEW.height / 2 - 86, 660, 150, 18);
  ctx.fill();
  ctx.strokeStyle = "#f5b921";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 40px system-ui, sans-serif";
  ctx.fillText(text, VIEW.width / 2, VIEW.height / 2 - 18);
  if (subtext) {
    ctx.font = "500 19px system-ui, sans-serif";
    ctx.fillStyle = "#cfe3f2";
    ctx.fillText(subtext, VIEW.width / 2, VIEW.height / 2 + 24);
  }
}

// Full frame. `view` carries everything main.js wants shown this instant.
export function drawFrame(ctx, view, t) {
  ctx.fillStyle = "#0d2033";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.drawImage(ensureStaticLayer(), 0, 0);
  drawBrushTrail(ctx, view.trail);

  const result = scoreEnd(view.stones);
  const counting = new Set(result.counting.map((s) => s.id));
  const shot = shotStone(view.stones);

  if (view.aimPoints) drawAimPreview(ctx, view.aimPoints, view.powerRatio);
  for (const stone of view.stones) {
    if (stone.removed) continue;
    drawStone(ctx, stone, counting.has(stone.id) || (shot && shot.stone.id === stone.id && view.phase !== "aim"));
  }
  if (view.readyStone) drawStone(ctx, view.readyStone, false);

  // Live shot readout near the house while stones rest.
  if (shot && view.phase !== "aim" && view.phase !== "slide") {
    const label = `${shot.stone.team === "player" ? TEAMS.player.name : TEAMS.ai.name} · ${Math.round(shot.dist)}`;
    ctx.font = "700 15px system-ui, sans-serif";
    const w = ctx.measureText(label).width + 18;
    ctx.fillStyle = "rgba(18,40,61,0.85)";
    roundRect(ctx, SHEET.houseX - w / 2, SHEET.bottom + 8, w, 26, 8);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(label, SHEET.houseX, SHEET.bottom + 26);
  }

  drawScoreboard(ctx, view, t);
  drawStatusLine(ctx, view, t);
  if (view.banner) drawBanner(ctx, view.banner.text, view.banner.sub);
}

export { THROW };
