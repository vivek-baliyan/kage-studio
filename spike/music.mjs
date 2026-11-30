// THROWAWAY SPIKE: synthesize 15 s of Rajasthani-flavoured folk percussion + drone, no samples.
// dholak (keherwa taal, 8 beats), khartal clicks, tanpura-like Sa-Pa drone. Writes music.wav
import { writeFileSync } from 'node:fs';
const SR = 44100, DUR = 15, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 1; const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const add = (t0, fn, len, pan = 0, gain = 1) => {
  const s0 = Math.floor(t0 * SR), n = Math.floor(len * SR);
  for (let i = 0; i < n && s0 + i < N; i++) { const v = fn(i / SR) * gain; L[s0 + i] += v * (1 - pan) / 2 * 2 * 0.5; R[s0 + i] += v * (1 + pan) / 2 * 2 * 0.5; }
};
// dholak bass "ge": pitched membrane with downward bend
const ge = (t) => { const f = 80 + 70 * Math.exp(-t * 18); return Math.sin(2 * Math.PI * f * t + 2 * Math.sin(2*Math.PI*40*t)*Math.exp(-t*30)) * Math.exp(-t * 7); };
// dholak treble "na": bright ring + slap noise
const na = (t) => (Math.sin(2 * Math.PI * 392 * t) * 0.7 + Math.sin(2 * Math.PI * 784 * t) * 0.25) * Math.exp(-t * 22) + noise() * Math.exp(-t * 120) * 0.5;
const ta = (t) => noise() * Math.exp(-t * 70) * 0.6 + Math.sin(2 * Math.PI * 520 * t) * Math.exp(-t * 40) * 0.4;
// khartal: wooden clack + jingling metal partials
const kh = (t) => noise() * Math.exp(-t * 300) * 0.8 + [2630, 3710, 5150, 6900].reduce((a, f, i) => a + Math.sin(2 * Math.PI * f * t + i) * Math.exp(-t * (45 + i * 15)), 0) * 0.18;

const BPM = 112, beat = 60 / BPM, START = 2.4, END = 13.6;
// keherwa: Dha Ge Na Ti | Na Ka Dhi Na  (Dha/Dhi = ge+na)
const bol = [['ge', 'na'], ['ge'], ['na'], ['ta'], ['na'], ['ta'], ['ge', 'na'], ['na']];
for (let b = 0, t = START; t < END; b++, t += beat) {
  for (const s of bol[b % 8]) {
    if (s === 'ge') add(t, ge, 0.6, -0.1, 0.9);
    if (s === 'na') add(t, na, 0.3, 0.15, 0.45);
    if (s === 'ta') add(t, ta, 0.2, 0.15, 0.4);
  }
  if (b % 8 === 7 && Math.floor(b / 8) % 2 === 1) add(t + beat / 2, ge, 0.5, -0.1, 0.6); // little fill
}
// khartal on 8ths, accented on beats; a roll while the curtain rises
for (let t = 0.4; t < START; t += 0.07) add(t, kh, 0.12, 0.35, 0.12 + 0.25 * (t / START));
for (let t = START; t < END; t += beat / 2) add(t, kh, 0.15, 0.35, ((t - START) / (beat / 2)) % 2 < 0.5 ? 0.38 : 0.2);
// final hit
add(END, ge, 1.4, 0, 1.3); add(END, kh, 0.3, 0.35, 0.6);

// tanpura-like drone: Pa (G2) and Sa (C3), buzzy harmonics, slow shimmer, fades in/out
const drone = (f, t) => { let v = 0; for (let h = 1; h <= 12; h++) v += Math.sin(2 * Math.PI * f * h * t + h * h * 0.3) / (h ** 1.1) * (1 + 0.5 * Math.sin(2 * Math.PI * (0.2 + h * 0.07) * t)); return v; };
for (let i = 0; i < N; i++) {
  const t = i / SR, env = Math.min(1, t / 1.5) * Math.min(1, (DUR - t) / 1.2);
  const d = (drone(98.0, t) * 0.5 + drone(130.81, t) * 0.6 + drone(261.63, t) * 0.2) * 0.045 * env;
  L[i] += d; R[i] += d * 0.95;
}
// normalize + write 16-bit stereo WAV
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(L[i] / peak * 0.89 * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] / peak * 0.89 * 32767), 46 + i * 4); }
writeFileSync(new URL('./music.wav', import.meta.url), buf);
console.log('music.wav written, peak', peak.toFixed(2));
