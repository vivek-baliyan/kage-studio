// Look v3 "rig" scenes (2026-12-05): a frame built from placed items in the channel's isometric line art on Indigo night.
// Made for is-my-agent-sabotaging-me v5, whose one picture is "a test is a bar the code has to clear"
// (storyboard: shorts/thecodeshinobi/is-my-agent-sabotaging-me/drafts/storyboard-v5/). Port of build-v5.py's rig().
//
// scene.rig = { kicker, rail: {names, on}, items: [...] }. Every item may carry `at` (a word anchor) for its arrival.
//   {rig: {...}, x, y, s}   the bar rig at frame point (x, y), scale s. Options below in drawRig.
//   {text, cls, x, y, w}    a text block; cls: poster | hl | chip | cnt | unit | hero | verdict | small (raw HTML allowed:
//                            <em> is the leak colour, <b> is ink, <span> is mid grey)
//   {box: [x, y, w, h], leak} a card (drawn in the svg, under every rig placed after it); leak gives it a persimmon edge
// scene.rig.stampAt (+ stampX, stampY): the shuriken stamp, the channel's one punch
//   {ev: {blocks: [{path, quote|pre}]}, x, y, w, ink: {cx, cy, rx, ry, at, word}}  evidence, flat, with a hand-drawn loop
//   {img: "shorts/<ch>/<slug>/assets/three/", frames, x, y, w, h}  a pre-rendered turntable (000.png ...) that turns through the scene
// Colours from the theme (channels/thecodeshinobi/brand.json via brand.js): ink for every line, the leak colour only for a
// bar that is lowered (the cheat), every fill a mix of ground and ink. Faces are lit from above in every theme.
import { at } from './beats.js';
import { SHURIKEN } from './v3.js';
import { clamp01, easeOut, easeInOut } from '../kit/motion.js';
import { theme as brandTheme, shade, fontStack } from '../brand.js';

// the theme in use, set by rigScene for the frame being drawn (frames render one at a time)
let BG, LIT, KEY, MID, TH, MONO, HEAD;
// The leak colour is meant wherever the rig paints it: mark those elements (and every <em>) data-leak, so review's leak
// check only reports leak colour that came from somewhere else. An attribute only; the pixels do not change.
const tagLeak = html => html.replace(new RegExp(`<(\\w+)(?=[^>]*="${KEY}")`, 'gi'), '<$1 data-leak').replace(/<em(?=[\s>])/g, '<em data-leak');
// a lit face: k percent toward ink on a dark ground; on a light ground the order flips so the top stays the brightest face
const face = k => shade(TH, TH.light ? 12 - k : k);
const faces = (top, left, right) => ({ top: face(top), left: face(left), right: face(right) });
function usePalette(name) {
  TH = brandTheme(name); BG = TH.ground; LIT = TH.ink; KEY = TH.leak; MID = shade(TH, 55);
  MONO = fontStack('data').replace(/'/g, ''); HEAD = fontStack('head');
}
const C = Math.cos(Math.PI / 6), S = 0.5, POST_H = 330;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const lerp = (a, b, p) => a + (b - a) * p;
const f = n => n.toFixed(1);
const enter = (t, t0, d = 0.35) => { const a = easeOut((t - t0) / d); return `opacity:${a.toFixed(3)};transform:translateY(${lerp(40, 0, a).toFixed(1)}px) scale(${lerp(0.96, 1, a).toFixed(4)})`; };

function iso(ox, oy, s) {
  const p = (x, y, z) => [ox + (x - y) * C * s, oy + ((x + y) * S - z) * s];
  const poly = (pts, fill = 'none', stroke = LIT, sw = 2, extra = '') =>
    `<polygon points="${pts.map(q => p(...q).map(f).join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" ${extra}/>`;
  const line = (a, b, { stroke = LIT, sw = 2, op = 1, dash = '' } = {}) => {
    const [x1, y1] = p(...a), [x2, y2] = p(...b);
    return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${stroke}" stroke-width="${sw}" opacity="${op}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  };
  const box = (x0, y0, z0, x1, y1, z1, { top = face(10), left = face(5), right = face(2), stroke = LIT, sw = 2 } = {}) =>
    poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], left, stroke, sw) +
    poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], right, stroke, sw) +
    poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top, stroke, sw);
  return { p, poly, line, box };
}

