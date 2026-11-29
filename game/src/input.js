// Keyboard and pointer input. Held keys give a steering direction; one-shot presses (begin,
// settle a star, restart) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Dragging sideways turns the ring:
// a slow drag of one tile's width is one step, so the ring never spins fast.

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const RESTART = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);

export function createInput(target, onStep) {
  let left = false;
  let right = false;
  let actions = 0;
  let dragging = false;
  let dragStartX = 0;
  let dragSteps = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
  });

  target.addEventListener('pointerdown', (event) => {
    dragging = true;
    dragStartX = event.clientX;
    dragSteps = 0;
    target.setPointerCapture(event.pointerId);
  });
  target.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const moved = event.clientX - dragStartX;
    // One ring step per 90 pixels of drag, in either direction.
    const steps = Math.trunc(moved / 90);
    if (steps !== dragSteps) {
      onStep(steps - dragSteps);
      dragSteps = steps;
    }
  });
  target.addEventListener('pointerup', (event) => {
    if (!dragging) return;
    dragging = false;
    // A tap (no real drag) is a confirm: begin, or settle the star under the cradle.
    if (Math.abs(event.clientX - dragStartX) < 8) actions |= ACTION_CONFIRM;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
