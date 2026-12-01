// Sutradhar — TIER 3 narrator puppet beside the booth. String physics, lip flaps (8 fps) while narration plays,
// hand flicks while speaking, both arms up for a question/cheer, hops from `hop` moves.
import { RED, GOLD, head, torso, skirt, limb, hand, string } from '../kit/draw.js';
import { L2, tremor } from '../kit/ease.js';
import { createStringPuppet } from '../physics.js';

const SKIN = '#d99a5e', CLOTH = '#f3ead6', STAND = 790, BAR = 320;
const puppet = createStringPuppet({ stand: STAND, barY: BAR });

// Puppeteer's hands for a given pose: everything lively is expressed through the bar and the hand strings.
export function control(p, t, speaking) {
  const tr = tremor(t, 7);
  let aL = [-110, 320], aR = [110, 320];
  if (speaking) aR = L2(aR, [230, 60], 0.5 + 0.3 * Math.sin(t * 6));
  if (p.react === 'cheer' || p.react === 'gasp') { const k = p.reactAmt ?? 0; aL = L2(aL, [-220, 40], k); aR = L2(aR, [230, 40], k); }
  if (p.arms) { aL = [p.arms.L[0], 320 + p.arms.L[1]]; aR = [p.arms.R[0], 320 + p.arms.R[1]]; }
  return { x: p.x + tr[0], y: BAR - (p.lift ?? 0) + tr[1], aL, aR };
}

export default {
  id: 'sutradhar', tier: 3, layer: 'outside', name: 'सूत्रधार',
  base: (mark = 150) => ({ x: mark, y: STAND, sway: 0, tilt: 0, expr: 'calm', lid: 0, R: { at: [0, 0], kind: 'open' }, L: { at: [0, 0], kind: 'open' },
    prop: { kind: null, angle: 0 }, halo: 0, fire: 0, calmGlow: 0, shake: 0, visible: true, effects: [], lift: 0 }),
  draw(p, t, ctx) {
    const poseAt = ctx.poseAt ?? (() => p);
    const speakingAt = ctx.speakingAt ?? (() => ctx.speaking);
    const s = puppet.at(t, tt => control(poseAt(tt), tt, speakingAt(tt)));
    const speaking = ctx.speaking || p.speaking, open = speaking && Math.floor(t * 8) % 2 === 0;
    const c = control(p, t, speaking), R = s.R, sq = s.squash;
    let o = s.arms.map(a => string(a.h.x, a.h.y, c.x + (a.s < 0 ? c.aL : c.aR)[0], -200)).join('') + string(R.x, R.y - 300, c.x, -200);
    o += `<g transform="translate(${R.x},${R.y}) rotate(${s.rot * 57.3}) scale(.92)">` + skirt('skS', 46, 120, 190 * (1 - sq), CLOTH, RED, 0, 0) +
      torso(0, -100 + sq * 40, CLOTH, RED) + `<g transform="rotate(${6 * Math.sin(t * 3.1)} 0 -110)">` + head(0, -160 + sq * 40, SKIN, { beard: false }) +
      (open ? `<ellipse data-part="mouth-open" cx="0" cy="${-118 + sq * 40}" rx="11" ry="8" fill="#3a0a0a"/>` : '') +
      `<path d="M-52,-200 Q-44,-262 0,-268 Q44,-262 52,-200 Q0,-222 -52,-200Z" fill="#c8161d"/><path d="M-44,-214 Q0,-236 44,-214" stroke="${GOLD}" stroke-width="5" fill="none"/></g></g>`;
    for (const a of s.arms) o += limb(a.sh, [a.e.x, a.e.y], [a.h.x, a.h.y], CLOTH) + hand(a.h.x, a.h.y, 'open', SKIN, a.s);
    return o;
  },
};
