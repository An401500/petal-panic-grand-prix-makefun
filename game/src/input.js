// Keyboard + mouse/touch: arrows/WASD drive, Shift drifts, Space uses
// the item. On-screen pedals appear for pointer driving.

export function makeInput(canvas) {
  const keys = new Set();
  const state = { steer: 0, throttle: 0, drift: false, itemPressed: false, anyKey: false };
  const pointers = new Map();

  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'Space' && !keys.has('Space')) state.itemPressed = true;
    keys.add(e.code);
    state.anyKey = true;
  });
  addEventListener('keyup', (e) => keys.delete(e.code));

  canvas.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    state.anyKey = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  const release = (e) => pointers.delete(e.pointerId);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  function poll(viewW, viewH) {
    let steer = 0, throttle = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) steer -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) steer += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) throttle += 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) throttle -= 1;
    state.drift = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyK');
    // pointer pedals: left/right thirds steer, top/bottom throttle
    for (const p of pointers.values()) {
      const nx = p.x / innerWidth, ny = p.y / innerHeight;
      if (nx < 0.3) steer -= 1; else if (nx > 0.7) steer += 1;
      throttle += ny < 0.55 ? 1 : -1;
    }
    state.steer = Math.max(-1, Math.min(1, steer));
    state.throttle = Math.max(-1, Math.min(1, throttle));
    return state;
  }
  return { state, poll, keys };
}
