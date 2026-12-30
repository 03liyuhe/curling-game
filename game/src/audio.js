// Procedural WebAudio sound: stone rumble, the crack of a takeout, brush
// swishes and small UI chimes. No audio files, nothing loaded.

let ctx = null;
let master = null;
let muted = false;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// Low rumble while a stone slides; call start/stop around the delivery.
let rumbleNodes = null;
export function startRumble() {
  if (!ensureContext() || rumbleNodes) return;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(2);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 240;
  const gain = ctx.createGain();
  gain.gain.value = 0.0;
  gain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.15);
  source.connect(filter).connect(gain).connect(master);
  source.start();
  rumbleNodes = { source, gain, filter };
}

export function setRumbleSpeed(speed) {
  if (!rumbleNodes || !ctx) return;
  const t = Math.min(1, speed / 500);
  rumbleNodes.filter.frequency.value = 140 + t * 320;
  rumbleNodes.gain.gain.value = 0.03 + t * 0.15;
}

export function stopRumble() {
  if (!rumbleNodes || !ctx) return;
  const { source, gain } = rumbleNodes;
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.25);
  setTimeout(() => { try { source.stop(); } catch { /* already stopped */ } }, 300);
  rumbleNodes = null;
}

// Granite on granite: a short bright crack, louder for harder hits.
export function playCollision(strength) {
  if (!ensureContext()) return;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(0.12);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800 + Math.random() * 600;
  filter.Q.value = 2.5;
  const gain = ctx.createGain();
  const peak = Math.min(0.6, 0.12 + strength * 0.0012);
  gain.gain.setValueAtTime(peak, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
  source.connect(filter).connect(gain).connect(master);
  source.start();
}

// Brush swish while sweeping.
let lastSwish = 0;
export function playSwish() {
  if (!ensureContext()) return;
  const now = performance.now();
  if (now - lastSwish < 180) return;
  lastSwish = now;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(0.16);
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 2600;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.07, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
  source.connect(filter).connect(gain).connect(master);
  source.start();
}

function tone(freq, start, length, type = "sine", peak = 0.14) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(peak, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

export function playRelease() {
  if (!ensureContext()) return;
  tone(220, ctx.currentTime, 0.18, "triangle", 0.08);
}

export function playScore(points) {
  if (!ensureContext()) return;
  const notes = [523, 659, 784, 1047];
  for (let i = 0; i < Math.min(notes.length, 1 + points); i++) {
    tone(notes[i], ctx.currentTime + i * 0.11, 0.32, "sine", 0.13);
  }
}

export function playLose() {
  if (!ensureContext()) return;
  tone(392, ctx.currentTime, 0.3, "sine", 0.1);
  tone(311, ctx.currentTime + 0.16, 0.42, "sine", 0.1);
}
