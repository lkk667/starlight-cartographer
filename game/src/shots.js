// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (point at the nearest unscanned site, burn when aligned,
// scan when close, swing home to refuel when the tanks run low), so the frame
// is what real play looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN, nearestSite, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 18;
const END_SECONDS = 300;

/** Steer the ship at the nearest unscanned site, or home when fuel is low. */
function autopilot(state) {
  const ship = state.ship;
  let target = null;
  if (state.fuel < 22) {
    target = state.sites[0];
  } else {
    target = nearestSite(state, ship.x, ship.y).site;
  }
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.atan2(dy, dx);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const inRange = target.kind !== 'depot' && dist < target.radius + 130;
  return {
    turn: diff > 0.1 ? 1 : diff < -0.1 ? -1 : 0,
    thrust: !inRange && Math.abs(diff) < 0.8 && state.fuel > 0,
    brake: inRange && Math.hypot(ship.vx, ship.vy) > 60,
    scan: inRange,
    waypoint: null,
  };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'end') {
    // Title scene: a lazy powered circle around Haven Station, no scanning
    // yet, so the map, the ship and the HUD all read in one frame.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, { turn: 1, thrust: i % 90 < 45, brake: false, scan: false, waypoint: null });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_SECONDS : PLAY_SECONDS;
  let events = 0;
  for (let i = 0; i < limit / STEP; i += 1) {
    events = stepWorld(world, STEP, autopilot(world.state));
    if (events & (EVENT_OVER | EVENT_WIN)) break;
  }
  const over = world.state.over;
  return {
    screen: over ? (world.state.won ? SCREEN_WIN : SCREEN_OVER) : SCREEN_PLAY,
    best: world.state.credits,
  };
}
