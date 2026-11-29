// The session's rules and state, with no drawing and no browser in it: the moonring's slow
// turn, the three star motes that rest in the cradle, the dimming and quieting that follow
// them, and the closing breathing cue. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing about screens
// or sound. Nothing here allocates after createWorld returns.
//
// One session: the ring holds eight petal tiles. Three of them carry a star mote. The player
// turns the ring (one slow step at a time) until a star mote sits under the cradle at the top,
// then settles it there. Each settled star lights one lullaby star, dims the scene a little
// more and quiets the hum a little more. After the third star the session closes on three
// slow breaths, then the moon sleeps. There is no score, no timer, no fail state.

import { BREATH, DIM_PER_STAR, BREATH_DIM, RING, STAR_SLOTS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_NIGHT = 'night';

export const EVENT_SETTLED = 1;
export const EVENT_NOT_YET = 2;
export const EVENT_BREATH_DONE = 4;

export function createWorld() {
  const tiles = [];
  for (let slot = 0; slot < RING.slots; slot += 1) {
    tiles.push({ slot, star: STAR_SLOTS.includes(slot), settled: false });
  }
  const state = {
    tiles,
    /** Whole steps the ring has turned; the angle is step * stepAngle, eased in the renderer. */
    step: 0,
    angle: 0,
    targetAngle: 0,
    /** The tile currently under the cradle, or -1 when the ring is between steps. */
    cradleTile: -1,
    litStars: 0,
    /** 0 at the bright start, 1 at the dimmest end. */
    dim: 0,
    screen: SCREEN_TITLE,
    /** Seconds into the breathing cue; a breath is inSeconds + outSeconds. */
    breathTime: 0,
    breathsDone: 0,
    /** The phase of the current breath: 'in' or 'out'. */
    breathPhase: 'in',
    /** 0 to 1 through the current inhale or exhale. */
    breathProgress: 0,
    /** A soft wobble when the player tries to settle a plain tile. */
    wobble: 0,
    elapsed: 0,
  };

  /** The tile resting under the cradle for the ring's current step. */
  function tileAtCradle() {
    const slot = ((-state.step % RING.slots) + RING.slots) % RING.slots;
    return tiles[slot];
  }

  function reset() {
    for (const tile of tiles) tile.settled = false;
    state.step = 0;
    state.angle = 0;
    state.targetAngle = 0;
    state.cradleTile = -1;
    state.litStars = 0;
    state.dim = 0;
    state.screen = SCREEN_TITLE;
    state.breathTime = 0;
    state.breathsDone = 0;
    state.breathPhase = 'in';
    state.breathProgress = 0;
    state.wobble = 0;
    state.elapsed = 0;
  }

  function begin() {
    state.screen = SCREEN_PLAY;
    state.cradleTile = tileAtCradle().slot;
  }

  function turn(direction) {
    if (state.screen !== SCREEN_PLAY) return;
    if (direction === 0) return;
    state.step += direction;
    state.targetAngle = state.step * RING.stepAngle;
    state.cradleTile = -1;
  }

  function settle() {
    if (state.screen !== SCREEN_PLAY) return 0;
    const tile = tileAtCradle();
    if (!tile.star || tile.settled) {
      state.wobble = 1;
      return EVENT_NOT_YET;
    }
    tile.settled = true;
    state.litStars += 1;
    state.dim = Math.min(1, state.litStars * DIM_PER_STAR + (state.litStars === 3 ? BREATH_DIM : 0));
    if (state.litStars >= 3) {
      state.screen = SCREEN_BREATH;
      state.breathTime = 0;
      state.breathsDone = 0;
      state.breathPhase = 'in';
      state.breathProgress = 0;
      state.dim = Math.min(1, state.dim + BREATH_DIM);
    }
    return EVENT_SETTLED;
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (turn left, still, turn right). The ring eases
   * toward its target angle at a gentle pace; nothing here ever jumps or snaps.
   */
  function step(dt, direction) {
    let events = 0;
    state.elapsed += dt;
    if (state.wobble > 0) state.wobble = Math.max(0, state.wobble - dt * 1.5);

    if (direction !== 0 && state.screen === SCREEN_PLAY) {
      // A held key turns the ring one step, then waits for the ring to catch up.
      if (Math.abs(state.targetAngle - state.angle) < 0.02) turn(direction);
    }

    const diff = state.targetAngle - state.angle;
    const move = RING.ease * dt;
    state.angle += Math.abs(diff) <= move ? diff : Math.sign(diff) * move;
    if (Math.abs(state.targetAngle - state.angle) < 0.001 && state.screen === SCREEN_PLAY) {
      state.cradleTile = tileAtCradle().slot;
    }

    if (state.screen === SCREEN_BREATH) {
      state.breathTime += dt;
      const cycle = BREATH.inSeconds + BREATH.outSeconds;
      const inCycle = state.breathTime % cycle;
      state.breathPhase = inCycle < BREATH.inSeconds ? 'in' : 'out';
      state.breathProgress =
        state.breathPhase === 'in'
          ? inCycle / BREATH.inSeconds
          : (inCycle - BREATH.inSeconds) / BREATH.outSeconds;
      const done = Math.floor(state.breathTime / cycle);
      if (done >= BREATH.count) {
        state.screen = SCREEN_NIGHT;
        state.breathsDone = BREATH.count;
        events |= EVENT_BREATH_DONE;
      } else {
        state.breathsDone = done;
      }
    }
    return events;
  }

  reset();
  return { state, reset, begin, turn, settle, step, tileAtCradle };
}
