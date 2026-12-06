// Music cue selection and the final mix (voice over ducked music, limited and normalised to -14 LUFS).
import { spawnSync } from 'node:child_process';
import { renameSync } from 'node:fs';

// scenes.json "music": a mood, or { mood, hit } where hit is a word anchor for the segment's first downbeat
export const moodOf = m => typeof m === 'string' ? m : m?.mood;

// Consecutive scenes with the same mood share one cue. Picks approved cues only, prefers ones the previous video
// did not use, prefers cues not yet used in this video, and never repeats the previous segment's cue. Returns [{id, file, start, end}] (plus duck:false for a cue that holds its level under the voice).
export function pickCues(scenes, spans, cues, prevVideoCueIds = []) {
  const segs = [];
  scenes.forEach((s, k) => {
    const sp = spans[k], last = segs[segs.length - 1], mood = moodOf(s.music);
    if (last && last.mood === mood) last.end = sp.end; else segs.push({ mood, start: sp.start, end: sp.end, scene: s.id });
  });
  let prev = null; const used = new Set();
  return segs.map(seg => {
    const ok = cues.filter(c => c.mood === seg.mood && c.approved);
    if (!ok.length) throw new Error(`no approved music cue for mood '${seg.mood}' — generate takes with: uv run --project engine/tools/ACE-Step-1.5 python engine/pipeline/music.py --mood ${seg.mood} --takes 3, listen, then: node engine/src/cli.mjs approve-cue <id>`);
    const notPrev = ok.filter(c => c.id !== prev);
    const pool = notPrev.length ? notPrev : ok;
    const rank = c => (used.has(c.id) ? 2 : 0) + (prevVideoCueIds.includes(c.id) ? 1 : 0);   // unused here first, then not last video
    const c = [...pool].sort((x, y) => rank(x) - rank(y))[0];
    prev = c.id; used.add(c.id);
    return { id: c.id, file: c.file, start: seg.start, end: seg.end, scene: seg.scene, ...(c.duck === false && { duck: false }) };
  });
}

const r3 = x => Math.round(x * 1000) / 1000;
const RING = 0.5;    // seconds of the cue's ring-out left after its last loud bar at the end of the video
const JOIN = 0.02;   // seconds of overlap and fade where two pieces of one cue meet on a bar line (no click)

/**
 * Lays a cue with a tight beat grid (beats.py) over a segment of the film, in whole bars.
 * cue: { bars, barDb, beat, ending, duration, grid } in track seconds; segStart/segEnd and hit in film seconds.
 * - The first downbeat (cue.firstBar = bars[0]) lands on hit (the scene's first word, or its music.hit anchor),
 *   with the track before it as pre-roll back to segStart.
 * - A segment longer than the take repeats whole bars from a stable stretch: no jump of more than 6 dB between
 *   neighbouring bars inside it, nor across the join back.
 * - A segment that does not end the video ends on the bar line nearest segEnd, then fades out over one beat
 *   (the next cue fades in over one beat: a one-beat crossfade).
 * - The last segment ends with the cue's own ending (its last 2 loud bars, cue.ending to cue.stop, then the ring-out),
 *   placed on a bar line so the music stops about RING s before the video ends (within half a bar); the ring-out
 *   fades over 0.3 s where it runs past the end. A segment too short for the ending ends on a bar line with a fade.
 * Returns { pieces: [{ from, to, at, fadeIn, fadeOut }], bars, beats, bpm } (track from/to, film at), or
 * { pieces: null, why } when the cue has no tight grid or no layout fits: the mix then trims it as before.
 */
