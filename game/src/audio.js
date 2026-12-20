// Synthesised sound only: a propeller engine hum, a ring chime, a landing thud.
// No audio files, no network. Created on the first user gesture.
export function createAudio() {
  let ctx = null;
  let osc = null;
  let osc2 = null;
  let gain = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);
      osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 70;
      osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 140;
      const g2 = ctx.createGain();
      g2.gain.value = 0.4;
      osc.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      osc.start();
      osc2.start();
      return true;
    } catch {
      return false;
    }
  }

  return {
    start() {
      if (started) return;
      if (!ensure()) return;
      started = true;
      if (ctx.state === 'suspended') ctx.resume();
    },
    setEngine(throttle, speed) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      gain.gain.setTargetAtTime(0.05 + throttle * 0.06, t, 0.1);
      osc.frequency.setTargetAtTime(55 + throttle * 65 + speed * 0.4, t, 0.1);
      osc2.frequency.setTargetAtTime(110 + throttle * 130 + speed * 0.8, t, 0.1);
    },
    stopEngine() {
      if (!ctx) return;
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    },
    ring() {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      for (const [freq, when] of [[880, 0], [1318, 0.09]]) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.18, t + when);
        g.gain.exponentialRampToValueAtTime(0.001, t + when + 0.35);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t + when);
        o.stop(t + when + 0.4);
      }
    },
    thud() {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.35);
    },
    toggleMute() {
      muted = !muted;
      if (gain) gain.gain.value = muted ? 0 : 0.08;
      return muted;
    },
  };
}
