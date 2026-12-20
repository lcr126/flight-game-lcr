// Keyboard and mouse: arrows (or WASD) fly, mouse steers too, Space/click starts,
// P pauses, M mutes, R restarts after the sortie ends.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let mouseActive = false;
  let mouseDown = false;

  function key(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }
  window.addEventListener('keydown', (e) => {
    const k = key(e);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === ' ' || k === 'Enter') actions |= ACTION_CONFIRM;
    if (k === 'p' || k === 'Escape') actions |= ACTION_PAUSE;
    if (k === 'm') actions |= ACTION_MUTE;
    if (k === 'r') actions |= ACTION_RESTART;
  });
  window.addEventListener('keyup', (e) => keys.delete(key(e)));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = (e.clientX - r.left) / Math.max(1, r.width);
    mouseY = (e.clientY - r.top) / Math.max(1, r.height);
    mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    mouseDown = true;
    const r = canvas.getBoundingClientRect();
    mouseX = (e.clientX - r.left) / Math.max(1, r.width);
    mouseY = (e.clientY - r.top) / Math.max(1, r.height);
    mouseActive = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
    // -1..1 roll (bank), -1..1 pitch (climb positive), throttle 0..1.
    // Keyboard holds the stick; the mouse leans it gently when it moves.
    controls(throttle) {
      let roll = 0;
      let pitch = 0;
      if (keys.has('ArrowLeft') || keys.has('a')) roll -= 1;
      if (keys.has('ArrowRight') || keys.has('d')) roll += 1;
      if (keys.has('ArrowUp') || keys.has('w')) pitch += 1;
      if (keys.has('ArrowDown') || keys.has('s')) pitch -= 1;
      if (mouseActive && !keys.size) {
        roll += Math.max(-1, Math.min(1, (mouseX - 0.5) * 2.4));
        pitch += Math.max(-1, Math.min(1, (0.5 - mouseY) * 2.0));
      }
      let next = throttle;
      if (keys.has('Shift')) next = Math.min(1, next + 0.9 * (1 / 60));
      if (keys.has('Control')) next = Math.max(0, next - 0.9 * (1 / 60));
      if (mouseDown) next = Math.min(1, next + 0.4 * (1 / 60));
      return { roll: Math.max(-1, Math.min(1, roll)), pitch: Math.max(-1, Math.min(1, pitch)), throttle: next };
    },
  };
}
