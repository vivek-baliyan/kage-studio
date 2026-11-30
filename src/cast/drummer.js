// Dholak player — TIER 3, seated, keeps the beat; rolls during a tier-1 figure's wrath; big two-handed hit on accents.
import { GOLD, head, arm } from '../kit/draw.js';
import { bump } from '../kit/ease.js';

const BEAT = 60 / 112, SKIN = '#d99a5e', CLOTH = '#f3ead6';
export default {
  id: 'drummer', tier: 3, layer: 'front', name: 'ढोलकिया',
  base: (mark = 1420) => ({ x: mark, y: 806, sway: 0, tilt: 0, expr: 'calm', lid: 0, R: { at: [0, 0], kind: 'open' }, L: { at: [0, 0], kind: 'open' },
    prop: { kind: null, angle: 0 }, halo: 0, fire: 0, calmGlow: 0, shake: 0, visible: true, effects: [], beatMode: 'beat', bigHit: 0 }),
  draw(p, t, ctx) {
    const ev = ctx.events ?? {};
    const roll = p.beatMode === 'roll' || ev.wrath;
    const big = Math.max(p.bigHit ?? 0, ev.accent != null ? bump(t, ev.accent, ev.accent + 0.56) : 0);
    const b = t / BEAT * (roll ? 4 : 1), hit = k => Math.max(0, Math.cos(Math.PI * ((b + k) % 1))) ** 6;
    const nod = Math.sin(Math.PI * b) * (roll ? 7 : 4) - 10 * big;
    let o = `<g transform="translate(${p.x},${p.y - 30 * big}) scale(.72)">`;
    o += `<path d="M-90,0 Q0,-60 90,0 Z" fill="${CLOTH}" filter="url(#cloth)"/><path d="M-50,-40 L-44,-150 L44,-150 L50,-40Z" fill="${CLOTH}" filter="url(#cloth)"/><path d="M0,-150 V-40" stroke="${GOLD}" stroke-width="6"/>`;
    o += `<g transform="rotate(${nod} 0 -150)">` + head(0, -210, SKIN, { beard: false }) +
      `<path d="M-50,-250 Q-40,-300 0,-306 Q40,-300 50,-250 Q0,-270 -50,-250Z" fill="#c8161d"/><path d="M40,-262 q40,10 30,60" stroke="#c8161d" stroke-width="12" fill="none"/></g>`;
    o += `<rect x="-80" y="-58" width="160" height="56" rx="26" fill="#8a4a22"/><path d="M-60,-58 L-40,-2 M-30,-58 L-10,-2 M0,-58 L20,-2 M30,-58 L50,-2" stroke="#f0d9a8" stroke-width="3"/>` +
      `<ellipse cx="-80" cy="-30" rx="12" ry="28" fill="#e9d3a4"/><ellipse cx="80" cy="-30" rx="10" ry="24" fill="#e9d3a4"/>`;
    for (const [s, k] of [[-1, 0], [1, 0.5]]) o += arm(s * 44, -140, s * (84 + 20 * big), -70 - 30 * (1 - hit(k)) - 120 * big, CLOTH, SKIN);
    return o + `</g>`;
  },
};
