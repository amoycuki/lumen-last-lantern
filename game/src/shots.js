// The screenshot scenes behind ?shot=start|play|end&seed=N. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame. No input, no clock: pure simulation.
//   start — the title screen over a living attract mode (5 s of drifting shades)
//   play  — mid-game: the keeper hunts embers and keeps its distance (26 s)
//   end   — a reckless keeper chases shades head-on until the light goes out
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 18; // mid-wave: the swarm is thickest before the keeper clears it
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Distance from `point` to the nearest shade, and that shade. */
function nearestShade(state, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const shade of state.shades) {
    const d = Math.hypot(shade.x - x, shade.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = shade;
    }
  }
  return { shade: best, dist: bestDist };
}

function nearestEmber(state, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const ember of state.embers) {
    const d = Math.hypot(ember.x - x, ember.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = ember;
    }
  }
  return { ember: best, dist: bestDist };
}

/**
 * Steer `state`'s keeper: toward the nearest ember, away from any shade closer
 * than `fleeDist`. Returns {x, y} in [-1, 1] and whether to dash.
 */
function autopilot(state, fleeDist) {
  const player = state.player;
  let mx = 0;
  let my = 0;
  const { shade, dist } = nearestShade(state, player.x, player.y);
  if (shade !== null && dist < fleeDist) {
    // Flee: straight away from the threat, with a sideways bias so we do not
    // back into the wall and sit there.
    const awayX = (player.x - shade.x) / dist;
    const awayY = (player.y - shade.y) / dist;
    mx = awayX - awayY * 0.6;
    my = awayY + awayX * 0.6;
  } else {
    const { ember } = nearestEmber(state, player.x, player.y);
    const target = ember ?? { x: FIELD.width / 2, y: FIELD.height / 2 };
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > 12) {
      mx = dx / d;
      my = dy / d;
    }
  }
  const len = Math.hypot(mx, my) || 1;
  return { move: { x: mx / len, y: my / len }, dash: false };
}

/** The reckless pilot: dash straight at the nearest shade and never eat an
 *  ember. Closing at dash speed, the shade has no time to burn away first,
 *  so hits land, the light shrinks, and the last lantern goes out. */
function recklessPilot(state) {
  const player = state.player;
  const { shade } = nearestShade(state, player.x, player.y);
  if (shade === null) return { move: { x: 0, y: 0 }, dash: false };
  const dx = shade.x - player.x;
  const dy = shade.y - player.y;
  const d = Math.hypot(dx, dy) || 1;
  return { move: { x: dx / d, y: dy / d }, dash: true };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * `world` is the object makeWorld returns; its state is read by the renderer.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { x: 0, y: 0 }, false, true);
    }
    return { screen: SCREEN_TITLE };
  }
  world.startGame();
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      const pilot = autopilot(state, 130);
      const events = world.step(STEP, pilot.move, pilot.dash, false);
      if (events & EVENT_OVER) break;
    }
    return { screen: state.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }
  // end: the reckless keeper walks into the dark until the last lantern dies.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    const pilot = recklessPilot(state);
    const events = world.step(STEP, pilot.move, pilot.dash, false);
    if (events & EVENT_OVER) break;
  }
  return { screen: state.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
}
