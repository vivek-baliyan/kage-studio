// 3D Shorts (engine/kit3d) in the engine pipeline (engine-upgrade Phase 1K). A video folder with scene3d.js is a 3D
// video: cli.mjs render/still call engine/kit3d/render.mjs, and mix, package, review and validate read the timing from
// scene3d.js meta instead of the 2D scene list.
//   is3d(dir)                     the folder holds scene3d.js
//   loadScene3d(dir)              { meta, source }: meta from a dynamic import (scene3d.js imports nothing), source text
//   spans3d(meta, scenes)         { scenes, spans }: one mix scene per shot ([shot cut-in, next cut-in or duration]),
//                                 each with music and source from scenes.json; no scenes: one over the whole video with
//                                 meta.music. Throws when scenes.json has scenes but not one per shot.
//   validate3d(dir, o)            lines like validate.js ("warn: ..." does not fail). o: { stage: 'pre-voice' |
//                                 'post-voice' } (post-voice also reads timings.json, lines.json and out/voice.wav)
//   warmProps(source)             names of kit.<prop>(...) calls painted warm (mascot by default, or a warm hex inside)
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { autoWords } from '../kit3d/src/words.js';
import { readTime } from './textcheck.js';
import { BRAND } from './brand.js';

const DATE = /\b\d{4}-\d{2}-\d{2}\b/;
const readJ = p => JSON.parse(readFileSync(p, 'utf8'));

export const is3d = dir => !!dir && existsSync(join(dir, 'scene3d.js'));

export async function loadScene3d(dir) {
  const file = join(dir, 'scene3d.js');
  const mod = await import(pathToFileURL(file).href + '?v=' + statSync(file).mtimeMs);
  return { meta: { duration: 12, ...mod.meta }, source: readFileSync(file, 'utf8') };
}

// cut-in of each shot: its first key's time
const cutIns = meta => (meta.shots ?? []).map(s => s[0][0]);

export function spans3d(meta, scenes = []) {
  const dur = meta.duration;
  if (!scenes.length) return { scenes: [{ id: 'all', music: meta.music }], spans: [{ id: 'all', start: 0, end: dur }] };
  const ins = cutIns(meta);
  if (scenes.length !== ins.length) throw new Error(`scenes.json has ${scenes.length} scene(s) and scene3d.js has ${ins.length} shot(s); give one scene per shot`);
  return { scenes, spans: scenes.map((s, k) => ({ id: s.id, start: k ? ins[k] : 0, end: ins[k + 1] ?? dur })) };
}

// the text of a call starting at the '(' at i, up to its matching ')'
function callArgs(src, i) {
  let d = 0;
  for (let j = i; j < src.length; j++) { if (src[j] === '(') d++; else if (src[j] === ')' && --d === 0) return src.slice(i + 1, j); }
  return src.slice(i + 1);
}
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
// warm the way the stage grade sees it (stage.js): chroma over .12 and red at least blue
const warm = h => { const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return Math.max(r, g, b) - Math.min(r, g, b) > .12 && r >= b; };
const WARM_BY_DEFAULT = ['mascot'];

