// v4 comic page for the console Short (palette locked 2026-12-01; look from the approved round-2 comic spikes,
// spike/code-comic.html). One page is the stage for the whole video:
//   A  the big panel: a monitor on a desk at night, ink-drawn, lit only by its screen. The agent terminal runs on
//      the screen on its own clock (the b-roll, from console.js).
//   B  an inset that zooms in on one detail: the mug, the usage bar, a clock, the keyboard.
//   C  the claim: the headline clipping, stamped THE CLAIM; at the payoff the evidence (~5%) is stamped beside it.
// The camera flies between panels on word anchors (scene.comic.camera); that and the inset swaps are the focus.
// scene.comic = { camera: [{at, view}], inset: [{at, show}], evidence: {text, at}, sfx: [{at, text, x, y, rot, size, out}] }
import { at } from './beats.js';
import { consoleScene, consoleZoom, usageLeft, CON, ROW } from './console.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clamp01 = x => Math.max(0, Math.min(1, x));
const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);
const easeInOut = x => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, p) => a + (b - a) * p;
const f1 = x => x.toFixed(1);
const opt = (spec, scene, ctx) => (spec == null ? null : at(spec, scene, ctx));

// Page layout (page px). The page is taller than the screen; the camera frames part of it.
export const PAGE = { w: 1080, h: 1560 };
const A = { x: 40, y: 40, w: 1000, h: 980, rot: -0.6 };
const B = { x: 40, y: 1050, w: 520, h: 470, rot: 1.1 };
const C = { x: 590, y: 1050, w: 450, h: 470, rot: -1.4 };
const K = 0.72;                                   // the terminal's scale on the monitor
const SCR = { x: 140, y: 80 };                    // terminal origin inside panel A
const statusY = z => A.y + SCR.y + K * (CON.height - (ROW.status + 24) * z);
// Camera views: the page point (cx, cy) lands at screen (540, 760), scaled by s.
const VIEWS = {
  A: { cx: 540, cy: 540, s: 1.12 },
  AS: { cx: 540, cy: statusY(1), s: 1.55 },
  B: { cx: B.x + B.w / 2, cy: B.y + B.h / 2, s: 1.75 },
  C: { cx: C.x + C.w / 2, cy: C.y + C.h / 2, s: 1.95 },
  P: { cx: 540, cy: 820, s: 0.68 },
};
const FOCUS = { x: 540, y: 760 };

const keyed = (list, scene, ctx, t) => {
  let cur = null, prev = null, t0 = -Infinity;
  for (const k of list ?? []) { const ta = opt(k.at, scene, ctx); if (ta != null && t >= ta) { prev = cur; cur = k; t0 = ta; } }
  return { cur, prev, t0 };
};

// The camera at t: the view eases from the previous key to the current one, plus a slow hand-held drift.
export function comicCamera(scene, ctx, t) {
  const { cur, prev, t0 } = keyed(scene.comic?.camera, scene, ctx, t);
  const to = VIEWS[cur?.view ?? 'A'], from = VIEWS[prev?.view ?? cur?.view ?? 'A'], p = easeInOut((t - t0) / 0.55);
  const v = { cx: lerp(from.cx, to.cx, p), cy: lerp(from.cy, to.cy, p), s: lerp(from.s, to.s, p) };
  // a short punch through the move, so a view change reads as a cut in a comic, not a pan
  const punch = Math.sin(Math.PI * clamp01((t - t0) / 0.55)) * 0.05;
  const s = v.s * (1 + punch + 0.008 * Math.sin(t * 0.19));
  const x = FOCUS.x - v.cx * s + 10 * Math.sin(t * 0.37), y = FOCUS.y - v.cy * s + 8 * Math.sin(t * 0.29 + 1);
  return `translate(${f1(x)}px,${f1(y)}px) rotate(${(0.35 * Math.sin(t * 0.23)).toFixed(2)}deg) scale(${s.toFixed(4)})`;
}

