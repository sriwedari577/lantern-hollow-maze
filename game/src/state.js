// Game state. One job: build one level's full state from its seed,
// hold the campaign totals, and move between title / play / results.

import { LEVELS } from './config.js';
import { mulberry32 } from './rng.js';
import { generateMaze, addLoops, cellKey } from './maze.js';
import { placeCollectibles } from './collectibles.js';
import { createFog, revealAround } from './fog.js';
import { createTimer } from './timer.js';
import { validateLevel, solveMazeAvoiding } from './solver.js';

export const SCREENS = { TITLE: 'title', PLAYING: 'playing', LEVEL_DONE: 'level-done', CAMPAIGN_DONE: 'campaign-done' };

export function buildLevel(levelIndex) {
  const level = LEVELS[levelIndex];
  const start = { x: 0, y: 0 };
  const goal = { x: level.cols - 1, y: level.rows - 1 };
  // Retry with a shifted seed until every key is reachable without
  // passing a shut gate: a level that cannot be won is never shipped.
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const rand = mulberry32(level.seed + attempt * 7919);
    const maze = generateMaze(level.cols, level.rows, rand);
    addLoops(maze, Math.floor((level.cols * level.rows) / 5), rand);
    const items = placeCollectibles(maze, level, start, goal);
    const gateKeys = new Set(items.gates.map((g) => cellKey(g.x, g.y)));
    const keysReachable = items.keys.every(
      (key) => solveMazeAvoiding(maze, start, key, gateKeys) !== null,
    );
    if (!keysReachable) continue;
    const validation = validateLevel(maze, start, goal, [
      ...items.shards,
      ...items.keys,
      ...items.gates,
    ]);
    if (!validation.solvable) continue;
    return finishBuild(levelIndex, level, maze, start, goal, items, validation);
  }
  // Last resort: the first attempt's layout, gates removed.
  const rand = mulberry32(level.seed);
  const maze = generateMaze(level.cols, level.rows, rand);
  addLoops(maze, Math.floor((level.cols * level.rows) / 5), rand);
  const items = placeCollectibles(maze, level, start, goal);
  items.gates = [];
  const validation = validateLevel(maze, start, goal, [...items.shards, ...items.keys]);
  return finishBuild(levelIndex, level, maze, start, goal, items, validation);
}

function finishBuild(levelIndex, level, maze, start, goal, items, validation) {
  const fog = createFog(level.cols, level.rows);
  const state = {
    levelIndex,
    level,
    maze,
    start,
    goal,
    items,
    fog,
    validation,
    player: { x: 0, y: 0, px: 0, py: 0, facing: 'east' },
    keysHeld: 0,
    shardsHeld: 0,
    timer: createTimer(),
    pathQueue: [],
    shakeUntil: 0,
    flashMessage: '',
    flashUntil: 0,
    screen: SCREENS.PLAYING,
  };
  revealAround(fog, state.player, maze);
  return state;
}

export function createCampaign() {
  return {
    levelIndex: 0,
    screen: SCREENS.TITLE,
    levelState: null,
    totalShards: 0,
    totalMoves: 0,
    totalMs: 0,
    bestMs: null,
    levelResults: [],
  };
}

export function startCampaign(campaign) {
  campaign.levelIndex = 0;
  campaign.totalShards = 0;
  campaign.totalMoves = 0;
  campaign.totalMs = 0;
  campaign.levelResults = [];
  campaign.levelState = buildLevel(0);
  campaign.screen = SCREENS.PLAYING;
  return campaign.levelState;
}

export function advanceLevel(campaign) {
  campaign.levelIndex += 1;
  if (campaign.levelIndex >= LEVELS.length) {
    campaign.screen = SCREENS.CAMPAIGN_DONE;
    campaign.levelState = null;
    return null;
  }
  campaign.levelState = buildLevel(campaign.levelIndex);
  campaign.screen = SCREENS.PLAYING;
  return campaign.levelState;
}