export function warmProps(source) {
  const src = stripComments(source), out = new Set();
  for (const m of src.matchAll(/\bkit\.(\w+)\s*\(/g)) {
    const args = callArgs(src, m.index + m[0].length - 1);
    const hexes = [...args.matchAll(/(?:0x|#)([0-9a-fA-F]{6})\b/g)].map(x => x[1]);
    if (hexes.some(warm) || (WARM_BY_DEFAULT.includes(m[1]) && !hexes.length)) out.add(m[1]);
  }
  return [...out];
}

// paper() props in the source: { journal, title } as written (string literals only)
function papers(source) {
  const src = stripComments(source);
  return [...src.matchAll(/\bkit\.paper\s*\(/g)].map(m => {
    const a = callArgs(src, m.index + m[0].length - 1), str = k => a.match(new RegExp(`\\b${k}\\s*:\\s*(['"\`])(.*?)\\1`))?.[2];
    return { journal: str('journal'), date: str('date') };
  });
}

export async function validate3d(dir, { stage = 'pre-voice' } = {}) {
  const errs = [], warn = s => errs.push('warn: ' + s), post = stage === 'post-voice';
  let meta, source;
  try { ({ meta, source } = await loadScene3d(dir)); } catch (e) { return [`scene3d.js does not load: ${e.message}`]; }
  const data = existsSync(join(dir, 'scenes.json')) ? readJ(join(dir, 'scenes.json')) : {};
  const scenes = data.scenes ?? [], research = existsSync(join(dir, 'research.md')) ? readFileSync(join(dir, 'research.md'), 'utf8') : '';

  if (data.theme != null && !BRAND.themes[data.theme]) errs.push(`theme '${data.theme}' is not one of: ${Object.keys(BRAND.themes).join(', ')}`);
  // shots: start at 0, keys in order, the last key reaches the end
  const shots = meta.shots ?? [];
  if (!shots.length) errs.push('scene3d.js meta.shots is empty');
  else {
    if (shots[0][0][0] !== 0) errs.push(`the first shot starts at ${shots[0][0][0]} s; it must start at 0`);
    shots.forEach((s, k) => { for (let i = 1; i < s.length; i++) if (s[i][0] < s[i - 1][0]) errs.push(`shot ${k + 1}: key ${i + 1} (${s[i][0]} s) is before key ${i} (${s[i - 1][0]} s)`); });
    for (let k = 1; k < shots.length; k++) if (shots[k][0][0] <= shots[k - 1][0][0]) errs.push(`shot ${k + 1} cuts in at ${shots[k][0][0]} s, not after shot ${k}`);
    const last = shots.at(-1).at(-1)[0];
    if (last < meta.duration - 1e-6) errs.push(`the last shot's last key is at ${last} s; the shots must cover the duration (${meta.duration} s)`);
  }
  // mix scenes: one per shot, each with music and a dated source; no scenes: meta.music
  try { spans3d(meta, scenes); } catch (e) { errs.push(e.message); }
  if (!scenes.length && !meta.music) errs.push('no music: give scene3d.js meta.music (a mood) or scenes.json scenes with music');
  for (const sc of scenes) {
    if (!sc.music) errs.push(`${sc.id}: scene has no music mood`);
    if (!sc.source) errs.push(`${sc.id}: no source line (every claim on screen needs a source with a date)`);
    else if (!DATE.test(sc.source)) errs.push(`${sc.id}: source has no YYYY-MM-DD date: "${sc.source}"`);
    else if (/to confirm/i.test(sc.source)) errs.push(`${post ? '' : 'warn: '}${sc.id}: source is not confirmed yet: "${sc.source}"`);
  }
  // on-screen claims: meta.sources [{ at, text, source, date }], each dated and listed in research.md
  const sources = meta.sources ?? [];
  for (const s of sources) {
    if (!s.date || !DATE.test(s.date)) errs.push(`source "${s.text ?? s.source}": no YYYY-MM-DD date`);
    if (!s.source) errs.push(`source "${s.text}": no source named`);
    else if (!research.includes(s.source)) errs.push(`source "${s.source}" is not in research.md`);
  }
  const covered = (text, from = -Infinity, to = Infinity) => sources.some(s => (s.text ?? '').includes(text) || (s.at != null && s.at >= from && s.at <= to));
  for (const p of papers(source)) {
    if (!p.journal) continue;
    if (!sources.some(s => (s.text ?? '').includes(p.journal) || (s.source ?? '').includes(p.journal))) errs.push(`paper '${p.journal}' has no entry in meta.sources (its text or source must name '${p.journal}')`);
  }
  for (const T of meta.titles ?? []) for (const L of T.lines ?? []) {
    if (/\d/.test(L.text) && !covered(L.text, T.from, T.to)) errs.push(`title "${L.text}" shows a number with no source: add a meta.sources entry with at in ${T.from}-${T.to} s`);
  }
  // deterministic: every frame must come out the same on every render
  const code = stripComments(source);
  for (const [re, what] of [[/\bMath\.random\b/, 'Math.random (use kit.rng(seed))'], [/\bDate\b/, 'Date'], [/\bperformance\.now\b/, 'performance.now']])
    if (re.test(code)) errs.push(`scene3d.js uses ${what}; frames must depend on t only`);
  // one accent: warm props other than meta.accent
  const hot = warmProps(source).filter(n => n !== meta.accent);
  if (hot.length) warn(`warm prop(s) ${hot.join(', ')}${meta.accent ? ` besides the accent '${meta.accent}'` : ' and no meta.accent'}; the grade paints every warm prop in the leak colour, so keep one`);

  if (post) {
    const tf = join(dir, 'timings.json');
    if (!existsSync(tf)) { errs.push('no timings.json; run voice first'); return errs; }
    const timings = readJ(tf), lines = existsSync(join(dir, 'lines.json')) ? readJ(join(dir, 'lines.json')) : [];
    const voiceEnd = Math.max(...timings.map(w => w.end)), target = voiceEnd + (data.tail ?? 0.3);
    if (Math.abs(meta.duration - target) > 0.3) errs.push(`meta.duration is ${meta.duration} s; the voice ends at ${voiceEnd.toFixed(2)} s, so set it to about ${target.toFixed(1)} s`);
    // captions held long enough to read along (70 % of the reading time, as 2D Shorts)
    const { words, groups } = meta.words ? meta : autoWords(timings, lines);
    const ws = words ? words.split('|').map(x => { const [t, ...w] = x.trim().split(' '); return { t: +t, w: w.join(' ') }; }) : [];
    const boxes = []; { let i = 0; for (const n of groups ?? []) { boxes.push(ws.slice(i, i + n)); i += n; } if (i < ws.length) boxes.push(ws.slice(i)); }
    boxes.forEach((b, k) => {
      const end = k < boxes.length - 1 ? boxes[k + 1][0].t : meta.capsEnd ?? meta.duration, text = b.map(w => w.w).join(' '), need = 0.7 * readTime(text);
      if (end - b[0].t < need - 1e-9) warn(`caption "${text}" at ${b[0].t.toFixed(1)} s is up ${(end - b[0].t).toFixed(2)} s; reading it takes ${need.toFixed(2)} s — slow the line or cut words`);
    });
    if (meta.duration > 60) errs.push(`Short is ${meta.duration} s; Shorts must be 60 s or less`);
    else if (meta.duration < 30 || meta.duration > 58) warn(`Short is ${meta.duration} s; target is 30–58 s`);
  }
  return errs;
}
