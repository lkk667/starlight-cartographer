// Starlight Cartographer: the world itself. Holds the ship, the sites, the
// asteroids and the survey log, and advances them one fixed step at a time.
// Rendering never touches this except to read; input only hands it a steering
// intent, so the same step function drives live play and the screenshots.
import { MISSION, SHIP, SITES, WORLD } from './config.js';
import { mulberry32, range } from './random.js';

export const EVENT_SCANNED = 1;
export const EVENT_HIT = 2;
export const EVENT_WIN = 4;
export const EVENT_OVER = 8;
export const EVENT_DOCKED = 16;

const LOG_MAX = 7;

/** Build a fresh world for `seed`: the sky, the ship at Haven Station. */
export function createWorld(seed) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < WORLD.starCount; i += 1) {
    stars.push({ x: rand() * WORLD.width, y: rand() * WORLD.height, r: range(rand, 0.6, 2.1), tw: range(rand, 0, Math.PI * 2) });
  }
  const nebulae = [];
  const nebulaColors = ['#312e81', '#4c1d95', '#0c4a6e', '#7c2d12'];
  for (let i = 0; i < WORLD.nebulaCount; i += 1) {
    nebulae.push({ x: rand() * WORLD.width, y: rand() * WORLD.height, r: range(rand, 220, 480), color: nebulaColors[i % nebulaColors.length] });
  }
  const asteroids = [];
  for (let i = 0; i < WORLD.asteroidCount; i += 1) {
    const near = SITES[3 + Math.floor(rand() * 3)];
    asteroids.push({
      x: near.x + range(rand, -260, 260),
      y: near.y + range(rand, -260, 260),
      r: range(rand, 9, 26),
      vx: range(rand, -14, 14),
      vy: range(rand, -14, 14),
      spin: range(rand, -0.8, 0.8),
      rot: range(rand, 0, Math.PI * 2),
    });
  }
  const home = SITES[0];
  return {
    seed,
    time: 0,
    state: {
      ship: { x: home.x + 90, y: home.y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
      fuel: MISSION.startFuel,
      hull: MISSION.startHull,
      credits: 0,
      data: 0,
      scanned: {},
      scanTarget: null,
      scanProgress: 0,
      waypoint: null,
      docked: false,
      invuln: 0,
      log: [
        'SOL 1 — Survey launch from Haven Station.',
        'Six sites on the chart. Scan them all before the clock runs out.',
      ],
      stars,
      nebulae,
      asteroids,
      sites: SITES.map((s) => ({ ...s })),
      over: false,
      won: false,
      overReason: '',
      flash: 0,
    },
  };
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  world.time = 0;
  world.state = fresh.state;
}

/** Push a line onto the survey log, keeping only the newest few. */
export function addLog(state, line) {
  state.log.push(line);
  while (state.log.length > LOG_MAX) state.log.shift();
}

export function sitesScanned(state) {
  return Object.keys(state.scanned).length;
}

export function nearestSite(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const site of state.sites) {
    if (site.kind === 'depot' || state.scanned[site.id]) continue;
    const d = Math.hypot(site.x - x, site.y - y);
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return { site: best, distance: bestD };
}

function distanceToShip(state, site) {
  return Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
}

/**
 * One fixed step. `steer` is { turn: -1 | 0 | 1, thrust: boolean, scan: boolean,
 * brake: boolean, waypoint: {x, y} | null }. Returns a bitmask of events.
 */
