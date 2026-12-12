// Run timer and move counter. One job: time a run, count its steps,
// apply snare penalties, and format times for the HUD and results.

import { SNARE_PENALTY_SECONDS } from './config.js';

export function createTimer() {
  return { startedAt: null, elapsedMs: 0, running: false, penalties: 0, moves: 0 };
}

export function startTimer(timer, now) {
  if (timer.running) return;
  timer.startedAt = now;
  timer.running = true;
}

export function stopTimer(timer, now) {
  if (!timer.running) return;
  timer.elapsedMs += now - timer.startedAt;
  timer.startedAt = null;
  timer.running = false;
}

export function timerNow(timer, now) {
  const base = timer.elapsedMs + (timer.running && timer.startedAt !== null ? now - timer.startedAt : 0);
  return base + timer.penalties * 1000;
}

export function applySnarePenalty(timer) {
  timer.penalties += SNARE_PENALTY_SECONDS;
  return SNARE_PENALTY_SECONDS;
}

export function countMove(timer) {
  timer.moves += 1;
  return timer.moves;
}

export function formatTime(totalMs) {
  const totalSeconds = Math.floor(totalMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((totalMs % 1000) / 100);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}
