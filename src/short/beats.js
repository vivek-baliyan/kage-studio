// v2 explainer pieces for Shorts (look approved 2026-12-01): the usage meter spine, word-by-word captions, top labels,
// big-word pops, and the card, agent, words and session scene types. Times come from word anchors, like frame.js.
import { resolveAnchor } from '../timeline.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clamp01 = x => Math.max(0, Math.min(1, x));
const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);
const lerp = (a, b, p) => a + (b - a) * p;
const ms = x => Math.round(x * 1000) / 1000;
const lines = s => esc(s).replace(/\n/g, '<br>');

export const BEAT_TYPES = ['card', 'agent', 'words', 'session'];

export const at = (spec, scene, ctx, fallback) => {
  if (spec == null) return fallback;
  if (typeof spec === 'object') return resolveAnchor(spec.at, scene, ctx.timings, ctx.spans) + (spec.offset ?? 0);
  return resolveAnchor(spec, scene, ctx.timings, ctx.spans);
};

// Every anchor a scene uses (keys "at" or ending in "At", strings or {at, offset}), for the validator.
export function anchorsOf(scene) {
  const out = [];
  const walk = o => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      if ((k === 'at' || /At$/.test(k)) && v != null && k !== 'lines') {
        for (const a of [v].flat()) out.push(typeof a === 'object' ? a.at : a);
      } else if (typeof v === 'object') walk(v);
    }
  };
  walk(scene); return out;
}

// Word-by-word captions: at most maxWords on screen, a new group after punctuation. Same group shape as shortCaptionGroups.
export function wordCaptionGroups(ls, timings, { maxWords = 3 } = {}) {
  const groups = [];
  for (const l of ls) {
    const ws = timings.filter(w => w.line === l.i).map((w, j) => ({ text: w.text, start: w.start, end: w.end, em: (l.emph ?? []).includes(j) }));
    let cur = [];
    ws.forEach((w, j) => {
      cur.push(w);
      if (cur.length >= maxWords || /[.,?!;:]$/.test(w.text) || j === ws.length - 1) { groups.push({ show: ms(cur[0].start - 0.05), lastEnd: cur.at(-1).end, lines: [cur] }); cur = []; }
    });
  }
  groups.forEach((g, k) => { const want = ms(g.lastEnd + 0.5), next = groups[k + 1]?.show; g.hide = next != null ? Math.min(want, next) : want; });
  return groups;
}

// Meter keys from every scene's "meter": [{at, fill, ticks, dur}]. fill = share of the limit left (0-1), ticks = red
// hairlines in the used part (status-line rewrites). State before the first key: full, no ticks.
export function meterKeys(data, spans, timings) {
  const keys = [];
  data.scenes.forEach(scene => {
    for (const k of scene.meter ?? []) keys.push({ t0: at(k.at, scene, { timings, spans }), dur: k.dur ?? 0.6, fill: k.fill, ticks: k.ticks });
  });
  return keys.sort((a, b) => a.t0 - b.t0);
}

export function meterAt(keys, t) {
  let s = { fill: 1, ticks: 0 };
  for (const k of keys) {
    if (t < k.t0) break;
    const p = easeOut((t - k.t0) / k.dur);
    s = { fill: k.fill != null ? lerp(s.fill, k.fill, p) : s.fill, ticks: k.ticks != null ? (p >= 1 ? k.ticks : Math.max(s.ticks, Math.floor(lerp(s.ticks, k.ticks, p + 0.001)))) : s.ticks };
  }
  return s;
}

const MAX_TICKS = 8;
export function renderMeter(m) {
  const used = 1 - m.fill;
  let o = `<div class="meter"><div class="fill" style="height:${(m.fill * 100).toFixed(2)}%"></div><div class="used" style="height:${(used * 100).toFixed(2)}%"></div>`;
  for (let i = 0; i < m.ticks; i++) o += `<div class="red" style="top:calc(${(used * 100 * (i + 1) / (MAX_TICKS + 1)).toFixed(2)}% - 2px)"></div>`;
  return o + '</div><div class="mlabel">YOUR<br>LIMIT</div>';
}

// Big words: [{text, at, outAt, x, y, size, rot, color: 'red'|'ink'|'paper', strikeAt}]. outAt fades it out. Each slams in from 1.6x over 0.15 s.
export function renderBig(scene, ctx, t) {
  let o = '';
  for (const b of scene.big ?? []) {
    const t0 = at(b.at, scene, ctx, ctx.start); if (t < t0) continue;
    const t1 = b.outAt != null ? at(b.outAt, scene, ctx) : Infinity; if (t >= t1 + 0.15) continue;
    const a = easeOut((t - t0) / 0.15) * (1 - clamp01((t - t1) / 0.15)), ts = b.strikeAt != null ? at(b.strikeAt, scene, ctx) : null;
    const x = ts != null && t >= ts ? `<span class="x" style="width:${(106 * easeOut((t - ts) / 0.2)).toFixed(1)}%"></span>` : '';
    o += `<div class="big${b.color && b.color !== 'red' ? ' ' + b.color : ''}" style="left:${b.x ?? 60}px;top:${b.y ?? 800}px;font-size:${b.size ?? 150}px;opacity:${a};transform:rotate(${b.rot ?? -3}deg) scale(${lerp(1.6, 1, a)})"><span style="position:relative">${lines(b.text)}${x}</span></div>`;
  }
  return o;
}

