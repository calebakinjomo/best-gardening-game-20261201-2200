// WebAudio synth sound effects — no audio files, everything is oscillators and filtered
// noise built at call time. Silent until the first user gesture (browsers require it).

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, filterFreq) {
    const ac = ensure();
    if (!ac || muted) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    plant() { tone(420, 0.12, 'sine', 0.18, 0, 260); noise(0.08, 0.1, 900); },
    water() { noise(0.35, 0.16, 1400); tone(300, 0.2, 'sine', 0.06, 0, 180); },
    harvest() { tone(660, 0.1, 'triangle', 0.2); tone(880, 0.14, 'triangle', 0.2, 0.08); },
    coin() { tone(990, 0.09, 'square', 0.1); tone(1320, 0.16, 'square', 0.1, 0.07); },
    error() { tone(160, 0.16, 'sawtooth', 0.1, 0, 110); },
    day() { tone(523, 0.14, 'triangle', 0.16); tone(659, 0.14, 'triangle', 0.16, 0.1); tone(784, 0.22, 'triangle', 0.16, 0.2); },
    bee() { tone(220, 0.2, 'sawtooth', 0.04, 0, 320); },
  };
}
