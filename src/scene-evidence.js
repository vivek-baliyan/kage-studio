// Evidence scene: a paper desk collage (ported from spike/fact-collage.html, approved test frame).
// Timeline from the scene start: palm leaf slides in (0–0.6 s), highlighter swells over the highlighted words
// (1.0–1.8), citation tag drops (1.2), translation card (2.0), belief card (3.0) struck through (3.6),
// "what the text says" card (4.4), vermilion circle draws on (5.0–5.8).
import { GOLD, RED, INK, W, H } from './kit/draw.js';
import { ease, win, back, lerp } from './kit/ease.js';

const FONT_DEV = `'Kohinoor Devanagari','Devanagari Sangam MN',sans-serif`, FONT_SERIF = `Baskerville,'Times New Roman',serif`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Greedy word wrap by an average glyph width (Devanagari ≈ 0.55 em).
function wrap(text, px, width) {
  const max = Math.max(8, Math.floor(width / (px * 0.55))), out = []; let cur = '';
  for (const w of String(text).split(/\s+/)) { if ((cur + ' ' + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) out.push(cur); return out;
}
// The verse splits at the danda into two lines, as written on the leaf.
const verseLines = v => v.split(/(?<=।)\s*/).filter(Boolean);

function verseText(lines, hl, k, y0) {
  // Highlighter: the highlighted run is drawn first with a thick saffron stroke (exactly where the glyphs are),
  // then the whole line on top. The stroke swells from 0 to 38 px as the sweep progresses.
  let o = '';
  lines.forEach((ln, i) => {
    const y = y0 + i * 84, at = ln.indexOf(hl);
    const tsp = (s, style) => s ? `<tspan ${style}>${esc(s)}</tspan>` : '';
    if (at >= 0 && k > 0) o += `<text x="640" y="${y}" text-anchor="middle" font-family="${FONT_DEV}" font-size="50" font-weight="500">` +
      tsp(ln.slice(0, at), 'fill="none"') + tsp(hl, `fill="#ffb21f" stroke="#ffb21f" stroke-width="${38 * k}" stroke-linejoin="round" opacity=".55"`) + tsp(ln.slice(at + hl.length), 'fill="none"') + `</text>`;
    o += `<text x="640" y="${y}" text-anchor="middle" font-family="${FONT_DEV}" font-size="50" font-weight="500" fill="#3a2410">${esc(ln)}</text>`;
  });
  return o;
}
function card(x, y, w, rot, title, titleCol, body, bg, extra = '') {
  const lines = wrap(body, 38, w - 80), h = 110 + lines.length * 50;
  return `<g transform="translate(${x},${y}) rotate(${rot})" filter="url(#ev-shadow)"><rect width="${w}" height="${h}" fill="${bg}"/>` +
    `<text x="40" y="62" font-family="${FONT_DEV}" font-size="30" font-weight="700" fill="${titleCol}" letter-spacing="2">${esc(title)}</text>` +
    lines.map((l, i) => `<text x="40" y="${118 + i * 50}" font-family="${FONT_DEV}" font-size="38" fill="#3b332a">${esc(l)}</text>`).join('') + extra + `</g>`;
}

export function renderEvidence(scene, ctx, t) {
  const e = scene.evidence ?? {};
  if (!e.verse || !e.citation) throw new Error(`scene ${scene.id}: evidence needs verse and citation`);
  if (e.highlight && !e.verse.includes(e.highlight)) throw new Error(`scene ${scene.id}: highlight '${e.highlight}' is not in the verse`);
  const s = t - (ctx.start ?? 0), lines = verseLines(e.verse);
  const slide = ease(win(s, 0, 0.6)), hl = ease(win(s, 1.0, 1.8));
  let o = `<defs><filter id="ev-grain"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .55 0 0 0 0 .45 0 0 0 0 .3 0 0 0 .5 0"/></filter>` +
    `<filter id="ev-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="4" dy="7" stdDeviation="6" flood-color="#28140a" flood-opacity=".35"/></filter></defs>`;
  o += `<rect width="${W}" height="${H}" fill="#efe5cf"/><rect width="${W}" height="${H}" filter="url(#ev-grain)" opacity=".55"/>`;
  // palm-leaf manuscript with the verse
  const leafH = 90 + lines.length * 84;
  o += `<g transform="translate(${lerp(-1300, 0, slide)},0) translate(110,170) rotate(-2.5)" filter="url(#ev-shadow)">` +
    `<rect width="1060" height="${leafH}" rx="120" ry="30" fill="#d6b16f"/><rect width="1060" height="${leafH}" rx="120" ry="30" fill="url(#ev-leaf)" opacity=".5"/>` +
    `<circle cx="38" cy="${leafH / 2}" r="13" fill="#efe5cf"/><circle cx="1022" cy="${leafH / 2}" r="13" fill="#efe5cf"/>` +
    `<g transform="translate(-110,-170)">${verseText(lines, e.highlight ?? '', hl, 170 + 86)}</g></g>`;
  o += `<defs><pattern id="ev-leaf" width="10" height="9" patternUnits="userSpaceOnUse"><rect width="10" height="2" fill="#7a4a18" opacity=".25"/></pattern></defs>`;
  // citation tag drops in
  if (s >= 1.2) { const d = back(win(s, 1.2, 1.6));
    o += `<g transform="translate(150,${lerp(-120, 170 + leafH + 30, d)}) rotate(-1)" filter="url(#ev-shadow)"><rect width="${Math.max(380, e.citation.length * 17)}" height="58" fill="#26305e"/>` +
      `<text x="22" y="40" font-family="${FONT_DEV}" font-size="28" font-weight="600" fill="#f3e6c9">${esc(e.citation)}</text></g>`; }
  // translation card
  if (s >= 2.0 && e.translation) { const a = ease(win(s, 2.0, 2.4)), tl = wrap(e.translation, 31, 820);
    o += `<g opacity="${a}" transform="translate(160,${170 + leafH + 120 + 20 * (1 - a)}) rotate(1)" filter="url(#ev-shadow)"><rect width="900" height="${50 + tl.length * 46}" fill="#faf5ea"/>` +
      tl.map((l, i) => `<text x="38" y="${62 + i * 46}" font-family="${FONT_DEV}" font-size="31" fill="${INK}">${esc(l)}</text>`).join('') + `</g>`; }
  // popular belief, struck through
  if (s >= 3.0 && e.belief) { const a = ease(win(s, 3.0, 3.4));
    const strike = s >= 3.6 ? `<line data-part="strike" x1="34" y1="${120 + 0}" x2="${34 + 500 * ease(win(s, 3.6, 4.0))}" y2="${132}" stroke="${RED}" stroke-width="6" stroke-linecap="round"/>` : '';
    o += `<g opacity="${a}">${card(1250, 150, 560, 2, 'लोकप्रिय मान्यता', '#5d554b', e.belief, '#e4ddd0', strike)}</g>`; }
  // what the text says, with the vermilion circle
  if (s >= 4.4 && e.text) { const a = ease(win(s, 4.4, 4.8)), draw = ease(win(s, 5.0, 5.8));
    const circle = draw > 0 ? `<ellipse cx="290" cy="150" rx="300" ry="78" fill="none" stroke="#c7361f" stroke-width="7" stroke-dasharray="1500" stroke-dashoffset="${1500 * (1 - draw)}" transform="rotate(-2 290 150)"/>` : '';
    o += `<g opacity="${a}">${card(1220, 520, 560, -1.5, 'ग्रंथ क्या कहता है', '#c7361f', e.text, '#fbf7ee', circle)}</g>`;
    o += `<g opacity="${a}" transform="translate(1650,60) rotate(8)"><rect width="210" height="64" fill="none" stroke="#c7361f" stroke-width="5"/><text x="105" y="44" text-anchor="middle" font-family="${FONT_DEV}" font-size="32" font-weight="700" fill="#c7361f">ग्रंथ में</text></g>`; }
  return o;
}
