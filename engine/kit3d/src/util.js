// Small pure helpers shared by every part of the kit.
export const W = 1080, H = 1920;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
/** 0→1 as t goes from a to b, clamped. */
export const prog = (t, a, b) => clamp((t - a) / (b - a));
export const E = {
  inOut: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  out: k => 1 - Math.pow(1 - k, 3),
  in: k => k * k * k,
  back: k => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
};
/** Seeded random in [0,1): the same seed gives the same frames on every render. */
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
/** "0.08 Here's|0.28 how|…" → [{t, w}], trailing . and , dropped. */
export function parseWords(s) {
  return s.trim().split('|').map(x => { const [t, ...w] = x.trim().split(' '); return { t: +t, w: w.join(' ').replace(/[.,]$/, '') }; });
}
/**
 * The grey for brand shade k (percent from ground to ink, as in brand.js shade()): the theme grade in stage.js maps
 * grey luminance l to mix(ground, ink, (l - .045) / .955), so a prop painted tone(k) lands on that shade. Use it for
 * every grey in a prop, never a fixed hex. Returns '#rrggbb'; toneHex(k) returns the number for THREE colours.
 * (Lit, tone-mapped surfaces land near the shade, not on it: the lights add and take away.)
 */
export const toneHex = k => { const v = Math.round(255 * (.045 + .955 * clamp(k / 100))); return (v << 16) | (v << 8) | v; };
export const tone = k => '#' + toneHex(k).toString(16).padStart(6, '0');
