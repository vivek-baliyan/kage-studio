// Tholu puppet: draws a parsed Figure as rigid painted parts pinned at joints, driven by the shared pose.
// Part transform chain: translate(pin) rotate(theta - rest) translate(-pin), nested by parent. No node: imports.
import { ik } from '../../kit/ease.js';
import { halo } from '../../kit/halo.js';
import { createSwing } from './swing.js';

const D = 180 / Math.PI, INKSTICK = '#2a1a10';
const BEHIND = new Set(['thigh-far', 'upper-arm-far', 'tail']);   // drawn before their parent's own art
export const toProfile = ([x, y]) => [Math.abs(x) * 0.9 + 20, y];  // tuned against stills

// Two-bone solve in figure-local coords: target already mapped by toProfile (and offset to the figure's frame).
export function solveArm(fig, side, target) {
  const sh = fig.parts[`upper-arm-${side}`].pin;
  const r = ik(sh, target, 1, fig.len.upperArm, fig.len.forearm);
  return { elbow: r.e, hand: r.h };
}

export function makeTholuFigure({ id, tier, name, figure, layer = 'booth', mark = 960, floor = 860, face = 'right', speaker = false }) {
  const P = figure.parts, tp = P.torso.pin, swing = createSwing(), lim = tier === 1 ? 4 / D : 35 / D;
  const foot = P['shin-near'].pin[1] + figure.len.shin * Math.sin(figure.rest['shin-near']) - tp[1];
  const cl = (x) => Math.max(-lim, Math.min(lim, x));
  return {
    id, tier, name, layer,
    base: (m = mark, facing = face) => ({ x: m, y: floor - foot, sway: 0, tilt: 0, expr: 'calm', lid: 0,
      R: { at: [70, -20], kind: 'open' }, L: { at: [-85, -25], kind: 'open' }, prop: { kind: null, angle: 0 },
      halo: 0, fire: 0, calmGlow: 0, shake: 0, visible: true, effects: [], lift: 0, depth: 0, flipT: 0, facing }),
    draw(p, t, ctx = {}) {
      if (p.visible === false || p.y < -300) return '';
      const poseAt = ctx.poseAt ?? (() => p), lift = p.lift ?? 0;
      const sw = swing.at(t, (tt) => { const q = poseAt(tt); return { x: q.x, y: q.y - (q.lift ?? 0) }; });
      const th = cl(sw.thigh), sh = cl(sw.shin), fo0 = tier === 1 ? 0 : cl(sw.fore);
      const kindN = p.R.kind, has = (n) => !!P[n];
      const act = { torso: 'torso',
        head: p.lid >= 1 && has('head-dhyana') ? 'head-dhyana' : has(`head-${p.expr}`) ? `head-${p.expr}` : 'head',
        'forearm-near': has(`forearm-near-${kindN}`) ? `forearm-near-${kindN}` : 'forearm-near' };
      for (const r of ['upper-arm-near', 'upper-arm-far', 'forearm-far', 'thigh-near', 'shin-near', 'thigh-far', 'shin-far', 'jaw', 'crown', 'tail']) if (has(r)) act[r] = r;
      const pk = p.prop?.kind && `prop-${p.prop.kind}`; if (pk && has(pk)) act.prop = pk;
      // absolute angles
      const R = (m) => toProfile(p[m === 'near' ? 'R' : 'L'].at), O = [tp[0], tp[1]];
      const tgN = [O[0] + R('near')[0], O[1] + R('near')[1]], tgF = [O[0] + R('far')[0] - 24, O[1] + R('far')[1]];
      // forearms swing freely only between moves: fade out as the hand target leaves its rest
      const fw = (q, b) => Math.max(0, 1 - Math.hypot(q.at[0] - b.at[0], q.at[1] - b.at[1]) / 20), B = { R: { at: [70, -20] }, L: { at: [-85, -25] } };
      const FO = { near: fo0 * fw(p.R, B.R), far: fo0 * fw(p.L, B.L) };
      const A = { near: solveArm(figure, 'near', tgN), far: solveArm(figure, 'far', tgF) }, ab = {}, rot = {};
      for (const s of ['near', 'far']) {
        const e = A[s].elbow, h = A[s].hand, shp = P[`upper-arm-${s}`].pin, sg = s === 'near' ? 1 : -1;
        ab[`upper-arm-${s}`] = Math.atan2(e[1] - shp[1], e[0] - shp[0]);
        ab[`forearm-${s}`] = Math.atan2(h[1] - e[1], h[0] - e[0]) + FO[s];
        A[s].shown = [e[0] + figure.len.forearm * Math.cos(ab[`forearm-${s}`]), e[1] + figure.len.forearm * Math.sin(ab[`forearm-${s}`])];
        ab[`thigh-${s}`] = figure.rest[`thigh-${s}`] + sg * th;
        ab[`shin-${s}`] = figure.rest[`shin-${s}`] + sg * (th + sh);
      }
      for (const r in ab) rot[r] = ab[r] - figure.rest[r];
      const own = (r) => rot[r] ?? 0;
      const jaw = speaker && ((ctx.speakingAt ? ctx.speakingAt(t) : ctx.speaking) ?? false) && Math.floor(t * 8) % 2 === 0;
      const node = (role) => {
        const name = act[role], part = P[name], pin = part.pin;
        let r = role === 'head' ? p.tilt : role === 'jaw' ? (jaw ? 12 : 0) : role === 'prop' ? p.prop.angle : own(role) * D;
        if (rot[role] !== undefined) { const pr = part.parent; r -= (rot[pr] ?? 0) * D; }
        const kids = Object.keys(act).filter(k => k !== role && P[act[k]].parent === role);
        const pre = kids.filter(k => BEHIND.has(k)).map(node).join(''), post = kids.filter(k => !BEHIND.has(k)).map(node).join('');
        return `<g data-part="${role}" transform="translate(${pin[0]},${pin[1]}) rotate(${r}) translate(${-pin[0]},${-pin[1]})">${pre}${part.svg}${post}</g>`;
      };
      const T = [p.x - tp[0], p.y - lift - tp[1]], S = ([x, y]) => [x + T[0], y + T[1]];
      const stick = (a, w) => `<line x1="${a[0]}" y1="${a[1]}" x2="${a[0]}" y2="1200" stroke="${INKSTICK}" stroke-width="${w}" opacity=".85"/>`;
      const hp = S(P[act.head].pin), tS = S(tp);
      let o = stick(tS, 7) + stick(S(A.near.shown), 4) + stick(S(A.far.shown), 4);
      if (p.halo > 0 || p.calmGlow > 0 || p.fire > 0) o += halo(hp[0], hp[1] - 10, t, p);
      o += `<g transform="translate(${T[0]},${T[1]})">${node('torso')}</g>`;
      const sx = Math.cos(Math.PI * (p.flipT ?? 0)) * ((p.facing ?? face) === 'left' ? -1 : 1);
      o = `<g transform="translate(${p.x},0) scale(${sx},1) translate(${-p.x},0)">${o}</g>`;
      const d = p.depth ?? 0;
      if (d > 0) o = `<g transform="translate(${tS[0]},${tS[1]}) scale(${1 + 0.25 * d}) translate(${-tS[0]},${-tS[1]})" filter="url(#tdepth${Math.min(4, Math.max(1, Math.round(d * 4)))})" opacity="${1 - 0.35 * d}">${o}</g>`;
      return `<g data-figure="${id}">${o}</g>`;
    },
  };
}
