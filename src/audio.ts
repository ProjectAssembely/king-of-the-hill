// Every sound is synthesised, so there is nothing to download or license.

import { WEAPONS } from './sim/weapons';

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let level = Number(localStorage.getItem('koth.volume') ?? 0.6);
let noise: AudioBuffer | null = null;

export function wake(): void {
  if (!ctx) {
    ctx = new AudioContext();
    const squeeze = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    out.gain.value = level;
    out.connect(squeeze).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
}
export const volume = () => level;
export function setVolume(v: number): void {
  level = v;
  localStorage.setItem('koth.volume', String(v));
  if (out) out.gain.value = v;
}

function tone(from: number, to: number, len: number, type: OscillatorType, vol: number, delay = 0): void {
  if (!ctx || !out || vol < 0.01 || !level) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + len + 0.02);
}
function hiss(freq: number, len: number, vol: number, type: BiquadFilterType = 'lowpass', delay = 0): void {
  if (!ctx || !out || vol < 0.01 || !level) return;
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true;
  f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.3, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
}

export const sfx = {
  shot(w: number, v: number) {
    switch (WEAPONS[w].id) {
      case 'glove': tone(180, 520, 0.14, 'triangle', 0.25 * v); break;
      case 'chicken': tone(900, 1500, 0.1, 'sawtooth', 0.12 * v); tone(1400, 600, 0.22, 'sawtooth', 0.12 * v, 0.09); break;
      case 'banana': tone(620, 240, 0.07, 'square', 0.07 * v); break;
      case 'popcorn': for (let i = 0; i < 4; i++) tone(500 + i * 130, 200, 0.05, 'square', 0.1 * v, i * 0.022); hiss(2500, 0.15, 0.25 * v); break;
      case 'duck': tone(420, 340, 0.12, 'sawtooth', 0.16 * v); tone(400, 300, 0.16, 'sawtooth', 0.16 * v, 0.14); break;
      case 'bubble': tone(300, 1100, 0.16, 'sine', 0.25 * v); break;
      case 'freeze': tone(1800, 500, 0.22, 'sine', 0.16 * v); break;
      case 'blower': hiss(900, 0.14, 0.14 * v, 'bandpass'); break;
      case 'boombox': tone(110, 45, 0.45, 'sawtooth', 0.4 * v); tone(220, 90, 0.3, 'square', 0.15 * v); break;
      case 'png': hiss(1500, 0.13, 0.4 * v); tone(190, 55, 0.12, 'square', 0.16 * v); break;
      case 'tuna': hiss(1200, 0.18, 0.3 * v, 'bandpass'); break;
      case 'slipper': tone(260, 1300, 0.35, 'triangle', 0.35 * v); hiss(3000, 0.4, 0.2 * v, 'bandpass'); break;
      case 'hole': tone(90, 300, 0.4, 'sine', 0.3 * v); break;
      case 'piano': tone(1200, 160, 0.7, 'sine', 0.16 * v); break;
      default: tone(240, 70, 0.18, 'square', 0.16 * v); hiss(1100, 0.16, 0.3 * v);
    }
  },
  hit(force: number, v: number) {
    if (force > 40) { tone(90, 30, 0.7, 'sawtooth', 0.5 * v); hiss(2600, 0.5, 0.7 * v); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'square', 0.1 * v, i * 0.05)); return; }
    const k = Math.min(1, force / 22);
    tone(420 - k * 220, 80, 0.12 + k * 0.1, 'triangle', (0.15 + k * 0.35) * v);
    if (force > 9) hiss(1500, 0.1, 0.3 * v);
  },
  boom(w: number, v: number) {
    if (WEAPONS[w].id === 'piano') for (const f of [131, 156, 185, 233, 277, 370]) tone(f, f * 0.98, 1.1, 'triangle', 0.16 * v);
    tone(130, 32, 0.45, 'sine', 0.55 * v); hiss(900, 0.4, 0.6 * v);
  },
  pick() { tone(520, 520, 0.07, 'square', 0.1); tone(780, 780, 0.12, 'square', 0.1, 0.07); },
  slipper() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.22, i * 0.09)); },
  out(v: number) { tone(900, 110, 0.8, 'sine', 0.3 * v); hiss(500, 0.5, 0.3 * v, 'lowpass', 0.7); },
  jump() { tone(260, 520, 0.11, 'sine', 0.13); },
  dash() { hiss(1800, 0.2, 0.22, 'bandpass'); },
  tick() { tone(440, 440, 0.12, 'square', 0.12); },
  go() { tone(880, 880, 0.35, 'square', 0.14); },
  warn() { for (let i = 0; i < 3; i++) tone(330, 250, 0.22, 'sawtooth', 0.12, i * 0.3); },
  fall() { tone(80, 25, 1.4, 'sawtooth', 0.35); hiss(400, 1.5, 0.7); },
  win() { [523, 523, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, i === 5 ? 0.6 : 0.14, 'square', 0.12, [0, 0.12, 0.24, 0.36, 0.5, 0.66][i])); },
  click() { tone(600, 400, 0.05, 'triangle', 0.15); },
};