// A shake for the whole stage when a big word or an SFX lands.
export function comicShake(scene, ctx, t) {
  const hits = [...(scene.big ?? []), ...(scene.comic?.sfx ?? [])].map(b => opt(b.at, scene, ctx)).filter(x => x != null);
  let k = 0;
  for (const h of hits) if (t >= h && t < h + 0.35) k = Math.max(k, Math.pow(1 - (t - h) / 0.35, 2));
  return k ? `translate(${f1(20 * k * Math.sin(t * 95))}px,${f1(14 * k * Math.cos(t * 83))}px) rotate(${(0.7 * k * Math.sin(t * 71)).toFixed(2)}deg)` : '';
}

const panel = (P, cls, body, extra = '') =>
  `<div class="cp ${cls}" style="left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px;transform:rotate(${P.rot}deg)${extra}">${body}</div>`;

// Steam from a mug: three wavy lines that rise on their own clock.
const steam = (x, y, t) => [0, 1, 2].map(i => {
  const ph = (t * 0.6 + i / 3) % 1, yy = y - 90 * ph;
  return `<path d="M${x + i * 26} ${f1(yy)} q -14 -22 0 -44 q 14 -22 0 -44" fill="none" stroke="var(--paper)" stroke-width="5" stroke-linecap="round" opacity="${f1((1 - ph) * 0.8)}"/>`;
}).join('');

function panelA(scene, ctx, t) {
  const con = consoleScene(scene, ctx, t, { bare: true });
  // the room: hatching on the wall, a lamp arm on the left, the desk edge, keyboard, mug. Everything not lit by the
  // screen is ink; edges facing the screen get a thin paper rim.
  const svg = `<svg class="cpart" width="${A.w}" height="${A.h}" viewBox="0 0 ${A.w} ${A.h}">
    <path d="M0 ${A.h - 120} L${A.w} ${A.h - 140}" stroke="var(--paper)" stroke-width="5"/>
    <path d="M0 ${A.h - 116} L${A.w} ${A.h - 136} L${A.w} ${A.h} L0 ${A.h} Z" fill="url(#deskhatch)"/>
    <path d="M440 ${A.h - 150} h120 l30 30 h-180 Z" fill="#111" stroke="var(--paper)" stroke-width="4"/>
    <rect x="470" y="${A.h - 200}" width="60" height="55" fill="#0b0b0c" stroke="var(--paper)" stroke-width="3"/>
    <g transform="translate(250 ${A.h - 95}) skewX(-14)"><rect width="460" height="80" rx="8" fill="#0b0b0c" stroke="var(--paper)" stroke-width="4"/>
      ${Array.from({ length: 3 }, (_, r) => Array.from({ length: 12 }, (_, c) => `<rect x="${14 + c * 37}" y="${10 + r * 22}" width="30" height="16" rx="3" fill="none" stroke="rgba(251,248,241,.55)" stroke-width="2"/>`).join('')).join('')}</g>
    <g transform="translate(860 ${A.h - 210})"><path d="M0 0 h90 v110 q0 20 -20 20 h-50 q-20 0 -20 -20 Z" fill="#0b0b0c" stroke="var(--paper)" stroke-width="5"/>
      <path d="M90 25 q38 0 38 32 q0 32 -38 32" fill="none" stroke="var(--paper)" stroke-width="5"/>${steam(18, -10, t)}</g>
    <path d="M20 0 L70 330 L30 420" fill="none" stroke="#1d1f22" stroke-width="16"/><path d="M5 410 q30 -40 70 0 Z" fill="#141518" stroke="rgba(251,248,241,.4)" stroke-width="3"/>
    <defs><pattern id="deskhatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="14" height="14" fill="var(--ink)"/><line x1="0" y1="0" x2="0" y2="14" stroke="rgba(251,248,241,.16)" stroke-width="3"/></pattern></defs></svg>`;
  return panel(A, 'cpa', `<div class="cwall"></div>${svg}<div class="cmon" style="left:${SCR.x - 34}px;top:${SCR.y - 34}px;width:${CON.width * K + 68}px;height:${CON.height * K + 68}px"></div>` +
    `<div class="cscr" style="left:${SCR.x}px;top:${SCR.y}px;transform:scale(${K})">${con.replace(/top:\d+px;left:\d+px;/, 'top:0;left:0;')}</div><div class="cglow"></div>`);
}

