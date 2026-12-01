// Keyboard input: WASD and arrows move, Shift or Space dashes, P pauses,
// R restarts from the game-over screen, Enter/Space starts from the title.
// The game reads a plain direction vector each step; nothing here knows the rules.
export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  dash: ['ShiftLeft', 'ShiftRight', 'Space'],
  pause: ['KeyP'],
  restart: ['KeyR'],
  start: ['Enter', 'Space'],
};

export function makeInput() {
  const down = new Set();
  const pressed = new Set(); // keys pressed since the last consume
  const input = {
    /** Unit-ish direction vector from the held movement keys. */
    direction() {
      let x = 0;
      let y = 0;
      if (KEYS.left.some((k) => down.has(k))) x -= 1;
      if (KEYS.right.some((k) => down.has(k))) x += 1;
      if (KEYS.up.some((k) => down.has(k))) y -= 1;
      if (KEYS.down.some((k) => down.has(k))) y += 1;
      if (x !== 0 && y !== 0) {
        const len = Math.hypot(x, y);
        x /= len;
        y /= len;
      }
      return { x, y };
    },
    dashHeld: () => KEYS.dash.some((k) => down.has(k)),
    /** True once per physical press; consumed by the caller. */
    wasPressed(names) {
      for (const name of names) {
        if (pressed.has(name)) {
          pressed.delete(name);
          return true;
        }
      }
      return false;
    },
    /** Feed a keydown from the page. Returns false when the game should ignore it. */
    keydown(code) {
      if (code === 'Space' || code.startsWith('Arrow')) return true; // page must not scroll
      return false;
    },
    attach() {
      window.addEventListener('keydown', (event) => {
        if (this.keydown(event.code)) event.preventDefault();
        if (!event.repeat) pressed.add(event.code);
        down.add(event.code);
      });
      window.addEventListener('keyup', (event) => down.delete(event.code));
      window.addEventListener('blur', () => down.clear());
    },
  };
  return input;
}
