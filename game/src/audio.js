// Tiny synthesized sound effects: plain WebAudio oscillators, no audio files,
// so the game loads nothing over the network. Silent until the first gesture.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + seconds);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    } catch {
      // Audio is decoration; a failure never breaks the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    chop() { tone(180, 0.09, 'triangle', 0.16, 90); },
    pickup() { tone(660, 0.1, 'sine', 0.14, 990); },
    eat() { tone(420, 0.12, 'sine', 0.14, 300); },
    craft() { tone(300, 0.16, 'square', 0.08, 520); tone(520, 0.2, 'sine', 0.1, 780); },
    hit() { tone(140, 0.08, 'sawtooth', 0.14, 70); },
    hurt() { tone(220, 0.22, 'sawtooth', 0.16, 90); },
    wolfDie() { tone(320, 0.3, 'triangle', 0.14, 60); },
    howl() { tone(500, 0.9, 'sine', 0.05, 760); },
    dawn() { tone(392, 0.35, 'sine', 0.1, 587); tone(587, 0.4, 'sine', 0.08, 784); },
    denied() { tone(160, 0.12, 'square', 0.08, 120); },
  };
}
