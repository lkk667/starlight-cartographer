// Starlight Cartographer: tuning numbers and the survey sites.
// Everything here is a plain value, so the world, the renderer and the
// screenshot scenes all agree on the same map without importing each other.
export const WORLD = {
  width: 3600,
  height: 2400,
  starCount: 420,
  nebulaCount: 9,
  asteroidCount: 46,
};

export const SHIP = {
  radius: 13,
  turnRate: 3.4,
  thrust: 260,
  drag: 0.35,
  maxSpeed: 340,
  fuelMax: 100,
  hullMax: 100,
  thrustFuelPerSecond: 2.2,
  scanFuelCost: 2,
  scanRange: 150,
  scanSeconds: 1.6,
  dockRange: 120,
};

export const MISSION = {
  sitesTotal: 6,
  timeLimitSeconds: 720,
  startFuel: 100,
  startHull: 100,
};

// One entry per place worth reaching. `kind` decides what the scan finds,
// `credit` what it pays, and `danger` how close the asteroids drift.
export const SITES = [
  { id: 'haven', name: 'Haven Station', kind: 'depot', color: '#7dd3fc', radius: 34, x: 600, y: 1200, credit: 0, danger: 0, blurb: 'Home berth. Dock here to refuel for free.' },
  { id: 'ember', name: 'Ember-3', kind: 'lava', color: '#fb923c', radius: 52, x: 1150, y: 620, credit: 40, danger: 1, blurb: 'A cracked lava world, rich in furnace ore.' },
  { id: 'tidepool', name: 'Tidepool', kind: 'ocean', color: '#38bdf8', radius: 58, x: 2050, y: 480, credit: 55, danger: 0, blurb: 'A blue ocean world under thin ice.' },
  { id: 'shatter', name: 'The Shattered Ring', kind: 'field', color: '#a8a29e', radius: 46, x: 2950, y: 900, credit: 70, danger: 2, blurb: 'A broken moon. Rare metals hide in the rubble.' },
  { id: 'verdant', name: 'Verdant Hollow', kind: 'garden', color: '#4ade80', radius: 62, x: 2750, y: 1850, credit: 90, danger: 0, blurb: 'Green valleys and the smell of rain. Biosigns!' },
  { id: 'beacon', name: 'Pale Beacon', kind: 'derelict', color: '#c4b5fd', radius: 40, x: 1500, y: 1950, credit: 80, danger: 1, blurb: 'A silent derelict. Its data core still hums.' },
  { id: 'maw', name: 'The Maw', kind: 'hole', color: '#f472b6', radius: 44, x: 3300, y: 1750, credit: 120, danger: 2, blurb: 'A small black hole. Survey it, but keep your distance.' },
];

export const STEP = 1 / 60;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';
