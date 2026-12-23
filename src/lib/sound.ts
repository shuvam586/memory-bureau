// Owner: shell agent. Original WebAudio synthesis only, silent unless settings.sound is on.
import { getSettings } from './settings.ts';

export type Sound = 'tick' | 'stamp' | 'pin' | 'bell' | 'paper' | 'ratchet' | 'warn';

let ctx: AudioContext | null = null, out: GainNode, hiss: AudioBuffer;
let gestured = false;
const last: Partial<Record<Sound, number>> = {};
if (typeof window !== 'undefined') {
  const mark = () => { gestured = true; removeEventListener('pointerdown', mark, true); removeEventListener('keydown', mark, true); };
  addEventListener('pointerdown', mark, true); addEventListener('keydown', mark, true);
}

function wake() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain(); out.gain.value = 0.32;
    out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
/** Gain that jumps up and dies away: everything on a desk sounds like this. */
function decay(c: AudioContext, at: number, peak: number, secs: number, attack = 0.002) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + secs);
  g.connect(out);
  return g;
}
function tone(c: AudioContext, at: number, hz: number, peak: number, secs: number, type: OscillatorType = 'sine', slide = hz) {
  const o = c.createOscillator();
  o.type = type; o.frequency.setValueAtTime(hz, at); o.frequency.exponentialRampToValueAtTime(slide, at + secs);
  o.connect(decay(c, at, peak, secs)); o.start(at); o.stop(at + secs + 0.02);
}
function noise(c: AudioContext, at: number, hz: number, q: number, peak: number, secs: number, attack?: number) {
  const s = c.createBufferSource(), f = c.createBiquadFilter();
  s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q;
  s.connect(f).connect(decay(c, at, peak, secs, attack)); s.start(at, Math.random() * 0.4, secs + 0.02);
}
const make: Record<Sound, (c: AudioContext, t: number) => void> = {
  tick: (c, t) => { noise(c, t, 4200, 6, 0.35, 0.025); tone(c, t, 1900, 0.06, 0.02, 'triangle'); },
  ratchet: (c, t) => { [0, 0.045].forEach((d, i) => { noise(c, t + d, 2300 + i * 500, 7, 0.8, 0.04); tone(c, t + d, 640 + i * 90, 0.12, 0.035, 'square'); }); },
  pin: (c, t) => { noise(c, t, 3000, 2, 0.5, 0.03); tone(c, t + 0.008, 260, 0.4, 0.09, 'sine', 150); },
  stamp: (c, t) => { tone(c, t, 150, 0.95, 0.2, 'sine', 46); noise(c, t, 700, 0.8, 0.9, 0.08); noise(c, t + 0.12, 1800, 1.5, 0.12, 0.1, 0.02); },
  paper: (c, t) => { noise(c, t, 3400, 0.7, 0.28, 0.16, 0.05); noise(c, t + 0.1, 5200, 0.9, 0.2, 0.14, 0.04); },
  bell: (c, t) => { [[1, 0.42, 1.6], [2.41, 0.2, 1], [3.9, 0.1, 0.6], [5.2, 0.05, 0.35]].forEach(([k, g, s]) => tone(c, t, 1180 * k, g, s)); noise(c, t, 6000, 3, 0.25, 0.02); },
  warn: (c, t) => { tone(c, t, 392, 0.22, 0.16, 'triangle'); tone(c, t + 0.18, 311, 0.24, 0.26, 'triangle'); },
};

export function play(s: Sound) {
  if (!getSettings().sound || !gestured || typeof AudioContext === 'undefined') return;
  const now = performance.now();
  if (now - (last[s] ?? -1e9) < 28) return; // a dragged dial should purr, not scream
  last[s] = now;
  try { const c = wake(); make[s](c, c.currentTime + 0.005); } catch { /* no audio device: the Bureau carries on */ }
}
