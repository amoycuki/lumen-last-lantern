// LUMEN // THE LAST LANTERN — entry point. Wires the canvas, the input, the
// sound and the world together; runs the fixed-step simulation under
// requestAnimationFrame; serves the deterministic ?shot= scenes for screenshots.
import { FIELD, STEP } from './config.js';
import { makeInput, KEYS } from './input.js';
import { makeAudio } from './audio.js';
import { makeWorld, EVENT_BURN, EVENT_EMBER, EVENT_HIT, EVENT_OVER, EVENT_WAVE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '20261201', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 20261201;
const shotName = params.get('shot');

const world = makeWorld(seed);
const input = makeInput();
const audio = makeAudio();
input.attach();

let paused = false;
let accumulator = 0;
let lastTime = 0;
let statusTimer = 0;

/** Fit the FIELD logical size into the window, keeping the aspect ratio. */
function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}

function announce() {
  const state = world.state;
  if (state.screen === SCREEN_TITLE) {
    statusEl.textContent = 'Lumen, the last lantern. Press Enter to play. Move with WASD or arrow keys.';
  } else if (state.screen === SCREEN_OVER) {
    statusEl.textContent = `Game over. Final score ${state.score}, wave ${state.wave}. Press R to play again.`;
  } else {
    statusEl.textContent = `Score ${state.score}, wave ${state.wave}, ${state.lives} lanterns left.`;
  }
}

function handleEvents(events) {
  if (events & EVENT_BURN) audio.burn();
  if (events & EVENT_EMBER) audio.ember();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_OVER) audio.over();
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000 || 0);
  lastTime = now;
  const state = world.state;

  if (input.wasPressed(KEYS.pause) && state.screen === SCREEN_PLAY) {
    paused = !paused;
  }
  if (state.screen === SCREEN_TITLE && input.wasPressed(KEYS.start)) {
    audio.unlock();
    world.startGame();
    announce();
  } else if (state.screen === SCREEN_OVER && (input.wasPressed(KEYS.restart) || input.wasPressed(KEYS.start))) {
    audio.unlock();
    world.startGame();
    announce();
  }

  if (!paused) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      let events = 0;
      if (state.screen === SCREEN_TITLE) {
        events = world.step(STEP, { x: 0, y: 0 }, false, true);
      } else if (state.screen === SCREEN_PLAY) {
        const dash = input.dashHeld();
        if (dash && state.player.dashCooldown <= 0) audio.dash();
        events = world.step(STEP, input.direction(), dash, false);
      } else {
        events = world.step(STEP, { x: 0, y: 0 }, false, false);
      }
      handleEvents(events);
    }
  }

  statusTimer += dt;
  if (statusTimer > 1) {
    statusTimer = 0;
    announce();
  }

  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  render(ctx, state, paused);
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
window.addEventListener('pointerdown', () => {
  audio.unlock();
  const state = world.state;
  if (state.screen === SCREEN_TITLE) {
    world.startGame();
    announce();
  } else if (state.screen === SCREEN_OVER) {
    world.startGame();
    announce();
  }
});
resize();
announce();
// A read-only handle for automated play-testing (headless runs drive the real
// game and sample the real state through this; it changes nothing in play).
window.__lumen = { world, isPaused: () => paused };

if (shotName !== null) {
  // Screenshot mode: stage the scene synchronously, draw one frame, and say so.
  // No animation loop, no clock — the same seed always paints the same frame.
  const staged = stageShot(shotName, world);
  void staged;
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  render(ctx, world.state, false);
  announce();
  window.__shotDone = true;
  window.__shotScreen = world.state.screen;
  window.__shotScore = world.state.score;
  window.__shotWave = world.state.wave;
  window.__shotLives = world.state.lives;
} else {
  requestAnimationFrame((now) => {
    lastTime = now;
    requestAnimationFrame(frame);
  });
}
