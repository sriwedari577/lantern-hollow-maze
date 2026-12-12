// Maze renderer. One job: draw the maze, player, exit, collectibles,
// fog and the queued click-path onto the canvas, poster-readable.

import { CANVAS_HEIGHT, CANVAS_WIDTH, MAZE_AREA_HEIGHT, MAZE_AREA_WIDTH, MAZE_ORIGIN_X, MAZE_ORIGIN_Y, PALETTE, STEP_ANIMATION_MS } from './config.js';
import { isExplored } from './fog.js';
import { collectibleAt } from './collectibles.js';

export function mazeGeometry(maze) {
  const cell = Math.min(
    Math.floor(MAZE_AREA_WIDTH / maze.cols),
    Math.floor(MAZE_AREA_HEIGHT / maze.rows),
  );
  const width = cell * maze.cols;
  const height = cell * maze.rows;
  const ox = MAZE_ORIGIN_X + Math.floor((MAZE_AREA_WIDTH - width) / 2);
  const oy = MAZE_ORIGIN_Y + Math.floor((MAZE_AREA_HEIGHT - height) / 2);
  return { cell, ox, oy, width, height };
}

export function cellAtPixel(geometry, px, py) {
  const x = Math.floor((px - geometry.ox) / geometry.cell);
  const y = Math.floor((py - geometry.oy) / geometry.cell);
  return { x, y };
}

function drawCellFloor(ctx, geometry, x, y, now) {
  const { cell, ox, oy } = geometry;
  const px = ox + x * cell;
  const py = oy + y * cell;
  ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.floor : PALETTE.floorAlt;
  ctx.fillRect(px, py, cell, cell);
  void now;
}

function drawWalls(ctx, geometry, maze, x, y) {
  const { cell, ox, oy } = geometry;
  const cellData = maze.cells[y][x];
  const px = ox + x * cell;
  const py = oy + y * cell;
  ctx.strokeStyle = PALETTE.wallTop;
  ctx.lineWidth = Math.max(3, Math.floor(cell / 4));
  ctx.beginPath();
  if (cellData.walls.north) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
  if (cellData.walls.south) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
  if (cellData.walls.west) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
  if (cellData.walls.east) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
  ctx.stroke();
  ctx.strokeStyle = PALETTE.wall;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
}

export function renderMaze(ctx, state, now) {
  const { maze, player } = state;
  const geometry = mazeGeometry(maze);
  ctx.fillStyle = PALETTE.page;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Screen shake after a snare.
  let shakeX = 0;
  let shakeY = 0;
  if (now < state.shakeUntil) {
    shakeX = Math.floor((Math.random() - 0.5) * 8);
    shakeY = Math.floor((Math.random() - 0.5) * 8);
  }
  ctx.save();
  ctx.translate(shakeX, shakeY);

  ctx.fillStyle = '#05070b';
  ctx.fillRect(geometry.ox - 6, geometry.oy - 6, geometry.width + 12, geometry.height + 12);
  // One framed board only: the margins outside it stay the page colour,
  // so the board reads as a framed panel instead of an empty second panel.
  ctx.strokeStyle = PALETTE.sidebarEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(geometry.ox - 6.5, geometry.oy - 6.5, geometry.width + 13, geometry.height + 13);

  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      drawCellFloor(ctx, geometry, x, y, now);
    }
  }

  drawQueuedPath(ctx, state, geometry);
  drawCollectibles(ctx, state, geometry, now);
  drawExit(ctx, state, geometry, now);

  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      drawWalls(ctx, geometry, maze, x, y);
    }
  }

  // Fog: unexplored cells stay dark, so the map (and the maze) fills in.
  ctx.fillStyle = PALETTE.fog;
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (!isExplored(state.fog, x, y)) {
        ctx.fillRect(geometry.ox + x * geometry.cell, geometry.oy + y * geometry.cell, geometry.cell, geometry.cell);
      }
    }
  }

  drawPlayer(ctx, state, geometry, now);
  ctx.restore();
  return geometry;
}

