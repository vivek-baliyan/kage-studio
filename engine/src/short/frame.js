// One Shorts frame (1080x1920) as an HTML string, styled by src/short/short.css (look approved 2026-12-01).
// Scene types: panels, terminal, bars, verdict. data = { scenes, lines, timings, evidence, tail }.
// evidence[sceneId] = the saved output of a terminal scene's command (written by `cli.mjs evidence <slug>`).
import { sceneSpans, resolveSpec, gridAt, phaseAt } from '../timeline.js';
import { BEAT_TYPES, renderBeatScene, renderBig, renderMeter, meterKeys, meterAt, wordCaptionGroups } from './beats.js';
import { consoleScene, consoleCamera } from './console.js';
import { comicPage, comicShake } from './comic.js';
import { V3_TYPES, renderV3Frame } from './v3.js';
import { renderHud } from './hud.js';
import { clamp01, easeOut } from '../kit/motion.js';

export const SW = 1080, SH = 1920;
export const SHORT_TYPES = ['panels', 'terminal', 'bars', 'verdict', ...BEAT_TYPES, 'console', ...V3_TYPES];
export const RATINGS = ['holds up', 'partly holds up', "doesn't hold up"];

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const lerp = (a, b, p) => a + (b - a) * p;
const ms = x => Math.round(x * 1000) / 1000;
// *word* in a panel or verdict text is underlined. A panel's size (px) overrides its big text's font size.
const md = s => esc(s).replace(/\*([^*]+)\*/g, '<u>$1</u>');

const SHURIKEN = '<svg viewBox="-50 -50 100 100"><path fill="currentColor" d="M0-48 9-9 48 0 9 9 0 48-9 9-48 0-9-9Z"/><circle r="8" fill="var(--paper)"/></svg>';
const ROUGH = '<svg width="0" height="0" style="position:absolute"><filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter></svg>';

// Caption chunks for Shorts: each narration line is cut at punctuation into chunks of at most maxWords. A chunk
// whose speech lasts under minHold s is merged with the next chunk of the same line (or the previous one, if it's
// last) as long as the result stays within maxChars (two caption lines at 64px). Same group shape as captions.js, so toSrt works on it.
export function shortCaptionGroups(lines, timings, { maxWords = 7, minHold = 1.8, maxChars = 44 } = {}) {
  const groups = [];
  for (const l of lines) {
    const ws = timings.filter(w => w.line === l.i).map((w, j) => ({ text: w.text, start: w.start, end: w.end, em: (l.emph ?? []).includes(j) }));
    if (!ws.length) continue;
    const chunks = []; let cur = [];
    ws.forEach((w, j) => {
      if (cur.length >= 2 && [...cur, w].map(x => x.text).join(' ').length > maxChars) { chunks.push(cur); cur = []; }   // a long chunk wraps to 3 lines
      cur.push(w);
      if (cur.length >= maxWords || (/[.,?!;:]$/.test(w.text) && cur.length >= 3) || j === ws.length - 1) { chunks.push(cur); cur = []; }
    });
    const fits = (a, b) => [...a, ...b].map(w => w.text).join(' ').length <= maxChars;
    const span = k => (chunks[k + 1] ? chunks[k + 1][0].start : chunks[k].at(-1).end + 0.6) - chunks[k][0].start;
    for (let k = 0; k < chunks.length - 1; k++) {
      if (span(k) < minHold && fits(chunks[k], chunks[k + 1])) { chunks.splice(k, 2, [...chunks[k], ...chunks[k + 1]]); k--; }
    }
    const n = chunks.length;
    if (n > 1 && span(n - 1) < minHold && fits(chunks[n - 2], chunks[n - 1])) chunks.splice(n - 2, 2, [...chunks[n - 2], ...chunks[n - 1]]);
    for (const c of chunks) groups.push({ show: ms(c[0].start - 0.15), lastEnd: c.at(-1).end, lines: [c] });
  }
  groups.forEach((g, k) => {
    const want = Math.max(ms(g.show + 1.8), ms(g.lastEnd + 0.6)), next = groups[k + 1]?.show;
    g.hide = ms(next != null ? Math.min(want, next) : want);
  });
  return groups;
}

function renderCaption(groups, t, top) {
  const g = groups.find(x => t >= x.show && t < x.hide); if (!g) return '';
  return `<div class="cap"${top != null ? ` style="top:${top}px"` : ''}>${g.lines[0].map(w => `<span class="${t < w.start ? 'todo' : w.em ? 'em' : ''}"${w.em ? ' data-leak' : ''}>${esc(w.text)}</span>`).join(' ')}</div>`;
}

