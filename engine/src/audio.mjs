// Music cue selection and the final mix (voice over ducked music, limited and normalised to -14 LUFS).
import { spawnSync } from 'node:child_process';
import { renameSync } from 'node:fs';

// Consecutive scenes with the same mood share one cue. Picks approved cues only, prefers ones the previous video
// did not use, prefers cues not yet used in this video, and never repeats the previous segment's cue. Returns [{id, file, start, end}] (plus duck:false for a cue that holds its level under the voice).
export function pickCues(scenes, spans, cues, prevVideoCueIds = []) {
  const segs = [];
  scenes.forEach((s, k) => {
    const sp = spans[k], last = segs[segs.length - 1];
    if (last && last.mood === s.music) last.end = sp.end; else segs.push({ mood: s.music, start: sp.start, end: sp.end });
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
    return { id: c.id, file: c.file, start: seg.start, end: seg.end, ...(c.duck === false && { duck: false }) };
  });
}

// ffmpeg arguments: voice delayed to voiceOffset; each cue looped/trimmed to its segment with 0.6 s fades and a
// 0.4 s overlap into the next; music ducked under the voice (sidechain), then limiter + loudnorm to -14 LUFS.
// Limiter ceiling (linear; 0.7 = -3.1 dBFS). The limiter sees sample peaks only, and the AAC encode in package adds
// up to about 1.2 dB between samples: at 0.84 a Short measured -0.9 dBTP in video.mp4 and at 0.75 -1.3, against review's -1.
export const CEILING = 0.7;

export function buildMixArgs({ voice, voiceOffset = 0, cues, duration, out }) {
  const ms = Math.round(voiceOffset * 1000), args = ['-loglevel', 'error', '-y', '-i', voice];
  for (const c of cues) args.push('-stream_loop', '-1', '-i', c.file);
  const f = [`[0]aresample=44100,adelay=${ms}|${ms},apad,volume=1.6,asplit[vk][vo]`];
  cues.forEach((c, i) => {
    const len = Math.max(0.5, c.end - c.start + (i < cues.length - 1 ? 0.4 : 0)), d = Math.round(c.start * 1000);
    f.push(`[${i + 1}]aresample=44100,atrim=0:${len.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st=${Math.max(0, len - 0.6).toFixed(3)}:d=0.6,adelay=${d}|${d},apad[c${i}]`);
  });
  const bus = (ids, label) => f.push(`${ids.map(i => `[c${i}]`).join('')}amix=inputs=${ids.length}:normalize=0:duration=longest,atrim=0:${duration.toFixed(3)},volume=0.8[${label}]`);
  const ducked = cues.flatMap((c, i) => c.duck === false ? [] : [i]), steady = cues.flatMap((c, i) => c.duck === false ? [i] : []);
  const mix = [];
  if (ducked.length) {
    bus(ducked, 'm');
    f.push(`[m][vk]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=400[md]`);
    mix.push('[md]');
  } else f.push('[vk]anullsink');
  if (steady.length) { bus(steady, 'ms'); mix.push('[ms]'); }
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
