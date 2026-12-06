// Motion review of a rendered video: the checks that round-2 feedback fixed in the skill test
// (shorts/thecodeshinobi/one-skill-difference, engine/docs/reference/skill-test-2026-12-03.md).
//   1. Something moves in the opening (Shorts: within 0.5 s).
//   2. No dead air: no stretch where nothing on screen changes (Shorts 1.5 s, films 4 s).
//   3. The last frame holds still long enough to read (Shorts 1 s), with no flicker in the hold.
// It measures, it doesn't judge taste: also writes an 8-frame review sheet to look at before showing anyone.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

// Limits per format. still: mean change (0-255 grey, frame at 270 px wide) below which a frame counts as unchanged.
export const LIMITS = {
  short: { open: 0.5, dead: 1.5, hold: 1, still: 0.1 },
  film: { open: 3, dead: 4, hold: 0, still: 0.1 },
};

// diffs[i]: mean change between frame i and i+1. Returns what it found and one line per problem.
export function motionReport(diffs, fps, limits = LIMITS.short) {
  const { open, dead, hold, still } = limits, s = n => n / fps, f1 = x => x.toFixed(1);
  const moving = diffs.map(d => d >= still);
  const first = moving.indexOf(true);
  let tail = 0; while (tail < diffs.length && !moving[diffs.length - 1 - tail]) tail++;
  const deadAir = [];
  for (let i = Math.max(first, 0), run = 0; i < diffs.length - tail; i++) {
    run = moving[i] ? 0 : run + 1;
    const ends = moving[i + 1] !== false || i + 1 === diffs.length - tail;
    if (run && ends && s(run) > dead) deadAir.push([s(i + 1 - run), s(i + 1)]);
  }
  // flicker: after the picture settles (a still run of 0.5 s+ in the last 3 s), it jumps again in 2+ short bursts
  // of 6 frames or fewer, with no easing ramp: a blinking cursor, a re-render, a seek glitch.
  const runs = []; // [start, length, moving] over the last 3 s
  for (let i = Math.max(0, diffs.length - Math.round(3 * fps)); i < diffs.length; i++) {
    const last = runs[runs.length - 1];
    if (last && last[2] === moving[i]) last[1]++; else runs.push([i, 1, moving[i]]);
  }
  const settle = runs.findIndex(([, n, m]) => !m && s(n) >= 0.5);
  const after = settle < 0 ? [] : runs.slice(settle + 1).filter(r => r[2]);
  const flicker = after.length >= 2 && after.every(([, n]) => n <= 6);
  const problems = [];
  if (first < 0) problems.push('nothing moves at all');
  else if (s(first) > open) problems.push(`opening: nothing moves for the first ${f1(s(first))} s (limit ${open} s)`);
  for (const [a, b] of deadAir) problems.push(`dead air: nothing changes from ${f1(a)} to ${f1(b)} s (limit ${dead} s)`);
  if (hold && first >= 0 && s(tail + 1) < hold) problems.push(flicker
    ? `end hold: the picture settles at ${f1(s(runs[settle][0]))} s, then flickers ${after.length} times; hold the last frame still`
    : `end hold: the last frame holds ${f1(s(tail))} s (want ${hold} s)`);
  return { firstMove: first < 0 ? null : s(first), deadAir, endHold: s(tail), problems };
}

function run(args) {
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error) throw new Error('ffmpeg not found — brew install ffmpeg');
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
  return r.stdout;
}

export function videoInfo(video) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate:format=duration', '-of', 'json', video], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffprobe failed on ${video}: ${r.stderr}`);
  const j = JSON.parse(r.stdout), [a, b] = j.streams[0].r_frame_rate.split('/').map(Number);
  return { fps: a / (b || 1), duration: Number(j.format.duration) };
}

// signalstats prints tiny values in exponent form (3.85802e-05); read the whole number, not just its digits.
export function parseDiffs(out) {
  return [...out.matchAll(/YAVG=([-+\d.eE]+)/g)].map(m => Number(m[1]));
}

// Per-frame change, measured on a small grey copy so a 10-minute film stays quick.
export function measureDiffs(video) {
  const out = run(['-i', video, '-vf', 'scale=270:-2,format=gray,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-f', 'null', '-']);
  return parseDiffs(out);
}

// 8 frames spread over the video, the last one 0.1 s from the end, tiled 4x2.
export function reviewSheet(video, out, duration) {
  const ts = Array.from({ length: 8 }, (_, i) => Math.max(0, i < 7 ? duration * (i + 0.5) / 8 : duration - 0.1));
  const ins = ts.flatMap(t => ['-ss', t.toFixed(2), '-i', video]);
  const scaled = ts.map((_, i) => `[${i}:v]scale=480:-2,setsar=1[v${i}]`).join(';');
  run(['-y', ...ins, '-filter_complex', `${scaled};${ts.map((_, i) => `[v${i}]`).join('')}xstack=inputs=8:layout=${'0_0|w0_0|w0+w1_0|w0+w1+w2_0|0_h0|w0_h0|w0+w1_h0|w0+w1+w2_h0'}[o]`, '-map', '[o]', '-frames:v', '1', out]);
  if (!existsSync(out)) throw new Error(`review sheet not written: ${out}`);
  return { out, times: ts };
}

