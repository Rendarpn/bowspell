// BOWSPELL mouse and keyboard: the aim point follows the mouse or the arrow
// keys, a click or SPACE looses an arrow at the aim, ENTER confirms a button.
// Clicks are queued with their canvas coordinates so the loop can tell a
// button press from a shot, and a press between frames is never lost.
import { CONFIG } from './config.js';

const AIM_STEP = 26;

export function createInput(canvas) {
  const aim = { x: CONFIG.canvas.width / 2, y: CONFIG.canvas.height / 2 };
  const clicks = [];
  let looseKeys = 0;
  let confirms = 0;

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CONFIG.canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * CONFIG.canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'ArrowLeft') aim.x = Math.max(0, aim.x - AIM_STEP);
    else if (event.code === 'ArrowRight') aim.x = Math.min(CONFIG.canvas.width, aim.x + AIM_STEP);
    else if (event.code === 'ArrowUp') aim.y = Math.max(0, aim.y - AIM_STEP);
    else if (event.code === 'ArrowDown') aim.y = Math.min(CONFIG.canvas.height, aim.y + AIM_STEP);
    else if (event.code === 'Space') {
      if (!event.repeat) looseKeys += 1;
    } else if (event.code === 'Enter') {
      if (!event.repeat) confirms += 1;
    } else return;
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = toCanvas(event);
    aim.x = point.x;
    aim.y = point.y;
  });

  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toCanvas(event));
  });

  return {
    aim,
    /** The next click point, or null. */
    takeClick() {
      return clicks.shift() || null;
    },
    /** The next loose request: a click point, or the aim point for SPACE. */
    takeLoose() {
      const click = clicks.shift();
      if (click) return click;
      if (looseKeys > 0) {
        looseKeys -= 1;
        return { x: aim.x, y: aim.y };
      }
      return null;
    },
    /** ENTER presses since the last call. */
    takeConfirm() {
      const taken = confirms;
      confirms = 0;
      return taken;
    },
  };
}