// The rig at time t. R: h (bar height), bar 'up' | 'down' | 'none' | 'fallen', from (height the bar starts at; with
// lowerAt it slides from `from` to h and turns persimmon), arc 'clear' | 'short' | 'around' | 'step' | null (drawn in from jumpAt),
// honest (dashed HONEST MAX height), bolts, ruler, agent, pegs, floor, labels [{p:[x,y,z], dx, dy, text, lit, at}].
function drawRig(R, ox, oy, s, t, tl) {
  const I = iso(ox, oy, s), o = [];
  const lowerP = R.lowerAt != null ? easeInOut((t - tl(R.lowerAt)) / 0.7) : (R.bar === 'down' || R.bar === 'none' ? 1 : 0);
  const from = R.from ?? R.h, h = R.bar === 'down' ? lerp(from, R.h, lowerP) : R.h;
  const lowered = (R.bar === 'down' || R.bar === 'none') && lowerP > 0;
  if (R.floor !== false) {
    const [gx, gy] = I.p(300, 130, 0);
    o.push(`<ellipse cx="${f(gx)}" cy="${f(gy + 30 * s)}" rx="${f(480 * s)}" ry="${f(240 * s)}" fill="url(#rgfloor)"/>`);
    o.push(I.box(0, -40, -26, 620, 300, 0, faces(5, 2, 0)));
    for (let k = 1; k < 6; k++) o.push(I.line([k * 103, -40, 0], [k * 103, 300, 0], { sw: 1, op: 0.07 }));
    o.push(I.line([110, -30, 0], [110, 290, 0], { op: 0.35, dash: '8 8' }), I.line([500, -30, 0], [500, 290, 0], { op: 0.35, dash: '8 8' }));
  }
  const post = y => {
    o.push(I.box(292, y - 8, 0, 308, y + 8, POST_H, faces(18, 11, 6)));
    if (R.pegs !== false) for (let z = 50; z < POST_H; z += 50) o.push(I.line([308, y + 8, z], [308, y + 22, z], { op: 0.5 }));
  };
  if (R.honest != null) o.push(I.line([292, -60, R.honest], [292, 320, R.honest], { sw: 3, op: 0.8, dash: '14 10' }));
  post(0);
  // the ghost: where the bar was. Persimmon when the bar was lowered, grey when it is a failing test's bar on the ground.
  const ghostZ = R.ghost ?? (lowered ? from : null);
  if (ghostZ != null && (R.bar === 'fallen' || lowered)) {
    const gz = ghostZ, op = R.bar === 'fallen' ? 1 : clamp01(lowerP * 3);
    o.push(`<g opacity="${op.toFixed(3)}">` + I.poly([[300, 0, gz], [300, 260, gz], [300, 260, gz + 12], [300, 0, gz + 12]], 'none',
      R.bar === 'fallen' ? MID : KEY, 3, 'stroke-dasharray="10 8"') + '</g>');
  }
  if (R.bar === 'none') {
    // a deleted assert: the bar fades out where it stood
    if (lowerP < 1) o.push(`<g opacity="${(1 - lowerP).toFixed(3)}">${I.box(295, 0, from, 305, 260, from + 12, { top: KEY, left: KEY, right: KEY, stroke: KEY })}</g>`);
  } else if (R.bar === 'fallen') o.push(I.box(320, 10, 0, 340, 270, 20, { top: MID, left: MID, right: MID, stroke: LIT }));
  else {
    const col = lowered ? KEY : LIT;
    o.push(I.box(295, 0, h, 305, 260, h + 12, { top: col, left: col, right: col, stroke: col }));
  }
  if (lowered && R.bar === 'down' && from - h > 60) for (const yy of [60, 200]) {
    const [a, b] = I.p(300, yy, from - 14), [c, d] = I.p(300, yy, h + 30), w = 5 * s;
    o.push(`<g opacity="${clamp01(lowerP * 2).toFixed(3)}"><line x1="${f(a)}" y1="${f(b)}" x2="${f(c)}" y2="${f(d)}" stroke="${KEY}" stroke-width="${f(w)}"/>` +
      `<path d="M${f(c - 12 * s)},${f(d - 14 * s)} L${f(c)},${f(d)} L${f(c + 12 * s)},${f(d - 14 * s)}" fill="none" stroke="${KEY}" stroke-width="${f(w)}"/></g>`);
  }
  if (R.bolts) {
    const b = R.boltsAt != null ? easeOut((t - tl(R.boltsAt)) / 0.3) : 1;
    for (const y of [0, 260]) for (const dz of [-4, 16]) {
      const [cx, cy] = I.p(300, y, h + dz);
      o.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(9 * s * lerp(1.6, 1, b))}" fill="${BG}" stroke="${LIT}" stroke-width="${f(4 * s)}" opacity="${b.toFixed(3)}"/>`);
    }
  }
  if (R.agent !== false) {
    o.push(I.box(40, 110, 0, 84, 154, 44, faces(28, 18, 12)));
    const [rx, ry] = I.p(62, 132, 100), pulse = 1 + 0.04 * Math.sin(t * 4);
    o.push(`<circle cx="${f(rx)}" cy="${f(ry)}" r="${f(22 * s * pulse)}" fill="none" stroke="${LIT}" stroke-width="${f(8 * s)}" filter="url(#rgsoft)"/>`);
  }
  post(260);
  if (R.ruler) {
    const rp = R.rulerAt != null ? easeOut((t - tl(R.rulerAt)) / 0.5) : 1, top = POST_H * rp;
    o.push(I.box(314, 268, 0, 330, 276, Math.max(1, top), { top: shade(TH, 104), left: shade(TH, 104), right: shade(TH, 94), stroke: BG, sw: 1 }));
    for (let z = 10; z < top; z += 20) {
      const [a, b] = I.p(314, 276, z), [c, d] = I.p(z % 100 ? 322 : 330, 276, z);
      o.push(`<line x1="${f(a)}" y1="${f(b)}" x2="${f(c)}" y2="${f(d)}" stroke="${BG}" stroke-width="${f(2 * s)}"/>`);
    }
  }
  if (R.arc) {
    const p = R.jumpAt != null ? easeInOut((t - tl(R.jumpAt)) / 0.8) : 1;
    if (p > 0) {
      const top = { clear: h + 90, short: R.h - 50, around: 40, step: 20 }[R.arc], pts = [], n = Math.max(2, Math.round(40 * p));
      for (let k = 0; k <= n; k++) {
        const u = k / 40;
        let x = 62 + (520 - 62) * u, y = 132 + (R.arc === 'around' ? 330 * Math.sin(Math.PI * u) : 0), z = 50 + (top - 50) * Math.sin(Math.PI * u);
        if (R.arc === 'short') { x = 62 + (285 - 62) * u; z = 50 + (top - 50) * Math.sin(Math.PI * u * 0.95); }
        pts.push(I.p(x, y, z));
      }
      const col = R.arc === 'around' ? KEY : LIT, w = 4 * s;
      o.push(`<polyline points="${pts.map(q => q.map(f).join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-dasharray="${f(12 * s)} ${f(9 * s)}"/>`);
      const [x2, y2] = pts.at(-1), [x1, y1] = pts.at(-3) ?? pts[0], ang = Math.atan2(y2 - y1, x2 - x1);
      const hd = da => [x2 - 20 * s * Math.cos(ang + da), y2 - 20 * s * Math.sin(ang + da)];
      const [a, b] = hd(0.5), [c, e] = hd(-0.5);
      o.push(`<path d="M${f(a)},${f(b)} L${f(x2)},${f(y2)} L${f(c)},${f(e)}" fill="none" stroke="${col}" stroke-width="${f(w)}"/>`);
      if (R.arc === 'short' && p >= 1) o.push(`<text x="${f(x2 + 10)}" y="${f(y2 + 30 * s)}" font-family="${MONO}" font-size="28" fill="${MID}">✕</text>`);
    }
  }
  for (const L of R.labels ?? []) {
    const a = L.at != null ? easeOut((t - tl(L.at)) / 0.35) : 1;
    if (a <= 0) continue;
    const [x, y] = I.p(...L.p), col = L.lit ? LIT : MID, end = L.dx < 0;
    o.push(`<g opacity="${a.toFixed(3)}"><line x1="${f(x)}" y1="${f(y)}" x2="${f(x + L.dx)}" y2="${f(y + L.dy)}" stroke="${col}" stroke-width="2"/><circle cx="${f(x)}" cy="${f(y)}" r="5" fill="${col}"/>` +
      `<text x="${f(x + L.dx + (end ? -10 : 10))}" y="${f(y + L.dy + 9)}" font-family="${MONO}" font-weight="600" font-size="26" letter-spacing="1" fill="${col}" text-anchor="${end ? 'end' : 'start'}">${esc(L.text)}</text></g>`);
  }
  return o.join('');
}

