// Screen overlays. One job: draw the title screen, the level-complete
// panel and the campaign-complete panel, and report their buttons.

import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE, SIDEBAR_WIDTH } from './config.js';
import { formatTime, timerNow } from './timer.js';
import { LEVELS } from './config.js';

function dimPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5,7,12,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function button(ctx, x, y, w, h, label) {
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#231a00';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  return { x, y, w, h, label };
}

export function renderTitleOverlay(ctx, now) {
  ctx.fillStyle = 'rgba(5,7,12,0.55)';
  ctx.fillRect(SIDEBAR_WIDTH, 0, CANVAS_WIDTH - SIDEBAR_WIDTH, CANVAS_HEIGHT);
  const w = 620;
  const h = 330;
  const x = SIDEBAR_WIDTH + (CANVAS_WIDTH - SIDEBAR_WIDTH - w) / 2;
  const y = (CANVAS_HEIGHT - h) / 2;
  dimPanel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('LANTERN HOLLOW', x + w / 2, y + 62);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '17px sans-serif';
  ctx.fillText('A maze game in six levels. Carry your lantern through', x + w / 2, y + 98);
  ctx.fillText('the dark, gather ember shards, unlock the ember gates,', x + w / 2, y + 120);
  ctx.fillText('and reach the ★ EXIT. Snares cost you +8 seconds.', x + w / 2, y + 142);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14px sans-serif';
  ctx.fillText('Move: Arrow keys / WASD · Walk: click any reachable cell', x + w / 2, y + 176);
  ctx.fillText('M mute · P pause · R restart level · 6 levels, timed & counted', x + w / 2, y + 196);
  const btn = button(ctx, x + w / 2 - 130, y + 224, 260, 48, '▶  START — ENTER');
  void now;
  return { startButton: btn };
}

export function renderLevelDoneOverlay(ctx, campaign, state, now) {
  ctx.fillStyle = 'rgba(5,7,12,0.55)';
  ctx.fillRect(SIDEBAR_WIDTH, 0, CANVAS_WIDTH - SIDEBAR_WIDTH, CANVAS_HEIGHT);
  const w = 560;
  const h = 300;
  const x = SIDEBAR_WIDTH + (CANVAS_WIDTH - SIDEBAR_WIDTH - w) / 2;
  const y = (CANVAS_HEIGHT - h) / 2;
  dimPanel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.good;
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('★ EXIT REACHED!', x + w / 2, y + 56);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '17px sans-serif';
  const ms = timerNow(state.timer, now);
  ctx.fillText(`${state.level.name} — Time ${formatTime(ms)}  ·  Moves ${state.timer.moves}`, x + w / 2, y + 94);
  ctx.fillText(`Shards ${state.shardsHeld}/${state.items.shards.length}  ·  Snare penalties +${state.timer.penalties}s`, x + w / 2, y + 118);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14px sans-serif';
  const next = state.levelIndex + 1 < LEVELS.length ? `Next: ${LEVELS[state.levelIndex + 1].name}` : 'That was the last level.';
  ctx.fillText(next, x + w / 2, y + 146);
  const label = state.levelIndex + 1 < LEVELS.length ? 'NEXT LEVEL — ENTER' : 'SEE RESULTS — ENTER';
  const btn = button(ctx, x + w / 2 - 150, y + 176, 300, 48, label);
  void campaign;
  return { nextButton: btn };
}

export function renderCampaignDoneOverlay(ctx, campaign) {
  ctx.fillStyle = 'rgba(5,7,12,0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const w = 620;
  const h = 320;
  const x = (CANVAS_WIDTH - w) / 2;
  const y = (CANVAS_HEIGHT - h) / 2;
  dimPanel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('ALL SIX EMBERS LIT', x + w / 2, y + 58);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '18px sans-serif';
  ctx.fillText(`Total time ${formatTime(campaign.totalMs)}  ·  Total moves ${campaign.totalMoves}`, x + w / 2, y + 96);
  const totalShards = campaign.levelResults.reduce((sum, r) => sum + r.shards, 0);
  const totalPossible = campaign.levelResults.reduce((sum, r) => sum + r.shardTotal, 0);
  ctx.fillText(`Ember shards ${totalShards} / ${totalPossible} across 6 levels`, x + w / 2, y + 122);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14px sans-serif';
  ctx.fillText('Every level was timed and counted. Play again to beat your time.', x + w / 2, y + 152);
  const btn = button(ctx, x + w / 2 - 130, y + 186, 260, 48, 'PLAY AGAIN — ENTER');
  return { againButton: btn };
}