export function stepWorld(world, dt, steer) {
  const s = world.state;
  if (s.over) return 0;
  world.time += dt;
  let events = 0;
  const ship = s.ship;

  // Steering: turn, thrust with fuel burn, brake, or fly to a clicked waypoint.
  let turn = steer.turn;
  let thrust = steer.thrust;
  if (steer.waypoint) s.waypoint = steer.waypoint;
  if (s.waypoint && !thrust) {
    const dx = s.waypoint.x - ship.x;
    const dy = s.waypoint.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30) {
      s.waypoint = null;
    } else {
      const want = Math.atan2(dy, dx);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turn = diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0;
      thrust = Math.abs(diff) < 0.9 && s.fuel > 0;
    }
  }
  ship.angle += turn * 3.4 * dt;
  ship.thrusting = false;
  if (thrust && s.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * 260 * dt;
    ship.vy += Math.sin(ship.angle) * 260 * dt;
    s.fuel = Math.max(0, s.fuel - 2.2 * dt);
    ship.thrusting = true;
  }
  if (steer.brake) {
    ship.vx *= Math.max(0, 1 - 2.4 * dt);
    ship.vy *= Math.max(0, 1 - 2.4 * dt);
  }
  const damp = Math.max(0, 1 - 0.35 * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 340) {
    ship.vx = (ship.vx / speed) * 340;
    ship.vy = (ship.vy / speed) * 340;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(20, Math.min(WORLD.width - 20, ship.x));
  ship.y = Math.max(20, Math.min(WORLD.height - 20, ship.y));

  // Asteroids drift, spin, and hurt the hull on a hard bump.
  for (const rock of s.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    if (rock.x < 0 || rock.x > WORLD.width) rock.vx *= -1;
    if (rock.y < 0 || rock.y > WORLD.height) rock.vy *= -1;
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < rock.r + SHIP.radius && s.invuln <= 0) {
      const push = Math.hypot(ship.vx, ship.vy) + 60;
      ship.vx += ((ship.x - rock.x) / (d || 1)) * push * 0.6;
      ship.vy += ((ship.y - rock.y) / (d || 1)) * push * 0.6;
      s.hull = Math.max(0, s.hull - 12);
      s.flash = 0.5;
      s.invuln = 1.2;
      addLog(s, 'Hull breach! Asteroid strike — hull down to ' + Math.round(s.hull) + '%.');
      rock.vx *= -1;
      rock.vy *= -1;
      events |= EVENT_HIT;
      if (s.hull <= 0) {
        s.over = true;
        s.overReason = 'Your hull gave out among the rocks.';
        events |= EVENT_OVER;
        return events;
      }
    }
  }
  if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);
  if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);

  // Docking at Haven Station refuels the ship.
  const home = s.sites[0];
  const homeD = distanceToShip(s, home);
  if (homeD < SHIP.dockRange && s.fuel < SHIP.fuelMax) {
    s.fuel = Math.min(SHIP.fuelMax, s.fuel + 26 * dt);
    if (!s.docked) {
      s.docked = true;
      addLog(s, 'Docked at Haven Station — tanks refilling.');
      events |= EVENT_DOCKED;
    }
  } else if (homeD >= SHIP.dockRange + 40) {
    s.docked = false;
  }

  // Scanning: hold near an unscanned site and the survey fills in.
  let target = null;
  let targetD = Infinity;
  for (const site of s.sites) {
    if (site.kind === 'depot' || s.scanned[site.id]) continue;
    const d = distanceToShip(s, site);
    if (d < site.radius + SHIP.scanRange && d < targetD) {
      target = site;
      targetD = d;
    }
  }
  if (target && (steer.scan || s.scanTarget === target.id)) {
    if (s.scanTarget !== target.id) {
      s.scanTarget = target.id;
      s.scanProgress = 0;
      addLog(s, 'Scanning ' + target.name + '… hold steady.');
    }
    s.scanProgress += dt / SHIP.scanSeconds;
    if (s.scanProgress >= 1) {
      s.scanned[target.id] = true;
      s.credits += target.credit;
      s.data += 1;
      s.fuel = Math.max(0, s.fuel - SHIP.scanFuelCost);
      s.scanTarget = null;
      s.scanProgress = 0;
      addLog(s, 'Surveyed ' + target.name + ' — ' + target.blurb + ' +' + target.credit + ' cr.');
      events |= EVENT_SCANNED;
      if (sitesScanned(s) >= MISSION.sitesTotal) {
        s.over = true;
        s.won = true;
        s.overReason = 'Every site on the chart is surveyed. The atlas is complete.';
        events |= EVENT_WIN;
        return events;
      }
    }
  } else {
    s.scanTarget = null;
    s.scanProgress = 0;
  }

  // The clock: out of time, or out of fuel far from home, ends the run.
  if (world.time >= MISSION.timeLimitSeconds) {
    s.over = true;
    s.overReason = 'The mission clock ran out with sites still uncharted.';
    events |= EVENT_OVER;
  } else if (s.fuel <= 0 && homeD > SHIP.dockRange + 200 && speed < 5) {
    s.over = true;
    s.overReason = 'Out of fuel, adrift between the stars.';
    events |= EVENT_OVER;
  }
  return events;
}
