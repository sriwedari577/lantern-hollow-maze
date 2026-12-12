// Screenshot presets. One job: deterministic states for the maker's
// screenshots (?shot=cover|play|map|finish), built only through the
// game's own state builders and movement — real renders, no fakery.
// Routes respect shut gates: the walk goes for a key first, so gates
// open before the route crosses them, exactly as a player would.

import { buildLevel, SCREENS } from './state.js';
import { revealAround, exploredPercent } from './fog.js';
import { solveMaze, solveMazeAvoiding } from './solver.js';
import { tryStep } from './movement.js';
import { startTimer } from './timer.js';
import { cellKey } from './maze.js';
import { gateKeySet } from './collectibles.js';

function stepAlong(state, path, steps, now) {
  let t = now;
  let taken = 0;
  for (let i = 1; i < path.length && taken < steps; i += 1) {
    const dx = path[i].x - state.player.x;
    const dy = path[i].y - state.player.y;
    if (Math.abs(dx) + Math.abs(dy) !== 1) break;
    t += 120;
    if (!tryStep(state, dx, dy, t)) break;
    taken += 1;
  }
  return t;
}

// Walk to a target, re-solving around shut gates after every step so a
// key picked up mid-route opens the way. Returns the clock value.
function walkTo(state, target, now) {
  let t = now;
  for (let guard = 0; guard < 400; guard += 1) {
    if (state.player.x === target.x && state.player.y === target.y) break;
    const path = solveMazeAvoiding(state.maze, state.player, target, gateKeySet(state.items));
    if (!path || path.length < 2) break;
    t = stepAlong(state, path, 1, t);
    if (state.player.x === target.x && state.player.y === target.y) break;
  }
  return t;
}

function collectShardThenHeadForExit(state, fraction, now) {
  let t = now;
  const shard = state.items.shards.find((s) => !s.taken);
  if (shard) t = walkTo(state, shard, t);
  const key = state.items.keys.find((k) => !k.taken);
  if (key) t = walkTo(state, key, t);
  const path = solveMaze(state.maze, state.player, state.goal);
  if (path) stepAlong(state, path, Math.floor(path.length * fraction), t);
  return t;
}

export function applyShotPreset(campaign, shot) {
  const now = performance.now();
  if (shot === 'cover') {
    // Level 1, about half explored, a shard collected, exit visible.
    const state = buildLevel(0);
    campaign.levelState = state;
    campaign.screen = SCREENS.PLAYING;
    startTimer(state.timer, now - 47000);
    collectShardThenHeadForExit(state, 0.45, now);
    return state;
  }
  if (shot === 'play') {
    // Level 3: bigger maze, a key held, a gate opened, mid-run.
    const state = buildLevel(2);
    campaign.levelState = state;
    campaign.screen = SCREENS.PLAYING;
    startTimer(state.timer, now - 83000);
    collectShardThenHeadForExit(state, 0.55, now);
    return state;
  }
  if (shot === 'map') {
    // Level 2, nearly fully explored: the minimap is almost complete.
    const state = buildLevel(1);
    campaign.levelState = state;
    campaign.screen = SCREENS.PLAYING;
    // A long exploration, but at a plausible pace: 237 moves in ~94s
    // of walking, not a 4½-minute grind.
    startTimer(state.timer, now - 94000);
    let t = now;
    const key = state.items.keys.find((k) => !k.taken);
    if (key) t = walkTo(state, key, t);
    // Depth-first walk of the maze, one adjacent step at a time with
    // backtracking: every cell is visited once, so the move count
    // stays proportional to the maze instead of ballooning.
    const dfsSeen = new Set([cellKey(0, 0)]);
    const dfsStack = [{ x: 0, y: 0 }];
    const dfsDirs = [
      { dx: 0, dy: -1, wall: 'north' }, { dx: 0, dy: 1, wall: 'south' },
      { dx: -1, dy: 0, wall: 'west' }, { dx: 1, dy: 0, wall: 'east' },
    ];
    let dfsGuard = 0;
    while (dfsStack.length > 0 && dfsGuard < 3000) {
      dfsGuard += 1;
      if (exploredPercent(state.fog) >= 92) break;
      const top = dfsStack[dfsStack.length - 1];
      const cur = state.maze.cells[top.y][top.x];
      let advanced = false;
      for (const d of dfsDirs) {
        if (cur.walls[d.wall]) continue;
        const nx = top.x + d.dx;
        const ny = top.y + d.dy;
        const k = cellKey(nx, ny);
        if (dfsSeen.has(k)) continue;
        const gate = state.items.gates.find((g) => g.x === nx && g.y === ny && !g.open);
        if (gate) continue;
        dfsSeen.add(k);
        dfsStack.push({ x: nx, y: ny });
        t += 120;
        tryStep(state, d.dx, d.dy, t);
        advanced = true;
        break;
      }
      if (!advanced) {
        dfsStack.pop();
        const parent = dfsStack[dfsStack.length - 1];
        if (parent) {
          t += 120;
          tryStep(state, parent.x - state.player.x, parent.y - state.player.y, t);
        }
      }
    }
    // End near the exit (not on it) so the shot stays in play, with
    // the exit and a nearly complete minimap both in view.
    const goalPath = solveMaze(state.maze, state.player, state.goal);
    if (goalPath && goalPath.length > 4) {
      const near = goalPath[goalPath.length - 4];
      t = walkTo(state, near, t);
    }
    revealAround(state.fog, state.player, state.maze);
    state.flashMessage = '';
    state.flashUntil = 0;
    void t;
    return state;
  }
  if (shot === 'finish') {
    // Level-complete panel over a finished level 1 run.
    const state = buildLevel(0);
    campaign.levelState = state;
    campaign.screen = SCREENS.PLAYING;
    startTimer(state.timer, now - 64000);
    collectShardThenHeadForExit(state, 1.0, now);
    state.screen = SCREENS.LEVEL_DONE;
    campaign.screen = SCREENS.LEVEL_DONE;
    campaign.levelResults = [{
      name: state.level.name, ms: 64000, moves: state.timer.moves,
      shards: state.shardsHeld, shardTotal: state.items.shards.length,
    }];
    return state;
  }
  return null;
}