const at = (spec, scene, ctx, fallback) => {
  if (spec == null) return fallback;
  return resolveSpec(spec, scene, ctx.timings, ctx.spans, ctx.music);
};

function panels(scene, ctx, t) {
  const ps = scene.panels ?? [], weight = p => p.style === 'hero' ? 1.6 : 1;
  const total = ps.reduce((s, p) => s + weight(p), 0), room = 1270 - 240 - 30 * (ps.length - 1);
  let top = 240, o = '';
  ps.forEach((p, k) => {
    const h = Math.round(room * weight(p) / total), y = top; top += h + 30;
    const t0 = at(p.at, scene, ctx, ctx.start), a = easeOut((t - t0) / 0.2);
    if (t < t0) return;
    const rot = p.rotate ?? (k % 2 ? 0.8 : -1.2), s = lerp(1.15, 1, a);
    const body = p.style === 'hero'
      ? `<div class="speed"></div><div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center"><div><div class="hero-big"${p.size ? ` style="font-size:${p.size}px"` : ''}>${md(p.big)}</div>${p.sub ? `<div class="hero-sub">${md(p.sub)}</div>` : ''}</div></div>`
      : `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:34px;padding:30px 40px 0">${p.big ? `<div class="plain-big"${p.size ? ` style="font-size:${p.size}px"` : ''}>${md(p.big)}</div>` : ''}${p.sub ? `<div class="plain-sub">${md(p.sub)}</div>` : ''}</div>`;
    o += `<div class="panel" style="top:${y}px;height:${h}px;opacity:${a};transform:rotate(${rot}deg) scale(${s})">${p.tag ? `<div class="tag${p.tagRed ? ' red' : ''}">${esc(p.tag)}</div>` : ''}${body}</div>`;
  });
  return o;
}

function terminal(scene, ctx, t, evidence) {
  const T = scene.terminal ?? {}, out = evidence?.output;
  if (out == null) throw new Error(`scene ${scene.id}: no saved output; run: node engine/src/cli.mjs evidence <slug>`);
  const t0 = at(T.typeAt, scene, ctx, ctx.start + 0.3), cps = 28;
  const typed = Math.max(0, Math.min(T.cmd.length, Math.floor((t - t0) * cps)));
  const done = t0 + T.cmd.length / cps, showOut = t >= done + 0.25, lit = t >= at(T.highlightAt, scene, ctx, done + 0.6);
  let body = esc(out.replace(/\n+$/, ''));
  for (const h of T.highlight ?? []) body = body.split(esc(h)).join(`<mark class="${lit ? 'on' : ''}">${esc(h)}</mark>`);
  body = body.replace(/^(\d+:)/gm, '<span class="ln">$1</span>');
  const cursor = Math.floor(t * 2) % 2 ? '<span class="cursor"> </span>' : ' ';
  const pre = `<span class="p">$</span> ${esc(T.cmd.slice(0, typed))}${showOut ? `\n\n${body}\n\n<span class="p">$</span> ${cursor}` : cursor}`;
  return `<div class="term"><div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span>${esc(T.title ?? '')}</span></div><pre>${pre}</pre><div class="scan"></div></div>`;
}

