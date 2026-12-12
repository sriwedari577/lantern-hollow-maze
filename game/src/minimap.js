// Minimap renderer. One job: draw the small map in the sidebar —
// explored cells only, walls between them, player and exit marked —
// so the map visibly fills in as the player explores.

import { PALETTE } from './config.js';
import { isExplored } from './fog.js';

export function renderMinimap(ctx, state, x, y, width, height) {
  const { maze } = state;
  const cell = Math.min(width / maze.cols, height / maze.rows);
  const w = cell * maze.cols;
  const h = cell * maze.rows;
  const ox = x + (width - w) / 2;
  const oy = y + (height - h) / 2;
  ctx.fillStyle = '#07090f';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = PALETTE.sidebarEdge;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      if (!isExplored(state.fog, cx, cy)) continue;
      ctx.fillStyle = '#42507a';
      ctx.fillRect(ox + cx * cell, oy + cy * cell, cell, cell);
      const cellData = maze.cells[cy][cx];
      ctx.strokeStyle = '#c3cede';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (cellData.walls.north) { ctx.moveTo(ox + cx * cell, oy + cy * cell); ctx.lineTo(ox + (cx + 1) * cell, oy + cy * cell); }
      if (cellData.walls.south) { ctx.moveTo(ox + cx * cell, oy + (cy + 1) * cell); ctx.lineTo(ox + (cx + 1) * cell, oy + (cy + 1) * cell); }
      if (cellData.walls.west) { ctx.moveTo(ox + cx * cell, oy + cy * cell); ctx.lineTo(ox + cx * cell, oy + (cy + 1) * cell); }
      if (cellData.walls.east) { ctx.moveTo(ox + (cx + 1) * cell, oy + cy * cell); ctx.lineTo(ox + (cx + 1) * cell, oy + (cy + 1) * cell); }
      ctx.stroke();
    }
  }
  // Exit marker on the minimap, once its cell is explored: ember fill
  // plus a pale ring, so it reads as the goal even at minimap size.
  if (isExplored(state.fog, state.goal.x, state.goal.y)) {
    ctx.fillStyle = PALETTE.exit;
    ctx.fillRect(ox + state.goal.x * cell, oy + state.goal.y * cell, cell, cell);
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox + state.goal.x * cell + 0.5, oy + state.goal.y * cell + 0.5, cell - 1, cell - 1);
  }
  // Player marker.
  ctx.fillStyle = PALETTE.player;
  const px = ox + state.player.x * cell + cell / 2;
  const py = oy + state.player.y * cell + cell / 2;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(3, cell * 0.45), 0, Math.PI * 2);
  ctx.fill();
  return { ox, oy, cell, w, h };
}