function drawQueuedPath(ctx, state, geometry) {
  if (state.pathQueue.length === 0) return;
  ctx.fillStyle = PALETTE.path;
  for (const cell of state.pathQueue) {
    const cx = geometry.ox + cell.x * geometry.cell + geometry.cell / 2;
    const cy = geometry.oy + cell.y * geometry.cell + geometry.cell / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(3, geometry.cell * 0.14), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCollectibles(ctx, state, geometry, now) {
  const { cell, ox, oy } = geometry;
  const centre = (item) => ({ cx: ox + item.x * cell + cell / 2, cy: oy + item.y * cell + cell / 2 });
  for (const shard of state.items.shards) {
    if (shard.taken) continue;
    const { cx, cy } = centre(shard);
    const r = Math.max(4, cell * 0.22) * (1 + 0.12 * Math.sin(now / 220 + shard.x));
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.7, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.7, cy);
    ctx.closePath();
    ctx.fill();
  }
  for (const key of state.items.keys) {
    if (key.taken) continue;
    const { cx, cy } = centre(key);
    ctx.fillStyle = PALETTE.key;
    ctx.beginPath();
    ctx.arc(cx - cell * 0.08, cy, Math.max(3, cell * 0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx, cy - 2, cell * 0.24, 4);
    ctx.fillRect(cx + cell * 0.16, cy, 4, Math.max(4, cell * 0.14));
  }
  for (const gate of state.items.gates) {
    if (gate.open) continue;
    const gx = ox + gate.x * cell;
    const gy = oy + gate.y * cell;
    ctx.fillStyle = PALETTE.gate;
    ctx.fillRect(gx + 2, gy + 2, cell - 4, cell - 4);
    ctx.strokeStyle = '#3a1512';
    ctx.lineWidth = 2;
    const bw = Math.max(6, cell * 0.42);
    const bh = Math.max(5, cell * 0.32);
    ctx.strokeRect(gx + cell / 2 - bw / 2, gy + cell / 2 - bh / 2 + 2, bw, bh);
    ctx.beginPath();
    ctx.arc(gx + cell / 2, gy + cell / 2 - bh / 2 + 2, bw / 2 - 2, Math.PI, 0);
    ctx.stroke();
  }
  for (const snare of state.items.snares) {
    if (snare.triggered) continue;
    const { cx, cy } = centre(snare);
    ctx.strokeStyle = PALETTE.snare;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + now / 900;
      const r = Math.max(4, cell * 0.26);
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  void STEP_ANIMATION_MS;
}

function drawExit(ctx, state, geometry, now) {
  const { cell, ox, oy } = geometry;
  const gx = ox + state.goal.x * cell;
  const gy = oy + state.goal.y * cell;
  const pulse = 1 + 0.14 * Math.sin(now / 260);
  const cx = gx + cell / 2;
  const cy = gy + cell / 2;
  ctx.save();
  ctx.strokeStyle = PALETTE.exit;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, (cell * 0.62) * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.exitGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, (cell * 0.62) * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.exit;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(6, cell * 0.34) * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1500';
  ctx.font = `bold ${Math.max(11, Math.floor(cell * 0.6))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', cx, cy + 1);
  ctx.restore();
  // Label so the exit reads at a glance even when shrunk: dark pill
  // behind the word, so it survives the fog and the bottom-row edge.
  const labelY = gy - 4 < oy ? gy + cell + 12 : gy - 4;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const labelWidth = ctx.measureText('EXIT').width + 10;
  ctx.fillStyle = 'rgba(5,7,12,0.85)';
  ctx.fillRect(cx - labelWidth / 2, labelY - 12, labelWidth, 15);
  ctx.fillStyle = PALETTE.exit;
  ctx.fillText('EXIT', cx, labelY);
}

function drawPlayer(ctx, state, geometry, now) {
  const { cell, ox, oy } = geometry;
  const { player } = state;
  const cx = ox + player.x * cell + cell / 2;
  const cy = oy + player.y * cell + cell / 2;
  const bob = Math.sin(now / 180) * Math.max(1, cell * 0.04);
  const radius = Math.max(6, cell * 0.36);
  const glow = ctx.createRadialGradient(cx, cy + bob, 2, cx, cy + bob, radius * 2.6);
  glow.addColorStop(0, 'rgba(255,209,102,0.55)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy + bob, radius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(cx, cy + bob, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(cx - radius * 0.25, cy + bob - radius * 0.25, radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  // Facing tick: the lantern points where you are heading.
  ctx.fillStyle = '#3a2a00';
  const fx = player.facing === 'east' ? radius * 0.55 : player.facing === 'west' ? -radius * 0.55 : 0;
  const fy = player.facing === 'south' ? radius * 0.55 : player.facing === 'north' ? -radius * 0.55 : 0;
  ctx.beginPath();
  ctx.arc(cx + fx, cy + bob + fy, Math.max(2, radius * 0.22), 0, Math.PI * 2);
  ctx.fill();
}
