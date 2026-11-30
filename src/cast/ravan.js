// Ravan — TIER 2 (major). Weighty gestures and glides, ten heads that shake and laugh; no hops or spins.
import { GOLD, head, torso, skirt, limb, hand, string, swordSvg } from '../kit/draw.js';
import { ik, lerp } from '../kit/ease.js';

const SKIN = '#3f6c63', CLOTH = '#261024', HEAD_Y = -160, STAND = 590;
const KS = [-4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5].sort((a, b) => Math.abs(b) - Math.abs(a)); // outer heads first
export default {
  id: 'ravan', tier: 2, name: 'रावण',
  base: (mark = 1250) => ({ x: mark, y: STAND, sway: 0, tilt: 0, expr: 'raudra', lid: 0,
    R: { at: [95, -20], kind: 'open' }, L: { at: [-110, -20], kind: 'open' }, prop: { kind: 'sword', angle: 0 },
    halo: 0, fire: 0, calmGlow: 0, shake: 0.3, visible: true, effects: [] }),
  draw(p, t) {
    const sway = p.sway + 0.8 * Math.sin(t * 1.1), rot = sway * Math.PI / 180;
    const W = ([lx, ly]) => [p.x + lx * Math.cos(rot) - ly * Math.sin(rot), p.y + lx * Math.sin(rot) + ly * Math.cos(rot)];
    const shL = W([-54, -96]), shR = W([54, -96]), aL = ik(shL, W(p.L.at), -1), aR = ik(shR, W(p.R.at), 1);
    let o = [W([0, HEAD_Y - 110]), aL.h, aR.h].map(q => string(q[0], q[1], q[0], -200)).join('');
    o += `<g transform="translate(${p.x},${p.y}) rotate(${sway})">` + skirt('skR', 50, 140, 216, '#4a1236', '#d4a017', 0, 0) + torso(0, -100, CLOTH, GOLD) + `</g>`;
    o += limb(shR, aR.e, aR.h, CLOTH) + hand(aR.h[0], aR.h[1], p.R.kind, SKIN, 1);
    o += `<g transform="translate(${p.x},${p.y}) rotate(${sway}) rotate(${p.tilt} 0 ${HEAD_Y + 50})">`;
    for (const k of KS) {
      const x = k * 52, y = HEAD_Y + Math.abs(k) * 7, s = (1 - Math.abs(k) * 0.06) * 0.78, ang = Math.sin(t * 9 + k * 1.7) * p.shake * 9;
      o += `<g transform="rotate(${ang} ${x} ${y + 40})">` + head(x, y, SKIN, { fierce: true, beard: false, crown: true, s }) + `</g>`;
    }
    o += `</g>`;
    const fa = Math.atan2(aL.h[1] - aL.e[1], aL.h[0] - aL.e[0]) * 57.3;
    o += swordSvg(aL.h[0], aL.h[1], lerp(((fa + 270) % 360) - 270, -100, 0.6)) + limb(shL, aL.e, aL.h, CLOTH) + hand(aL.h[0], aL.h[1], p.L.kind, SKIN, -1);
    return o;
  },
};
