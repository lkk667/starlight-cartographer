// Keyboard and mouse for Starlight Cartographer. The game reads this once a
// frame and turns it into a steering intent for the world; the renderer reads
// the mouse position to draw the waypoint marker.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: null },
    anyKey: false,
  };
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    input.keys.add(event.key.toLowerCase());
    input.anyKey = true;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.clicked = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });
  return input;
}

/** Turn the current keys into the steering shape stepWorld wants. */
export function readSteer(input) {
  const k = input.keys;
  const turn = (k.has('a') || k.has('arrowleft') ? -1 : 0) + (k.has('d') || k.has('arrowright') ? 1 : 0);
  return {
    turn,
    thrust: k.has('w') || k.has('arrowup'),
    brake: k.has('s') || k.has('arrowdown'),
    scan: k.has('e') || k.has(' '),
    waypoint: null,
  };
}
