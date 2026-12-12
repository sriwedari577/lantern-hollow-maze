// Collectible placement. One job: decide where shards, keys, gates and
// snares go — with one hard rule: a gate must never seal off its own
// key. Gates sit on the shortest route, keys sit where the player can
// reach them without passing any shut gate, so every level is winnable.

import { cellKey } from './maze.js';
import { distanceMap, solveMaze, solveMazeAvoiding } from './solver.js';

export function placeCollectibles(maze, level, start, goal) {
  const distances = distanceMap(maze, start);
  const shortest = solveMaze(maze, start, goal) || [];
  const pathKeys = new Set(shortest.map((c) => cellKey(c.x, c.y)));

  // Gates: spaced cells along the shortest route, never near the start.
  const gateCells = [];
  const candidates = shortest.filter((c, i) => i >= 8 && i < shortest.length - 2);
  for (let i = 0; i < candidates.length && gateCells.length < level.gates; i += 4) {
    gateCells.push(candidates[i]);
  }
  const gates = gateCells.map((c, i) => ({ x: c.x, y: c.y, colour: i, open: false }));
  const gateKeys = new Set(gates.map((g) => cellKey(g.x, g.y)));

  // Cells reachable from the start without passing a shut gate.
  const reachable = new Set();
  const queue = [start];
  reachable.add(cellKey(start.x, start.y));
  while (queue.length > 0) {
    const cell = queue.shift();
    for (const next of solveMazeAvoidingNeighbours(maze, cell)) {
      const key = cellKey(next.x, next.y);
      if (gateKeys.has(key) || reachable.has(key)) continue;
      reachable.add(key);
      queue.push(next);
    }
  }

  const pool = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const key = cellKey(x, y);
      if (!reachable.has(key)) continue;
      if (pathKeys.has(key) && x === start.x && y === start.y) continue;
      if (x === start.x && y === start.y) continue;
      if (x === goal.x && y === goal.y) continue;
      if (gateKeys.has(key)) continue;
      const d = distances.get(key);
      if (d === undefined) continue;
      pool.push({ x, y, d });
    }
  }
  pool.sort((a, b) => b.d - a.d);
  const taken = new Set();
  const claim = (minDistance) => {
    for (const cell of pool) {
      const key = cellKey(cell.x, cell.y);
      if (cell.d < minDistance || taken.has(key)) continue;
      taken.add(key);
      return { x: cell.x, y: cell.y };
    }
    return null;
  };
  const keys = [];
  for (let i = 0; i < level.keys; i += 1) {
    const spot = claim(3);
    if (spot) keys.push({ ...spot, taken: false, colour: i });
  }
  const shards = [];
  for (let i = 0; i < level.shards; i += 1) {
    const spot = claim(3) || claim(0);
    if (spot) shards.push({ ...spot, taken: false });
  }
  const snares = [];
  for (let i = 0; i < level.snares; i += 1) {
    const spot = claim(3) || claim(0);
    if (spot) snares.push({ ...spot, triggered: false });
  }
  return { shards, keys, gates, snares };
}

// Neighbours of a cell, resolved to maze cells (the solver's helper
// works on maze cells; the start here is a plain {x, y} point).
import { neighboursOf } from './maze.js';

function solveMazeAvoidingNeighbours(maze, cell) {
  return neighboursOf(maze, maze.cells[cell.y][cell.x]);
}

export function collectibleAt(items, x, y) {
  return items.find((item) => item.x === x && item.y === y) || null;
}

export function gateKeySet(items) {
  return new Set(items.gates.filter((g) => !g.open).map((g) => cellKey(g.x, g.y)));
}
