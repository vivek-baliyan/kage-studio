// Move registry. Each move: { tiers: allowed actor tiers, apply(pose, t, a) -> pose, pre?: applies before t0 }.
// a = { t0, dur, args } ; args.tier is the actor's tier (injected by composePose).
// Tier rules (spec §6): 1 = revered (face the viewer; head, eyes, mudras, props, light), 2 = major, 3 = side cast.
import { lerp, clamp, ease, win, bump, back, L2 } from './kit/ease.js';

const ALL = [1, 2, 3], MAJOR = [2, 3], SIDE = [3];
const u = (t, a) => ease(win(t, a.t0, a.t0 + a.dur));
const REST_R = [70, -20];
const MUDRA_AT = { abhaya: [100, -170], ashirvad: [95, -175], varada: [95, -60], tarjani: [150, -120],
  namaskar: [6, -135], dhyana: [18, -8], open: REST_R, fist: [70, -30] };

const setHand = (p, side, at, kind) => ({ ...p, [side]: { at, kind } });
const pushEffect = (p, e) => ({ ...p, effects: [...(p.effects ?? []), e] });

export const MOVES = {
  // ---- available to every tier ----
  blink: { tiers: ALL, apply: (p, t, a) => (t < a.t0 + 0.125 ? { ...p, lid: Math.max(p.lid, 1) } : p) },
  'close-eyes': { tiers: ALL, apply: (p, t, a) => ({ ...p, lid: Math.min(1, (Math.floor((t - a.t0) / 0.125 + 1e-9) + 1) / 3) }) },
  'open-eyes': { tiers: ALL, apply: (p, t, a) => ({ ...p, lid: Math.max(0, p.lid * (1 - u(t, a))) }) },
  tilt: { tiers: ALL, apply: (p, t, a) => {
    const deg = a.args.tier === 1 ? clamp(a.args.deg ?? 0, -10, 10) : (a.args.deg ?? 0);
    return { ...p, tilt: lerp(p.tilt, deg, u(t, a)) }; } },
  nod: { tiers: ALL, apply: (p, t, a) => ({ ...p, tilt: p.tilt + (a.args.deg ?? 6) * bump(t, a.t0, a.t0 + a.dur) }) },
  expression: { tiers: ALL, apply: (p, t, a) => ({ ...p, expr: a.args.name }) },          // a swap, never a blend
  mudra: { tiers: ALL, apply: (p, t, a) => {
    const side = a.args.hand ?? 'R', to = MUDRA_AT[a.args.name];
    if (!to) throw new Error(`mudra: unknown mudra '${a.args.name}'`);
    const k = u(t, a), from = p[side].at;
    const at = side === 'L' ? [-to[0], to[1]] : to;
    let q = setHand(p, side, L2(from, at, k), k > 0.6 ? a.args.name : p[side].kind);
    if (a.args.name === 'namaskar' && k > 0.6) q = setHand(q, side === 'R' ? 'L' : 'R', q[side].at, 'none');
    return q; } },
  'raise-prop': { tiers: ALL, apply: (p, t, a) => { const k = back(win(t, a.t0, a.t0 + a.dur));
    return { ...p, L: { ...p.L, at: L2(p.L.at, [-115, -215], k) }, prop: { ...p.prop, angle: lerp(p.prop.angle, -92, k) } }; } },
  'set-down-prop': { tiers: ALL, apply: (p, t, a) => { const k = u(t, a);
    return { ...p, L: { ...p.L, at: L2(p.L.at, [-120, -60], k) }, prop: { ...p.prop, angle: lerp(p.prop.angle, -88, k) } }; } },
  'lower-in': { tiers: ALL, pre: true, apply: (p, t, a) => {        // lowered on the strings from above, then a small settle
    const land = ease(win(t, a.t0, a.t0 + a.dur)), s = t - (a.t0 + a.dur);
    return { ...p, y: p.y - 680 * (1 - land) + (s > 0 ? 7 * Math.exp(-s * 5) * Math.sin(s * 14) : 0) }; } },
  'glide-slow': { tiers: ALL, apply: (p, t, a) => {                   // at most 120 px/s
    const d = clamp((a.args.to ?? p.x) - p.x, -120 * a.dur, 120 * a.dur);
    return { ...p, x: p.x + d * u(t, a) }; } },
  'draw-bow': { tiers: ALL, apply: (p, t, a) => { const k = u(t, a);
    return { ...p, prop: { kind: 'bow', angle: -90 }, L: { at: L2(p.L.at, [-150, -150], k), kind: 'fist' }, R: { at: L2(p.R.at, [40, -150], k), kind: 'fist' } }; } },
  'release-arrow': { tiers: ALL, apply: (p, t, a) =>
    pushEffect({ ...p, R: { at: L2(p.R.at, [10, -165], u(t, a)), kind: 'open' } }, { kind: 'arrow-of-light', t0: a.t0, args: a.args }) },
  effect: { tiers: ALL, apply: (p, t, a) => pushEffect(p, { kind: a.args.kind, t0: a.t0, args: a.args }) },
  'halo-lit': { tiers: ALL, apply: (p, t, a) => ({ ...p, halo: u(t, a), haloT0: a.t0 }) },
  'aura-fire': { tiers: ALL, apply: (p, t, a) => ({ ...p, fire: a.args.off ? p.fire * (1 - u(t, a)) : u(t, a) }) },
  'calm-glow': { tiers: ALL, apply: (p, t, a) => { const k = u(t, a); return { ...p, calmGlow: k, fire: p.fire * (1 - k) }; } },

  // ---- Tholu: pressed against the screen (depth 1 = far from the lamp) ----
  'press-in': { tiers: ALL, pre: true, apply: (p, t, a) => ({ ...p, depth: 1 - u(t, a) }) },
  'pull-away': { tiers: ALL, apply: (p, t, a) => ({ ...p, depth: u(t, a) }) },
  flip: { tiers: MAJOR, apply: (p, t, a) => t >= a.t0 + a.dur ? { ...p, flipT: 0, facing: p.facing === 'left' ? 'right' : 'left' } : { ...p, flipT: u(t, a) } },

  // ---- major figures and side cast ----
  glide: { tiers: MAJOR, apply: (p, t, a) => ({ ...p, x: lerp(p.x, a.args.to ?? p.x, u(t, a)) }) },
  advance: { tiers: MAJOR, apply: (p, t, a) => ({ ...p, x: lerp(p.x, a.args.to ?? p.x, u(t, a)), y: p.y - 3 * Math.abs(Math.sin(Math.PI * (t - a.t0) * 2)) * (t < a.t0 + a.dur ? 1 : 0) }) },
  brandish: { tiers: MAJOR, apply: (p, t, a) => ({ ...p, L: { ...p.L, at: L2(p.L.at, [-190, -235], back(win(t, a.t0, a.t0 + a.dur))) } }) },
  laugh: { tiers: MAJOR, apply: (p, t, a) => { const on = t < a.t0 + a.dur;
    return { ...p, shake: on ? 1 : p.shake, y: p.y - (on ? 4 * Math.abs(Math.sin(t * 17)) : 0) }; } },

  // ---- side cast only: the lively Kathputli vocabulary ----
  'hop-in': { tiers: SIDE, pre: true, apply: (p, t, a) => {
    const n = a.args.hops ?? 5, k = clamp((t - a.t0) / a.dur * n, 0, n), i = Math.min(Math.floor(k), n - 1), f = k >= n ? 1 : k - i;
    const from = a.args.from ?? p.x - 500;
    return { ...p, x: lerp(from, p.x, (i + ease(f)) / n), lift: (p.lift ?? 0) + (k > 0 && k < n ? 90 * Math.sin(Math.PI * f) : 0) }; } },
  hop: { tiers: SIDE, apply: (p, t, a) => ({ ...p, lift: (p.lift ?? 0) + (a.args.h ?? 70) * bump(t, a.t0, a.t0 + a.dur) }) },
  twirl: { tiers: SIDE, apply: (p, t, a) => ({ ...p, face: (p.face ?? 0) + 2 * Math.PI * (a.args.turns ?? 2) * u(t, a) }) },
  'turn-back': { tiers: SIDE, apply: (p, t, a) => ({ ...p, face: (p.face ?? 0) + Math.PI * u(t, a) }) },
  sit: { tiers: SIDE, apply: (p, t, a) => ({ ...p, sit: u(t, a) }) },
  'dance-phrase': { tiers: SIDE, apply: (p, t, a) => { const on = t < a.t0 + a.dur, b = (t - a.t0) / (a.args.beat ?? 0.536);
    return on ? { ...p, arms: { L: [-170, -260 * Math.max(0, Math.sin(Math.PI * (b % 2) / 2)) ** 2], R: [170, -260 * Math.max(0, Math.sin(Math.PI * ((b + 1) % 2) / 2)) ** 2] }, lift: (p.lift ?? 0) + (Math.floor(b) % 2 ? 40 * Math.sin(Math.PI * (b % 1)) : 0) } : p; } },
  drum: { tiers: SIDE, apply: (p, t, a) => ({ ...p, beatMode: 'beat' }) },
  roll: { tiers: SIDE, apply: (p, t, a) => ({ ...p, beatMode: t < a.t0 + a.dur ? 'roll' : 'beat' }) },
  'big-hit': { tiers: SIDE, apply: (p, t, a) => ({ ...p, bigHit: bump(t, a.t0, a.t0 + Math.max(a.dur, 0.5)) }) },
  whisk: { tiers: SIDE, apply: (p, t, a) => ({ ...p, whisk: !a.args.off }) },
  speak: { tiers: SIDE, apply: (p, t, a) => ({ ...p, speaking: t < a.t0 + a.dur }) },
  gasp: { tiers: SIDE, apply: (p, t, a) => ({ ...p, react: 'gasp', reactAmt: bump(t, a.t0, a.t0 + a.dur) }) },
  cower: { tiers: SIDE, apply: (p, t, a) => ({ ...p, react: 'cower', reactAmt: ease(win(t, a.t0, a.t0 + 0.25)) * (1 - ease(win(t, a.t0 + a.dur, a.t0 + a.dur + 0.5))) }) },
  cheer: { tiers: SIDE, apply: (p, t, a) => ({ ...p, react: 'cheer', reactAmt: bump(t, a.t0, a.t0 + a.dur) }) },
  'namaskar-bow': { tiers: SIDE, apply: (p, t, a) => ({ ...p, react: 'namaskar', reactAmt: u(t, a) }) },
};

// Applies actions in t0 order (each only once t >= t0, unless the move is `pre`). Never mutates `base`.
export function composePose(base, actions, t, tier = 3) {
  let pose = structuredClone(base);
  for (const a of [...actions].sort((x, y) => x.t0 - y.t0)) {
    const m = MOVES[a.move];
    if (!m) throw new Error(`unknown move '${a.move}'`);
    if (t >= a.t0 || m.pre) pose = m.apply(pose, t, { ...a, args: { ...(a.args ?? {}), tier } });
  }
  return pose;
}
