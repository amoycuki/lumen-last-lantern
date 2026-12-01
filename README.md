# LUMEN // THE LAST LANTERN

**One sentence:** a neon arena survival game where your lantern's light is both
your only weapon and your life — shades burn inside your glow, but every hit
shrinks it, so you harvest embers to keep the dark at bay.

## The twist

Most arcade games give you a gun and a health bar. LUMEN gives you one thing:
a lantern. The glow around your keeper is the weapon (shades that wander into
it burn away for points, faster the closer they get to the flame) *and* the
health bar (a shade that reaches you snuffs out a lantern and the glow shrinks
by a third). Embers are the only way to feed the flame back. So every move is
one decision — *do I chase the ember and risk the dark, or hold the light and
let the score starve?* — and the light meter under the score is the whole game
state at a glance.

## How it plays

- **Move** — WASD or arrow keys. **Dash** — Shift or Space (a short burst with
  a cooldown, for diving through a gap in the swarm or escaping a brute).
- **Pause** — P. **Restart** — R or click on the game-over screen.
- **Waves** — every 22 seconds a new wave begins: faster spawns, faster shades,
  darts from wave 2, brutes from wave 3.
- **Combo** — burn shades in quick succession to raise the multiplier up to x8;
  taking a hit resets it.
- **Score** — shown big at the top centre; lanterns (lives) top-left; wave
  number top-right; the light meter sits under the score. Game over shows the
  final score, the wave reached, shades burned and embers eaten.

## Presentation

- All art is drawn in code on one canvas — a warm lantern glow against a cold
  ink field, with a twinkling starfield, drifting smoke-shades with cold eyes,
  golden embers, screen shake and a red flash on every hit.
- All sound is synthesised with WebAudio (a low lantern hum, ember chimes, burn
  crackles, hit thuds) — no audio files, no network, nothing to download.
- The game runs from static files with no network request: open `game/index.html`
  in desktop Chrome and play. `node serve.ts` serves it at
  http://localhost:8080.
- Screenshots are real renders of the game's own code, staged deterministically
  with `?shot=start|play|end&seed=N` (see `shots.json`): the title screen over
  a living attract mode, two mid-game frames, and a genuine game-over frame
  reached by a reckless autopilot walking into the dark.

## Files

- `game/index.html` + `game/src/` — the game: `config.js` (tuning),
  `random.js` (seeded RNG), `input.js` (keyboard), `audio.js` (WebAudio synth),
  `world.js` (simulation — no rendering), `render.js` (all drawing),
  `shots.js` (deterministic screenshot scenes), `main.js` (loop and wiring).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the kit's `buildDossier`.
- `screenshots/` — 4 real renders, the first by name the cover.
- `serve.ts` — a tiny static server for local play-testing.

## Build

```sh
node serve.ts            # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in to out/
```

MIT licensed. Original art, code, sound and names — no asset is copied from
any commercial game.
