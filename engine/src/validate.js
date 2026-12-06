// Video validator: one human-readable line per problem ("warn:" lines don't fail the run).
// pre-voice: structure, tiers (spec §6), citations, camera variety, opening novelty.
// post-voice: also anchors, caption hold times (Shorts: reading time, a warning), total length 8–12 min.
import { styleOf } from './styles/index.js';
import { MOVES } from './moves.js';
import { sceneSpans, resolveActions, resolveAnchor, gridAt, snapTo } from './timeline.js';
import { captionGroups } from './captions.js';
import { SHORT_TYPES, RATINGS, shortCaptionGroups } from './short/frame.js';
import { readTime } from './textcheck.js';
import { anchorsOf } from './short/beats.js';
import { energyWarnings, densityWarnings } from './rhythm.js';
import { V3_TYPES, V3_THEMES, v3Errors } from './short/v3.js';
import { hudErrors } from './short/hud.js';

export function validateVideo(data, opts = {}) {
  return data.format === 'short' ? validateShort(data, opts) : validateLong(data, opts);
}

// Shorts (format "short"): the four Shorts scene types, a dated source on every scene, real terminal output, <= 60 s.
// A source that still says "to confirm" passes pre-voice with a warning and fails post-voice (so it blocks `all`).
export function validateShort(data, { stage = 'pre-voice' } = {}) {
  const errs = [], scenes = data.scenes ?? [], post = stage === 'post-voice';
  if (!scenes.length) errs.push('scenes.json has no scenes');
  errs.push(...hudErrors(data));
  if (data.theme != null && !V3_THEMES.includes(data.theme)) errs.push(`theme '${data.theme}' is not one of: ${V3_THEMES.join(', ')}`);
  for (const sc of scenes) {
    if (!SHORT_TYPES.includes(sc.type)) { errs.push(`${sc.id}: unknown Shorts scene type '${sc.type}' (known: ${SHORT_TYPES.join(', ')})`); continue; }
    if (!sc.lines?.length) errs.push(`${sc.id}: scene has no lines`);
    const srcs = [sc.source, ...(sc.sources ?? []).map(x => x.text)].filter(x => x != null);
    if (!srcs.length) errs.push(`${sc.id}: no source line (every claim on screen needs a source with a date)`);
    for (const src of srcs) {
      if (!/\b\d{4}-\d{2}-\d{2}\b/.test(src)) errs.push(`${sc.id}: source has no YYYY-MM-DD date: "${src}"`);
      if (/to confirm/i.test(src)) errs.push(`${post ? '' : 'warn: '}${sc.id}: source is not confirmed yet: "${src}"`);
    }
    if (sc.type === 'console' && !sc.console?.log?.length) errs.push(`${sc.id}: console scene has no log`);
    if (sc.type === 'console' && sc.console?.headline?.hl && !sc.console.headline.text.includes(sc.console.headline.hl)) errs.push(`${sc.id}: headline highlight '${sc.console.headline.hl}' is not in its text`);
    if (sc.type === 'panels' && !sc.panels?.length) errs.push(`${sc.id}: panels scene has no panels`);
    if (sc.type === 'terminal') {
      const T = sc.terminal ?? {}, ev = data.evidence?.[sc.id];
      if (!T.cmd) errs.push(`${sc.id}: terminal scene has no cmd`);
      if (data.evidence && !ev) errs.push(`${sc.id}: no saved output; run: node engine/src/cli.mjs evidence <slug>`);
      else if (ev) {
        if (ev.cmd !== T.cmd || (ev.cwd ?? '.') !== (T.cwd ?? '.')) errs.push(`${sc.id}: saved output is for a different command; re-run evidence`);
        for (const h of T.highlight ?? []) if (!ev.output.includes(h)) errs.push(`${sc.id}: highlight '${h}' is not in the command's real output`);
      }
    }
    if (sc.type === 'bars') { const B = sc.bars ?? {}; if (!B.before || !B.after) errs.push(`${sc.id}: bars scene needs before and after`); }
    if (sc.type === 'card' && !sc.card?.text) errs.push(`${sc.id}: card scene has no text`);
    if (sc.type === 'card' && sc.card?.hl && !sc.card.text.includes(sc.card.hl)) errs.push(`${sc.id}: card highlight '${sc.card.hl}' is not in its text`);
    if (sc.type === 'agent' && !sc.agent?.log?.length) errs.push(`${sc.id}: agent scene has no log`);
    if (sc.type === 'session' && !sc.session) errs.push(`${sc.id}: session scene has no session`);
    if (V3_TYPES.includes(sc.type)) errs.push(...v3Errors(sc, data.evidence?.[sc.id]));
    if (sc.type === 'shot' && sc.shot?.cmd && data.evidence && !data.evidence[sc.id]) errs.push(`${sc.id}: no saved output; run: node engine/src/cli.mjs evidence <slug>`);
    if (sc.type === 'verdict' && !RATINGS.includes(sc.verdict?.rating)) errs.push(`${sc.id}: verdict rating must be one of: ${RATINGS.join(', ')}`);
  }
  if (post && !errs.some(e => !e.startsWith('warn:'))) {
    let spans = null;
    try { spans = sceneSpans(data, data.timings); } catch (e) { errs.push(`scene timing: ${e.message}`); }
    if (spans) {
      const anchors = sc => anchorsOf(sc);
      for (const sc of scenes) for (const a of anchors(sc)) { try { resolveAnchor(a, sc, data.timings, spans, data.music); } catch (e) { errs.push(e.message); } }
      // moves on the beat: a snap needs a beat within 0.15 s of its word, else it keeps the word's time
      const snaps = (o, out = []) => { if (Array.isArray(o)) o.forEach(x => snaps(x, out)); else if (o && typeof o === 'object') { if (o.snap && o.at) out.push(o); Object.values(o).forEach(x => snaps(x, out)); } return out; };
      for (const sc of scenes) for (const x of snaps(sc)) {
        let t; try { t = resolveAnchor(x.at, sc, data.timings, spans, data.music); } catch { continue; }
        const g = gridAt(data.music, t), r = snapTo(t, g, x.snap);
        if (!g) errs.push(`warn: ${sc.id}: snap '${x.at}' to a ${x.snap}: no beat grid (run: node engine/src/cli.mjs music <slug>); it keeps the word's time`);
        else if (r.miss) errs.push(`warn: ${sc.id}: snap '${x.at}' to a ${x.snap} missed: no ${x.snap} within 0.15 s of ${t.toFixed(2)} s; it keeps the word's time`);
      }
      if (data.cuts === 'beat' && !data.music) errs.push('warn: "cuts": "beat" needs a beat grid (run: node engine/src/cli.mjs music <slug>); scene starts are not moved');
      // reading time: a caption must stay up long enough to read, even when the voice is quick. It is read along with the
      // voice, so it needs 70 % of the silent reading time (textcheck.js readTime; on-screen labels get all of it)
      for (const g of shortCaptionGroups(data.lines, data.timings)) {
        const text = g.lines.flat().map(w => w.text).join(' '), held = g.hide - g.show, need = 0.7 * readTime(text);
        if (held < need - 1e-9) errs.push(`warn: caption "${text}" at ${g.show.toFixed(1)} s is up ${held.toFixed(2)} s; reading it takes ${need.toFixed(2)} s — slow the line or cut words`);
      }
      const total = spans[spans.length - 1].end;
      // rhythm (Phase 7): the energy curve from the brief, and visual events across the timeline
      errs.push(...energyWarnings(scenes));
      const events = spans.map(sp => sp.start);
      for (const sc of scenes) for (const a of anchors(sc)) { try { events.push(resolveAnchor(a, sc, data.timings, spans, data.music)); } catch { /* reported above */ } }
      errs.push(...densityWarnings(events, total));
      if (total > 60) errs.push(`Short is ${total.toFixed(1)} s; Shorts must be 60 s or less`);
      else if (total < 30 || total > 58) errs.push(`warn: Short is ${total.toFixed(1)} s; target is 30–58 s`);
    }
  }
  return errs;
}

function validateLong(data, { stage = 'pre-voice', research = '', previousOpening = null } = {}) {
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
