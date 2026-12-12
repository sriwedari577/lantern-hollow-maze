// Input. One job: keyboard, mouse click-to-move, on-screen buttons,
// pause / mute / restart, and the overlay button clicks.

import { tryStep, queueClickPath } from './movement.js';
import { cellAtPixel } from './render.js';
import { playClick, toggleMute, unlockAudio } from './audio.js';

const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function bindInput(canvas, hooks) {
  let lastStepAt = 0;
  const STEP_GAP_MS = 95;

  function step(dx, dy, now) {
    const state = hooks.getState();
    if (!state || hooks.isPaused()) return;
    if (now - lastStepAt < STEP_GAP_MS) return;
    lastStepAt = now;
    state.pathQueue = [];
    if (tryStep(state, dx, dy, now)) hooks.onMoved(now);
  }

  window.addEventListener('keydown', (event) => {
    unlockAudio();
    const now = performance.now();
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      hooks.onConfirm(now);
      return;
    }
    if (event.code === 'KeyM') {
      hooks.onMute(toggleMute());
      return;
    }
    if (event.code === 'KeyP') {
      hooks.onPause(now);
      return;
    }
    if (event.code === 'KeyR') {
      hooks.onRestart(now);
      return;
    }
    const dir = KEY_DIRS[event.code];
    if (dir) {
      event.preventDefault();
      step(dir[0], dir[1], now);
    }
  });

  canvas.addEventListener('click', (event) => {
    unlockAudio();
    const now = performance.now();
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (event.clientX - rect.left) * scaleX;
    const py = (event.clientY - rect.top) * scaleY;
    if (hooks.onCanvasClick(px, py, now)) return;
    const state = hooks.getState();
    if (!state || hooks.isPaused()) return;
    const geometry = hooks.getGeometry();
    if (!geometry) return;
    const cell = cellAtPixel(geometry, px, py);
    if (cell.x < 0 || cell.x >= state.maze.cols || cell.y < 0 || cell.y >= state.maze.rows) return;
    if (cell.x === state.player.x && cell.y === state.player.y) return;
    if (queueClickPath(state, cell.x, cell.y)) playClick();
  });

  return { step };
}
