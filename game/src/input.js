// Keyboard and mouse input. Movement keys are held; action keys are edge-triggered
// and consumed once per frame by the game loop.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_ATTACK = 4;
export const ACTION_EAT_BERRY = 8;
export const ACTION_EAT_COOKED = 16;
export const ACTION_BUILD_FIRE = 32;
export const ACTION_BUILD_FENCE = 64;
export const ACTION_COOK = 128;
export const ACTION_MUTE = 256;

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let click = null;

  function keyDown(event) {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (event.repeat) return;
    held.add(key);
    if (key === ' ' || key === 'enter') queued |= ACTION_CONFIRM | ACTION_ATTACK;
    else if (key === 'p' || key === 'escape') queued |= ACTION_PAUSE;
    else if (key === '1') queued |= ACTION_EAT_BERRY;
    else if (key === '2') queued |= ACTION_EAT_COOKED;
    else if (key === '3') queued |= ACTION_BUILD_FIRE;
    else if (key === '4') queued |= ACTION_BUILD_FENCE;
    else if (key === 'c') queued |= ACTION_COOK;
    else if (key === 'm') queued |= ACTION_MUTE;
  }
  function keyUp(event) {
    held.delete(event.key.toLowerCase());
  }
  function mouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    queued |= ACTION_CONFIRM | ACTION_ATTACK;
  }
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousedown', mouseDown);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** -1, 0 or 1 on each axis, from WASD or the arrow keys. */
    direction() {
      let x = 0;
      let y = 0;
      if (held.has('a') || held.has('arrowleft')) x -= 1;
      if (held.has('d') || held.has('arrowright')) x += 1;
      if (held.has('w') || held.has('arrowup')) y -= 1;
      if (held.has('s') || held.has('arrowdown')) y += 1;
      return { x, y };
    },
    /** The action bits queued since the last call, then cleared. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** The last click in canvas pixels, or null; consumed by reading. */
    takeClick() {
      const point = click;
      click = null;
      return point;
    },
  };
}
