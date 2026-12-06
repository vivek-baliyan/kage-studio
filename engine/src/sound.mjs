// Seeing the sound (master plan Phase 9): out/sound.jpg and two loudness checks, ffmpeg only.
// Rows on one time axis: spectrogram, momentary loudness (-14 LUFS line), voice-on stretches; thin marks on top for scene
// cuts (white), sound effects (orange) and bar lines (grey).
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';

export const DUCK_LIMIT = -20, JUMP_LU = 6, JUMP_WINDOW = 0.5;

/** Momentary loudness every 0.1 s: [{ t, m }] from ffmpeg's ebur128 frame log. */
export function loudSeries(wav) {
  const r = spawnSync('ffmpeg', ['-v', 'verbose', '-nostats', '-i', wav, '-af', 'ebur128=framelog=verbose', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const out = [];
  for (const m of r.stderr.matchAll(/t:\s*([\d.]+)\s+TARGET:\S+ LUFS\s+M:\s*(-?[\d.]+|-?inf)/g)) out.push({ t: +m[1], m: m[2].includes('inf') ? -120 : +m[2] });
  return out;
}

/** Jumps of more than 6 LU within 0.5 s that are not near a planned hit (within `slack` s before or after). Both sides must be audible (> -50). */
export function loudnessJumps(series, planned = [], { lu = JUMP_LU, win = JUMP_WINDOW, slack = 0.6 } = {}) {
  const out = []; let last = -9;
  series.forEach((p, i) => {
    const prev = series.filter((q, j) => j < i && p.t - q.t <= win + 1e-6 && p.t - q.t >= win - 0.11).at(0);
    if (!prev || prev.m < -50 || p.m < -50 || Math.abs(p.m - prev.m) <= lu) return;
    if (planned.some(h => h >= prev.t - slack && h <= p.t + slack) || p.t - last < 1) return;
    last = p.t; out.push({ t: +prev.t.toFixed(1), from: prev.m, to: p.m });
  });
  return out;
}

/** Decodes to mono float samples at 8 kHz. */
export function decode(file, rate = 8000) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { maxBuffer: 1 << 29 });
  const b = r.stdout; return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length - b.length % 4));
}

/**
 * The music and effects under the voice. The mix holds the voice (scaled by an unknown gain, placed at `offset` s) plus
 * things that do not correlate with it, so g = <mix, voice> / <voice, voice> and the residual mix - g*voice is the bed.
 * Returns { corr, bed: [{ from, to, db }] } with the bed's level (RMS dB, +-2 dB of LUFS) in each voiced stretch of ≥ 1 s.
 */
export function bedUnderVoice(mix, voice, rate, offset, stretches) {
  // the resampler and the delay filter shift the voice by a few ms: find the offset (within 60 ms of the nominal) that matches best
  const nom = Math.round(offset * rate), a0 = Math.min(Math.floor(voice.length / 4), 6 * rate), len = Math.min(voice.length - a0, 12 * rate);
  let o = nom, best = -1;
  for (let lag = Math.max(0, nom - Math.round(0.06 * rate)); lag <= nom + Math.round(0.06 * rate); lag++) {
    let mv = 0, vv = 0, mm = 0;
    for (let i = a0; i < a0 + len && i + lag < mix.length; i += 2) { const v = voice[i], m = mix[i + lag]; mv += m * v; vv += v * v; mm += m * m; }
    const c = vv && mm ? Math.abs(mv) / Math.sqrt(vv * mm) : 0;
    if (c > best) { best = c; o = lag; }
  }
  const n = Math.min(mix.length - o, voice.length);
  if (n <= 0) return { corr: 0, bed: [] };
  let mv = 0, vv = 0, mm = 0;
  for (let i = 0; i < n; i++) { const v = voice[i], m = mix[i + o]; mv += m * v; vv += v * v; mm += m * m; }
  const g = vv ? mv / vv : 0, corr = vv && mm ? mv / Math.sqrt(vv * mm) : 0;
  const bed = stretches.filter(s => s.to - s.from >= 1).map(s => {
    const a = Math.max(0, Math.round(s.from * rate)), b = Math.min(mix.length, Math.round(s.to * rate)); let e = 0;
    for (let i = a; i < b; i++) { const j = i - o, r = mix[i] - g * (j >= 0 && j < voice.length ? voice[j] : 0); e += r * r; }
    return { from: s.from, to: s.to, db: +(10 * Math.log10(e / Math.max(1, b - a) + 1e-12) - 0.7).toFixed(1) };
  });
  return { corr, bed };
}

