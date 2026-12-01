// v3 "console" scene for Shorts (plan approved 2026-12-01): one background-agent terminal is the stage for the whole
// video. The log scrolls and the status line rewrites on the stage's own clock (b-roll, never synced to words); only
// the focus events land on word anchors. scene.console = {
//   title, log[], status[] (own clock), sweepStatus[] (one per sweep drop), logEvery (s per new log line), statusEvery (s per rewrite),
//   headline: {kicker, text, hl, at, hlAt, outAt},  chip: {text, at (shows where the headline was), flyAt (slides to the status line), stickAt},
//   drainAt, glowAt, sweepAt, sweepEnd, notes: {text, at}, zoomAt, zoomTo, label, typeAt, cmd, unzoomAt }
import { at } from './beats.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clamp01 = x => Math.max(0, Math.min(1, x));
const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);
const easeInOut = x => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, p) => a + (b - a) * p;
const f1 = x => x.toFixed(1);

// Terminal box on the 1080x1920 frame, and the screen under its title bar.
export const CON = { top: 240, left: 40, width: 1000, height: 1010, bar: 64 };
export const SCREEN_H = CON.height - CON.bar, LH = 47, ROW = { status: 170, prompt: 100, usage: 34 };
const SWEEP_EVERY = 2.4;

const opt = (spec, scene, ctx) => (spec == null ? null : at(spec, scene, ctx));

