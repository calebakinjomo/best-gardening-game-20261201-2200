// Keyboard and pointer input. Held keys steer the gardener; one-shot presses (end day,
// pause, confirm, tool keys 1-5) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice. Pointer clicks are
// reported with field coordinates for the loop to resolve against plots, the stall and HUD.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_SELL = 8;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const END_DAY = new Set(['KeyN']);
const SELL = new Set(['KeyB']);
const TOOL_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4 };

export function createInput(canvas) {
  const keys = { up: false, down: false, left: false, right: false };
  let actions = 0;
  let toolKey = -1;
  let click = null;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) keys.up = true;
    else if (DOWN.has(event.code)) keys.down = true;
    else if (LEFT.has(event.code)) keys.left = true;
    else if (RIGHT.has(event.code)) keys.right = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (END_DAY.has(event.code)) { if (!event.repeat) actions |= ACTION_END_DAY; }
    else if (SELL.has(event.code)) { if (!event.repeat) actions |= ACTION_SELL; }
    else if (event.code in TOOL_KEYS) { if (!event.repeat) toolKey = TOOL_KEYS[event.code]; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) keys.up = false;
    else if (DOWN.has(event.code)) keys.down = false;
    else if (LEFT.has(event.code)) keys.left = false;
    else if (RIGHT.has(event.code)) keys.right = false;
  });
  window.addEventListener('blur', () => {
    keys.up = keys.down = keys.left = keys.right = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = { x: (event.clientX - rect.left) * (1280 / rect.width), y: (event.clientY - rect.top) * (720 / rect.height) };
  });

  return {
    /** Gardener steering: -1, 0 or 1 on each axis. */
    direction() {
      return { x: (keys.right ? 1 : 0) - (keys.left ? 1 : 0), y: (keys.down ? 1 : 0) - (keys.up ? 1 : 0) };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeToolKey() {
      const taken = toolKey;
      toolKey = -1;
      return taken;
    },
    /** The latest pointer click in 1280x720 field coordinates, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