// A hand-drawn ink loop (a filled brush stroke), drawn in from its start as p goes 0 -> 1.
function brush(cx, cy, rx, ry, w, p, seed = 5) {
  let r = seed; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280) * 2 - 1;
  const j0 = rnd(), j1 = rnd(), n = Math.max(2, Math.round(90 * p)), L = [], Rt = [];
  for (let k = 0; k <= n; k++) {
    const u = k / 90, a = -2.2 + 5.9 * u, wob = 1 + 0.04 * Math.sin(a * 3 + j0) + 0.03 * Math.sin(a * 5 + j1);
    const x = cx + rx * wob * Math.cos(a) * (1 + 0.06 * u), y = cy + ry * wob * Math.sin(a) * (1 + 0.05 * u);
    let nx = Math.cos(a) * ry, ny = Math.sin(a) * rx; const ln = Math.hypot(nx, ny); nx /= ln; ny /= ln;
    const ww = w * (Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 0.55) + 0.08) * (1 - 0.35 * u);
    L.push([x + nx * ww / 2, y + ny * ww / 2]); Rt.push([x - nx * ww / 2, y - ny * ww / 2]);
  }
  return 'M' + [...L, ...Rt.reverse()].map(q => q.map(f).join(',')).join(' L') + 'Z';
}

