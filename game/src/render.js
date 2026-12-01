// All drawing: one canvas, no images, no fonts from the network.
// The look is neon-on-ink — a warm lantern glow against a cold dark field —
// so the screenshots read at a glance even as thumbnails.
import { FIELD, PLAYER } from './config.js';
import { makeRng } from './random.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, KIND_BRUTE, KIND_DART } from './world.js';

// A fixed starfield, seeded once, so every run of the game shares the same sky.
const STARS = (() => {
  const rng = makeRng(20261201);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      r: 0.4 + rng() * 1.3,
      tw: rng() * Math.PI * 2,
      speed: 0.6 + rng() * 1.8,
    });
  }
  return stars;
})();

function lanternIcon(ctx, x, y, scale, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (lit) {
    const glow = ctx.createRadialGradient(0, -2, 1, 0, -2, 16);
    glow.addColorStop(0, 'rgba(255, 196, 90, 0.85)');
    glow.addColorStop(1, 'rgba(255, 196, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -2, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  // The little brass lantern: cap, glass, base.
  ctx.fillStyle = lit ? '#ffb84d' : '#3a3f52';
  ctx.fillRect(-5, -11, 10, 3);
  ctx.fillStyle = lit ? '#ffe9a8' : '#232838';
  ctx.fillRect(-4, -8, 8, 9);
  ctx.fillStyle = lit ? '#c98a2e' : '#3a3f52';
  ctx.fillRect(-5, 1, 10, 3);
  ctx.strokeStyle = lit ? '#8a5a1d' : '#3a3f52';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, -11, 3, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function drawShade(ctx, shade, time) {
  const { x, y, radius, kind } = shade;
  // A smoky body: two offset blobs, darker than the field, rimmed in cold violet.
  ctx.save();
  ctx.translate(x, y);
  const wob = Math.sin(time * 2 + shade.wobble) * radius * 0.12;
  const body = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 1, 0, 0, radius * 1.25);
  if (kind === KIND_BRUTE) {
    body.addColorStop(0, '#3d2b5e');
    body.addColorStop(0.7, '#241a3d');
    body.addColorStop(1, 'rgba(20, 12, 40, 0)');
  } else if (kind === KIND_DART) {
    body.addColorStop(0, '#4a2b6e');
    body.addColorStop(0.7, '#2a1845');
    body.addColorStop(1, 'rgba(24, 12, 48, 0)');
  } else {
    body.addColorStop(0, '#33254f');
    body.addColorStop(0.7, '#1e1433');
    body.addColorStop(1, 'rgba(16, 10, 34, 0)');
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(wob, 0, radius * 1.15, 0, Math.PI * 2);
  ctx.fill();
  // Burn marks: the longer it has cooked in the light, the more it smoulders.
  const hurt = 1 - shade.hp / shade.maxHp;
  if (hurt > 0.15) {
    ctx.fillStyle = `rgba(255, 120, 40, ${0.25 + hurt * 0.5})`;
    ctx.beginPath();
    ctx.arc(-radius * 0.3, -radius * 0.3, radius * (0.3 + hurt * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  // Two cold eyes, always watching the keeper.
  const eyeY = -radius * 0.15;
  const eyeDX = radius * 0.38;
  const eyeR = Math.max(1.5, radius * 0.16);
  ctx.fillStyle = kind === KIND_BRUTE ? '#ff5d73' : '#c9b8ff';
  ctx.beginPath();
  ctx.arc(-eyeDX, eyeY, eyeR, 0, Math.PI * 2);
  ctx.arc(eyeDX, eyeY, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEmber(ctx, ember, time) {
  const pulse = 1 + Math.sin(ember.pulse) * 0.18;
  const r = ember.radius * pulse;
  const glow = ctx.createRadialGradient(ember.x, ember.y, 1, ember.x, ember.y, r * 3.2);
  glow.addColorStop(0, 'rgba(255, 190, 80, 0.9)');
  glow.addColorStop(0.4, 'rgba(255, 140, 40, 0.35)');
  glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(ember.x, ember.y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(ember.x, ember.y, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(ember.x - r * 0.18, ember.y - r * 0.18, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function drawKeeper(ctx, player, time) {
  const { x, y } = player;
  const blink = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.25, 1.25); // the keeper reads small at field scale; give it presence
  if (blink) ctx.globalAlpha = 0.35;
  // Cloak: a deep teal hooded figure, drawn as a soft triangle with a hood.
  ctx.fillStyle = '#123f4a';
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.quadraticCurveTo(11, -4, 12, 10);
  ctx.quadraticCurveTo(0, 15, -12, 10);
  ctx.quadraticCurveTo(-11, -4, 0, -13);
  ctx.fill();
  ctx.fillStyle = '#0d2f38';
  ctx.beginPath();
  ctx.arc(0, -6, 7, 0, Math.PI * 2);
  ctx.fill();
  // The face: two warm dots inside the hood.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(-2.4, -6, 1.4, 0, Math.PI * 2);
  ctx.arc(2.4, -6, 1.4, 0, Math.PI * 2);
  ctx.fill();
  // The lantern swings at the keeper's side, flame flickering.
  const swing = Math.sin(time * 3.2) * 3;
  const flame = 1 + Math.sin(time * 9) * 0.12 + Math.sin(time * 23) * 0.06;
  ctx.strokeStyle = '#8a5a1d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(8, 2);
  ctx.lineTo(13 + swing * 0.4, 8);
  ctx.stroke();
  ctx.save();
  ctx.translate(13 + swing * 0.4, 8);
  ctx.scale(flame, flame);
  const fg = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 9);
  fg.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
  fg.addColorStop(1, 'rgba(255, 160, 50, 0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawHud(ctx, state) {
  const top = 34;
  ctx.save();
  ctx.textBaseline = 'middle';
  // Lives: lantern icons, top-left corner.
  for (let i = 0; i < 3; i += 1) {
    lanternIcon(ctx, 30 + i * 30, top, 1.15, i < state.lives);
  }
  ctx.fillStyle = 'rgba(255, 220, 150, 0.9)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LANTERNS', 122, top);
  // Score: dead centre at the top, the biggest number on screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d0';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, top - 2);
  ctx.fillStyle = 'rgba(255, 220, 150, 0.75)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('S C O R E', FIELD.width / 2, top + 20);
  // Wave: top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#c9b8ff';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 24, top - 2);
  ctx.fillStyle = 'rgba(201, 184, 255, 0.75)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText(`${state.kills} shade${state.kills === 1 ? '' : 's'} burned`, FIELD.width - 24, top + 20);
  // The light meter: a thin bar under the score showing the glow's radius.
  // On the title screen the big lantern already says it, so the meter rests.
  if (state.screen !== SCREEN_TITLE) {
    const meterW = 180;
    const meterX = FIELD.width / 2 - meterW / 2;
    const meterY = top + 34;
    const frac = state.player.light / PLAYER.lightMax;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(meterX, meterY, meterW, 5);
    const grad = ctx.createLinearGradient(meterX, 0, meterX + meterW, 0);
    grad.addColorStop(0, '#ff9a3d');
    grad.addColorStop(1, '#ffe9a8');
    ctx.fillStyle = grad;
    ctx.fillRect(meterX, meterY, meterW * frac, 5);
    ctx.fillStyle = 'rgba(255, 220, 150, 0.75)';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('L I G H T', FIELD.width / 2, meterY + 16);
  }
  // Combo, when it is cooking.
  if (state.combo > 1) {
    ctx.fillStyle = '#ffb84d';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`COMBO x${state.combo}`, 24, FIELD.height - 24);
  }
  ctx.restore();
}

function centreText(ctx, lines, y, width) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const line of lines) {
    ctx.fillStyle = line.color;
    ctx.font = line.font;
    ctx.fillText(line.text, width / 2, y);
    y += line.gap;
  }
  ctx.restore();
  return y;
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 8, 20, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // The big lantern above the title.
  lanternIcon(ctx, FIELD.width / 2, 108, 3.4, true);
  let y = 168;
  y = centreText(ctx, [
    { text: 'LUMEN', color: '#ffe9a8', font: '800 64px system-ui, sans-serif', gap: 62 },
    { text: '//  T H E   L A S T   L A N T E R N', color: '#c9b8ff', font: '600 19px system-ui, sans-serif', gap: 46 },
  ], y, FIELD.width);
  y = centreText(ctx, [
    { text: 'Your light is your weapon — and your life.', color: '#fff3d0', font: '600 17px system-ui, sans-serif', gap: 26 },
    { text: 'Shades burn inside your glow. A shade that reaches you snuffs a lantern', color: 'rgba(255, 243, 208, 0.85)', font: '15px system-ui, sans-serif', gap: 22 },
    { text: 'and shrinks the light. Eat embers to feed the flame.', color: 'rgba(255, 243, 208, 0.85)', font: '15px system-ui, sans-serif', gap: 44 },
  ], y, FIELD.width);
  y = centreText(ctx, [
    { text: 'MOVE  —  WASD or ARROW KEYS', color: '#9fd8e8', font: '600 15px system-ui, sans-serif', gap: 24 },
    { text: 'DASH  —  SHIFT or SPACE        PAUSE  —  P', color: '#9fd8e8', font: '600 15px system-ui, sans-serif', gap: 44 },
  ], y, FIELD.width);
  const pulse = 0.65 + Math.sin(state.time * 3) * 0.35;
  ctx.fillStyle = `rgba(255, 233, 168, ${pulse})`;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER TO LIGHT THE LANTERN', FIELD.width / 2, y + 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Best this session: ' + String(state.best).padStart(6, '0'), FIELD.width / 2, y + 44);
  ctx.restore();
}

function drawOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 16, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  let y = 150;
  y = centreText(ctx, [
    { text: 'THE LIGHT GOES OUT', color: '#ff8a7a', font: '800 46px system-ui, sans-serif', gap: 58 },
    { text: 'The dark keeps what the lantern could not.', color: 'rgba(255, 243, 208, 0.8)', font: '16px system-ui, sans-serif', gap: 58 },
  ], y, FIELD.width);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 220, 150, 0.8)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', FIELD.width / 2, y);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 58px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, y + 52);
  ctx.fillStyle = '#c9b8ff';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}  •  ${state.kills} shade${state.kills === 1 ? '' : 's'} burned  •  ${state.embersEaten} ember${state.embersEaten === 1 ? '' : 's'} eaten`, FIELD.width / 2, y + 102);
  const pulse = 0.65 + Math.sin(state.time * 3) * 0.35;
  ctx.fillStyle = `rgba(255, 233, 168, ${pulse})`;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO KINDLE AGAIN', FIELD.width / 2, y + 152);
  ctx.restore();
}

/** Draw one frame of `state` onto `ctx` (already scaled to FIELD space). */
export function render(ctx, state, paused) {
  const time = state.time;
  ctx.save();
  // Shake: a small random offset while the screen is still rattling.
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  // Ink background with a cold radial falloff.
  const bg = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, 60, FIELD.width / 2, FIELD.height / 2, 620);
  bg.addColorStop(0, '#0d1024');
  bg.addColorStop(1, '#05060f');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);

  // Stars, twinkling.
  for (const star of STARS) {
    const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * star.speed + star.tw));
    ctx.fillStyle = `rgba(190, 205, 255, ${a})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The lantern glow: a warm radial pool of light around the keeper, drawn
  // additively over the dark so the field literally brightens near the flame.
  const player = state.player;
  const glowR = player.light * 1.9;
  const glow = ctx.createRadialGradient(player.x, player.y, 10, player.x, player.y, glowR);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.20)');
  glow.addColorStop(0.45, 'rgba(255, 150, 60, 0.10)');
  glow.addColorStop(1, 'rgba(255, 140, 50, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(player.x, player.y, glowR, 0, Math.PI * 2);
  ctx.fill();
  // The hard edge of the light: a thin golden ring so the weapon's reach reads.
  ctx.strokeStyle = 'rgba(255, 200, 110, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.light, 0, Math.PI * 2);
  ctx.stroke();

  for (const ember of state.embers) drawEmber(ctx, ember, time);
  for (const shade of state.shades) drawShade(ctx, shade, time);
  drawKeeper(ctx, player, time);

  // Sparks and floating score text.
  for (const s of state.sparks) {
    ctx.fillStyle = `hsla(${s.hue}, 90%, 65%, ${Math.max(0, s.life / s.maxLife)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.font = '700 15px system-ui, sans-serif';
  for (const f of state.floaters) {
    ctx.fillStyle = `rgba(255, 233, 168, ${Math.max(0, f.life)})`;
    ctx.fillText(f.text, f.x, f.y);
  }

  // The dark presses in at the edges: a vignette that deepens as the light shrinks.
  const dark = 0.35 + (1 - player.light / PLAYER.lightMax) * 0.35;
  const vig = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.32, FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.75);
  vig.addColorStop(0, 'rgba(2, 3, 8, 0)');
  vig.addColorStop(1, `rgba(2, 3, 8, ${dark})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Red flash after a hit.
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 40, 60, ${state.flash * 0.22})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  drawHud(ctx, state);

  // Wave announcement, centre screen.
  if (state.messageTimer > 0 && state.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(state.message, FIELD.width / 2, FIELD.height / 2 - 90);
    ctx.restore();
  }

  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (state.screen === SCREEN_OVER) drawOver(ctx, state);
  if (paused && state.screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(6, 8, 20, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
    ctx.fillStyle = 'rgba(255, 243, 208, 0.8)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press P to keep playing', FIELD.width / 2, FIELD.height / 2 + 40);
  }
  ctx.restore();
}
