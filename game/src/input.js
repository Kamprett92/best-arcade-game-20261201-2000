// Keyboard + mouse input for Ember Harvest. The skiff steers with the
// arrow keys / A D, or follows the mouse; Space starts and restarts, P
// pauses, M mutes. All state is polled each frame by the world update.

const keys = new Set();
let mouseX = null;
let mouseActive = false;

export function initInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    mouseActive = true;
    keys.add('PointerDown');
  });
  canvas.addEventListener('pointerup', () => keys.delete('PointerDown'));
}

export function axis() {
  let value = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) value -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) value += 1;
  return value;
}

export function mouseSteer() {
  return mouseActive ? mouseX : null;
}

export function pressed(code) {
  return keys.has(code);
}

export function consume(code) {
  if (!keys.has(code)) return false;
  keys.delete(code);
  return true;
}

export function clearTransient() {
  keys.delete('Space');
  keys.delete('KeyR');
  keys.delete('KeyP');
  keys.delete('KeyM');
  keys.delete('PointerDown');
}
