// Bootstrap and game loop. One job: own the canvas, the campaign, the
// frame loop, and the transitions between title, play and results.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { createCampaign, startCampaign, advanceLevel, buildLevel, SCREENS } from './state.js';
import { renderMaze } from './render.js';
import { renderHud } from './hud.js';
import { renderTitleOverlay, renderLevelDoneOverlay, renderCampaignDoneOverlay } from './overlays.js';
import { bindInput } from './input.js';
import { advanceQueuedStep, finishLevel, reachedExit } from './movement.js';
import { startTimer, stopTimer, timerNow } from './timer.js';
import { playWin, playClick, unlockAudio } from './audio.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');

const campaign = createCampaign();
campaign.previewState = buildLevel(0);
let geometry = null;
let paused = false;
let overlayButtons = {};
let lastQueuedAt = 0;
let lastStatus = '';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShotPreset(campaign, shot);
}

function currentState() {
  return campaign.levelState;
}

function announce(text) {
  if (text === lastStatus) return;
  lastStatus = text;
  statusEl.textContent = text;
}

function onConfirm(now) {
  unlockAudio();
  if (campaign.screen === SCREENS.TITLE) {
    startCampaign(campaign);
    startTimer(campaign.levelState.timer, now);
    playClick();
  } else if (campaign.screen === SCREENS.LEVEL_DONE) {
    const finished = campaign.levelState;
    campaign.totalShards += finished.shardsHeld;
    campaign.totalMoves += finished.timer.moves;
    campaign.totalMs += timerNow(finished.timer, now);
    campaign.levelResults.push({
      name: finished.level.name,
      ms: timerNow(finished.timer, now),
      moves: finished.timer.moves,
      shards: finished.shardsHeld,
      shardTotal: finished.items.shards.length,
    });
    const next = advanceLevel(campaign);
    if (next) startTimer(next.timer, now);
    playClick();
  } else if (campaign.screen === SCREENS.CAMPAIGN_DONE) {
    startCampaign(campaign);
    startTimer(campaign.levelState.timer, now);
    playClick();
  }
}

function onPause(now) {
  const state = currentState();
  if (!state || campaign.screen !== SCREENS.PLAYING) return;
  paused = !paused;
  if (paused) stopTimer(state.timer, now);
  else startTimer(state.timer, now);
}

function onRestart(now) {
  const state = currentState();
  if (!state) return;
  campaign.levelState = buildLevel(state.levelIndex);
  campaign.screen = SCREENS.PLAYING;
  paused = false;
  startTimer(campaign.levelState.timer, now);
}

function onCanvasClick(px, py, now) {
  for (const name of Object.keys(overlayButtons)) {
    const btn = overlayButtons[name];
    if (btn && px >= btn.x && px <= btn.x + btn.w && py >= btn.y && py <= btn.y + btn.h) {
      onConfirm(now);
      return true;
    }
  }
  return false;
}

bindInput(canvas, {
  getState: currentState,
  isPaused: () => paused,
  getGeometry: () => geometry,
  onMoved: () => {},
  onConfirm,
  onPause,
  onRestart,
  onCanvasClick,
  onMute: (muted) => announce(muted ? 'Sound muted.' : 'Sound on.'),
});

function frame(now) {
  const state = currentState();
  if (state && campaign.screen === SCREENS.PLAYING && !paused) {
    if (state.pathQueue.length > 0 && now - lastQueuedAt >= 100) {
      lastQueuedAt = now;
      advanceQueuedStep(state, now);
    }
    if (reachedExit(state)) {
      finishLevel(state, now);
      campaign.screen = SCREENS.LEVEL_DONE;
      playWin();
    }
  }

  if (campaign.screen === SCREENS.CAMPAIGN_DONE) {
    // The campaign is over and levelState is null: show the results
    // panel over the preview maze. (Previously this branch was inside
    // the `state` block, so the panel could never render.)
    geometry = renderMaze(ctx, campaign.previewState, now);
    renderHud(ctx, campaign, campaign.previewState, now);
    overlayButtons = renderCampaignDoneOverlay(ctx, campaign);
  } else if (state) {
    geometry = renderMaze(ctx, state, now);
    renderHud(ctx, campaign, state, now);
    if (campaign.screen === SCREENS.LEVEL_DONE) {
      overlayButtons = renderLevelDoneOverlay(ctx, campaign, state, now);
    } else if (campaign.screen === SCREENS.CAMPAIGN_DONE) {
      overlayButtons = renderCampaignDoneOverlay(ctx, campaign);
    } else if (campaign.screen === SCREENS.TITLE) {
      overlayButtons = renderTitleOverlay(ctx, now);
    } else {
      overlayButtons = {};
      if (paused) {
        ctx.fillStyle = 'rgba(5,7,12,0.6)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.fillStyle = '#eef1f8';
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED — press P to resume', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
      }
      if (state.flashMessage && now < state.flashUntil) {
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(state.flashMessage, 308 + 482, 30);
      }
    }
    announce(`Level ${state.levelIndex + 1}, ${state.timer.moves} moves.`);
  } else {
    geometry = renderMaze(ctx, campaign.previewState, now);
    renderHud(ctx, campaign, campaign.previewState, now);
    overlayButtons = renderTitleOverlay(ctx, now);
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
