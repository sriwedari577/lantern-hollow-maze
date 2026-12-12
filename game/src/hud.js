// HUD renderer. One job: draw the sidebar — title, level, timer,
// move count, shards, keys, map progress, legend and controls.

import { PALETTE, SIDEBAR_WIDTH } from './config.js';
import { exploredPercent } from './fog.js';
import { formatTime, timerNow } from './timer.js';
import { renderMinimap } from './minimap.js';

export function renderHud(ctx, campaign, state, now) {
  ctx.fillStyle = PALETTE.sidebar;
  ctx.fillRect(0, 0, SIDEBAR_WIDTH, 480);
  ctx.fillStyle = PALETTE.sidebarEdge;
  ctx.fillRect(SIDEBAR_WIDTH - 2, 0, 2, 480);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('LANTERN HOLLOW', 16, 32);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px sans-serif';
  ctx.fillText('Find the ember exit. The map fills', 16, 50);
  ctx.fillText('as your lantern explores.', 16, 65);

  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 16px sans-serif';
  const levelLabel = state ? `LEVEL ${state.levelIndex + 1} / 6 — ${state.level.name}` : 'READY';
  ctx.fillText(levelLabel, 16, 92);

  if (state) {
    const timeText = formatTime(timerNow(state.timer, now));
    const penaltyNote = state.timer.penalties > 0 ? ` (+${state.timer.penalties}s snares)` : '';
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`TIME  ${timeText}`, 16, 122);
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`MOVES  ${state.timer.moves}`, 16, 148);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`penalties included${penaltyNote}`, 16, 166);
    ctx.fillStyle = PALETTE.shard;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`◆ Shards  ${state.shardsHeld} / ${state.items.shards.length}`, 16, 190);
    ctx.fillStyle = PALETTE.key;
    ctx.fillText(`Keys  ${state.keysHeld} / ${state.items.keys.length}`, 16, 210);
  }

  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('MAP — FILLS AS YOU EXPLORE', 16, 238);
  if (state) {
    renderMinimap(ctx, state, 16, 246, SIDEBAR_WIDTH - 32, 132);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px sans-serif';
    ctx.fillText(`Explored ${exploredPercent(state.fog)}% of the maze`, 16, 394);
  } else {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px sans-serif';
    ctx.fillText('Press ENTER or click Start.', 16, 300);
  }

  // Legend.
  ctx.font = '12px sans-serif';
  ctx.fillStyle = PALETTE.exit;
  ctx.fillText('★ EXIT — the ember gate', 16, 416);
  ctx.fillStyle = PALETTE.gate;
  ctx.fillText('■ GATE — needs its brass key', 16, 432);
  ctx.fillStyle = PALETTE.snare;
  ctx.fillText('✳ SNARE — wrong turn costs +8s', 16, 448);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Arrows / WASD move · Click a cell to walk', 16, 468);
  void campaign;
}