// A document card (headline, post, changelog line): kicker, text, a highlight that sweeps across `hl` at hlAt, an
// optional strike through it at strikeAt, and a slow push-in.
function card(scene, ctx, t) {
  const C = scene.card, push = lerp(1, 1.07, clamp01((t - ctx.start) / (ctx.end - ctx.start)));
  const hp = C.hlAt != null ? easeOut((t - at(C.hlAt, scene, ctx)) / 0.45) : 1, struck = C.strikeAt != null && t >= at(C.strikeAt, scene, ctx);
  let txt = esc(C.text);
  if (C.hl) txt = txt.split(esc(C.hl)).join(`<span class="hl${struck ? ' st' : ''}" style="background-size:${(hp * 100).toFixed(1)}% 100%">${esc(C.hl)}</span>`);
  return `<div class="tone"></div><div class="grain"></div><div class="doc${C.mono ? ' mono' : ''}" style="top:${C.top ?? 360}px;transform:rotate(${C.rotate ?? -1.4}deg) scale(${push})">` +
    `${C.kicker ? `<div class="kick">${esc(C.kicker)}</div>` : ''}<div class="txt">${txt}</div></div>`;
}

// The agent terminal: a transcript, its status line, red sweeps that re-read the whole log and drop into the status line.
function agent(scene, ctx, t) {
  const A = scene.agent, sweeps = (A.sweepAt ?? []).map(s => at(s, scene, ctx)), logH = (A.log?.length ?? 0) * 47 + 30;
  let band = '';
  const k = sweeps.findLastIndex(s => t >= s);
  if (k >= 0) {
    const d = t - sweeps[k], h = logH * easeOut(d / 0.7), fade = 1 - clamp01((d - 1.1) / 0.5);
    band = `<div class="sweep" style="height:${h.toFixed(0)}px;opacity:${fade}"></div>`;
    if (d > 0.7 && d < 1.2) band += `<div class="drop" style="top:${lerp(logH + 94, 1080 - 70, easeOut((d - 0.7) / 0.5)).toFixed(0)}px"></div>`;
  }
  const swap = A.swapAt != null && t >= at(A.swapAt, scene, ctx), ring = A.ringAt != null && t >= at(A.ringAt, scene, ctx);
  const flash = A.swapAt != null && swap && t - at(A.swapAt, scene, ctx) < 0.25;
  const status = (A.status ?? [])[swap ? 1 : 0] ?? '';
  const chip = A.chipAt != null && t >= at(A.chipAt, scene, ctx) ? `<div class="chip">${esc(A.chip ?? 'EVERY 30s')}</div>` : '';
  return `<div class="agent"><div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span>${esc(A.title ?? 'background agent')}</span></div>` +
    `<div class="log">${(A.log ?? []).map(esc).join('\n')}${band}</div>` +
    `<div class="status"><span style="${ring ? 'outline:6px solid var(--red);' : ''}${flash ? 'background:rgba(255,212,59,.35);' : ''}">● ${esc(status)}</span></div>${chip}<div class="scan"></div></div>` +
    `<div class="illus" style="top:1424px;left:64px">illustration, not a real session</div>`;
}

// Big words over halftone and speed lines, plus an optional typed command strip: {cmd, cmdAt, cmdTop}.
function words(scene, ctx, t) {
  const W = scene.words ?? {};
  let o = `<div class="tone"></div><div class="grain"></div>${W.speed ? '<div class="speed" style="opacity:.25"></div>' : ''}`;
  if (W.cmd) {
    const t0 = at(W.cmdAt, scene, ctx, ctx.start), n = Math.max(0, Math.min(W.cmd.length, Math.floor((t - t0) * 22)));
    if (t >= t0 - 0.3) o += `<div class="ministrip" style="top:${W.cmdTop ?? 420}px"><span class="p">$</span> ${esc(W.cmd.slice(0, n))}${Math.floor(t * 2) % 2 ? '▌' : ' '}</div>`;
  }
  return o;
}

// The whole session as one tall bar: black = actual work, red slice on top = the status line. The slice shows from
// askAt with a "?", gets its name at nameAt, empties at shrinkAt (a dashed ghost stays). notes: [{text, at, y, style}].
function session(scene, ctx, t) {
  const S = scene.session, H = 982, sh = Math.round(H * (S.slice ?? 0.05));
  const ask = t >= at(S.askAt, scene, ctx, ctx.start), named = S.nameAt != null && t >= at(S.nameAt, scene, ctx);
  const p = S.shrinkAt != null ? easeOut((t - at(S.shrinkAt, scene, ctx)) / 0.9) : 0;
  const work = S.workAt != null && t >= at(S.workAt, scene, ctx);
  let o = `<div class="tone" style="opacity:.25"></div><div class="grain"></div><div class="sbar">` +
    (ask ? `<div class="slice" style="height:${Math.max(5, lerp(sh, 5, p)).toFixed(0)}px"></div>` : '') + (p > 0 ? `<div class="ghost" style="height:${sh}px;opacity:${p}"></div>` : '') +
    `<div class="work" style="${work ? 'background:var(--hl);color:var(--ink)' : ''}">ACTUAL WORK</div></div>`;
  if (ask) o += `<div class="note red" style="top:338px">◄ ${named ? 'status line' : '?'}</div>`;
  for (const n of S.notes ?? []) {
    if (t < at(n.at, scene, ctx, ctx.start)) continue;
    o += `<div class="note${n.style ? ' ' + n.style : ''}" style="top:${n.y}px">${esc(n.text)}</div>`;
  }
  return o;
}

export function renderBeatScene(scene, ctx, t) {
  if (scene.type === 'card') return card(scene, ctx, t);
  if (scene.type === 'agent') return agent(scene, ctx, t);
  if (scene.type === 'words') return words(scene, ctx, t);
  return session(scene, ctx, t);
}
