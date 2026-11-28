// Tiny WebAudio sound effects, synthesized at run time — no audio files to load.
// Every call is guarded: in a headless browser or with sound off, nothing breaks.

export function createAudio() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** Play one short tone: a frequency that slides to `to`, for `seconds`, at `volume`. */
  function tone(from, to, seconds, volume, type = 'sine') {
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') {
      // Headless or locked audio: resume once, silently, and skip this note.
      if (ctx) ctx.resume().catch(() => {});
      return;
    }
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(from, ctx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), ctx.currentTime + seconds);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + seconds);
    } catch {
      // Sound is garnish: never let it stop the game.
    }
  }

  return {
    /** A quick rising chirp when the turkey jumps. */
    jump() {
      tone(320, 640, 0.14, 0.12, 'triangle');
    },
    /** A bright two-note ding for a corn pickup. */
    pickup() {
      tone(880, 880, 0.07, 0.1, 'sine');
      setTimeout(() => tone(1320, 1320, 0.09, 0.1, 'sine'), 60);
    },
    /** A low thud when the turkey is hit. */
    hit() {
      tone(180, 60, 0.22, 0.18, 'sawtooth');
    },
    /** A rising alarm when the farmer spots the turkey. */
    spotted() {
      tone(500, 900, 0.25, 0.12, 'square');
      setTimeout(() => tone(500, 900, 0.25, 0.12, 'square'), 220);
    },
    /** A little fanfare for escaping to the forest. */
    escape() {
      [523, 659, 784, 1047].forEach((freq, index) => {
        setTimeout(() => tone(freq, freq, 0.16, 0.12, 'triangle'), index * 110);
      });
    },
    /** A sad descending slide for being caught. */
    caught() {
      tone(400, 110, 0.5, 0.14, 'sawtooth');
    },
  };
}
