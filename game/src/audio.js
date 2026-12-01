// All sound is synthesised with WebAudio — no audio files, no network.
// A quiet hum under the game, a chime for embers, a crackle for a burn,
// a low thud for a hit. Created lazily on the first user gesture so the
// browser's autoplay policy never blocks the game; silent when it cannot start.
export function makeAudio() {
  let context = null;
  let hum = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      // The lantern hum: two detuned sines, barely there, through a lowpass.
      const gain = context.createGain();
      gain.gain.value = 0.035;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const oscA = context.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = 110;
      const oscB = context.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.value = 110.7;
      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(context.destination);
      oscA.start();
      oscB.start();
      hum = gain;
    } catch {
      context = null;
    }
    return context;
  }

  function blip(frequency, duration, type, volume, slideTo) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Sound is garnish; a failure here must never stop the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    ember() {
      blip(880, 0.18, 'sine', 0.12, 1320);
    },
    burn() {
      blip(220, 0.12, 'triangle', 0.08, 90);
    },
    hit() {
      blip(140, 0.35, 'sawtooth', 0.16, 55);
    },
    dash() {
      blip(520, 0.1, 'sine', 0.06, 780);
    },
    wave() {
      blip(330, 0.4, 'sine', 0.1, 660);
    },
    over() {
      blip(220, 0.9, 'sine', 0.14, 55);
    },
    setMuted(value) {
      muted = value;
      if (hum !== null) hum.gain.value = value ? 0 : 0.035;
    },
    toggleMuted() {
      this.setMuted(!muted);
      return muted;
    },
  };
}
