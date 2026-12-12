// Fog of war. One job: remember which cells the lantern has revealed,
// reveal around the player, and answer what the minimap may show.

import { cellKey } from './maze.js';
import { LANTERN_RADIUS } from './config.js';

export function createFog(cols, rows) {
  const explored = new Set();
  return { cols, rows, explored };
}

export function revealAround(fog, player, maze) {
  // Lantern light travels down corridors: reveal every cell within a
  // short walk of the player, plus the player's own cell.
  const seen = new Set([cellKey(player.x, player.y)]);
  let frontier = [maze.cells[player.y][player.x]];
  for (let step = 0; step < LANTERN_RADIUS; step += 1) {
    const next = [];
    for (const cell of frontier) {
      for (const dir of [
        { dx: 0, dy: -1, wall: 'north' },
        { dx: 0, dy: 1, wall: 'south' },
        { dx: -1, dy: 0, wall: 'west' },
        { dx: 1, dy: 0, wall: 'east' },
      ]) {
        if (cell.walls[dir.wall]) continue;
        const nx = cell.x + dir.dx;
        const ny = cell.y + dir.dy;
        if (nx < 0 || nx >= maze.cols || ny < 0 || ny >= maze.rows) continue;
        const key = cellKey(nx, ny);
        if (!seen.has(key)) {
          seen.add(key);
          next.push(maze.cells[ny][nx]);
        }
      }
    }
    frontier = next;
  }
  for (const key of seen) fog.explored.add(key);
  return seen.size;
}

export function exploredCount(fog) {
  return fog.explored.size;
}

export function exploredPercent(fog) {
  const total = fog.cols * fog.rows;
  return total === 0 ? 0 : Math.round((fog.explored.size / total) * 100);
}

export function isExplored(fog, x, y) {
  return fog.explored.has(cellKey(x, y));
}
