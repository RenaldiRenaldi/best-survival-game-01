import { WIDTH, HEIGHT } from './config.js';

/** Keyboard state and a one-shot action queue; mouse coordinates use the logical canvas. */
export function createInput(canvas) {
  const keys = new Set(), actions = [];
  const pointer = { x: 640, y: 400 };
  window.addEventListener('keydown', event => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    if (!event.repeat) actions.push({ type: 'key', code: event.code, shift:event.shiftKey });
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  function locate(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) / rect.width * WIDTH;
    pointer.y = (event.clientY - rect.top) / rect.height * HEIGHT;
  }
  canvas.addEventListener('pointermove', locate);
  canvas.addEventListener('pointerdown', event => { locate(event); actions.push({ type: 'click', ...pointer }); });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  return {
    pointer,
    takeActions() { return actions.splice(0); },
    direction() {
      return {
        x: Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')),
        y: Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')),
        gather: keys.has('KeyE'), attack: keys.has('Space'),
      };
    },
  };
}
