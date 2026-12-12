// Maze generation. One job: build a perfect maze (exactly one route
// between any two cells) with the recursive backtracker, from a seed.

import { seededShuffle } from './rng.js';

export const DIRECTIONS = [
  { dx: 0, dy: -1, wall: 'north', opposite: 'south' },
  { dx: 0, dy: 1, wall: 'south', opposite: 'north' },
  { dx: -1, dy: 0, wall: 'west', opposite: 'east' },
  { dx: 1, dy: 0, wall: 'east', opposite: 'west' },
];

export function cellKey(x, y) {
  return `${x},${y}`;
}

export function generateMaze(cols, rows, rand) {
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    const row = [];
    for (let x = 0; x < cols; x += 1) {
      row.push({ x, y, walls: { north: true, south: true, east: true, west: true }, visited: false });
    }
    cells.push(row);
  }
  const stack = [cells[0][0]];
  cells[0][0].visited = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const neighbours = [];
    for (const dir of DIRECTIONS) {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !cells[ny][nx].visited) {
        neighbours.push({ cell: cells[ny][nx], dir });
      }
    }
    if (neighbours.length === 0) {
      stack.pop();
      continue;
    }
    const chosen = neighbours[Math.floor(rand() * neighbours.length)];
    current.walls[chosen.dir.wall] = false;
    chosen.cell.walls[chosen.dir.opposite] = false;
    chosen.cell.visited = true;
    stack.push(chosen.cell);
  }
  for (const row of cells) {
    for (const cell of row) delete cell.visited;
  }
  return { cols, rows, cells };
}

export function neighboursOf(maze, cell) {
  const out = [];
  for (const dir of DIRECTIONS) {
    if (cell.walls[dir.wall]) continue;
    const nx = cell.x + dir.dx;
    const ny = cell.y + dir.dy;
    if (nx >= 0 && nx < maze.cols && ny >= 0 && ny < maze.rows) out.push(maze.cells[ny][nx]);
  }
  return out;
}

// Extra loops: knock a few extra walls down so a wrong turn is a
// detour, not a dead end every time. Kept seeded and deterministic.
export function addLoops(maze, count, rand) {
  const walls = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (x + 1 < maze.cols && maze.cells[y][x].walls.east) walls.push([maze.cells[y][x], 'east']);
      if (y + 1 < maze.rows && maze.cells[y][x].walls.south) walls.push([maze.cells[y][x], 'south']);
    }
  }
  const shuffled = seededShuffle(walls, rand);
  let opened = 0;
  for (const [cell, wall] of shuffled) {
    if (opened >= count) break;
    if (wall === 'east' && cell.x + 1 < maze.cols) {
      cell.walls.east = false;
      maze.cells[cell.y][cell.x + 1].walls.west = false;
      opened += 1;
    } else if (wall === 'south' && cell.y + 1 < maze.rows) {
      cell.walls.south = false;
      maze.cells[cell.y + 1][cell.x].walls.north = false;
      opened += 1;
    }
  }
  return opened;
}