function bars(scene, ctx, t) {
  const B = scene.bars, max = Math.max(B.before.total, B.after.total), px = v => v / max * 760, base = 830;
  const grow = easeOut((t - ctx.start - 0.2) / 0.5), t1 = at(B.shrinkAt, scene, ctx, ctx.start + 1.5), p = easeOut((t - t1) / 0.7);
  const aTot = lerp(B.before.total, B.after.total, p), aSl = lerp(B.before.slice, B.after.slice, p);
  const bar = (x, tot, sl, g) => {
    const h = px(tot) * g, hs = px(sl) * g;
    return `<rect x="${x}" y="${base - h + hs}" width="200" height="${h - hs}" fill="var(--ink)"/><rect x="${x}" y="${base - h}" width="200" height="${Math.max(hs, 3)}" fill="var(--red)"${hs > 6 ? ' stroke="var(--ink)" stroke-width="4"' : ''}/>`;
  };
  const top = base - px(B.before.total);
  let o = `<text x="160" y="40" text-anchor="middle" font-weight="900" font-size="34" letter-spacing="4">${esc(B.before.label)}</text>${bar(60, B.before.total, B.before.slice, grow)}` +
    `<text x="520" y="40" text-anchor="middle" font-weight="900" font-size="34" letter-spacing="4">${esc(B.after.label)}</text>${bar(420, aTot, aSl, grow)}` +
    `<line x1="0" y1="${base}" x2="976" y2="${base}" stroke="var(--ink)" stroke-width="6"/>` +
    `<text x="160" y="890" text-anchor="middle" font-weight="800" font-size="30" opacity="${grow}">${esc(B.before.value)}</text>` +
    `<text x="520" y="890" text-anchor="middle" font-weight="800" font-size="30" opacity="${grow}">${esc(p > 0.98 ? B.after.value : B.before.value)}</text>`;
  if (t >= t1) o += `<rect x="420" y="${top}" width="200" height="${px(B.before.slice)}" fill="none" stroke="var(--ink)" stroke-width="4" stroke-dasharray="10 8" opacity="${p}"/>` +
    `<g opacity="${p}"><line x1="640" y1="${top + px(B.before.slice) / 2}" x2="700" y2="${top + px(B.before.slice) / 2}" stroke="var(--red)" stroke-width="5"/>` +
    `<text x="712" y="${top + 10}" font-weight="900" font-size="34" fill="var(--red)">${esc(B.sliceLabel)}</text><text x="712" y="${top + 50}" font-weight="500" font-size="28">${esc(B.sliceNote)}</text>` +
    `<text x="712" y="470" font-weight="900" font-size="34">${(B.restLabel ?? []).map((s, i) => `<tspan x="712" dy="${i ? 40 : 0}">${esc(s)}</tspan>`).join('')}</text>` +
    `<text x="712" y="${470 + 40 * (B.restLabel ?? []).length}" font-weight="500" font-size="28">${esc(B.restNote)}</text></g>`;
  return `<div class="tone" style="opacity:.25"></div><div class="grain"></div><div class="title">${esc(B.title)}</div>` +
    `<svg style="position:absolute;top:340px;left:52px" width="976" height="960" viewBox="0 0 976 960" font-family="Inter">${o}</svg>`;
}

function verdict(scene, ctx, t) {
  const V = scene.verdict, ts = at(V.stampAt, scene, ctx, ctx.start + 1), a = easeOut((t - ts) / 0.22), b = easeOut((t - ts - 0.4) / 0.3);
  let o = `<div class="panel" style="top:240px;height:1040px"><div class="speed" style="opacity:.5"></div><div class="tag">VERDICT</div>` +
    `<div style="position:absolute;left:0;right:0;top:170px;text-align:center;font:400 120px/1 Anton;background:var(--paper);padding:20px 0">${md(V.claim)}</div>`;
  if (t >= ts) o += `<div class="stamp" style="opacity:${a};transform:translateX(-50%) rotate(-9deg) scale(${lerp(2.2, 1, a)})">${esc(V.rating.toUpperCase())}</div>`;
  if (V.line && t >= ts + 0.4) o += `<div style="position:absolute;left:60px;right:60px;bottom:90px;text-align:center;font:900 54px/1.2 Inter;background:var(--paper);opacity:${b}">${V.line.map(esc).join('<br>').replace('≠', '<span style="color:var(--red);font-family:Helvetica,sans-serif">≠</span>')}</div>`;
  return o + '</div>';
}

// The source line on screen: scene.source, or the latest of scene.sources [{text, at}] that has started.
function sourceAt(scene, ctx, t) {
  let cur = scene.source ?? null;
  for (const x of scene.sources ?? []) if (t >= at(x.at, scene, ctx, ctx.start)) cur = x.text;
  return cur;
}

const endcardOf = scene => scene.endcard ?? scene.verdict?.endcard;
export function endcardTime(scene, ctx) { const e = endcardOf(scene); return e ? at(e.at, scene, ctx, ctx.end - 2.5) : null; }

const prepared = new WeakMap();
function prep(data) {
  if (prepared.has(data)) return prepared.get(data);
  const spans = data.spans ?? sceneSpans(data, data.timings);
  const p = { spans, groups: (data.captions === 'words' ? wordCaptionGroups : shortCaptionGroups)(data.lines, data.timings),
    meter: data.meter ? meterKeys(data, spans, data.timings) : null };
  prepared.set(data, p); return p;
}

