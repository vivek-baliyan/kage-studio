// The channel brand (channels/thecodeshinobi/brand.json, master plan Part 1): themes, mixed shades, fonts, safe box.
// Runs in Node and in the capture page (served from the repo root), so the JSON is imported, not read from disk.
//   theme(name)     { name, ground, ink, leak, light } for a theme name (null or undefined: the default theme)
//   shade(th, k)    the colour k percent of the way from ground to ink (negative k: past ground, away from ink)
//   cssVars(name)   the theme as CSS variables: --K ground, --L ink, --A leak, --mix-<k>, --fh head font, --fd data font,
//                   --sh shadow colour (black on a dark ground, ink on a light one)
//   contrast(a, b)  WCAG contrast ratio of two hex colours
import BRAND from '../../channels/thecodeshinobi/brand.json' with { type: 'json' };

export { BRAND };
export const THEME_NAMES = Object.keys(BRAND.themes);

export function theme(name) {
  const key = name ?? BRAND.defaultTheme, t = BRAND.themes[key];
  if (!t) throw new Error(`theme '${name}' is not one of: ${THEME_NAMES.join(', ')}`);
  return { name: key, ...t };
}

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');

// a + (b - a) * k per channel, in sRGB (the same as CSS color-mix in srgb), clamped
export const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * k)); };
export const shade = (th, k) => mix(th.ground, th.ink, k / 100);
export const mixVar = k => `--mix-${k < 0 ? 'n' + -k : k}`;

export const fontStack = role => role === 'data' ? `'${BRAND.fonts.data}',monospace` : `${BRAND.fonts.head},${BRAND.fonts.fallback},sans-serif`;

const varsCache = new Map();
export function cssVars(name) {
  const th = theme(name);
  if (!varsCache.has(th.name)) varsCache.set(th.name, [`--K:${th.ground}`, `--L:${th.ink}`, `--A:${th.leak}`,
    ...BRAND.mixes.map(k => `${mixVar(k)}:${shade(th, k)}`), `--fh:${fontStack('head')}`, `--fd:${fontStack('data')}`,
    `--sh:${th.light ? th.ink : '#000000'}`].join(';'));
  return varsCache.get(th.name);
}

const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function contrast(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
