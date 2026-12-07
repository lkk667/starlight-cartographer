# Starlight Cartographer

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/lkk667/starlight-cartographer/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/lkk667/starlight-cartographer/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A complete, original space exploration game that plays offline in a desktop
browser from its own static files. Fly a survey ship across a 3600×2400 star
chart, scan six unmapped worlds, mind your fuel and hull, and finish the atlas
before the mission clock runs out.

## How to play

- **W A S D / arrow keys** — thrust and steer (Newtonian drift, brake with S)
- **E / Space** — hold beside a world to scan it
- **Click a planet** — set an autopilot waypoint
- **Dock at Haven Station** — refuel for free

Six sites pay for their surveys: Ember-3 (lava ore), Tidepool (ocean ice),
The Shattered Ring (rare metals), Verdant Hollow (biosigns), Pale Beacon (a
derelict data core), and The Maw (a black hole that pays best and bites
hardest). Asteroids damage the hull; the run ends when all six sites are
surveyed, the clock runs out, or the ship is lost.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/index.html` plus its ES modules,
all art drawn on canvas and all sound synthesized with the Web Audio API.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`
- `game/src/config.js` — tuning numbers and the survey sites
- `game/src/random.js` — seeded random generator for the sky
- `game/src/world.js` — the simulation: ship, sites, asteroids, survey log
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — canvas drawing, HUD, minimap, screens
- `game/src/audio.js` — synthesized sound effects
- `game/src/shots.js` — the `?shot=` screenshot scenes (autopilot replays)
- `game/src/main.js` — the game loop

## License

MIT — see [LICENSE](LICENSE).