export function renderShortFrame(data, t) {
  const p = prep(data);
  let k = p.spans.findIndex(s => t >= s.start && t < s.end); if (k < 0) k = p.spans.length - 1;
  const scene = data.scenes[k], span = p.spans[k];
  const grid = gridAt(data.music, span.start);
  // music: out/music.json (film seconds) for beat snaps and bar:N anchors; beatPhase/barPhase 0..1 since the last beat or bar line
  const ctx = { timings: data.timings, spans: p.spans, start: span.start, end: span.end, music: data.music, grid, beatPhase: t => phaseAt(grid, t, 'beat'), barPhase: t => phaseAt(grid, t, 'bar') };
  // look v3 (2026-12-05): its own frame, mark and captions; data.mock labels test renders, data.theme picks the colours
  if (V3_TYPES.includes(scene.type)) {
    const source = sourceAt(scene, ctx, t), hud = data.hud ? renderHud(data, p.spans, k, t, source) : null;
    return renderV3Frame(scene, ctx, t, { groups: p.groups, source, evidence: data.evidence?.[scene.id], mock: data.mock, theme: data.theme, hud });
  }
  let inner, dark = false, cam = null;
  if (scene.type === 'panels') inner = `<div class="tone"></div><div class="grain"></div>${panels(scene, ctx, t)}`;
  else if (scene.type === 'terminal') { dark = true; inner = terminal(scene, ctx, t, data.evidence?.[scene.id]); }
  else if (scene.type === 'bars') inner = bars(scene, ctx, t);
  else if (scene.type === 'verdict') inner = `<div class="tone"></div><div class="grain"></div>${verdict(scene, ctx, t)}`;
  else if (BEAT_TYPES.includes(scene.type)) { dark = scene.type === 'agent'; inner = renderBeatScene(scene, ctx, t); }
  else if (scene.type === 'console' && scene.comic) inner = `<div class="tone"></div><div class="grain"></div>${comicPage(scene, ctx, t)}`;
  else if (scene.type === 'console') { cam = consoleCamera(scene, ctx, t); inner = `<div class="tone"></div><div class="grain"></div>${cam.speed > 0.01 ? `<div class="speed" style="opacity:${cam.speed.toFixed(2)}"></div>` : ''}${consoleScene(scene, ctx, t)}`; }
  else throw new Error(`scene ${scene.id}: unknown Shorts scene type '${scene.type}' (known: ${SHORT_TYPES.join(', ')})`);
  // cut: a short push-in and a white flash at every scene start but the first
  const c = k ? clamp01((t - span.start) / 0.25) : 1, flash = k ? clamp01(1 - (t - span.start) / 0.12) * 0.5 : 0;
  const te = endcardTime(scene, ctx), showEnd = te != null && t >= te;
  const source = sourceAt(scene, ctx, t);
  return `<div class="frame${dark ? ' dark' : ''}${scene.type === 'console' ? ' comic' : ''}${scene.comic ? ' page' : ''}${scene.type === 'console' && !p.meter ? ' wide' : ''}">${ROUGH}<div class="stage" style="transform:${scene.comic ? comicShake(scene, ctx, t) + ' ' : ''}${cam ? `translate(${cam.x.toFixed(1)}px,${cam.y.toFixed(1)}px) rotate(${cam.rot.toFixed(2)}deg) ` : ''}scale(${(lerp(1.03, 1, easeOut(c)) * (cam ? cam.s : 1)).toFixed(4)})">` +
    `<div class="mark">${SHURIKEN} THE CODE SHINOBI</div>${inner}${renderBig(scene, ctx, t)}</div>` +
    (scene.label ? `<div class="toplabel">${esc(scene.label)}</div>` : '') + (p.meter ? renderMeter(meterAt(p.meter, t)) : '') +
    (showEnd ? '' : renderCaption(p.groups, t, scene.capTop)) + (source ? `<div class="src"${scene.srcTop ? ` style="top:${scene.srcTop}px"` : ''}>${esc(source)}</div>` : '') +
    (showEnd ? `<div class="endcard">${esc(endcardOf(scene).text)}</div>` : '') +
    (flash ? `<div style="position:absolute;inset:0;background:#fff;opacity:${flash};z-index:20"></div>` : '') + '</div>';
}

// Stand-in word timings for a silent preview before the voice exists: wps words a second from intro, a 0.25 s pause
// after a comma, 0.45 s between lines and 0.7 s between sections. Same shape as timings.json.
export function placeholderTimings(lines, { intro = 0.3, wps = 2.6 } = {}) {
  const out = []; let t = intro;
  lines.forEach((l, k) => {
    for (const w of l.text.split(/\s+/).filter(Boolean)) {
      const d = Math.max(0.18, 1 / wps * Math.min(1.6, 0.6 + w.length / 8));
      out.push({ text: w, line: l.i, start: ms(t), end: ms(t + d) }); t += d;
      if (/[,;:]$/.test(w)) t += 0.25;
    }
    t += lines[k + 1] && lines[k + 1].section !== l.section ? 0.7 : 0.45;
  });
  return out;
}
