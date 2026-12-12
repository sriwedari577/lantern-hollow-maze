// Solver and validation. One job: breadth-first search over the maze
// — the shortest route, the distance of every cell from the start, and
// proof that the exit can be reached (and every collectible too).

import { cellKey, neighboursOf } from './maze.js';

export function solveMaze(maze, start, goal) {
  return solveMazeAvoiding(maze, start, goal, null);
}

// Breadth-first route that treats every cell in `blocked` (a Set of
// "x,y" keys, e.g. shut gates) as impassable. solveMaze is the
// unblocked case of this same search.
export function solveMazeAvoiding(maze, start, goal, blocked) {
  const startCell = maze.cells[start.y][start.x];
  const goalCell = maze.cells[goal.y][goal.x];
  const previous = new Map();
  const queue = [startCell];
  previous.set(cellKey(startCell.x, startCell.y), null);
  while (queue.length > 0) {
    const cell = queue.shift();
    if (cell.x === goalCell.x && cell.y === goalCell.y) break;
    for (const next of neighboursOf(maze, cell)) {
      const key = cellKey(next.x, next.y);
      if (blocked && blocked.has(key)) continue;
      if (!previous.has(key)) {
        previous.set(key, cell);
        queue.push(next);
      }
    }
  }
  const goalKey = cellKey(goalCell.x, goalCell.y);
  if (!previous.has(goalKey)) return null;
  const path = [];
  let cursor = goalCell;
  while (cursor) {
    path.unshift(cursor);
    cursor = previous.get(cellKey(cursor.x, cursor.y));
  }
  return path;
}

export function distanceMap(maze, start) {
  const distances = new Map();
  const queue = [maze.cells[start.y][start.x]];
  distances.set(cellKey(start.x, start.y), 0);
  while (queue.length > 0) {
    const cell = queue.shift();
    const d = distances.get(cellKey(cell.x, cell.y));
    for (const next of neighboursOf(maze, cell)) {
      const key = cellKey(next.x, next.y);
      if (!distances.has(key)) {
        distances.set(key, d + 1);
        queue.push(next);
      }
    }
  }
  return distances;
}

export function validateLevel(maze, start, goal, targets) {
  const path = solveMaze(maze, start, goal);
  if (!path) return { solvable: false, reason: 'no route from start to exit' };
  for (const target of targets) {
    if (!solveMaze(maze, start, target)) {
      return { solvable: false, reason: `no route to ${target.x},${target.y}` };
    }
  }
  return { solvable: true, shortestSteps: path.length - 1 };
}
