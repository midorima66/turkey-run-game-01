// Keyboard, mouse and touch input, read once per frame as a small set of actions.
// The game only needs: jump, duck/hide (held), confirm (start / restart) and pause.

export const ACTION_JUMP = 1;
export const ACTION_DUCK = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let pointerDuck = false;

  function onKeyDown(event) {
    if (JUMP_KEYS.has(event.code)) {
      held.add('jump');
      queued |= ACTION_JUMP | ACTION_CONFIRM;
      event.preventDefault();
    } else if (DUCK_KEYS.has(event.code)) {
      held.add('duck');
      event.preventDefault();
    } else if (CONFIRM_KEYS.has(event.code)) {
      queued |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (PAUSE_KEYS.has(event.code)) {
      queued |= ACTION_PAUSE;
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    if (JUMP_KEYS.has(event.code)) held.delete('jump');
    if (DUCK_KEYS.has(event.code)) held.delete('duck');
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const y = event.clientY - rect.top;
    // Tapping the lower half ducks / hides; tapping the upper half jumps (and confirms).
    if (y > rect.height * 0.55) {
      pointerDuck = true;
      queued |= ACTION_DUCK;
    } else {
      queued |= ACTION_JUMP | ACTION_CONFIRM;
    }
    event.preventDefault();
  }

  function onPointerUp() {
    pointerDuck = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** Is the duck / hide control held right now (key or touch)? */
    duckHeld() {
      return held.has('duck') || pointerDuck;
    },
    /** Actions pressed since the last read; reading clears the queue. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
  };
}