/** Voiced stretches from word timings (gaps under 0.35 s join): [{ from, to }] in film seconds. */
export function voiced(timings, gap = 0.35) {
  const out = [];
  for (const w of [...timings].sort((a, b) => a.start - b.start)) {
    const l = out.at(-1);
    if (l && w.start - l.to < gap) l.to = Math.max(l.to, w.end); else out.push({ from: w.start, to: w.end });
  }
  return out;
}

/** Review findings: the bed above DUCK_LIMIT under speech, and unplanned jumps. */
export function soundFindings({ bed, corr, jumps }) {
  const F = [];
  if (corr >= 0.3) for (const b of bed.filter(x => x.db > DUCK_LIMIT).slice(0, 3))
    F.push({ kind: 'duck', severity: 'warn', t: b.from, text: '', fix: `music and effects under the voice at ${b.db} dB (limit ${DUCK_LIMIT}) from ${b.from.toFixed(1)} s to ${b.to.toFixed(1)} s: ducking did not hold` });
  for (const j of jumps.slice(0, 4)) F.push({ kind: 'jump', severity: 'warn', t: j.t, text: '', fix: `loudness jumps ${j.from} to ${j.to} LUFS within 0.5 s and no planned hit is there` });
  return F;
}

/** out/sound.jpg. marks: { cuts: [s], sfx: [s], bars: [s] }, stretches: voiced(). Returns the file or null. */
export function soundSheet({ wav, out, duration, series, stretches, marks = {}, W = 1800 }) {
  const px = t => Math.round(t / duration * (W - 1)), tmp = out.replace(/\.jpg$/, '.spec.png'), script = out.replace(/\.jpg$/, '.filter.txt');
  const sp = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-lavfi', `showspectrumpic=s=${W}x300:legend=0:scale=log:color=intensity`, '-frames:v', '1', tmp]);
  if (sp.status !== 0) { console.error(String(sp.stderr).slice(0, 400)); return null; }
  const box = (x, y, w, h, c) => `drawbox=x=${x}:y=${y}:w=${Math.max(1, w)}:h=${h}:color=${c}:t=fill`;
  const f = [];
  // canvas 300 (spectrum) + 220 (loudness) + 40 (voice) + 30 (marks on top) = 590
  f.push(box(0, 300, W, 220, '0x101828'), box(0, 520, W, 40, '0x101828'));
  const y = db => Math.round(300 + 220 * (1 - Math.min(1, Math.max(0, (db + 50) / 40))));   // -50 .. -10 LUFS
  for (const p of series.filter((_, i) => i % 3 === 0)) f.push(box(px(p.t), y(p.m), Math.max(2, Math.round(W / duration * 0.3)), 520 - y(p.m), '0x4aa3ff'));
  f.push(box(0, y(-14), W, 2, '0xffcc00'));
  for (const s of stretches) f.push(box(px(s.from), 524, px(s.to) - px(s.from), 32, '0x2fd07f'));
  for (const t of marks.bars ?? []) f.push(box(px(t), 0, 1, 560, '0x556070'));
  for (const t of marks.cuts ?? []) f.push(box(px(t), 0, 2, 560, '0xffffff'));
  for (const t of marks.sfx ?? []) f.push(box(px(t), 560, 3, 30, '0xff7a1a'));
  writeFileSync(script, `[0:v]pad=${W}:590:0:0:0x0a0f1a,${f.join(',')}[v]`);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-/filter_complex', script, '-map', '[v]', '-frames:v', '1', '-q:v', '3', out]);
  rmSync(tmp, { force: true }); rmSync(script, { force: true });
  if (r.status !== 0) console.error(String(r.stderr).slice(0, 400));
  return r.status === 0 ? out : null;
}
