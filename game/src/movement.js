// Movement. One job: step the player, block on walls and shut gates,
// queue a click-to-move route, and resolve what a stepped-on cell does.

import { DIRECTIONS } from './maze.js';
import { solveMaze } from './solver.js';
import { collectibleAt } from './collectibles.js';
import { revealAround } from './fog.js';
import { countMove, applySnarePenalty, stopTimer } from './timer.js';
import { playStep, playBump, playShard, playKey, playGate, playSnare } from './audio.js';

export function canEnter(state, x, y) {
  const { maze, player, items } = state;
  if (x < 0 || x >= maze.cols || y < 0 || y >= maze.rows) return false;
  const current = maze.cells[player.y][player.x];
  const dx = x - player.x;
  const dy = y - player.y;
  const dir = DIRECTIONS.find((d) => d.dx === dx && d.dy === dy);
  if (!dir) return false;
  if (current.walls[dir.wall]) return false;
  const gate = collectibleAt(items.gates, x, y);
  if (gate && !gate.open) return false;
  return true;
}

function resolveCell(state, now) {
  const { player, items } = state;
  const shard = collectibleAt(items.shards, player.x, player.y);
  if (shard && !shard.taken) {
    shard.taken = true;
    state.shardsHeld += 1;
    state.flashMessage = 'Ember shard! +1';
    state.flashUntil = now + 900;
    playShard();
  }
  const key = collectibleAt(items.keys, player.x, player.y);
  if (key && !key.taken) {
    key.taken = true;
    state.keysHeld += 1;
    state.flashMessage = 'Brass key! Gates can open.';
    state.flashUntil = now + 1200;
    playKey();
    for (const gate of items.gates) {
      if (!gate.open && gate.colour === key.colour) {
        gate.open = true;
        playGate();
      }
    }
  }
  const snare = collectibleAt(items.snares, player.x, player.y);
  if (snare && !snare.triggered) {
    snare.triggered = true;
    const penalty = applySnarePenalty(state.timer);
    state.shakeUntil = now + 300;
    state.flashMessage = `Bramble snare! +${penalty}s penalty`;
    state.flashUntil = now + 1400;
    playSnare();
  }
  revealAround(state.fog, player, state.maze);
}

export function tryStep(state, dx, dy, now) {
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  if (!canEnter(state, nx, ny)) {
    playBump();
    return false;
  }
  state.player.x = nx;
  state.player.y = ny;
  state.player.facing = dx > 0 ? 'east' : dx < 0 ? 'west' : dy > 0 ? 'south' : 'north';
  countMove(state.timer);
  playStep();
  resolveCell(state, now);
  return true;
}

export function queueClickPath(state, targetX, targetY) {
  const path = solveMaze(state.maze, state.player, { x: targetX, y: targetY });
  if (!path || path.length < 2) return false;
  // Gates on the route stay shut unless the player holds their key:
  // drop the queue at the first shut gate so the player must detour.
  const queue = [];
  for (const cell of path.slice(1)) {
    const gate = collectibleAt(state.items.gates, cell.x, cell.y);
    if (gate && !gate.open) break;
    queue.push(cell);
  }
  state.pathQueue = queue;
  return queue.length > 0;
}

export function advanceQueuedStep(state, now) {
  if (state.pathQueue.length === 0) return false;
  const next = state.pathQueue[0];
  const dx = next.x - state.player.x;
  const dy = next.y - state.player.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) {
    state.pathQueue = [];
    return false;
  }
  const moved = tryStep(state, dx, dy, now);
  if (moved) state.pathQueue.shift();
  else state.pathQueue = [];
  return moved;
}

export function reachedExit(state) {
  return state.player.x === state.goal.x && state.player.y === state.goal.y;
}

export function finishLevel(state, now) {
  stopTimer(state.timer, now);
  state.screen = 'level-done';
  return state.timer;
}