// ---- review v2 (engine-upgrade Phase 1c, 1d; master plan Phase 2) ------------------------------------------------
// Every check below returns findings { kind, severity, t, text, fix }: severity 'fail' only for plainly broken things
// (true peak over -1 dBTP), everything else 'warn' (look at it).

// 1c. Single-frame pops: a frame that differs from both neighbours (diffs[i-1] and diffs[i] both over 4x the local
// median and over 1 grey level) while the picture is still around it (diffs[i-2] and diffs[i+1] under that limit):
// one stray frame, a flash, a glitch. Ongoing motion changes every frame and is not a pop.
export function pops(diffs, fps, { ratio = 4, min = 1, win = 12, cuts = [], near = 0.4 } = {}) {
  const out = [];
  const median = xs => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };
  for (let i = 1; i < diffs.length; i++) {
    const m = median(diffs.slice(Math.max(0, i - win), i + win + 1)), lim = Math.max(min, ratio * m);
    const a = diffs[i - 1], b = diffs[i];
    const calm = (diffs[i - 2] ?? 0) <= lim && (diffs[i + 1] ?? 0) <= lim;
    const atCut = cuts.some(c => Math.abs(i / fps - c) <= near); // a transition in or out of a scene
    if (a > lim && b > lim && calm && !atCut && Math.abs(a - b) < 0.5 * Math.max(a, b)) {
      out.push({ kind: 'pop', severity: 'warn', t: Math.round((i / fps) * 100) / 100, text: '',
        fix: `frame ${i} differs from both neighbours (change ${a.toFixed(1)} and ${b.toFixed(1)}, local median ${m.toFixed(2)}); look for a one-frame flash` });
      i++;
    }
  }
  return out;
}

// How many cuts land within one frame of a beat of the music's grid (a note, not a failure). grid: gridAt() of out/music.json.
export function cutsOnBeat(cuts, music, fps, gridAt) {
  let on = 0, graded = 0;
  for (const c of cuts) {
    const g = gridAt(music, c); if (!g) continue;
    graded++; if (g.beats.some(b => Math.abs(b - c) <= 1 / fps + 1e-6)) on++;
  }
  return { on, graded, total: cuts.length };
}

// 1c. Cut sheet: for each scene boundary, 2 frames before and 2 after it, one row per cut (out/cuts.jpg).
export function cutFrameNumbers(cuts, fps, frames) {
  return cuts.map(c => Math.round(c * fps)).filter(n => n >= 2 && n + 2 <= frames).map(n => [n - 2, n - 1, n, n + 1]);
}
export function cutSheet(video, out, cuts, fps, duration) {
  const rows = cutFrameNumbers(cuts, fps, Math.floor(duration * fps));
  if (!rows.length) return null;
  const pick = rows.flat().map(n => `eq(n\\,${n})`).join('+');
  run(['-y', '-i', video, '-vf', `select='${pick}',scale=270:-2,tile=4x${rows.length}`, '-frames:v', '1', '-fps_mode', 'vfr', out]);
  if (!existsSync(out)) throw new Error(`cut sheet not written: ${out}`);
  return { out, rows: rows.length };
}

