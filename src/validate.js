// Video validator: one human-readable line per problem ("warn:" lines don't fail the run).
// pre-voice: structure, tiers (spec §6), citations, camera variety, opening novelty.
// post-voice: also anchors, caption hold times, total length 8–12 min.
import { styleOf } from './styles/index.js';
import { MOVES } from './moves.js';
import { sceneSpans, resolveActions, resolveAnchor } from './timeline.js';
import { captionGroups } from './captions.js';

export function validateVideo(data, { stage = 'pre-voice', research = '', previousOpening = null } = {}) {
  const errs = [], kinds = new Set(), scenes = data.scenes ?? [];
  let style; try { style = styleOf(data); } catch (e) { return [e.message]; }
  const { CAST } = style;
  for (const sc of scenes) {
    if (sc.type === 'stage') {
      const cast = new Map();
      for (const m of sc.cast ?? []) {
        if (!CAST[m.id]) errs.push(`${sc.id}: unknown character '${m.id}' (known: ${Object.keys(CAST).join(', ')})`);
        else cast.set(m.id, CAST[m.id].tier);
      }
      for (const m of sc.set ?? []) if (!CAST[m.id]) errs.push(`${sc.id}: unknown scenery '${m.id}' (known: ${Object.keys(CAST).join(', ')})`);
      for (const a of sc.actions ?? []) {
        if (!cast.has(a.who)) { errs.push(`${sc.id}: action by '${a.who}' who is not in this scene's cast`); continue; }
        const mv = MOVES[a.move];
        if (!mv) { errs.push(`${sc.id}: unknown move '${a.move}'`); continue; }
        if (style.unsupportedMoves.has(a.move)) { errs.push(`${sc.id}: move '${a.move}' is not available in the ${style.name} style`); continue; }
        if (!mv.tiers.includes(cast.get(a.who))) errs.push(`${sc.id}: ${a.who} (tier ${cast.get(a.who)}) cannot use move '${a.move}'`);
      }
      for (const s of sc.shots ?? []) kinds.add(s.shot);
    } else if (sc.type === 'evidence') {
      const e = sc.evidence ?? {};
      if (!e.citation) errs.push(`${sc.id}: evidence scene has no citation`);
      else if (!research.includes(`[[${e.citation}]]`)) errs.push(`${sc.id}: citation '${e.citation}' not found in research.md (it must appear there as [[${e.citation}]])`);
      if (e.highlight && e.verse && !e.verse.includes(e.highlight)) errs.push(`${sc.id}: highlight '${e.highlight}' is not in the verse`);
    } else errs.push(`${sc.id}: unknown scene type '${sc.type}'`);
  }
  if (scenes.some(s => s.type === 'stage') && kinds.size < 4) errs.push(`video uses ${kinds.size} camera shot kind(s); use at least 4 camera shot kinds (wide, push, follow, close, crash, locked)`);
  const opening = scenes.find(s => s.type === 'stage')?.actions?.[0]?.move;
  if (previousOpening && opening === previousOpening) errs.push(`video opens with '${opening}', same as the previous video — vary the opening`);

  if (stage === 'post-voice') {
    let spans = null;
    try { spans = sceneSpans(data, data.timings); } catch (e) { errs.push(`scene timing: ${e.message}`); }
    if (spans) {
      for (const sc of scenes.filter(s => s.type === 'stage')) {
        try { resolveActions(sc, data.timings, spans); } catch (e) { errs.push(e.message); }
        for (const s of sc.shots ?? []) { try { resolveAnchor(s.at, sc, data.timings, spans); } catch (e) { errs.push(e.message); } }
      }
      for (const g of captionGroups(data.lines, data.timings)) {
        const need = Math.max(1.8, g.lastEnd - (g.show + 0.3) + 0.6), held = g.hide - g.show;
        if (held < need - 1e-9) errs.push(`caption "${g.lines.flat().map(w => w.text).join(' ')}" at ${g.show.toFixed(1)} s is on screen only ${held.toFixed(2)} s (needs ≥ ${need.toFixed(2)} s) — add a pause or merge lines`);
      }
      const total = spans[spans.length - 1].end;
      if (total < 480 || total > 720) errs.push(`warn: video is ${(total / 60).toFixed(1)} min; target is 8–12 min`);
    }
  }
  return errs;
}
