// Builder for TIER 1 (revered) figures: always face the viewer; only head, eyes, mudras, a held prop and light move.
// hair: 'jata' (matted bun + rudraksha), 'crown' (mukut), 'rishi' (white bun). prop: 'axe' | 'bow' | null.
import { GOLD, INK, head, torso, skirt, limb, hand, lids, string, axeSvg, bowSvg } from '../kit/draw.js';
import { ik } from '../kit/ease.js';
import { halo } from '../kit/halo.js';

const HEAD_Y = -160, STAND = 590;
function hairSvg(kind, col) {
  const Y = HEAD_Y;
  if (kind === 'crown') return `<path d="M-42,${Y - 40} L-46,${Y - 104} L-22,${Y - 82} L0,${Y - 128} L22,${Y - 82} L46,${Y - 104} L42,${Y - 40} Z" fill="${GOLD}" stroke="#7a4a0a" stroke-width="3"/>` +
    `<circle cx="0" cy="${Y - 78}" r="9" fill="#c4161c" stroke="${GOLD}" stroke-width="3"/><path d="M-42,${Y - 44} Q0,${Y - 56} 42,${Y - 44}" stroke="#fff6c8" stroke-width="4" fill="none"/>`;
  const bun = `<path d="M-38,${Y - 42} Q-30,${Y - 100} 0,${Y - 104} Q30,${Y - 100} 38,${Y - 42} Q0,${Y - 58} -38,${Y - 42}Z" fill="${col}"/><ellipse cx="0" cy="${Y - 112}" rx="26" ry="22" fill="${col}"/>`;
  if (kind === 'rishi') return bun + `<path d="M-20,${Y - 112} Q0,${Y - 126} 20,${Y - 112}" stroke="#c4a35a" stroke-width="4" fill="none"/>`;
  return bun + [-3, -2, -1, 0, 1, 2, 3].map(k => `<circle cx="${k * 9}" cy="${Y - 94}" r="4.5" fill="#8a3a1a"/>`).join('');
}

export function makeTier1({ id, name, skin, cloth, band, trim = GOLD, hair = 'jata', hairCol = INK, beard = true, moustache = true, prop = null, mark = 740 }) {
  return {
    id, tier: 1, name,
    base: (m = mark) => ({ x: m, y: STAND, sway: 0, tilt: 0, expr: 'calm', lid: 0,
      R: { at: [70, -20], kind: 'open' }, L: { at: [-85, -25], kind: 'open' }, prop: { kind: prop, angle: -80 },
      halo: 0, fire: 0, calmGlow: 0, shake: 0, visible: true, effects: [] }),
    draw(p, t) {
      if (p.y < -300) return '';
      const sway = p.sway + 0.6 * Math.sin(t * 1.3 + id.length), rot = sway * Math.PI / 180;     // faint breathing sway
      const W = ([lx, ly]) => [p.x + lx * Math.cos(rot) - ly * Math.sin(rot), p.y + lx * Math.sin(rot) + ly * Math.cos(rot)];
      const hc = W([0, HEAD_Y]), shL = W([-52, -96]), shR = W([52, -96]);
      const aR = ik(shR, W(p.R.at), 1), aL = ik(shL, W(p.L.at), -1);
      const top = W([0, HEAD_Y - 130]);
      let o = [top, aL.h, aR.h].map(q => string(q[0], q[1], q[0], -200)).join('');
      o += halo(hc[0], hc[1] - 10, t, p);
      o += `<g transform="translate(${p.x},${p.y}) rotate(${sway})">` + skirt(`sk-${id}`, 46, 130, 216, cloth, band, 0, 0) +
        `<g transform="translate(0,-100) scale(1,${1 + 0.008 * Math.sin(t * 1.6)}) translate(0,100)">${torso(0, -100, cloth, trim)}</g></g>`;
      if (p.prop.kind === 'axe') o += axeSvg(aL.h[0], aL.h[1], p.prop.angle);
      if (p.prop.kind === 'bow') o += bowSvg(aL.h, aR.h, p.R.kind === 'fist');
      o += limb(shL, aL.e, aL.h, cloth) + (p.L.kind === 'none' ? '' : hand(aL.h[0], aL.h[1], p.L.kind, skin, -1));
      o += `<g transform="translate(${p.x},${p.y}) rotate(${sway}) rotate(${p.tilt} 0 ${HEAD_Y + 50})">` +
        head(0, HEAD_Y, skin, { beard, moustache, hairCol, fierce: p.expr === 'raudra' }) + lids(0, HEAD_Y, p.lid, skin, id) + hairSvg(hair, hairCol) + `</g>`;
      o += limb(shR, aR.e, aR.h, cloth) + (p.R.kind === 'none' ? '' : hand(aR.h[0], aR.h[1], p.R.kind, skin, 1));
      return o;
    },
  };
}
