/* Web Audio API synthesizer for Voxel Beast Online */
(function (global) {
  let ctx = null;
  let muted = false;

  function init() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function setMuted(val) {
    muted = Boolean(val);
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function play(type) {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    const g = ctx.createGain();
    const o = ctx.createOscillator();

    try {
      if (type === 'hit') {
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(240, t);
        o.frequency.exponentialRampToValueAtTime(65, t + 0.14);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.17);
      } else if (type === 'roar') {
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(185, t);
        o.frequency.exponentialRampToValueAtTime(98, t + 0.35);
        o.frequency.exponentialRampToValueAtTime(58, t + 0.85);
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass'; f.frequency.setValueAtTime(340, t); f.Q.value = 2.4;
        g.gain.setValueAtTime(0.01, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.1);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.88);
        o.connect(f); f.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.9);
      } else if (type === 'charge') {
        o.type = 'triangle';
        o.frequency.setValueAtTime(130, t);
        o.frequency.exponentialRampToValueAtTime(720, t + 0.55);
        g.gain.setValueAtTime(0.01, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.45);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.6);
      } else if (type === 'beam') {
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(150, t);
        o.frequency.linearRampToValueAtTime(92, t + 0.72);
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.setValueAtTime(920, t);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
        o.connect(f); f.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.77);
      } else if (type === 'boom') {
        o.type = 'sine';
        o.frequency.setValueAtTime(98, t);
        o.frequency.exponentialRampToValueAtTime(22, t + 0.5);
        g.gain.setValueAtTime(0.24, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.54);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.56);
      } else if (type === 'gem') {
        o.type = 'triangle';
        o.frequency.setValueAtTime(560, t);
        o.frequency.exponentialRampToValueAtTime(980, t + 0.14);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.18);
      } else if (type === 'evolve') {
        [392, 523, 659, 784].forEach((freq, i) => {
          const oc = ctx.createOscillator();
          const gn = ctx.createGain();
          oc.type = 'triangle';
          oc.frequency.setValueAtTime(freq, t + i * 0.08);
          gn.gain.setValueAtTime(0.001, t + i * 0.08);
          gn.gain.linearRampToValueAtTime(0.13, t + i * 0.08 + 0.03);
          gn.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.34);
          oc.connect(gn); gn.connect(ctx.destination);
          oc.start(t + i * 0.08); oc.stop(t + i * 0.08 + 0.36);
        });
      } else if (type === 'heal') {
        o.type = 'sine';
        o.frequency.setValueAtTime(440, t);
        o.frequency.exponentialRampToValueAtTime(760, t + 0.28);
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.32);
      } else if (type === 'ping') {
        o.type = 'sine';
        o.frequency.setValueAtTime(780, t);
        o.frequency.setValueAtTime(1040, t + 0.07);
        g.gain.setValueAtTime(0.1, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.23);
      } else if (type === 'collapse') {
        o.type = 'square';
        o.frequency.setValueAtTime(115, t);
        o.frequency.exponentialRampToValueAtTime(28, t + 0.42);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.46);
      } else if (type === 'victory') {
        [523, 659, 784, 1046].forEach((freq, i) => {
          const oc = ctx.createOscillator();
          const gn = ctx.createGain();
          oc.type = 'triangle';
          oc.frequency.setValueAtTime(freq, t + i * 0.11);
          gn.gain.setValueAtTime(0.14, t + i * 0.11);
          gn.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.45);
          oc.connect(gn); gn.connect(ctx.destination);
          oc.start(t + i * 0.11); oc.stop(t + i * 0.11 + 0.48);
        });
      }
    } catch (_) {}
  }

  global.SFX = { init, play, setMuted, isMuted };
})(window);
