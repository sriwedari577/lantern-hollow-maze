// Synthesized sound. One job: every sound in the game, made with
// WebAudio oscillators — no audio files, no network, nothing loaded.

let audioContext = null;
let muted = false;
let ambientNodes = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopAmbient();
  else startAmbient();
  return muted;
}

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (audioContext) {
    if (audioContext.state === 'suspended') void audioContext.resume();
    return audioContext;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioContext = new Ctor();
  return audioContext;
}

export function unlockAudio() {
  ensureContext();
  startAmbient();
}

function tone(freq, durationMs, type, volume, slideTo) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + durationMs / 1000);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.05);
}

export function playStep() {
  tone(190, 70, 'triangle', 0.05, 150);
}

export function playBump() {
  tone(90, 90, 'square', 0.06, 60);
}

export function playShard() {
  tone(880, 120, 'sine', 0.09, 1320);
}

export function playKey() {
  tone(520, 90, 'triangle', 0.09, 780);
  setTimeout(() => tone(1040, 140, 'sine', 0.08, 1240), 80);
}

export function playGate() {
  tone(220, 220, 'sawtooth', 0.05, 440);
}

export function playSnare() {
  tone(160, 260, 'sawtooth', 0.09, 70);
}

export function playWin() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => setTimeout(() => tone(freq, 240, 'triangle', 0.1), i * 110));
}

export function playClick() {
  tone(660, 50, 'sine', 0.05);
}

function startAmbient() {
  if (muted || ambientNodes) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 110;
  gain.gain.value = 0.012;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  ambientNodes = { osc, gain };
}

function stopAmbient() {
  if (!ambientNodes) return;
  try {
    ambientNodes.osc.stop();
  } catch {
    // Already stopped.
  }
  ambientNodes = null;
}
