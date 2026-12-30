// Mouse and keyboard input. Drag back from the ready stone to aim (the
// farther the drag, the heavier the throw), release to deliver. While your
// stone slides, wiggling the mouse side to side — or holding SPACE —
// sweeps. A/D set spin, arrow keys fine-tune aim and weight.

import { SHEET, THROW } from "./config.js";

export class Input {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks; // { onAim(angle, power), onRelease(angle, power), onSpin(dir) }
    this.dragging = false;
    this.dragStart = null;
    this.angle = 0;                    // radians from straight down the sheet
    this.power = THROW.drawSpeed;
    this.spin = 0;
    this.sweepHeld = false;            // SPACE or the on-screen button
    this.wiggleEnergy = 0;             // recent side-to-side mouse motion
    this.lastMouseX = null;
    this.lastWiggleDir = 0;
    this.enabled = false;              // true only while the player may throw
    this.bind();
  }

  toSheetCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const clientX = event.touches ? event.touches[0].clientX : event.clientX;
    const clientY = event.touches ? event.touches[0].clientY : event.clientY;
    return {
      x: (clientX - rect.left) * scaleX / (window.devicePixelRatio || 1),
      y: (clientY - rect.top) * scaleY / (window.devicePixelRatio || 1),
    };
  }

  bind() {
    const c = this.canvas;
    c.addEventListener("mousedown", (e) => this.pointerDown(e));
    c.addEventListener("touchstart", (e) => { e.preventDefault(); this.pointerDown(e); }, { passive: false });
    window.addEventListener("mousemove", (e) => this.pointerMove(e));
    window.addEventListener("touchmove", (e) => this.pointerMove(e), { passive: true });
    window.addEventListener("mouseup", () => this.pointerUp());
    window.addEventListener("touchend", () => this.pointerUp());

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space") { this.sweepHeld = true; e.preventDefault(); }
      if (!this.enabled) return;
      if (e.key === "a" || e.key === "A") this.setSpin(-1);
      if (e.key === "d" || e.key === "D") this.setSpin(1);
      if (e.key === "s" || e.key === "S") this.setSpin(0);
      if (e.key === "ArrowLeft") this.nudgeAim(-0.004, 0);
      if (e.key === "ArrowRight") this.nudgeAim(0.004, 0);
      if (e.key === "ArrowUp") this.nudgeAim(0, 8);
      if (e.key === "ArrowDown") this.nudgeAim(0, -8);
      if (e.key === "Enter") this.hooks.onRelease(this.angle, this.power);
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") this.sweepHeld = false;
    });
  }

  setSpin(dir) {
    this.spin = dir;
    this.hooks.onSpin(dir);
    if (this.enabled) this.hooks.onAim(this.angle, this.power);
  }

  nudgeAim(dAngle, dPower) {
    this.angle = clamp(this.angle + dAngle, -THROW.maxAngle, THROW.maxAngle);
    this.power = clamp(this.power + dPower, THROW.minPower, THROW.maxPower);
    this.hooks.onAim(this.angle, this.power);
  }

  pointerDown(event) {
    if (!this.enabled) return;
    const p = this.toSheetCoords(event);
    const nearStone = Math.hypot(p.x - SHEET.hackX, p.y - SHEET.houseY) < 90;
    if (!nearStone) return;
    this.dragging = true;
    this.dragStart = p;
  }

  pointerMove(event) {
    const p = this.toSheetCoords(event);
    // Sweep wiggle: rapid direction changes of horizontal mouse motion.
    if (this.lastMouseX !== null) {
      const dx = p.x - this.lastMouseX;
      const dir = Math.sign(dx);
      if (dir !== 0 && dir !== this.lastWiggleDir && Math.abs(dx) > 2) {
        this.wiggleEnergy = Math.min(1, this.wiggleEnergy + 0.34);
        this.lastWiggleDir = dir;
      }
    }
    this.lastMouseX = p.x;

    if (!this.dragging || !this.enabled) return;
    // Dragging back (left) builds power; dragging up/down steers the line.
    const back = Math.max(0, SHEET.hackX - p.x + 40);
    const ratio = clamp(back / THROW.maxDrag, 0, 1);
    this.power = THROW.minPower + ratio * (THROW.maxPower - THROW.minPower);
    this.angle = clamp(Math.atan2(SHEET.houseY - p.y, 620), -THROW.maxAngle, THROW.maxAngle);
    this.hooks.onAim(this.angle, this.power);
  }

  pointerUp() {
    if (!this.dragging) return;
    this.dragging = false;
    if (!this.enabled) return;
    if (this.power <= THROW.minPower + 12) return; // a tap, not a throw
    this.hooks.onRelease(this.angle, this.power);
  }

  // Called every frame by the game loop.
  get sweeping() {
    return this.sweepHeld || this.wiggleEnergy > 0.25;
  }

  decayWiggle(dt) {
    this.wiggleEnergy = Math.max(0, this.wiggleEnergy - dt * 1.8);
  }

  resetAim() {
    this.angle = 0;
    this.power = THROW.drawSpeed;
    this.spin = 0;
    this.dragging = false;
  }
}

export function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}
