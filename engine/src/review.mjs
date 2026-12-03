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