// 1d. Picture and sound basics from one ffmpeg pass each. The parsers read ffmpeg's log lines.
export const parseBlack = log => [...log.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
export function parseSilence(log, duration) {
  const out = []; let start = null;
  for (const m of log.matchAll(/silence_(start|end): (-?[\d.]+)/g)) {
    if (m[1] === 'start') start = Math.max(0, Number(m[2]));
    else if (start != null) { out.push([start, Number(m[2])]); start = null; }
  }
  if (start != null && duration != null) out.push([start, duration]);
  return out;
}
export function parseEbur(log) {
  const s = log.slice(log.lastIndexOf('Summary:'));
  const num = re => { const m = s.match(re); return m ? Number(m[1]) : null; };
  return { lufs: num(/I:\s+(-?[\d.]+) LUFS/), lra: num(/LRA:\s+(-?[\d.]+) LU\b/), truePeak: num(/Peak:\s+(-?[\d.inf]+) dBFS/) };
}
export const BASICS = { short: { silence: 0.8 }, film: { silence: 2 }, edge: 0.2, peak: -1 };

// Judges the measured basics. black, silence: [[start, end]]; loud: parseEbur's result (null when there is no audio).
export function basicsFindings({ black = [], silence = [], loud = null, duration, short }) {
  const out = [], e = BASICS.edge, lim = (short ? BASICS.short : BASICS.film).silence, f2 = x => x.toFixed(2);
  for (const [a, b] of black) if (a > e && b < duration - e)
    out.push({ kind: 'black', severity: 'warn', t: a, text: '', fix: `black from ${f2(a)} to ${f2(b)} s; a missing frame or a cut to nothing` });
  for (const [a, b] of silence) if (b - a >= lim && a > e && a < duration - e)
    out.push({ kind: 'silence', severity: 'warn', t: a, text: '', fix: `silent from ${f2(a)} to ${f2(b)} s (${f2(b - a)} s; limit ${lim} s); music or voice dropped out` });
  if (loud?.truePeak != null && loud.truePeak > BASICS.peak)
    out.push({ kind: 'peak', severity: 'fail', t: 0, text: '', fix: `true peak ${loud.truePeak} dBTP is over ${BASICS.peak} dBTP; it will clip after YouTube's encode — re-run mix` });
  return out;
}

function ffLog(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error) throw new Error('ffmpeg not found — brew install ffmpeg');
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr.slice(-400)}`);
  return r.stderr;
}
export function hasAudio(video) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', video], { encoding: 'utf8' });
  return r.status === 0 && r.stdout.trim() !== '';
}
export function measureBasics(video, duration) {
  const black = parseBlack(ffLog(['-i', video, '-vf', 'scale=270:-2,blackdetect=d=0.1:pix_th=0.05', '-an', '-f', 'null', '-']));
  if (!hasAudio(video)) return { black, silence: [], loud: null };
  const log = ffLog(['-i', video, '-vn', '-af', 'silencedetect=n=-50dB:d=0.5,ebur128=peak=true', '-f', 'null', '-']);
  return { black, silence: parseSilence(log, duration), loud: parseEbur(log) };
}

// ---- brand palette (master plan Phase 2) -------------------------------------------------------------------------
// Every pixel should sit near the theme's ground-ink line (the mixes), on the line from ground down to black (shades past
// ground, shadows), or on a line from ground or ink to the leak colour (leak text antialiased on either). A frame where more than `share` of the pixels sit further than `dist` (0-255 RGB)
// from all three lines is off the palette: a stray colour, a pasted image, a default browser blue.
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const segDist = (p, a, b) => {
  const ab = a.map((v, i) => b[i] - v), ap = p.map((v, i) => v - a[i]);
  const k = Math.max(0, Math.min(1, ab.reduce((s, v, i) => s + v * ap[i], 0) / (ab.reduce((s, v) => s + v * v, 0) || 1)));
  return Math.hypot(...p.map((v, i) => v - (a[i] + ab[i] * k)));
};
export function offPalette(pixels, th, { dist = 40 } = {}) {
  const G = rgb(th.ground), I = rgb(th.ink), L = rgb(th.leak), K = [0, 0, 0];
  let off = 0; const sum = [0, 0, 0];
  for (let i = 0; i + 2 < pixels.length; i += 3) {
    const p = [pixels[i], pixels[i + 1], pixels[i + 2]];
    if (segDist(p, G, I) > dist && segDist(p, K, G) > dist && segDist(p, G, L) > dist && segDist(p, I, L) > dist) { off++; sum[0] += p[0]; sum[1] += p[1]; sum[2] += p[2]; }
  }
  const n = pixels.length / 3;
  return { share: off / n, mean: off ? '#' + sum.map(v => Math.round(v / off).toString(16).padStart(2, '0')).join('') : null };
}
// frames: [{ t, share, mean }] -> one warning per run of off-palette frames
export function paletteFindings(frames, { share = 0.01 } = {}) {
  const out = []; let cur = null;
  for (const f of frames) {
    if (f.share > share) { if (!cur) { cur = { from: f.t, to: f.t, max: f.share, mean: f.mean }; out.push(cur); } else { cur.to = f.t; if (f.share > cur.max) { cur.max = f.share; cur.mean = f.mean; } } }
    else cur = null;
  }
  return out.map(r => ({ kind: 'palette', severity: 'warn', t: r.from, text: '',
    fix: `${(r.max * 100).toFixed(1)} % of the frame is off the brand palette from ${r.from.toFixed(1)} to ${r.to.toFixed(1)} s (mostly ${r.mean}); take colours from brand.json, or tag a deliberate image` }));
}
// Samples the video once a second at 108 px wide (a frame's raw RGB) and checks each frame.
export function measurePalette(video, duration, th, { fps = 1 } = {}) {
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', video, '-vf', `fps=${fps},scale=108:-2:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
  const d = videoDims(video), w = 108, h = Math.round((108 * d.height) / d.width / 2) * 2;
  const size = w * h * 3, frames = [];
  for (let k = 0; (k + 1) * size <= r.stdout.length; k++) frames.push({ t: k / fps, ...offPalette(r.stdout.subarray(k * size, (k + 1) * size), th) });
  return frames;
}
export function videoDims(video) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', video], { encoding: 'utf8' });
  const [width, height] = r.stdout.trim().split(',').map(Number);
  return { width, height };
}

// Leak colour on something not tagged data-leak (auditLeak in render/capture.mjs measures): one warning per element kind.
export function leakFindings(samples, leak) {
  const by = new Map();
  for (const { t, els } of samples) for (const e of new Set(els)) { const g = by.get(e) ?? { t, n: 0 }; g.n++; by.set(e, g); }
  return [...by].map(([e, g]) => ({ kind: 'leak', severity: 'warn', t: g.t, text: e,
    fix: `${e} wears the leak colour ${leak} in ${g.n} sampled frame(s) but is not tagged data-leak; the leak colour is for the one thing that matters, so tag it if it is meant, else use ink or a mix` }));
}
