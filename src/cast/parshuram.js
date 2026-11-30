// Parshuram — TIER 1 (revered). Always faces the viewer; only head, eyes, mudras, the parashu and light move.
import { SAFF, RED, GOLD, INK, head, torso, skirt, limb, hand, lids, string, axeSvg } from '../kit/draw.js';
import { ik } from '../kit/ease.js';
import { halo } from '../kit/halo.js';

const SKIN = '#e7a46a', HEAD_Y = -160, STAND = 590;
export default {
  id: 'parshuram', tier: 1, name: 'परशुराम',
  base: (mark = 740) => ({ x: mark, y: STAND, sway: 0, tilt: 0, expr: 'calm', lid: 0,
    R: { at: [70, -20], kind: 'open' }, L: { at: [-85, -25], kind: 'open' }, prop: { kind: 'axe', angle: -80 },
    halo: 0, fire: 0, calmGlow: 0, shake: 0, visible: true, effects: [] }),
  draw(p, t) {
    if (p.y < -300) return '';
    const sway = p.sway + 0.6 * Math.sin(t * 1.3), rot = sway * Math.PI / 180;           // faint breathing sway
    const W = ([lx, ly]) => [p.x + lx * Math.cos(rot) - ly * Math.sin(rot), p.y + lx * Math.sin(rot) + ly * Math.cos(rot)];
    const hc = W([0, HEAD_Y]), shL = W([-52, -96]), shR = W([52, -96]);
    const aR = ik(shR, W(p.R.at), 1), aL = ik(shL, W(p.L.at), -1);
    const top = W([0, HEAD_Y - 130]);
    let o = [top, aL.h, aR.h].map(q => string(q[0], q[1], q[0], -200)).join('');
    o += halo(hc[0], hc[1] - 10, t, p);
    o += `<g transform="translate(${p.x},${p.y}) rotate(${sway})">` + skirt('skP', 46, 130, 216, SAFF, RED, 0, 0) +
      `<g transform="translate(0,-100) scale(1,${1 + 0.008 * Math.sin(t * 1.6)}) translate(0,100)">${torso(0, -100, SAFF, GOLD)}</g></g>`;
    if (p.prop.kind === 'axe') o += axeSvg(aL.h[0], aL.h[1], p.prop.angle);
    o += limb(shL, aL.e, aL.h, SAFF) + (p.L.kind === 'none' ? '' : hand(aL.h[0], aL.h[1], p.L.kind, SKIN, -1));
    // head: expressions are swapped faces (fierce brows for raudra) plus lids; never a back view, never a mouth flap
    o += `<g transform="translate(${p.x},${p.y}) rotate(${sway}) rotate(${p.tilt} 0 ${HEAD_Y + 50})">` +
      head(0, HEAD_Y, SKIN, { beard: true, fierce: p.expr === 'raudra' }) + lids(0, HEAD_Y, p.lid, SKIN, 'parshuram') +
      `<path d="M-38,${HEAD_Y - 42} Q-30,${HEAD_Y - 100} 0,${HEAD_Y - 104} Q30,${HEAD_Y - 100} 38,${HEAD_Y - 42} Q0,${HEAD_Y - 58} -38,${HEAD_Y - 42}Z" fill="${INK}"/>` +
      `<ellipse cx="0" cy="${HEAD_Y - 112}" rx="26" ry="22" fill="${INK}"/>` +
      [-3, -2, -1, 0, 1, 2, 3].map(k => `<circle cx="${k * 9}" cy="${HEAD_Y - 94}" r="4.5" fill="#8a3a1a"/>`).join('') + `</g>`;
    o += limb(shR, aR.e, aR.h, SAFF) + (p.R.kind === 'none' ? '' : hand(aR.h[0], aR.h[1], p.R.kind, SKIN, 1));
    return o;
  },
};