export function consoleScene(scene, ctx, t, { bare = false } = {}) {
  const C = scene.console ?? {}, T = k => opt(C[k], scene, ctx);
  const log = C.log ?? [], logEvery = C.logEvery ?? 0.55, statusEvery = C.statusEvery ?? 2;

  // zoom: 1 = close on the status line, zoomTo = the whole session
  const zAt = T('zoomAt'), uAt = T('unzoomAt'), zTo = C.zoomTo ?? 0.42;
  let s = 1;
  if (zAt != null && t >= zAt) s = lerp(1, zTo, easeInOut((t - zAt) / 1.2));
  if (uAt != null && t >= uAt) s = lerp(zTo, 1, easeInOut((t - uAt) / 0.7));
  const W = CON.width / s, H = SCREEN_H / s;

  // sweeps: a red band re-reads the whole visible log, then drops into the status line
  const sw0 = T('sweepAt'), sw1 = T('sweepEnd') ?? Infinity;
  let sweep = '', drop = '', sweepN = -1;
  if (sw0 != null && t >= sw0) {
    sweepN = Math.floor((Math.min(t, sw1) - sw0) / SWEEP_EVERY);
    const d = t - (sw0 + sweepN * SWEEP_EVERY), logH = H - ROW.status - 60;
    if (t < sw1 + 0.5) {
      const h = logH * easeOut(d / 0.9), fade = 1 - clamp01((d - 1.3) / 0.4) - clamp01((t - sw1) / 0.3);
      if (fade > 0) sweep = `<div class="csweep" style="height:${f1(h)}px;opacity:${clamp01(fade).toFixed(2)}"></div>`;
      if (d > 0.9 && d < 1.3 && t < sw1) drop = `<div class="cdrop" style="top:${f1(lerp(logH, H - ROW.status - 30, easeOut((d - 0.9) / 0.4)))}px"></div>`;
    }
  }

  // status line: rewritten on its own clock; during the sweeps, each drop rewrites it
  const st = C.status ?? [''], tick = sweepN >= 0 && t < sw1 ? null : Math.floor(t / statusEvery);
  let sIdx, sT0;
  if (tick == null) {
    const base = sw0 + sweepN * SWEEP_EVERY, landed = t - base > 1.3;
    sIdx = sweepN + (landed ? 1 : 0) + 7;
    sT0 = landed ? base + 1.3 : sweepN > 0 ? base - SWEEP_EVERY + 1.3 : sw0;
  }
  else { sIdx = tick; sT0 = tick * statusEvery; }
  const sw = C.sweepStatus ?? st, sText = tick == null ? sw[(sIdx - 7) % sw.length] : st[sIdx % st.length], shown = sText.slice(0, Math.max(1, Math.floor((t - sT0) * 45)));
  const glow = T('glowAt') != null && t >= T('glowAt') && (uAt == null || t < uAt);
  const glowA = glow ? easeOut((t - T('glowAt')) / 0.3) : 0, zoomed = s < 0.9;
  // the focus: the status line turns into a yellow evidence box (ink text, ink outline, hard shadow); red outline when zoomed out
  const ring = glow ? `background:rgba(246,213,92,${glowA.toFixed(2)});color:${glowA > 0.5 ? 'var(--ink)' : 'inherit'};box-shadow:0 0 0 ${f1(5 / s)}px ${zoomed ? 'var(--red)' : 'var(--ink)'},${f1(8 / s)}px ${f1(8 / s)}px 0 ${f1(5 / s)}px var(--ink),0 0 ${f1(60 * glowA)}px rgba(124,255,107,${(0.35 * glowA).toFixed(2)});` : '';

  // log: bottom-aligned above the status line, a new line every logEvery s, the newest slides in
  const n = Math.floor(t / logEvery), frac = (t - n * logEvery) / 0.18, rows = Math.ceil((H - ROW.status) / LH) + 2;
  let logHtml = '';
  for (let k = rows - 1; k >= 0; k--) { const i = n - k; if (i < 0) continue; logHtml += `<div>${esc(log[i % log.length])}</div>`; }
  const logShift = LH * (1 - easeOut(frac));

  // usage bar: drains on the "why does your limit still run out" beat
  const left = usageLeft(scene, ctx, t);
  const cells = 20, full = Math.round(left * cells);
  const usage = `<div class="crow cusage" style="bottom:${ROW.usage}px">session usage <span class="${left < 0.3 ? 'low' : ''}">${'█'.repeat(full)}${'░'.repeat(cells - full)}</span> ${Math.round(left * 100)}% left</div>`;

  // prompt: `claude update` typed at typeAt
  const ty = T('typeAt'), cmd = C.cmd ?? 'claude update';
  const typed = ty != null && t >= ty ? cmd.slice(0, Math.floor((t - ty) * 18)) : '';
  const prompt = `<div class="crow cprompt" style="bottom:${ROW.prompt}px"><span class="p">&gt;</span> ${esc(typed)}${Math.floor(t * 2) % 2 ? '▌' : ' '}</div>`;

  // 99% chip: flies from the headline to the status line, sits dim, sticks (solid) at stickAt
  let chip = '';
  const ch = C.chip, cA = ch ? opt(ch.at, scene, ctx) : null;
  if (ch && cA != null && t >= cA && (uAt == null || t < uAt)) {
    const fl = opt(ch.flyAt, scene, ctx) ?? cA, p = t < fl ? 0 : easeInOut((t - fl) / 0.8), sk = opt(ch.stickAt, scene, ctx), stuck = sk != null && t >= sk;
    const pop = stuck ? 1 + 0.35 * Math.max(0, 1 - (t - sk) / 0.25) : 1;
    const x = lerp(W * 0.28, W - 250, p), yb = lerp(H * 0.62, ROW.status - 6, p), size = lerp(120, 44, p);
    chip = `<div class="cchip${stuck ? ' stuck' : ''}" style="left:${f1(x)}px;bottom:${f1(yb)}px;font-size:${f1(size)}px;opacity:${stuck ? 1 : (lerp(1, 0.5, p) * easeOut((t - cA) / 0.2)).toFixed(2)};transform:scale(${pop.toFixed(3)})">${esc(ch.text ?? '99%')}</div>`;
  }

  // notes card: the short notes that now feed the line
  let notes = '';
  const nAt = C.notes ? opt(C.notes.at, scene, ctx) : null;
  if (nAt != null && t >= nAt && (zAt == null || t < zAt + 0.4)) {
    const a = easeOut((t - nAt) / 0.25) * (zAt != null ? 1 - clamp01((t - zAt) / 0.4) : 1);
    notes = `<div class="cnotes" style="bottom:${ROW.status + 70}px;opacity:${a.toFixed(2)};transform:translateY(${f1(lerp(40, 0, a))}px) rotate(-1.5deg)">${esc(C.notes.text)}<i>▼</i></div>`;
  }

  const zoom = `<div class="czoom" style="width:${f1(W)}px;height:${f1(H)}px;left:${f1((CON.width - W) / 2)}px;transform:scale(${s.toFixed(4)})">` +
    `<div class="clogbox" style="bottom:${ROW.status + 62}px"><div class="clog" style="bottom:10px;transform:translateY(${f1(logShift)}px)">${logHtml}</div></div>${sweep}${drop}` +
    `<div class="crow cstatus" style="bottom:${ROW.status}px"><span style="${ring}">● ${esc(shown)}</span></div>${prompt}${usage}${chip}${notes}</div>`;

  // label next to the thin status row once zoomed out
  let label = '';
  if (zAt != null && C.label && t >= zAt + 1 && (uAt == null || t < uAt)) {
    const y = CON.top + CON.height - (ROW.status + 24) * s - 120;
    label = `<div class="clabel" style="top:${f1(y)}px;opacity:${easeOut((t - zAt - 1) / 0.3).toFixed(2)}">${esc(C.label)} ▼</div>`;
  }

  // the headline drops onto the terminal, its 99% lights up, then it leaves
  let head = '';
  const hd = C.headline, hA = hd ? opt(hd.at, scene, ctx) ?? 0 : null;
  if (hd && t >= hA) {
    const out = opt(hd.outAt, scene, ctx), a = easeOut((t - hA) / 0.3), o = out != null ? easeInOut((t - out) / 0.45) : 0;
    if (o < 1) {
      const hp = hd.hlAt != null ? easeOut((t - opt(hd.hlAt, scene, ctx)) / 0.4) : 1;
      let txt = esc(hd.text);
      if (hd.hl) txt = txt.split(esc(hd.hl)).join(`<span class="hl" style="background-size:${f1(hp * 100)}% 100%;color:${hp > 0.5 ? '#fff' : 'inherit'}">${esc(hd.hl)}</span>`);
      head = `<div class="doc" style="top:${f1(lerp(170, 430, a) - 700 * o)}px;opacity:${(1 - o).toFixed(2)};transform:rotate(${f1(lerp(-7, -2, a))}deg) scale(${lerp(1.25, 1, a).toFixed(3)});z-index:5">` +
        `${hd.kicker ? `<div class="kick">${esc(hd.kicker)}</div>` : ''}<div class="txt">${txt}</div>` +
        (hd.hlAt != null && hp > 0 ? `<div class="claim" style="opacity:${hp.toFixed(2)};transform:rotate(8deg) scale(${lerp(1.8, 1, hp).toFixed(3)})">THE CLAIM</div>` : '') + '</div>';
    }
  }

  const con = `<div class="con" style="top:${CON.top}px;left:${CON.left}px;width:${CON.width}px;height:${CON.height}px">` +
    `<div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><b>${esc(C.title ?? 'claude · background agent')}</b><span>illustration, not a real session</span></div>` +
    `<div class="cscreen" style="height:${SCREEN_H}px">${zoom}</div><div class="scan"></div></div>`;
  return bare ? con : con + label + head;
}

