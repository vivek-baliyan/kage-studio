// Chamar attendant — TIER 3, stands beside a tier-1 figure waving the fly-whisk on the beat; flinches at wrath;
// joins hands and bows on a `namaskar-bow`.
import { GOLD, head, arm, hand, zig } from '../kit/draw.js';
import { ease } from '../kit/ease.js';

const BEAT = 60 / 112, SKIN = '#d99a5e';
export default {
  id: 'attendant', tier: 3, name: 'चँवरधारी',
  base: (mark = 575) => ({ x: mark, y: 806, sway: 0, tilt: 0, expr: 'calm', lid: 0, R: { at: [0, 0], kind: 'open' }, L: { at: [0, 0], kind: 'open' },
    prop: { kind: null, angle: 0 }, halo: 0, fire: 0, calmGlow: 0, shake: 0, visible: true, effects: [], whisk: true }),
  draw(p, t, ctx) {
    if (p.visible === false) return '';
    const b = t / BEAT, fl = ctx.events?.wrath ? 1 : (p.react === 'cower' ? p.reactAmt ?? 0 : 0);
    const namas = p.react === 'namaskar' ? ease(p.reactAmt ?? 0) : 0;
    const x = p.x - 28 * fl, y = p.y - 10 * Math.abs(Math.sin(Math.PI * b)) * (1 - namas) + 8 * fl;
    const sw = p.whisk === false ? 0 : (28 + 20 * fl) * Math.sin(Math.PI * b * (fl ? 2 : 1)) * (1 - namas);
    let o = `<g transform="translate(${x},${y}) scale(.6) rotate(${-6 * fl})">`;
    o += `<path d="M-70,0 Q0,-260 70,0Z" fill="#2f8a4c" filter="url(#cloth)"/>` + zig(-60, 60, -30, 8, 14, GOLD, 3);
    o += `<path d="M-40,-190 L-34,-300 L34,-300 L40,-190Z" fill="#f3ead6" filter="url(#cloth)"/>`;
    o += `<g transform="rotate(${4 * Math.sin(Math.PI * b) + 12 * namas} 0 -300)">` + head(0, -360, SKIN, { beard: false }) +
      `<path d="M-50,-400 Q-40,-452 0,-458 Q40,-452 50,-400 Q0,-420 -50,-400Z" fill="${GOLD}"/></g>`;
    if (namas > 0.6) o += `<g transform="translate(0,-240)">${hand(0, 0, 'namaskar', SKIN, 1)}</g>`;
    else o += `<g transform="translate(40,-270) rotate(${sw})"><path d="M0,0 L60,-150" stroke="#8a5a22" stroke-width="8"/>` +
      `<path d="M60,-150 q-30,-60 10,-110 q40,50 10,110" fill="#f6f1e4" stroke="#d8cdb4" stroke-width="2"/></g>` + arm(30, -280, 40, -270, '#f3ead6', SKIN);
    return o + `</g>`;
  },
};
