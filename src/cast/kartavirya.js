// Kartavirya Arjuna of Mahishmati — TIER 2 (major). Crowned king with a fan of many arms; weighty moves only.
import { GOLD, head, torso, skirt, limb, hand, string, swordSvg } from '../kit/draw.js';
import { ik, lerp } from '../kit/ease.js';

const SKIN = '#c98a5a', CLOTH = '#1f4d7a', HEAD_Y = -160, STAND = 590;
export default {
  id: 'kartavirya', tier: 2, name: 'कार्तवीर्य अर्जुन',
  base: (mark = 1150) => ({ x: mark, y: STAND, sway: 0, tilt: 0, expr: 'raudra', lid: 0,
    R: { at: [95, -20], kind: 'open' }, L: { at: [-110, -20], kind: 'open' }, prop: { kind: 'sword', angle: 0 },
    halo: 0, fire: 0, calmGlow: 0, shake: 0.3, visible: true, effects: [] }),
  draw(p, t) {
    const sway = p.sway + 0.8 * Math.sin(t * 1.05 + 2), rot = sway * Math.PI / 180;
    const W = ([lx, ly]) => [p.x + lx * Math.cos(rot) - ly * Math.sin(rot), p.y + lx * Math.sin(rot) + ly * Math.cos(rot)];
    const shL = W([-54, -96]), shR = W([54, -96]), aL = ik(shL, W(p.L.at), -1), aR = ik(shR, W(p.R.at), 1);
    let o = [W([0, HEAD_Y - 120]), aL.h, aR.h].map(q => string(q[0], q[1], q[0], -200)).join('');
    // the thousand arms: a fan of painted arms behind the body, rippling slowly (more when shaken)
    for (let i = 0; i < 10; i++) {
      const side = i < 5 ? -1 : 1, k = i % 5, ang = side * (25 + k * 22) + Math.sin(t * 2 + i) * (3 + 6 * p.shake);
      const sh = W([side * 40, -90]), r = (ang - 90) * Math.PI / 180, h = [sh[0] + Math.cos(r) * 130, sh[1] + Math.sin(r) * 130];
      o += `<g data-part="extra-arm"><path d="M${sh[0]},${sh[1]} L${h[0]},${h[1]}" stroke="${CLOTH}" stroke-width="20" stroke-linecap="round" opacity=".85"/><circle cx="${h[0]}" cy="${h[1]}" r="11" fill="${SKIN}"/></g>`;
    }
    o += `<g transform="translate(${p.x},${p.y}) rotate(${sway})">` + skirt('sk-kartavirya', 50, 140, 216, CLOTH, GOLD, 0, 0) + torso(0, -100, CLOTH, GOLD) + `</g>`;
    o += limb(shR, aR.e, aR.h, CLOTH) + hand(aR.h[0], aR.h[1], p.R.kind, SKIN, 1);
    o += `<g transform="translate(${p.x},${p.y}) rotate(${sway}) rotate(${p.tilt} 0 ${HEAD_Y + 50})">` + head(0, HEAD_Y, SKIN, { fierce: p.expr === 'raudra', beard: false, crown: true }) + `</g>`;
    const fa = Math.atan2(aL.h[1] - aL.e[1], aL.h[0] - aL.e[0]) * 57.3;
    o += swordSvg(aL.h[0], aL.h[1], lerp(((fa + 270) % 360) - 270, -100, 0.6)) + limb(shL, aL.e, aL.h, CLOTH) + hand(aL.h[0], aL.h[1], p.L.kind, SKIN, -1);
    return o;
  },
};
