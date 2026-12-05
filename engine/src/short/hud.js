// The Shorts HUD (2026-12-05, engine/docs/reference/manytalks-study-2026-12-05.md proposals 3 and 4): fixed furniture
// in the same place on every v3 frame, so every Short reads as one series. Only drawn when scenes.json has "hud".
//   data.hud = { series, steps: [{ label, scene, tease? }], guide?: "ink" }  (the guide is ink, owner decision D2)
//     series   name bottom right (the video's own series name, e.g. "AGENT ON TRIAL")
//     steps    flags on the progress bar, each at the start of its scene. Until the playhead reaches a flag it reads
//              tease ?? "STEP n", plus " ?": the open loop on screen.
//   scene.chip    = "STEP 2 · THE STUDY"   top-left section chip; carries over to later scenes until another is set
//   scene.counter = { label, from, to, at?, dur?, prefix?, suffix? } a number that ticks from `from` to `to`,
//                   or { label, value } for fixed text ("?" works). Carries over (at its end value) like the chip.
//   scene.guide   = { x, y, at?, size? } or a list of them: the shuriken flies there at `at` (a word anchor; default
//                   the scene start). Carries over; { hide: true } takes it off screen. x, y are its centre in px.
// Layout inside the Shorts safe box (x 72-930, y 220-1500): chip and counter on the 220 row, source tag and series on
// the 1404 row, progress bar at 1452. Captions keep y 1250. The old corner mark and rig chapter rail are hidden.
import { at } from './beats.js';
import { SHURIKEN } from './v3.js';
import { clamp01, easeOut, easeInOut } from '../kit/motion.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const lerp = (a, b, p) => a + (b - a) * p;
const BAR_L = 72, BAR_W = 858, MOVE = 0.55;

const ctxOf = (data, spans, i) => ({ timings: data.timings, spans, start: spans[i].start, end: spans[i].end });
const latest = (scenes, k, key) => { for (let i = k; i >= 0; i--) if (scenes[i][key] != null) return { i, v: scenes[i][key] }; return null; };
const fmt = (n, C) => `${C.prefix ?? ''}${Math.round(n).toLocaleString('en-US')}${C.suffix ?? ''}`;

function counter(data, spans, k, t) {
  const c = latest(data.scenes, k, 'counter'); if (!c) return '';
  const C = c.v; let val, tick = 0;
  if (C.value != null) val = esc(C.value);
  else {
    const t0 = c.i === k ? at(C.at, data.scenes[k], ctxOf(data, spans, k), spans[k].start + 0.2) : -Infinity;
    const p = easeOut((t - t0) / (C.dur ?? 0.8)); val = esc(fmt(lerp(C.from ?? 0, C.to, p), C));
    tick = p > 0 && p < 1 ? 1 : 0;
  }
  return `<div class="hud-cnt${tick ? ' tick' : ''}"><small>${esc(C.label ?? '')}</small><b>${val}</b></div>`;
}

// every guide move in the video, in time order: [{x, y, size, t, hide}]
const movesCache = new WeakMap();
function moves(data, spans) {
  if (movesCache.has(data)) return movesCache.get(data);
  const out = [];
  data.scenes.forEach((sc, i) => {
    if (sc.guide == null) return;
    for (const g of [].concat(sc.guide)) out.push({ ...g, t: at(g.at, sc, ctxOf(data, spans, i), spans[i].start) });
  });
  out.sort((a, b) => a.t - b.t); movesCache.set(data, out); return out;
}

function guide(data, spans, t) {
  const ms = moves(data, spans); let j = -1;
  for (let i = 0; i < ms.length; i++) if (t >= ms[i].t) j = i;
  if (j < 0) return '';
  const to = ms[j], from = ms[j - 1] ?? to, p = easeInOut((t - to.t) / MOVE);
  // a shown guide flies from its last place; one coming back from hidden fades in where it lands
  let vis = 1, pin = null;
  if (to.hide) { vis = from.hide ? 0 : 1 - p; pin = from; }
  else if (from.hide || j === 0) { vis = p; pin = to; }
  if (vis <= 0.001) return '';
  const x = pin ? pin.x : lerp(from.x, to.x, p), y = pin ? pin.y : lerp(from.y, to.y, p);
  const s = pin ? pin.size ?? 84 : lerp(from.size ?? 84, to.size ?? 84, p);
  // it spins while it travels (one turn per 600 px) and idles with a slow turn
  const rot = (pin ? 0 : Math.hypot(to.x - from.x, to.y - from.y) / 600 * 360 * p) + t * 12;
  return `<div class="hud-guide" style="left:${(x - s / 2).toFixed(1)}px;top:${(y - s / 2).toFixed(1)}px;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;opacity:${vis.toFixed(3)};transform:rotate(${rot.toFixed(1)}deg)">${SHURIKEN}</div>`;
}

