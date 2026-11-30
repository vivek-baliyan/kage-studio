// Light effects that carry emphasis for tier-1 figures, and the in-medium transition.
import { GOLD, FLOOR } from './kit/draw.js';
import { lerp, win, ease } from './kit/ease.js';

// Marigold petals falling over [t0, t1] around x = cx; they come to rest on the floor.
export function petals(t, t0, t1, cx, n = 50) {
  let o = '';
  for (let i = 0; i < n; i++) {
    const ts = t0 + (t1 - t0) * 0.7 * i / n; if (t < ts) continue;
    const age = t - ts, x = cx + ((i * 137) % 440) - 220 + 18 * Math.sin(age * 3 + i), y = Math.min(150 + age * 170, FLOOR - 6 - (i % 4));
    o += `<ellipse cx="${x}" cy="${y}" rx="7" ry="4.5" fill="${['#f39c12', '#f7c21a', '#e85d1c', '#c8161d'][i % 4]}" transform="rotate(${y < FLOOR - 12 ? (age * 120 + i * 40) % 360 : 0} ${x} ${y})"/>`;
  }
  return o;
}

// A bandhani cloth swishes across the screen around each cut time; the cut happens behind it.
export function clothWipe(t, cuts) {
  for (const T of cuts) {
    const u = win(t, T - 0.2, T + 0.2);
    if (u > 0 && u < 1) return `<g transform="translate(${lerp(-2400, 2000, u)},0) skewX(-8)"><rect x="0" y="-60" width="2300" height="1200" fill="url(#bandhani)" filter="url(#cloth)"/>` +
      `<rect x="2260" y="-60" width="40" height="1200" fill="${GOLD}"/><rect x="0" y="-60" width="40" height="1200" fill="${GOLD}"/></g>`;
  }
  return '';
}

// One-shot effects anchored at t0. from/to are world points.
export function effectSvg(kind, t, t0, from, to = from) {
  const a = t - t0; if (a < 0) return '';
  switch (kind) {
    case 'arrow-of-light': {
      if (a > 1.2) return '';
      const u = ease(win(a, 0, 0.4)), x = lerp(from[0], to[0], u), y = lerp(from[1], to[1], u), tail = Math.max(0, u - 0.25);
      const flash = a > 0.4 ? Math.max(0, 1 - (a - 0.4) / 0.8) : 0;
      return `<line x1="${lerp(from[0], to[0], tail)}" y1="${lerp(from[1], to[1], tail)}" x2="${x}" y2="${y}" stroke="#fff6c8" stroke-width="8" stroke-linecap="round" filter="url(#glow)"/>` +
        `<line x1="${lerp(from[0], to[0], tail)}" y1="${lerp(from[1], to[1], tail)}" x2="${x}" y2="${y}" stroke="${GOLD}" stroke-width="3"/>` +
        (flash ? `<circle cx="${to[0]}" cy="${to[1]}" r="${60 + 120 * (1 - flash)}" fill="#fff6c8" opacity="${0.6 * flash}"/>` : '');
    }
    case 'bow-breaks': {
      if (a > 1.6) return '';
      const d = 160 * ease(win(a, 0, 0.8)), r = 40 * win(a, 0, 0.8), f = Math.max(0, 1 - a / 0.5);
      const half = s => `<path d="M0,0 Q${s * 60},-80 ${s * 10},-170" fill="none" stroke="#8a4a22" stroke-width="10" stroke-linecap="round" transform="translate(${from[0] + s * d},${from[1] - 0.5 * d}) rotate(${s * r * 2})"/>`;
      return half(-1) + half(1) + (f ? `<circle cx="${from[0]}" cy="${from[1] - 80}" r="${50 + 150 * (1 - f)}" fill="#fff6c8" opacity="${0.7 * f}"/>` : '');
    }
    case 'halo-flash': {
      if (a > 0.9) return '';
      const u = win(a, 0, 0.9);
      return `<circle cx="${from[0]}" cy="${from[1]}" r="${112 + 200 * u}" fill="none" stroke="#fff6c8" stroke-width="${14 * (1 - u)}" opacity="${1 - u}"/>`;
    }
    case 'petals': return petals(t, t0, t0 + 3, from[0]);
    default: throw new Error(`unknown effect '${kind}'`);
  }
}
