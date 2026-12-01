// Prabhavali (halo) for tier-1 figures: gold leaf laid dark, then lit square by square from haloT0
// (lemo-opuscar Gilded Illumination "gold laid, then lit"); flame tongues for wrath; soft glow for calm.
export function halo(cx, cy, t, p) {
  let o = `<g data-part="halo">`;
  if (!(p.halo > 0)) return o + `<circle cx="${cx}" cy="${cy}" r="112" fill="none" stroke="#5a3d10" stroke-width="16" opacity=".55"/></g>`;
  if (p.calmGlow > 0) o += `<circle cx="${cx}" cy="${cy}" r="150" fill="#fff1c4" opacity="${0.35 * p.calmGlow}" filter="url(#glow)"/>`;
  if (p.fire > 0) for (let i = 0; i < 18; i++) {
    const a = i / 18 * 2 * Math.PI, f = 0.75 + 0.25 * Math.sin(t * 11 + i * 2.3), r0 = 120, r1 = r0 + (26 + 18 * f) * p.fire;
    const P = (ang, r) => `${cx + Math.cos(ang) * r},${cy + Math.sin(ang) * r}`;
    o += `<path d="M${P(a - 0.1, r0)} Q${P(a + 0.05, r1 - 8)} ${P(a, r1)} Q${P(a - 0.05, r1 - 10)} ${P(a + 0.1, r0)}Z" fill="${i % 2 ? '#e8541c' : '#f6a21c'}" opacity=".9"/>`;
  }
  o += `<circle cx="${cx}" cy="${cy}" r="112" fill="none" stroke="#5a3d10" stroke-width="18"/>`;
  const t0 = p.haloT0 ?? 0;
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * 2 * Math.PI, ti = t0 + i * 0.035, lit = t >= ti, fl = lit ? Math.exp(-(t - ti) * 5) : 0;
    const c = lit ? (fl > 0.3 ? '#fff6c8' : '#e8b33a') : '#7a5518', x = cx + Math.cos(a) * 112, y = cy + Math.sin(a) * 112;
    o += `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" fill="${c}" stroke="#4a2e08" stroke-width="1" transform="rotate(${a * 57.3 + (i % 3 - 1) * 6} ${x} ${y})"/>`;
  }
  return o + `</g>`;
}