// The inset: which detail it shows, swapped with a diagonal wipe.
function panelB(scene, ctx, t) {
  const { cur, prev, t0 } = keyed(scene.comic?.inset, scene, ctx, t);
  const show = cur?.show ?? 'mug', w = clamp01((t - t0) / 0.3);
  const body = k => {
    if (k === 'usage') {
      const left = usageLeft(scene, ctx, t), cells = 10, full = Math.round(left * cells);
      return `<div class="cin ink"><div class="cu-k">session usage</div><div class="cu-bar">${Array.from({ length: cells }, (_, i) => `<i class="${i < full ? (left < 0.3 ? 'low' : 'on') : ''}"></i>`).join('')}</div>` +
        `<div class="cu-n${left < 0.3 ? ' low' : ''}">${Math.round(left * 100)}% left</div></div>`;
    }
    if (k === 'clock') {
      // one turn of the hand per re-read sweep (2.4 s, console.js); it stops when the sweeps stop
      const C2 = scene.console ?? {}, s0 = opt(C2.sweepAt, scene, ctx), s1 = opt(C2.sweepEnd, scene, ctx) ?? Infinity;
      const run = s0 == null ? 0 : Math.max(0, Math.min(t, s1) - s0), ang = (run / 2.4) * 360, a = ang % 360;
      const wedge = run > 0 && t < s1 ? `<path d="M0 0 L0 -150 A150 150 0 ${a > 180 ? 1 : 0} 1 ${f1(150 * Math.sin(a * Math.PI / 180))} ${f1(-150 * Math.cos(a * Math.PI / 180))} Z" fill="rgba(230,57,70,.75)"/>` : '';
      return `<div class="cin paper"><div class="tone"></div><svg class="cclock" viewBox="-200 -200 400 400"><circle r="168" fill="#fff" stroke="var(--ink)" stroke-width="16"/>${wedge}` +
        `${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="-150" x2="0" y2="${i % 3 ? -132 : -118}" stroke="var(--ink)" stroke-width="${i % 3 ? 5 : 10}" transform="rotate(${i * 30})"/>`).join('')}` +
        `<line x1="0" y1="20" x2="0" y2="-140" stroke="var(--ink)" stroke-width="10" stroke-linecap="round" transform="rotate(${f1(ang)})"/><circle r="14" fill="var(--ink)"/></svg></div>`;
    }
    if (k === 'keys') {
      const C2 = scene.console ?? {}, ty = opt(C2.typeAt, scene, ctx), n = ty != null && t >= ty ? Math.floor((t - ty) * 18) : -1;
      const keys = 'QWERTYUIOPASDFGHJKLZXCVBNM'.split(''), cmd = (C2.cmd ?? 'claude update').toUpperCase(), hot = n >= 0 && n < cmd.length ? cmd[n] : '';
      return `<div class="cin ink"><div class="ckeys">${keys.map(c => `<b class="${c === hot ? 'hot' : ''}">${c}</b>`).join('')}</div></div>`;
    }
    return `<div class="cin ink"><svg viewBox="0 0 520 470" class="cpart"><g transform="translate(150 150)"><path d="M0 0 h190 v220 q0 36 -36 36 h-118 q-36 0 -36 -36 Z" fill="#0b0b0c" stroke="var(--paper)" stroke-width="9"/>` +
      `<path d="M190 50 q70 0 70 60 q0 60 -70 60" fill="none" stroke="var(--paper)" stroke-width="9"/>${steam(50, -20, t).replace(/stroke-width="5"/g, 'stroke-width="8"')}</g></svg></div>`;
  };
  let o = body(show);
  if (prev && w < 1) o = body(prev.show) + `<div class="cwipe" style="clip-path:polygon(0 0,${f1(w * 160)}% 0,${f1(w * 160 - 60)}% 100%,0 100%)">${o}</div>`;
  return panel(B, 'cpb', o);
}

function panelC(scene, ctx, t) {
  const hd = scene.console?.headline ?? {}, hA = opt(hd.at, scene, ctx) ?? 0, a = easeOut((t - hA) / 0.25);
  const hp = hd.hlAt != null ? easeOut((t - opt(hd.hlAt, scene, ctx)) / 0.4) : 1;
  let txt = esc(hd.text);
  if (hd.hl) txt = txt.split(esc(hd.hl)).join(`<span class="hl" style="background-size:${f1(hp * 100)}% 100%;color:${hp > 0.5 ? '#fff' : 'inherit'}">${esc(hd.hl)}</span>`);
  let o = `<div class="tone"></div>`;
  if (t >= hA) o += `<div class="cclip" style="opacity:${a.toFixed(2)};transform:rotate(-3deg) scale(${lerp(1.7, 1, a).toFixed(3)})"><div class="kick">${esc(hd.kicker)}</div><div class="txt">${txt}</div></div>`;
  if (hd.hlAt != null && hp > 0) o += `<div class="cstamp red" style="opacity:${hp.toFixed(2)};transform:rotate(9deg) scale(${lerp(1.8, 1, hp).toFixed(3)})">THE CLAIM</div>`;
  const ev = scene.comic?.evidence, eA = ev ? opt(ev.at, scene, ctx) : null;
  if (eA != null && t >= eA) { const e = easeOut((t - eA) / 0.22); o += `<div class="cev" style="opacity:${e.toFixed(2)};transform:rotate(-5deg) scale(${lerp(1.9, 1, e).toFixed(3)})">${esc(ev.text)}</div>`; }
  return panel(C, 'cpc', o);
}

// SFX lettering on the page, in page coordinates.
function sfx(scene, ctx, t) {
  return (scene.comic?.sfx ?? []).map(s => {
    const t0 = opt(s.at, scene, ctx), t1 = s.out != null ? opt(s.out, scene, ctx) : t0 + 1.2;
    if (t0 == null || t < t0 || t >= t1 + 0.2) return '';
    const a = easeOut((t - t0) / 0.12) * (1 - clamp01((t - t1) / 0.2));
    return `<div class="csfx" style="left:${s.x}px;top:${s.y}px;font-size:${s.size ?? 110}px;opacity:${a.toFixed(2)};transform:rotate(${s.rot ?? -8}deg) scale(${lerp(1.5, 1, a).toFixed(3)})">${esc(s.text)}</div>`;
  }).join('');
}

// The status-line label once the terminal is zoomed out, next to the thin row.
function label(scene, ctx, t) {
  const C2 = scene.console ?? {}, zAt = opt(C2.zoomAt, scene, ctx), uAt = opt(C2.unzoomAt, scene, ctx);
  if (zAt == null || !C2.label || t < zAt + 1 || (uAt != null && t >= uAt)) return '';
  const y = statusY(consoleZoom(scene, ctx, t)) - 120;
  return `<div class="clabel" style="right:${PAGE.w - A.x - A.w + 60}px;top:${f1(y)}px;opacity:${easeOut((t - zAt - 1) / 0.3).toFixed(2)}">${esc(C2.label)} ▼</div>`;
}

export function comicPage(scene, ctx, t) {
  return `<div class="cpage" style="width:${PAGE.w}px;height:${PAGE.h}px;transform:${comicCamera(scene, ctx, t)}">` +
    `${panelA(scene, ctx, t)}${panelB(scene, ctx, t)}${panelC(scene, ctx, t)}${label(scene, ctx, t)}${sfx(scene, ctx, t)}</div>`;
}