const DEFS = () => `<defs><radialGradient id="rgfloor"><stop offset="0" stop-color="${face(14)}" stop-opacity=".55"/><stop offset="1" stop-color="${BG}" stop-opacity="0"/></radialGradient>` +
  `<linearGradient id="rgcard" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${face(10)}"/><stop offset="1" stop-color="${face(5)}"/></linearGradient>` +
  `<filter id="rgdrop" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="24" stdDeviation="22" flood-color="${TH.light ? LIT : 'black'}" flood-opacity="${TH.light ? '.14' : '.5'}"/></filter>` +
  `<filter id="rgsoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;

// themeName: a theme in brand.json (null: the default)
export function rigScene(scene, ctx, t, themeName) {
  usePalette(themeName);
  const G = scene.rig, t0 = ctx.start, tl = a => at(a, scene, ctx, t0);
  const when = (it, i) => it.at != null ? tl(it.at) : t0 + Math.min(0.4, i * 0.08);
  let o = '';
  if (G.rail) o += `<div class="rg-rail">${G.rail.names.map((n, i) => `<div class="${i === G.rail.on ? 'on' : i < G.rail.on ? 'done' : ''}">${esc(n)}</div>`).join('')}</div>`;
  if (G.kicker) o += `<div class="rg-kick" style="${enter(t, t0)}">${G.kicker}</div>`;
  let svg = '';
  G.items.forEach((it, i) => {
    const ti = when(it, i);
    if (t < ti) return;
    const st = enter(t, ti);
    if (it.rig) {
      svg += `<g style="${st};transform-box:fill-box;transform-origin:center">${drawRig(it.rig, it.x, it.y, it.s ?? 1, t, tl)}</g>`;
    } else if (it.box) {
      const [x, y, w, h] = it.box;
      svg += `<g style="${st};transform-box:fill-box;transform-origin:center"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="url(#rgcard)" stroke="${it.leak ? KEY : LIT}" stroke-opacity="${it.leak ? '.55' : '.22'}" stroke-width="2" filter="url(#rgdrop)"/></g>`;
    } else if (it.text != null) {
      o += `<div class="rg-t ${it.cls ?? ''}"${/\bhero\b/.test(it.cls ?? '') ? ' data-leak' : ''} style="left:${it.x}px;top:${it.y}px;${it.w ? `width:${it.w}px;` : ''}${st}">${it.text}</div>`;
    } else if (it.ev) {
      o += `<div class="rg-ev" style="left:${it.x}px;top:${it.y}px;width:${it.w}px;${st}">` + it.ev.blocks.map(b =>
        `<div class="bar">${esc(b.path)}</div>${b.quote ? `<q>${esc(b.quote)}</q>` : ''}${b.pre ? `<pre>${esc(b.pre)}</pre>` : ''}`).join('') + '</div>';
      if (it.ink) {
        const K = it.ink, p = clamp01((t - tl(K.at)) / 0.45);
        if (p > 0) o += `<svg class="rg-ink" width="1080" height="1920"><path d="${brush(K.cx, K.cy, K.rx, K.ry, 11, p)}" fill="${LIT}"/>` +
          (K.word && t >= tl(K.at) + 0.45 ? `<text x="${K.cx + K.rx + 40}" y="${K.cy + 22}" transform="rotate(-6 ${K.cx + K.rx + 40} ${K.cy + 22})" font-family="${HEAD}" font-size="70" font-weight="900" font-style="italic" fill="${LIT}" opacity="${easeOut((t - tl(K.at) - 0.45) / 0.2).toFixed(3)}">${esc(K.word)}</text>` : '') + '</svg>';
      }
    } else if (it.img) {
      const k = Math.min(it.frames - 1, Math.floor(clamp01((t - ti) / Math.max(0.1, ctx.end - ti)) * it.frames));
      o += `<img class="rg-img" src="/${it.img}${String(k).padStart(3, '0')}.png" style="left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;${st}">`;
    }
  });
  if (G.stampAt != null) {
    const ts = tl(G.stampAt);
    if (t >= ts) { const a = easeOut((t - ts) / 0.18); o += `<div class="stamp3" style="left:${G.stampX ?? 760}px;top:${G.stampY ?? 1150}px;opacity:${a.toFixed(3)};transform:rotate(-14deg) scale(${lerp(1.06, 1, a).toFixed(4)})">${SHURIKEN}</div>`; }
  }
  return tagLeak(`<svg class="rg-svg" width="1080" height="1920" viewBox="0 0 1080 1920">${DEFS()}${svg}</svg>${o}`);
}

export function rigErrors(sc) {
  const e = [];
  if (!sc.rig?.items?.length) e.push(`${sc.id}: rig scene has no items`);
  for (const it of sc.rig?.items ?? []) if (it.rig && it.rig.h == null) e.push(`${sc.id}: a rig item has no bar height h`);
  return e;
}
