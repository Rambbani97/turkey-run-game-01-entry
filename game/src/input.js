// Keyboard and mouse, read as actions: each action is a bit the caller takes once,
// so a held key never double-fires a jump and a click never restarts twice.

export const ACTION_JUMP = 1;
export const ACTION_DASH = 2;
export const ACTION_HIDE = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_MUTE = 32;

const JUMP_KEYS = new Set([' ', 'ArrowUp', 'w', 'W']);
const DASH_KEYS = new Set(['Shift', 'x', 'X']);
const DUCK_KEYS = new Set(['ArrowDown', 's', 'S']);
const HIDE_KEYS = new Set(['e', 'E']);
const CONFIRM_KEYS = new Set([' ', 'Enter']);
const PAUSE_KEYS = new Set(['p', 'P', 'Escape']);
const MUTE_KEYS = new Set(['m', 'M']);

export function createInput(canvas) {
  let held = 0;
  let queued = 0;

  function keyName(event) {
    return event.key === ' ' ? ' ' : event.key;
  }

  function onKeyDown(event) {
    const key = keyName(event);
    if (JUMP_KEYS.has(key) || CONFIRM_KEYS.has(key) || DASH_KEYS.has(key) || HIDE_KEYS.has(key) || PAUSE_KEYS.has(key) || MUTE_KEYS.has(key) || DUCK_KEYS.has(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    if (JUMP_KEYS.has(key)) queued |= ACTION_JUMP;
    if (DASH_KEYS.has(key)) queued |= ACTION_DASH;
    if (HIDE_KEYS.has(key)) queued |= ACTION_HIDE;
    if (CONFIRM_KEYS.has(key)) queued |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(key)) queued |= ACTION_PAUSE;
    if (MUTE_KEYS.has(key)) queued |= ACTION_MUTE;
    if (DUCK_KEYS.has(key)) held |= 1;
  }

  function onKeyUp(event) {
    if (DUCK_KEYS.has(keyName(event))) held &= ~1;
  }

  function onPointerDown(event) {
    event.preventDefault();
    queued |= ACTION_JUMP | ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** The actions queued since the last take, then cleared. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** True while a duck key is held down. */
    duckHeld() { return (held & 1) !== 0; },
  };
}