function bar(data, spans, t) {
  const H = data.hud, total = spans[spans.length - 1].end, x = v => BAR_L + BAR_W * clamp01(v / total);
  const fs = (H.steps ?? []).map((s, n) => {
    const i = data.scenes.findIndex(sc => sc.id === s.scene), t0 = spans[i].start, reached = t >= t0;
    return { reached, at: x(t0) - BAR_L, text: reached ? s.label : `${s.tease ?? `STEP ${n + 1}`} ?` };
  });
  // labels never overlap: each starts after the last one ends (28 px mono with .06em spacing is about 18.5 px a character), and the
  // row is pulled back from the right edge if it runs past the bar
  const wOf = f => f.text.length * 18.5 + 8;
  let end = -Infinity;
  for (const f of fs) { f.lx = Math.max(f.at + 8, end + 14); end = f.lx + wOf(f); }
  for (let j = fs.length - 1, lim = BAR_W; j >= 0; j--) { fs[j].lx = Math.min(fs[j].lx, lim - wOf(fs[j])); lim = fs[j].lx - 14; }
  const flags = fs.map(f => `<div class="hud-flag${f.reached ? ' on' : ''}" style="left:${f.at.toFixed(1)}px"><i></i></div>` +
    `<span class="hud-lab${f.reached ? ' on' : ''}" style="left:${f.lx.toFixed(1)}px">${esc(f.text)}</span>`).join('');
  return `<div class="hud-bar"><div class="hud-fill" style="width:${(x(t) - BAR_L).toFixed(1)}px"></div>${flags}</div>`;
}

// The HUD layer for frame t of scene k. source is the scene's source line (drawn here as a small tag).
export function renderHud(data, spans, k, t, source) {
  const H = data.hud, chip = latest(data.scenes, k, 'chip');
  return `<div class="hud3">` +
    (chip ? `<div class="hud-chip"><div class="seal">${SHURIKEN}</div>${esc(chip.v)}</div>` : '') +
    counter(data, spans, k, t) +
    (source ? `<div class="hud-src">${esc(source)}</div>` : '') +
    (H.series ? `<div class="hud-series">${esc(H.series)}</div>` : '') +
    bar(data, spans, t) + guide(data, spans, t) + '</div>';
}

// Problems with data.hud and the scenes' HUD keys, for validateShort.
export function hudErrors(data) {
  const e = [], H = data.hud, scenes = data.scenes ?? [];
  if (H == null) {
    for (const sc of scenes) if (sc.chip != null || sc.counter != null || sc.guide != null) e.push(`${sc.id}: chip, counter or guide set but scenes.json has no "hud"`);
    return e;
  }
  if (!H.series) e.push('hud: no series name');
  if (H.guide != null && H.guide !== 'ink') e.push(`hud: guide must be "ink" (the leak colour is for the leak only), not '${H.guide}'`);
  for (const s of H.steps ?? []) if (!scenes.some(sc => sc.id === s.scene)) e.push(`hud: step '${s.label}' points at scene '${s.scene}', which does not exist`);
  for (const sc of scenes) {
    if (sc.counter != null && sc.counter.value == null && typeof sc.counter.to !== 'number') e.push(`${sc.id}: counter needs a number "to" (or a fixed "value")`);
    for (const g of sc.guide == null ? [] : [].concat(sc.guide)) {
      if (g.hide) continue;
      if (typeof g.x !== 'number' || typeof g.y !== 'number') e.push(`${sc.id}: guide needs numbers x and y`);
      else if (g.x < 72 || g.x > 1008 || g.y < 220 || g.y > 1500) e.push(`${sc.id}: guide (${g.x}, ${g.y}) is outside the safe box (x 72-1008, y 220-1500)`);
    }
  }
  return e;
}
