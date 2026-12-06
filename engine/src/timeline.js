// Word anchors -> absolute times; scene spans across the video.
const ms = x => Math.round(x * 1000) / 1000;
const wordsOf = (scene, timings) => timings.filter(w => scene.lines.includes(w.line));

// ---- the beat grid (music.json, film seconds; see audio.mjs arrangeCue) ----
export const SNAP_WINDOW = 0.15;
const DEFAULT_BPM = 112;   // no grid: the old fixed tempo, from 0
/** The grid of the music segment playing at `t` ({ bars, beats, bpm, from, to }), or null (no music.json, or a trimmed cue). */
export function gridAt(music, t) {
  const seg = music?.segments?.find(g => g.bars?.length && t >= g.start - 1e-6 && t < g.end + 1e-6);
  return seg ? { bars: seg.bars, beats: seg.beats, bpm: seg.bpm, from: seg.start, to: seg.end } : null;
}
const nearest = (list, t) => list.reduce((b, x) => Math.abs(x - t) < Math.abs(b - t) ? x : b, list[0]);
/** t moved to the nearest beat or bar line when one is within `win`; { t, snapped, miss } (miss: grid there, but too far). */
export function snapTo(t, grid, kind = 'beat', win = SNAP_WINDOW) {
  if (!grid) return { t, snapped: false, miss: false };
  const g = nearest(kind === 'bar' ? grid.bars : grid.beats, t);
  return Math.abs(g - t) <= win ? { t: ms(g), snapped: true, miss: false } : { t, snapped: false, miss: true };
}
/** 0..1 since the last beat (or bar) line; with no grid, 112 BPM from 0. */
export function phaseAt(grid, t, kind = 'beat') {
  const list = grid ? (kind === 'bar' ? grid.bars : grid.beats) : null;
  if (!list) { const len = (kind === 'bar' ? 4 : 1) * 60 / DEFAULT_BPM; return ((t / len) % 1 + 1) % 1; }
  const i = list.findLastIndex(x => x <= t);
  if (i < 0 || i === list.length - 1) { const len = kind === 'bar' ? 4 * 60 / grid.bpm : 60 / grid.bpm, b = list[Math.max(i, 0)]; return t < b ? 0 : ((t - b) / len) % 1; }
  return (t - list[i]) / (list[i + 1] - list[i]);
}

export function sceneSpans(data, timings) {
  const tail = data.tail ?? 1.5, sc = data.scenes;
  const firstStart = s => { const w = wordsOf(s, timings); return w.length ? w[0].start : null; };
  // "cuts": "beat" moves each scene's visual start (not the voice) to the nearest beat within 0.15 s, when out/music.json has a grid
  const cutAt = t => data.cuts === 'beat' ? snapTo(t, gridAt(data.music, t), 'beat').t : t;
  return sc.map((s, k) => {
    const start = k === 0 ? 0 : cutAt(ms(firstStart(s) - 0.4));
    let end;
    if (k < sc.length - 1) end = cutAt(ms(firstStart(sc[k + 1]) - 0.4));
    else { const w = wordsOf(s, timings); end = ms(w[w.length - 1].end + tail); }
    return { id: s.id, start, end };
  });
}

// at: "word", "word#n" (nth occurrence, 1-based), "start" or "end" (needs spans), "bar:N" (bar N of the scene's music
// segment, 1-based; with no grid it is the scene start, so previews still render).
export function resolveAnchor(at, scene, timings, spans, music) {
  const bar = /^bar:(\d+)$/.exec(at);
  if (bar) {
    const sp = spans?.find(s => s.id === scene.id);
    if (!sp) throw new Error(`scene ${scene.id}: anchor '${at}' needs scene spans`);
    const g = gridAt(music, sp.start);
    if (!g) return sp.start;
    const b = g.bars[Number(bar[1]) - 1];
    if (b == null || b > g.to + 1e-6) throw new Error(`scene ${scene.id}: anchor '${at}': the music segment has ${g.bars.filter(x => x <= g.to + 1e-6).length} bar(s)`);
    return b;
  }
  if (at === 'start' || at === 'end') {
    const sp = spans?.find(s => s.id === scene.id);
    if (!sp) throw new Error(`scene ${scene.id}: anchor '${at}' needs scene spans`);
    return at === 'start' ? sp.start : sp.end;
  }
  const [word, nth] = at.split('#');
  const hits = wordsOf(scene, timings).filter(w => w.text === word);
  const hit = hits[(nth ? Number(nth) : 1) - 1];
  if (!hit) throw new Error(`scene ${scene.id}: anchor '${at}' not found in its lines`);
  return hit.start;
}

export function resolveActions(scene, timings, spans) {
  return (scene.actions ?? []).map(a => ({
    who: a.who, move: a.move, args: a.args ?? {},
    t0: ms(resolveAnchor(a.at, scene, timings, spans) + (a.offset ?? 0)), dur: a.dur ?? 0.6,
  })).sort((a, b) => a.t0 - b.t0);
}

/** An anchor spec: "word", or { at, offset, snap: "beat" | "bar" }. The snap moves the anchor, then the offset is added. */
export function resolveSpec(spec, scene, timings, spans, music) {
  if (typeof spec !== 'object') return resolveAnchor(spec, scene, timings, spans, music);
  let t = resolveAnchor(spec.at, scene, timings, spans, music);
  if (spec.snap) t = snapTo(t, gridAt(music, t), spec.snap).t;
  return t + (spec.offset ?? 0);
}
