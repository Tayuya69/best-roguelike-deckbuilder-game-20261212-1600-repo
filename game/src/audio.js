// audio.js — tiny WebAudio synth: card snaps, hits, coins and bloom chimes. No files.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.08, delay = 0) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const buf = c.createBuffer(1, Math.max(1, c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(); src.buffer = buf;
  const g = c.createGain(); g.gain.value = vol;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400;
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  snap() { noise(0.07, 0.1); tone(720, 0.06, 'triangle', 0.05, 300); },
  hit(big = false) { noise(0.12, big ? 0.2 : 0.12); tone(big ? 90 : 140, 0.18, 'sawtooth', 0.1, -60); },
  block() { tone(320, 0.1, 'square', 0.05); tone(480, 0.12, 'square', 0.04, 0, 0.05); },
  coin() { tone(1180, 0.09, 'sine', 0.09); tone(1560, 0.16, 'sine', 0.09, 0, 0.07); },
  bloom() { [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.22, 'sine', 0.08, 0, i * 0.06)); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.1, -120); noise(0.1, 0.08); },
  turn() { tone(520, 0.1, 'triangle', 0.07); tone(780, 0.14, 'triangle', 0.07, 0, 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, 0, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.1, 0, i * 0.14)); },
};
