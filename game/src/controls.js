// Keyboard, mouse and touch controls for Pipkin. Held keys steer nothing
// here — Pipkin always runs forward — so the keys are verbs instead: jump,
// slide, dash. One-shot presses (confirm, pause, mute) are queued as bit
// flags and taken once by the loop, so a press between frames is never lost.
export const ACT_JUMP = 1;
export const ACT_SLIDE = 2;
export const ACT_DASH = 4;
export const ACT_CONFIRM = 8;
export const ACT_PAUSE = 16;
export const ACT_MUTE = 32;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);
const CONFIRM_KEYS = new Set(['Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function makeControls(target) {
  let queued = 0;

  window.addEventListener('keydown', (event) => {
    if (JUMP_KEYS.has(event.code)) {
      if (!event.repeat) queued |= ACT_JUMP | ACT_CONFIRM;
    } else if (SLIDE_KEYS.has(event.code)) {
      if (!event.repeat) queued |= ACT_SLIDE;
    } else if (DASH_KEYS.has(event.code)) {
      if (!event.repeat) queued |= ACT_DASH;
    } else if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) queued |= ACT_CONFIRM;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) queued |= ACT_PAUSE;
    } else if (MUTE_KEYS.has(event.code)) {
      if (!event.repeat) queued |= ACT_MUTE;
    } else {
      return;
    }
    event.preventDefault();
  });

  // Tap the left half to jump, the right half to dash; a tap on a menu
  // screen just confirms. Sliding is keyboard-only on purpose: the two
  // big touch verbs are the ones a run needs most.
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    const fraction = (event.clientX - rect.left) / rect.width;
    if (fraction < 0.5) queued |= ACT_JUMP | ACT_CONFIRM;
    else queued |= ACT_DASH | ACT_CONFIRM;
  });

  return {
    /** The one-shot presses since the last call, as ACT_* flags. */
    take() {
      const taken = queued;
      queued = 0;
      return taken;
    },
  };
}
