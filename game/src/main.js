// Starlight Cartographer: the game loop. Wires input, the world and the
// renderer together, runs the title / play / end screens, and stages the
// ?shot= scenes the screenshots are taken from. No network, no storage.
import { STEP } from './config.js';
import { createWorld, stepWorld, EVENT_HIT, EVENT_SCANNED, EVENT_DOCKED, EVENT_WIN, EVENT_OVER } from './world.js';
import { createInput, readSteer } from './input.js';
import { render, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';
import { scanCompleteSound, hitSound, dockSound, winSound, setThrustHum } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const world = createWorld(seed);
const input = createInput(canvas);

let screen = SCREEN_TITLE;
let best = 0;
let lastTime = performance.now();
let accumulator = 0;

if (params.has('shot')) {
  const staged = stageShot(params.get('shot'), world);
  screen = staged.screen;
  best = staged.best;
  render(ctx, world, screen, input, world.time);
} else {
  requestAnimationFrame(frame);
}

function announce() {
  const s = world.state;
  statusEl.textContent =
    'Fuel ' + Math.round(s.fuel) + ' percent. Hull ' + Math.round(s.hull) +
    ' percent. ' + s.data + ' of 6 sites surveyed. ' + s.credits + ' credits. ' +
    (s.log.length ? s.log[s.log.length - 1] : '');
}

function frame(now) {
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    tick();
  }
  render(ctx, world, screen, input, world.time);
  requestAnimationFrame(frame);
}

function tick() {
  const steer = readSteer(input);
  if (screen === SCREEN_TITLE) {
    if (input.anyKey || input.mouse.clicked) {
      input.anyKey = false;
      input.mouse.clicked = null;
      screen = SCREEN_PLAY;
      world.state.log.push('Survey under way. Nearest site is marked on the chart.');
    }
    return;
  }
  if (screen === SCREEN_WIN || screen === SCREEN_OVER) {
    if (input.keys.has('r')) {
      const fresh = createWorld(seed);
      world.state = fresh.state;
      world.time = 0;
      screen = SCREEN_PLAY;
    }
    return;
  }
  // A click on the map sets an autopilot waypoint (world coordinates).
  if (input.mouse.clicked) {
    const cam = { x: 0, y: 0 };
    const state = world.state;
    const viewW = canvas.width;
    const viewH = canvas.height;
    cam.x = Math.max(0, Math.min(3600 - viewW, state.ship.x - viewW / 2));
    cam.y = Math.max(0, Math.min(2400 - viewH, state.ship.y - viewH / 2));
    steer.waypoint = { x: input.mouse.clicked.x + cam.x, y: input.mouse.clicked.y + cam.y };
    input.mouse.clicked = null;
  }
  const events = stepWorld(world, STEP, steer);
  setThrustHum(world.state.ship.thrusting);
  if (events & EVENT_SCANNED) scanCompleteSound();
  if (events & EVENT_HIT) hitSound();
  if (events & EVENT_DOCKED) dockSound();
  if (events & EVENT_WIN) {
    winSound();
    best = Math.max(best, world.state.credits);
    screen = SCREEN_WIN;
  } else if (events & EVENT_OVER) {
    best = Math.max(best, world.state.credits);
    screen = SCREEN_OVER;
  }
  announce();
}
