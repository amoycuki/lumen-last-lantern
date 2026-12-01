// LUMEN // THE LAST LANTERN — tuning constants. One file, one job: every number
// the game balances on lives here so a play-tester can retune without touching logic.
export const FIELD = { width: 960, height: 540 };

export const PLAYER = {
  radius: 14,
  speed: 265, // px per second
  dashSpeed: 640,
  dashTime: 0.16, // seconds of burst
  dashCooldown: 1.1, // seconds between dashes
  invulnerableTime: 1.6, // seconds of grace after a hit
  lightStart: 150, // px radius of the lantern glow
  lightMax: 225,
  lightMin: 55,
  lightHitLoss: 46, // glow lost when a shade lands a hit
  lightEmberGain: 13, // glow gained per ember eaten
  lightRegen: 1.5, // glow regained per second, slowly, so a careful player recovers
};

export const SHADE = {
  // kind: [radius, speed, hp (burn seconds inside the light), score]
  wisp: { radius: 13, speed: 62, hp: 0.9, score: 10 },
  dart: { radius: 10, speed: 138, hp: 0.55, score: 15 },
  brute: { radius: 24, speed: 38, hp: 2.6, score: 40 },
};

export const WAVE = {
  lengthSeconds: 22, // a wave lasts this long before the next one begins
  spawnStart: 1.15, // seconds between spawns at wave 1
  spawnMin: 0.34, // fastest the spawner ever gets
  spawnStep: 0.09, // seconds shaved off the interval per wave
  speedStep: 0.07, // +7% shade speed per wave
  emberEvery: 3.4, // seconds between ember spawns
  emberMax: 5, // embers alive at once, at most
  dartFromWave: 2, // darts join the dark from wave 2
  bruteFromWave: 3, // brutes join from wave 3
};

export const SCORE = {
  ember: 25,
  comboWindow: 3.0, // seconds a kill-chain stays alive
  comboMax: 8, // x8 is the loudest the multiplier ever gets
};

export const STEP = 1 / 60; // fixed simulation step, seconds
