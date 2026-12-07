// Starlight Cartographer: everything the player sees. One canvas, one camera
// that follows the ship, and a HUD painted on top: fuel and hull bars, the
// credit and data figures, the survey log, a minimap, and the title, win and
// game-over screens. Every colour is flat canvas paint; no image is loaded.
import { MISSION, SHIP, WORLD } from './config.js';
import { sitesScanned } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

/** The camera: centred on the ship, clamped to the map. */
export function cameraFor(state, viewW, viewH) {
  return {
    x: Math.max(0, Math.min(WORLD.width - viewW, state.ship.x - viewW / 2)),
    y: Math.max(0, Math.min(WORLD.height - viewH, state.ship.y - viewH / 2)),
  };
}

function drawStars(ctx, state, cam, time) {
  for (const star of state.stars) {
    const sx = star.x - cam.x;
    const sy = star.y - cam.y;
    if (sx < -4 || sy < -4 || sx > ctx.canvas.width + 4 || sy > ctx.canvas.height + 4) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + star.tw);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, state, cam) {
  for (const neb of state.nebulae) {
    const sx = neb.x - cam.x;
    const sy = neb.y - cam.y;
    if (sx < -neb.r || sy < -neb.r || sx > ctx.canvas.width + neb.r || sy > ctx.canvas.height + neb.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.r);
    g.addColorStop(0, neb.color + '55');
    g.addColorStop(1, neb.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, neb.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSun(ctx, cam) {
  const sx = WORLD.width / 2 - cam.x;
  const sy = WORLD.height / 2 - cam.y;
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 190);
  g.addColorStop(0, 'rgba(253, 224, 71, 0.9)');
  g.addColorStop(0.25, 'rgba(251, 146, 60, 0.45)');
  g.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(sx, sy, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(sx, sy, 30, 0, Math.PI * 2);
  ctx.fill();
}

/** Each site kind gets its own look: rings, craters, ice caps, glow. */
function drawSite(ctx, site, cam, time) {
  const sx = site.x - cam.x;
  const sy = site.y - cam.y;
  if (sx < -160 || sy < -160 || sx > ctx.canvas.width + 160 || sy > ctx.canvas.height + 160) return;
  const r = site.radius;
  const scanned = site.scannedMark;
  const g = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
  g.addColorStop(0, site.color);
  g.addColorStop(1, '#0f172a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  if (site.kind === 'field' || site.kind === 'hole') {
    ctx.strokeStyle = site.kind === 'hole' ? '#f472b6' : '#a8a29e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.7, r * 0.45, -0.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (site.kind === 'lava') {
    ctx.fillStyle = '#fde047';
    for (let i = 0; i < 5; i += 1) {
      const a = time * 0.4 + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * r * 0.45, sy + Math.sin(a) * r * 0.45, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (site.kind === 'ocean' || site.kind === 'garden') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(sx, sy - r * 0.72, r * 0.5, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (site.kind === 'derelict') {
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx - r * 0.5, sy - 4, r, 8);
  }
  if (site.kind === 'hole') {
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  // Range ring while unscanned, check mark once surveyed.
  ctx.strokeStyle = scanned ? 'rgba(74, 222, 128, 0.9)' : 'rgba(125, 211, 252, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash(scanned ? [] : [6, 6]);
  ctx.beginPath();
  ctx.arc(sx, sy, r + SHIP.scanRange * 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText((scanned ? '✓ ' : '') + site.name, sx, sy + r + 24);
}

function drawAsteroids(ctx, state, cam) {
  ctx.fillStyle = '#78716c';
  for (const rock of state.asteroids) {
    const sx = rock.x - cam.x;
    const sy = rock.y - cam.y;
    if (sx < -40 || sy < -40 || sx > ctx.canvas.width + 40 || sy > ctx.canvas.height + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.rot);
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const rr = rock.r * (0.75 + ((i * 37) % 10) / 40);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawShip(ctx, state, cam, time) {
  const ship = state.ship;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 16 + Math.sin(time * 40) * 6;
    const g = ctx.createLinearGradient(-10, 0, -10 - flick, 0);
    g.addColorStop(0, '#fde047');
    g.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(-10 - flick, 0);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Scan ring while a survey is running.
  if (state.scanTarget) {
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, 30 + state.scanProgress * 26, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
    ctx.stroke();
  }
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
}

function drawHud(ctx, state, timeLeft) {
  const w = ctx.canvas.width;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.fillRect(0, 0, w, 58);
  bar(ctx, 14, 12, 190, 20, state.fuel / 100, state.fuel < 25 ? '#ef4444' : '#f59e0b', 'FUEL ' + Math.round(state.fuel) + '%');
  bar(ctx, 214, 12, 190, 20, state.hull / 100, state.hull < 30 ? '#ef4444' : '#4ade80', 'HULL ' + Math.round(state.hull) + '%');
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('◈ ' + state.credits + ' cr', 424, 27);
  ctx.fillText('DATA ' + state.data + ' / ' + MISSION.sitesTotal, 540, 27);
  ctx.fillText('SITES ' + sitesScanned(state) + ' / ' + MISSION.sitesTotal, 660, 27);
  const mins = Math.floor(timeLeft / 60);
  const secs = Math.floor(timeLeft % 60);
  ctx.textAlign = 'right';
  ctx.fillStyle = timeLeft < 60 ? '#f87171' : '#f8fafc';
  ctx.fillText('T-' + mins + ':' + String(secs).padStart(2, '0'), w - 16, 27);
  ctx.textAlign = 'left';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('WASD / arrows fly · E scan · S brake · click a planet to autopilot · dock at Haven to refuel', 14, 48);
}

function drawLog(ctx, state) {
  const w = 400;
  const h = 24 + state.log.length * 19;
  const x = 14;
  const y = ctx.canvas.height - h - 14;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY LOG', x + 10, y + 18);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  state.log.forEach((line, i) => {
    let shown = line;
    if (shown.length > 54) {
      shown = shown.slice(0, 54);
      const cut = shown.lastIndexOf(' ');
      shown = (cut > 30 ? shown.slice(0, cut) : shown) + '…';
    }
    ctx.fillText(shown, x + 10, y + 38 + i * 19);
  });
}

function drawMinimap(ctx, state, cam) {
  const mw = 190;
  const mh = 126;
  const x = ctx.canvas.width - mw - 14;
  const y = ctx.canvas.height - mh - 14;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.fillRect(x, y, mw, mh);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(x, y, mw, mh);
  const kx = mw / WORLD.width;
  const ky = mh / WORLD.height;
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(x + (WORLD.width / 2) * kx, y + (WORLD.height / 2) * ky, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const site of state.sites) {
    ctx.fillStyle = state.scanned[site.id] ? '#4ade80' : site.color;
    ctx.beginPath();
    ctx.arc(x + site.x * kx, y + site.y * ky, site.kind === 'depot' ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + state.ship.x * kx, y + state.ship.y * ky, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.strokeRect(x + cam.x * kx, y + cam.y * ky, ctx.canvas.width * kx, ctx.canvas.height * ky);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', x + 4, y - 5);
}

function drawWaypoint(ctx, state, cam) {
  if (!state.waypoint) return;
  const sx = state.waypoint.x - cam.x;
  const sy = state.waypoint.y - cam.y;
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx - 18, sy);
  ctx.lineTo(sx + 18, sy);
  ctx.moveTo(sx, sy - 18);
  ctx.lineTo(sx, sy + 18);
  ctx.stroke();
}

function drawBanner(ctx, title, lines, accent) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(title, w / 2, h / 2 - 90);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '19px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, w / 2, h / 2 - 40 + i * 32);
  });
}

/** Paint one frame: the world through the camera, then the HUD and screens. */
export function render(ctx, world, screen, input, time) {
  const state = world.state;
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, w, h);
  const cam = cameraFor(state, w, h);
  drawNebulae(ctx, state, cam);
  drawStars(ctx, state, cam, time);
  drawSun(ctx, cam);
  for (const site of state.sites) {
    drawSite(ctx, { ...site, scannedMark: !!state.scanned[site.id] }, cam, time);
  }
  drawAsteroids(ctx, state, cam);
  drawWaypoint(ctx, state, cam);
  drawShip(ctx, state, cam, time);
  if (state.flash > 0) {
    ctx.fillStyle = 'rgba(239, 68, 68, ' + (state.flash * 0.4) + ')';
    ctx.fillRect(0, 0, w, h);
  }
  const timeLeft = Math.max(0, MISSION.timeLimitSeconds - world.time);
  drawHud(ctx, state, timeLeft);
  drawLog(ctx, state);
  drawMinimap(ctx, state, cam);
  if (screen === SCREEN_TITLE) {
    drawBanner(ctx, 'STARLIGHT CARTOGRAPHER', [
      'Chart six unmapped worlds before the mission clock runs out.',
      'Thrust with W A S D or the arrow keys. Hold E beside a world to scan it.',
      'Click any planet to set an autopilot course. Dock at Haven Station to refuel.',
      'Asteroids hurt. The Maw pays best — and bites hardest.',
      '',
      'Press ENTER or click to launch.',
    ], '#7dd3fc');
  } else if (screen === SCREEN_WIN) {
    drawBanner(ctx, 'ATLAS COMPLETE', [
      'Every site surveyed: ' + sitesScanned(state) + ' of ' + MISSION.sitesTotal + ' worlds charted.',
      'Credits earned: ' + state.credits + ' cr · Hull remaining: ' + Math.round(state.hull) + '%',
      state.overReason,
      '',
      'Press R to fly again.',
    ], '#4ade80');
  } else if (screen === SCREEN_OVER) {
    drawBanner(ctx, 'MISSION LOST', [
      'Sites surveyed: ' + sitesScanned(state) + ' of ' + MISSION.sitesTotal + ' · Credits: ' + state.credits + ' cr',
      state.overReason,
      '',
      'Press R to try the chart again.',
    ], '#f87171');
  }
}