export function arrangeCue(cue, segStart, segEnd, { hit = segStart, endsVideo = false, maxJump = 6, clamp = false } = {}) {
  if (cue.grid !== 'tight' || !cue.bars?.length) return { pieces: null, why: cue.why ?? 'no beat grid (run engine/pipeline/beats.py)' };
  const { bars, beat } = cue, B = 4 * beat, db = cue.barDb ?? [], tail = cue.duration ?? bars.at(-1);
  if (hit < segStart || hit >= segEnd) hit = segStart;
  const endIdx = endsVideo ? Math.max(0, bars.findIndex(b => Math.abs(b - cue.ending) < 1e-3)) : bars.length - 1;
  // film time of the bar line where the body stops: the ending starts there, or the music fades out there
  // the music stops (cue.stop, the end of its last loud bar) RING s before the video ends; the ring-out plays after
  const stop = cue.stop ?? tail, ring = Math.min(RING, tail - stop);
  const n = endsVideo ? Math.round((segEnd - ring - (stop - cue.ending) - hit) / B) : Math.max(1, Math.round((segEnd - hit) / B));
  if (n < 0) {   // too short for the cue's own ending: end on a bar line with a fade that finishes by the video's end
    const r = arrangeCue(cue, segStart, segEnd, { hit, maxJump, clamp: true });
    return r.pieces ? { ...r, note: `the segment (${r3(segEnd - segStart)} s) is shorter than the cue's ending (${r3(stop - cue.ending)} s); faded out instead` } : r;
  }
  // track bars to play: 0 … endIdx-1, then a stable loop s … endIdx-1 as often as needed
  const seq = [];
  for (let i = 0; i < Math.min(n, endIdx); i++) seq.push(i);
  if (n > endIdx) {
    const stable = (a, b) => { for (let i = a; i < b - 1; i++) if (Math.abs((db[i + 1] ?? 0) - (db[i] ?? 0)) > maxJump) return false; return Math.abs((db[b - 1] ?? 0) - (db[a] ?? 0)) <= maxJump; };
    let s = -1; for (let a = 1; a <= endIdx - 2; a++) if (stable(a, endIdx)) { s = a; break; }
    if (s < 0) return { pieces: null, why: `the take has ${endIdx} bars before its end and no stable stretch to repeat for ${n}` };
    while (seq.length < n) for (let i = s; i < endIdx && seq.length < n; i++) seq.push(i);
  }
  // merge runs of consecutive bars into pieces
  const pieces = [], at0 = hit;
  const pre = Math.min(bars[0], hit - segStart);
  seq.forEach((b, k) => {
    const last = pieces.at(-1), film = at0 + k * B;
    if (last && b === last.bar + 1) { last.to = bars[b + 1]; last.bar = b; return; }
    if (last) last.to += JOIN;
    pieces.push({ from: bars[b] - (k === 0 ? pre : 0), to: bars[b + 1], at: film - (k === 0 ? pre : 0), bar: b, fadeIn: k === 0 ? beat : JOIN, fadeOut: JOIN });
  });
  const bodyEnd = at0 + seq.length * B;
  if (endsVideo) {
    const last = pieces.at(-1);
    if (last && last.bar === endIdx - 1) last.to = tail;
    else { if (last) last.to += JOIN; pieces.push({ from: cue.ending, to: tail, at: bodyEnd, bar: endIdx, fadeIn: last ? JOIN : beat, fadeOut: 0 }); }
    const p = pieces.at(-1), over = p.at + (p.to - p.from) - segEnd;
    if (over > 0) { p.to -= over; p.fadeOut = Math.min(.3, p.to - p.from); }
  } else {
    const p = pieces.at(-1); p.to += beat; p.fadeOut = beat;
    const over = p.at + (p.to - p.from) - segEnd;
    if (clamp && over > 0) { p.to -= over; p.fadeOut = Math.min(beat, p.to - p.from); }
  }
  if (!pieces.length) return { pieces: null, why: 'nothing to place' };
  // the grid in film seconds, for moves on the beat (Phase 6)
  const filmBars = [], filmBeats = [];
  for (let k = 0; k <= seq.length; k++) filmBars.push(r3(at0 + k * B));
  for (let k = 0; k < seq.length * 4; k++) filmBeats.push(r3(at0 + k * beat));
  return {
    pieces: pieces.map(({ bar, ...p }) => ({ from: r3(p.from), to: r3(p.to), at: r3(p.at), fadeIn: r3(p.fadeIn), fadeOut: r3(p.fadeOut) })),
    bars: filmBars, beats: filmBeats, bpm: cue.bpm,
  };
}

// ffmpeg arguments: voice delayed to voiceOffset; each cue with pieces (arrangeCue) placed piece by piece on its bar
// lines, any other looped/trimmed to its segment with 0.6 s fades and a 0.4 s overlap into the next; music ducked under the voice (sidechain), then limiter + loudnorm to -14 LUFS.
// Limiter ceiling (linear; 0.7 = -3.1 dBFS). The limiter sees sample peaks only, and the AAC encode in package adds
// up to about 1.2 dB between samples: at 0.84 a Short measured -0.9 dBTP in video.mp4 and at 0.75 -1.3, against review's -1.
export const CEILING = 0.7;