// Share of the session limit left at t (the usage bar), so a close-up can show the same drain.
export function usageLeft(scene, ctx, t) {
  const dAt = opt(scene.console?.drainAt, scene, ctx);
  return dAt == null || t < dAt ? 0.72 : lerp(0.72, 0.14, easeOut((t - dAt) / 1.4));
}

// The console zoom (1 = close, zoomTo = whole session) at t, for anything placed relative to the status row.
export function consoleZoom(scene, ctx, t) {
  const C = scene.console ?? {}, zAt = opt(C.zoomAt, scene, ctx), uAt = opt(C.unzoomAt, scene, ctx), zTo = C.zoomTo ?? 0.42;
  let s = 1;
  if (zAt != null && t >= zAt) s = lerp(1, zTo, easeInOut((t - zAt) / 1.2));
  if (uAt != null && t >= uAt) s = lerp(zTo, 1, easeInOut((t - uAt) / 0.7));
  return s;
}

// Comic camera for the console stage: a slow hand-held drift all the time (b-roll clock), a punch-in on every focus
// anchor, a shake when a big word lands, and how strong the manga speed lines are (sweeps and big-word hits).
export function consoleCamera(scene, ctx, t) {
  const C = scene.console ?? {}, T = spec => opt(spec, scene, ctx);
  const focus = [C.headline?.at, C.headline?.hlAt, C.chip?.stickAt, C.glowAt, C.notes?.at, C.typeAt, C.drainAt].map(T).filter(x => x != null);
  const bigs = (scene.big ?? []).map(b => T(b.at)).filter(x => x != null);
  const kick = (t0, len) => (t >= t0 && t < t0 + len ? Math.pow(1 - (t - t0) / len, 2) : 0);
  let punch = 0, shake = 0;
  for (const p of focus) punch = Math.max(punch, kick(p, 0.6));
  for (const p of bigs) { punch = Math.max(punch, kick(p, 0.5)); shake = Math.max(shake, kick(p, 0.35)); }
  const sw0 = T(C.sweepAt), sw1 = T(C.sweepEnd) ?? Infinity;
  const sweeping = sw0 != null && t >= sw0 && t < sw1 ? 0.55 : 0;
  return {
    x: 12 * Math.sin(t * 0.37) + 22 * shake * Math.sin(t * 95),
    y: 9 * Math.sin(t * 0.29 + 1) + 16 * shake * Math.cos(t * 83),
    rot: 0.5 * Math.sin(t * 0.23) + 0.8 * shake * Math.sin(t * 71),
    s: 0.995 + 0.01 * Math.sin(t * 0.19) + 0.045 * punch,
    speed: Math.max(sweeping, 0.95 * Math.max(...bigs.map(p => kick(p, 0.9)), 0)),
  };
}
