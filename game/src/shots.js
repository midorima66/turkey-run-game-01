// The screenshot scenes behind ?shot=start|play|kitchen|caught|escaped. Each one plays the
// real rules forward from a fresh world, steered by a simple autopilot (jump the low things,
// duck the knives, hide in the hay when the farmer is close), so the frame is what a short
// game really looks like and the same seed always gives the same frame.

import { FIELD, OBSTACLE, STEP, TURKEY } from './config.js';
import { EVENT_OVER, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 16;
const KITCHEN_SECONDS = 10;
const END_LIMIT_SECONDS = 120;
/** How far ahead, in seconds, the autopilot checks each way it could move. */
const HORIZON_PLAY = 0.55;
const HORIZON_END = 0.16;
const SAMPLE = 1 / 30;

/** Seconds until `obstacle` reaches the turkey (Infinity when already past). */
function timeToReach(state, obstacle) {
  if (!obstacle) return Infinity;
  const gap = obstacle.x - (TURKEY.x + TURKEY.width);
  const speed = state.scrollSpeed + (obstacle.kind === KIND_KNIFE ? OBSTACLE.knife.extraSpeed : 0);
  return gap / Math.max(1, speed);
}

/** The nearest active obstacle of a given kind ahead of the turkey, if any. */
function nearestOf(state, kinds) {
  let best = null;
  for (const obstacle of state.obstacles) {
    if (!obstacle.active || !kinds.includes(obstacle.kind)) continue;
    if (obstacle.x + obstacle.width < TURKEY.x) continue;
    if (best === null || obstacle.x < best.x) best = obstacle;
  }
  return best;
}

/**
 * Steer the turkey: jump when a low obstacle is close, duck when a knife is close, hide in
 * the hay when the farmer is breathing down the turkey's neck. Knives and low obstacles are
 * judged separately, so the pilot never jumps into a blade that is right behind a fence.
 * Only obstacles still ahead of the turkey count (a negative time means it already
 * passed): jumping for one of those is a wasted jump. Returns { jump, duckHeld }.
 */
export function autopilot(state, horizon) {
  const turkey = state.turkey;
  if (turkey.hidden) {
    return { jump: false, duckHeld: state.farmerGap < 260 };
  }
  const low = nearestOf(state, [KIND_OVEN, KIND_FENCE]);
  const knife = nearestOf(state, [KIND_KNIFE]);
  const hay = nearestOf(state, [KIND_HAY]);
  const lowIn = timeToReach(state, low);
  const knifeIn = timeToReach(state, knife);
  const hayIn = timeToReach(state, hay);

  if (knife && knifeIn > 0 && knifeIn < horizon && lowIn > 0.38) {
    return { jump: false, duckHeld: true };
  }
  if (hay && hayIn > 0 && state.farmerGap < 170 && hayIn < horizon) {
    return { jump: false, duckHeld: true };
  }
  if (low && turkey.air === 0 && lowIn > 0 && lowIn < 0.34) {
    return { jump: true, duckHeld: false };
  }
  return { jump: false, duckHeld: false };
}

/** Run the world forward for `seconds`, steering with the autopilot. */
function playForward(world, seconds, horizon) {
  for (let index = 0; index < seconds / STEP; index += 1) {
    const events = world.step(STEP, autopilot(world.state, horizon), false);
    if (events & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play, kitchen, caught or escaped) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playForward(world, PLAY_SECONDS, HORIZON_PLAY);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    world.state.distance = 950;
    world.state.stageIndex = 2;
    world.state.scrollSpeed = 320 + 34 * 2;
    playForward(world, KITCHEN_SECONDS, HORIZON_PLAY);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'caught') {
    world.state.lives = 1;
    world.state.farmerGap = 70;
    playForward(world, END_LIMIT_SECONDS, HORIZON_END);
    if (!world.state.over) {
      // The hurried pilot survived: force the catch for the end-screen frame.
      world.state.over = 'caught';
      world.state.lives = 0;
      world.state.farmerGap = 0;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  if (name === 'escaped') {
    world.state.distance = 1980;
    world.state.stageIndex = 3;
    playForward(world, 6, HORIZON_PLAY);
    return { screen: world.state.over === 'escaped' ? SCREEN_ESCAPED : SCREEN_PLAY, best: world.state.score };
  }
  // Any other name is the title scene.
  for (let index = 0; index < START_SECONDS / STEP; index += 1) {
    world.step(STEP, { jump: false, duckHeld: false }, true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
