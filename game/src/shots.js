// The screenshot scenes behind ?shot=start|play|dim|breath. Each one sets the real world
// to that point of a session — the ring turned, stars settled, the scene dimmed — so the frame
// is what a real session looks like at that moment, and the same seed always gives the same
// frame. The breath scene is staged mid-exhale, the circle half open.

import { BREATH, DIM_PER_STAR, BREATH_DIM, RING, STEP } from './config.js';
import { SCREEN_BREATH, SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

/** Settle the star in `slot` by turning the ring to it and settling it, the way a player would. */
function settleSlot(world, slot) {
  const targetStep = ((-slot % RING.slots) + RING.slots) % RING.slots;
  // Turn step by step, letting the ring ease all the way each time.
  while (world.state.step !== targetStep) {
    const direction = targetStep > world.state.step ? 1 : -1;
    world.turn(direction);
    for (let index = 0; index < 2 / STEP; index += 1) world.step(STEP, 0);
  }
  world.settle();
}

/** Turn the ring one step and let it ease all the way there. */
function turnOne(world) {
  world.turn(1);
  for (let index = 0; index < 2 / STEP; index += 1) world.step(STEP, 0);
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    world.begin();
    settleSlot(world, 1);
    // Turn on one step, so the cradle holds a plain petal and the hint reads as play.
    turnOne(world);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dim') {
    world.begin();
    settleSlot(world, 1);
    settleSlot(world, 4);
    turnOne(world);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breath') {
    world.begin();
    settleSlot(world, 1);
    settleSlot(world, 4);
    settleSlot(world, 6);
    // Halfway through the first exhale: the circle is open and the cue reads at a glance.
    world.state.breathTime = BREATH.inSeconds + BREATH.outSeconds / 2;
    world.state.breathPhase = 'out';
    world.state.breathProgress = 0.5;
    world.state.dim = Math.min(1, 3 * DIM_PER_STAR + BREATH_DIM * 2);
    return { screen: SCREEN_BREATH };
  }
  if (name === 'night') return { screen: SCREEN_NIGHT };
  // Any other name (or 'start') is the bright opening, ring at rest.
  world.state.screen = SCREEN_TITLE;
  return { screen: SCREEN_TITLE };
}
