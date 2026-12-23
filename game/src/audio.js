// All sound is synthesized: a puttering engine, countdown beeps, item
// jingles and a finish fanfare. No files, no network.

let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 620;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = 0; }
export function isMuted() { return muted; }

export function engine(speedRatio, boosting) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(58 + Math.abs(speedRatio) * 165 + (boosting ? 42 : 0), t, 0.06);
  engineGain.gain.setTargetAtTime(0.028 + Math.abs(speedRatio) * 0.03, t, 0.09);
}

function tone(freq, dur, type = 'sine', vol = 0.14, delay = 0, slide = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  count: (go) => tone(go ? 880 : 440, go ? 0.5 : 0.18, 'square', 0.1),
  pickup: () => { tone(660, 0.1, 'sine', 0.12); tone(990, 0.16, 'sine', 0.12, 0.08); },
  boost: () => tone(300, 0.45, 'sawtooth', 0.08, 0, 700),
  shield: () => tone(520, 0.3, 'sine', 0.1, 0, 260),
  throwIt: () => tone(700, 0.22, 'sine', 0.09, 0, -420),
  spin: () => tone(600, 0.5, 'square', 0.07, 0, -480),
  pop: () => tone(240, 0.18, 'sine', 0.16, 0, 500),
  lap: () => { tone(784, 0.14, 'triangle', 0.13); tone(1046, 0.22, 'triangle', 0.13, 0.12); },
  bump: () => tone(120, 0.1, 'sine', 0.12, 0, -50),
  fanfare: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.14, i * 0.16)),
};