// sfx: [{ file, at, gain }] (gain in dB, from sfx.mjs sfxGain): each delayed to its time, summed on an effects bus
// that is not ducked, and mixed in before the limiter. Without sfx the arguments are exactly as before.
export function buildMixArgs({ voice, voiceOffset = 0, cues, duration, out, sfx = [] }) {
  const ms = Math.round(voiceOffset * 1000), args = ['-loglevel', 'error', '-y', '-i', voice];
  const f = [`[0]aresample=44100,adelay=${ms}|${ms},apad,volume=1.6,asplit[vk][vo]`];
  // one stream per cue (trimmed the old way) or per piece of an arranged cue (on its bar lines)
  const streams = [];
  cues.forEach((c, i) => {
    if (!c.pieces?.length) {
      args.push('-stream_loop', '-1', '-i', c.file);
      const k = streams.length, len = Math.max(0.5, c.end - c.start + (i < cues.length - 1 ? 0.4 : 0)), d = Math.round(c.start * 1000);
      f.push(`[${k + 1}]aresample=44100,atrim=0:${len.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st=${Math.max(0, len - 0.6).toFixed(3)}:d=0.6,adelay=${d}|${d},apad[c${k}]`);
      streams.push(c.duck !== false);
      return;
    }
    for (const p of c.pieces) {
      args.push('-i', c.file);
      const k = streams.length, len = p.to - p.from, d = Math.round(p.at * 1000);
      const fades = [p.fadeIn > 0 && `afade=t=in:d=${p.fadeIn.toFixed(3)}`, p.fadeOut > 0 && `afade=t=out:st=${Math.max(0, len - p.fadeOut).toFixed(3)}:d=${p.fadeOut.toFixed(3)}`].filter(Boolean);
      f.push(`[${k + 1}]aresample=44100,atrim=${p.from.toFixed(3)}:${p.to.toFixed(3)},asetpts=PTS-STARTPTS,${fades.length ? fades.join(',') + ',' : ''}adelay=${d}|${d},apad[c${k}]`);
      streams.push(c.duck !== false);
    }
  });
  const bus = (ids, label) => f.push(`${ids.map(i => `[c${i}]`).join('')}amix=inputs=${ids.length}:normalize=0:duration=longest,atrim=0:${duration.toFixed(3)},volume=0.8[${label}]`);
  const ducked = streams.flatMap((d, i) => d ? [i] : []), steady = streams.flatMap((d, i) => d ? [] : [i]);
  const mix = [];
  if (ducked.length) {
    bus(ducked, 'm');
    f.push(`[m][vk]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=400[md]`);
    mix.push('[md]');
  } else f.push('[vk]anullsink');
  if (steady.length) { bus(steady, 'ms'); mix.push('[ms]'); }
  if (sfx.length) {
    sfx.forEach((x, j) => {
      args.push('-i', x.file);
      const d = Math.round(x.at * 1000);
      f.push(`[${streams.length + 1 + j}]aresample=44100,aformat=channel_layouts=stereo,volume=${(x.gain ?? 0).toFixed(2)}dB,adelay=${d}|${d},apad[s${j}]`);
    });
    f.push(`${sfx.map((_, j) => `[s${j}]`).join('')}amix=inputs=${sfx.length}:normalize=0:duration=longest,atrim=0:${duration.toFixed(3)}[fx]`);
    mix.push('[fx]');
  }
  // one-pass loudnorm rides the gain and would dip a steady cue; runMix's plain gain trim reaches -14 instead
  const level = steady.length ? `alimiter=limit=${CEILING}:level=false` : 'alimiter=limit=0.95,loudnorm=I=-14:TP=-2:LRA=11';
  f.push(`${mix.join('')}[vo]amix=inputs=${mix.length + 1}:normalize=0:duration=longest,atrim=0:${duration.toFixed(3)},${level}[a]`);
  args.push('-filter_complex', f.join(';'), '-map', '[a]', '-ar', '44100', out);
  return args;
}

export function parseLoudness(text) {
  const all = [...String(text).matchAll(/I:\s+(-?[\d.]+) LUFS/g)];
  if (!all.length) throw new Error('could not read integrated loudness from ffmpeg output');
  return Number(all[all.length - 1][1]);
}
export function measureLoudness(file) {
  const r = spawnSync('ffmpeg', ['-nostats', '-i', file, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' });
  if (r.error) throw new Error('ffmpeg not found — brew install ffmpeg');
  return parseLoudness(r.stderr);
}
export function runMix(opts) {
  const r = spawnSync('ffmpeg', buildMixArgs(opts), { encoding: 'utf8' });
  if (r.error) throw new Error('ffmpeg not found — brew install ffmpeg');
  if (r.status !== 0) throw new Error(`mix failed: ${r.stderr}`);
  // One-pass loudnorm undershoots on short clips (a 49 s Short came out at -15.2). Trim the gain until it is within 0.5 LU.
  for (let i = 0; i < 3; i++) {
    const gain = -14 - measureLoudness(opts.out);
    if (Math.abs(gain) <= 0.5) break;
    const tmp = opts.out.replace(/(\.\w+)$/, '.gain$1');
    const g = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', opts.out, '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=${CEILING}:level=false`, tmp], { encoding: 'utf8' });
    if (g.status !== 0) throw new Error(`mix gain trim failed: ${g.stderr}`);
    renameSync(tmp, opts.out);
  }
  return opts.out;
}
