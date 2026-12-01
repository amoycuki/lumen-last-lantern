// The simulation: a lantern keeper in a dark field, hunted by shades.
// THE TWIST: the lantern's light is the only weapon AND the only health bar.
// Shades that wander into the glow burn away for points; a shade that reaches
// the keeper snuffs out a lantern and shrinks the glow; embers feed it back.
// No rendering here — world.js only moves numbers, so the shot scenes can
// fast-forward it deterministically.
import { FIELD, PLAYER, SHADE, WAVE, SCORE, STEP } from './config.js';
import { makeRng, range, pick } from './random.js';

export const KIND_WISP = 'wisp';
export const KIND_DART = 'dart';
export const KIND_BRUTE = 'brute';

export const EVENT_NONE = 0;
export const EVENT_BURN = 1; // a shade burned away in the light
export const EVENT_EMBER = 2; // an ember was eaten
export const EVENT_HIT = 4; // a shade reached the keeper
export const EVENT_OVER = 8; // the last lantern went out
export const EVENT_WAVE = 16; // a new wave began

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** A fresh world. `seed` drives every spawn, so a seed replays identically. */
export function makeWorld(seed) {
  const rng = makeRng(seed);
  const state = {
    time: 0,
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    wave: 1,
    waveTime: 0,
    lives: 3,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    embersEaten: 0,
    player: {
      x: FIELD.width / 2,
      y: FIELD.height / 2,
      vx: 0,
      vy: 0,
      light: PLAYER.lightStart,
      dashTime: 0,
      dashCooldown: 0,
      invulnerable: 0,
      facing: 0,
    },
    shades: [],
    embers: [],
    sparks: [], // short-lived particles: {x,y,vx,vy,life,maxLife,hue,size}
    floaters: [], // rising score text: {x,y,text,life}
    spawnTimer: 1.2,
    emberTimer: 1.0,
    shake: 0,
    flash: 0, // red vignette strength after a hit, 0..1
    message: '', // centre-screen announcement, e.g. "WAVE 2"
    messageTimer: 0,
  };

  function spawnEdge() {
    const side = Math.floor(rng() * 4);
    const m = 30;
    if (side === 0) return { x: range(rng, 0, FIELD.width), y: -m };
    if (side === 1) return { x: FIELD.width + m, y: range(rng, 0, FIELD.height) };
    if (side === 2) return { x: range(rng, 0, FIELD.width), y: FIELD.height + m };
    return { x: -m, y: range(rng, 0, FIELD.height) };
  }

  function spawnShade() {
    const wave = state.wave;
    const kinds = [KIND_WISP];
    if (wave >= WAVE.dartFromWave) kinds.push(KIND_DART, KIND_DART);
    if (wave >= WAVE.bruteFromWave) kinds.push(KIND_BRUTE);
    const kind = pick(rng, kinds);
    const base = SHADE[kind];
    const speedScale = 1 + (wave - 1) * WAVE.speedStep;
    const at = spawnEdge();
    state.shades.push({
      kind,
      x: at.x,
      y: at.y,
      radius: base.radius,
      speed: base.speed * speedScale * range(rng, 0.9, 1.1),
      hp: base.hp,
      maxHp: base.hp,
      score: base.score,
      wobble: range(rng, 0, Math.PI * 2),
      wobbleSpeed: range(rng, 1.2, 2.6),
    });
  }

  function spawnEmber() {
    if (state.embers.length >= WAVE.emberMax) return;
    state.embers.push({
      x: range(rng, 50, FIELD.width - 50),
      y: range(rng, 70, FIELD.height - 50),
      radius: 8,
      pulse: range(rng, 0, Math.PI * 2),
      life: 14, // seconds before it fades unclaimed
    });
  }

  function burst(x, y, hue, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = rng() * Math.PI * 2;
      const v = range(rng, speed * 0.3, speed);
      state.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: range(rng, 0.35, 0.8),
        maxLife: 0.8,
        hue,
        size: range(rng, 1.5, 3.5),
      });
    }
  }

  function floater(x, y, text) {
    state.floaters.push({ x, y, text, life: 1.0 });
  }

  function burnShade(index) {
    const shade = state.shades[index];
    const gained = shade.score * state.combo;
    state.score += gained;
    state.kills += 1;
    state.comboTimer = SCORE.comboWindow;
    if (state.kills % 5 === 0 && state.combo < SCORE.comboMax) state.combo += 1;
    burst(shade.x, shade.y, shade.kind === KIND_BRUTE ? 45 : 190, shade.kind === KIND_BRUTE ? 26 : 14, 150);
    floater(shade.x, shade.y - 14, `+${gained}`);
    state.shades.splice(index, 1);
  }

  function hitPlayer(shade) {
    const player = state.player;
    player.invulnerable = PLAYER.invulnerableTime;
    player.light = Math.max(PLAYER.lightMin, player.light - PLAYER.lightHitLoss);
    state.lives -= 1;
    state.combo = 1;
    state.comboTimer = 0;
    state.shake = 14;
    state.flash = 1;
    burst(player.x, player.y, 0, 30, 220);
    floater(player.x, player.y - 26, 'SNUFFED!');
    if (state.lives <= 0) {
      state.screen = SCREEN_OVER;
      state.best = Math.max(state.best, state.score);
      return EVENT_OVER;
    }
    return EVENT_HIT;
  }

  /** Reset to the title attract mode: shades drift, nothing can hurt the keeper. */
  function reset() {
    state.time = 0;
    state.screen = SCREEN_TITLE;
    state.score = 0;
    state.wave = 1;
    state.waveTime = 0;
    state.lives = 3;
    state.combo = 1;
    state.comboTimer = 0;
    state.kills = 0;
    state.embersEaten = 0;
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height / 2;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.light = PLAYER.lightStart;
    state.player.dashTime = 0;
    state.player.dashCooldown = 0;
    state.player.invulnerable = 0;
    state.shades = [];
    state.embers = [];
    state.sparks = [];
    state.floaters = [];
    state.spawnTimer = 1.2;
    state.emberTimer = 1.0;
    state.shake = 0;
    state.flash = 0;
    state.message = '';
    state.messageTimer = 0;
    for (let i = 0; i < 5; i += 1) spawnShade();
    for (let i = 0; i < 2; i += 1) spawnEmber();
  }

  function startGame() {
    reset();
    state.screen = SCREEN_PLAY;
    state.message = 'WAVE 1 — KEEP THE LIGHT ALIVE';
    state.messageTimer = 2.2;
  }

  /**
   * Advance the world one fixed step. `move` is the {x, y} direction (0 when idle),
   * `dash` requests a dash this step, `attract` runs the title-screen drift where
   * shades never touch the keeper. Returns an EVENT_* bitmask.
   */
  function step(dt, move, dash, attract) {
    let events = EVENT_NONE;
    state.time += dt;
    const player = state.player;

    // Timers that tick whatever the screen.
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.8);
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    for (let i = state.sparks.length - 1; i >= 0; i -= 1) {
      const s = state.sparks[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.96;
      s.vy *= 0.96;
      if (s.life <= 0) state.sparks.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.life -= dt;
      f.y -= 28 * dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }

    // Title attract: shades wander toward the keeper but the light only tickles
    // them, and embers drift — a living backdrop behind the title text.
    if (attract) {
      driftShades(dt, true);
      return events;
    }
    if (state.screen !== SCREEN_PLAY) return events;

    // --- movement ---
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (dash && player.dashCooldown <= 0 && (move.x !== 0 || move.y !== 0)) {
      player.dashTime = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
      events |= EVENT_NONE; // dash is felt, not scored
    }
    const speed = player.dashTime > 0 ? PLAYER.dashSpeed : PLAYER.speed;
    if (player.dashTime > 0) player.dashTime -= dt;
    player.vx = move.x * speed;
    player.vy = move.y * speed;
    player.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, player.x + player.vx * dt));
    player.y = Math.min(FIELD.height - PLAYER.radius, Math.max(PLAYER.radius, player.y + player.vy * dt));
    if (move.x !== 0 || move.y !== 0) player.facing = Math.atan2(move.y, move.x);
    if (player.invulnerable > 0) player.invulnerable -= dt;
    // The glow slowly recovers on its own — never to full, so embers still matter.
    player.light = Math.min(PLAYER.lightStart, player.light + PLAYER.lightRegen * dt);

    // --- waves ---
    state.waveTime += dt;
    if (state.waveTime >= WAVE.lengthSeconds) {
      state.wave += 1;
      state.waveTime = 0;
      state.message = `WAVE ${state.wave}`;
      state.messageTimer = 2.0;
      events |= EVENT_WAVE;
    }

    // --- spawns ---
    const interval = Math.max(WAVE.spawnMin, WAVE.spawnStart - (state.wave - 1) * WAVE.spawnStep);
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnShade();
      state.spawnTimer = interval * range(rng, 0.85, 1.15);
    }
    state.emberTimer -= dt;
    if (state.emberTimer <= 0) {
      spawnEmber();
      state.emberTimer = WAVE.emberEvery * range(rng, 0.8, 1.25);
    }

    // --- embers: pulse, age, get eaten ---
    for (let i = state.embers.length - 1; i >= 0; i -= 1) {
      const ember = state.embers[i];
      ember.pulse += dt * 3;
      ember.life -= dt;
      if (ember.life <= 0) {
        state.embers.splice(i, 1);
        continue;
      }
      const dx = ember.x - player.x;
      const dy = ember.y - player.y;
      if (Math.hypot(dx, dy) < PLAYER.radius + ember.radius + 6) {
        state.embers.splice(i, 1);
        state.score += SCORE.ember;
        state.embersEaten += 1;
        player.light = Math.min(PLAYER.lightMax, player.light + PLAYER.lightEmberGain);
        burst(ember.x, ember.y, 45, 10, 110);
        floater(ember.x, ember.y - 12, `+${SCORE.ember}`);
        events |= EVENT_EMBER;
      }
    }

    // --- shades: drift, burn in the light, or land a hit ---
    const burned = driftShades(dt, false);
    events |= burned;
    if (state.screen !== SCREEN_PLAY) return events | EVENT_OVER;

    // A shade that survived the light and touches the keeper snuffs a lantern.
    if (player.invulnerable <= 0) {
      for (let i = state.shades.length - 1; i >= 0; i -= 1) {
        const shade = state.shades[i];
        const dx = shade.x - player.x;
        const dy = shade.y - player.y;
        if (Math.hypot(dx, dy) < shade.radius + PLAYER.radius - 2) {
          state.shades.splice(i, 1);
          const outcome = hitPlayer(shade);
          events |= outcome;
          if (outcome & EVENT_OVER) return events;
          break;
        }
      }
    }
    return events;
  }

  /** Move every shade toward the keeper; burn the ones inside the glow. */
  function driftShades(dt, harmless) {
    let events = EVENT_NONE;
    const player = state.player;
    for (let i = state.shades.length - 1; i >= 0; i -= 1) {
      const shade = state.shades[i];
      shade.wobble += shade.wobbleSpeed * dt;
      const dx = player.x - shade.x;
      const dy = player.y - shade.y;
      const dist = Math.hypot(dx, dy) || 1;
      // A drunken weave on top of the homing, so the swarm never looks scripted.
      const wob = Math.sin(shade.wobble) * 0.55;
      const nx = dx / dist;
      const ny = dy / dist;
      const mx = nx - ny * wob;
      const my = ny + nx * wob;
      const mLen = Math.hypot(mx, my) || 1;
      shade.x += (mx / mLen) * shade.speed * dt;
      shade.y += (my / mLen) * shade.speed * dt;
      // Inside the glow the shade burns: its hp ticks down, faster near the flame.
      if (!harmless && dist < player.light) {
        const closeness = 1 - dist / player.light; // 0 at the edge, 1 at the keeper
        shade.hp -= dt * (1 + closeness * 1.6);
        if (shade.hp <= 0) {
          burnShade(i);
          events |= EVENT_BURN;
        }
      }
    }
    return events;
  }

  reset();
  return { state, step, reset, startGame, STEP };
}
