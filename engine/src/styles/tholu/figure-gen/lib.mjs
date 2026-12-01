// Tholu figure generator: hand-placed points -> knife-cut dye regions, brush-weight ink, punched ornament.
// Build script (node: imports allowed). Figure units: waist at 0,0, about 600 tall, facing right; the engine scales it.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../figures/', import.meta.url));
const r1 = (v) => Math.round(v * 10) / 10;
const fmt = (s) => s.map((p) => `${r1(p[0])} ${r1(p[1])}`).join('L');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// position-based wobble: neighbouring regions that share an edge wobble identically, so seams close
const field = (x, y) => [
  1.2 * Math.sin(0.083 * x + 0.061 * y + 1.3) + 0.6 * Math.sin(0.31 * y - 0.27 * x + 0.4) + 0.3 * Math.sin(0.93 * x + 0.71 * y),
  1.2 * Math.sin(0.071 * y - 0.052 * x + 2.1) + 0.6 * Math.sin(0.29 * x + 0.33 * y + 1.7) + 0.3 * Math.sin(0.81 * y - 0.9 * x),
];

// Hermite through hand points with Catmull-Rom tangents; a third element 'c' makes a knife corner
export function sample(pts, closed, step = 4) {
  const n = pts.length, out = [];
  const P = (i) => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  const tan = (i) => (P(i)[2] === 'c' ? [0, 0] : [(P(i + 1)[0] - P(i - 1)[0]) / 2, (P(i + 1)[1] - P(i - 1)[1]) / 2]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = P(i), b = P(i + 1), ta = tan(i), tb = tan(i + 1);
    const k = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t, h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = -2 * t3 + 3 * t2, h4 = t3 - t2;
      out.push([h1 * a[0] + h2 * ta[0] + h3 * b[0] + h4 * tb[0], h1 * a[1] + h2 * ta[1] + h3 * b[1] + h4 * tb[1]]);
    }
  }
  if (!closed) out.push(P(n - 1).slice(0, 2));
  return out;
}
const wob = (s, amp = 1, ph = 0) => s.map(([x, y]) => { const f = field(x + 37 * ph, y + 53 * ph); return [x + amp * f[0], y + amp * f[1]]; });
export const path = (pts, closed = true, amp = 1, step = 4) => 'M' + fmt(wob(sample(pts, closed, step), amp)) + (closed ? 'Z' : '');
const normals = (s, closed) => s.map((p, i) => {
  const n = s.length, a = s[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = s[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
  const nx = -(b[1] - a[1]), ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1;
  return [nx / l, ny / l];
});
const offset = (s, N, o) => s.map((p, i) => [p[0] + N[i][0] * o, p[1] + N[i][1] * o]);
const arclen = (s) => s.reduce((a, p, i) => (a.push(i ? a[i - 1] + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0), a), []);
// evenly spaced points along a curve
export function along(pts, gap, closed = false) {
  const s = sample(pts, closed, 0.8), A = arclen(s), out = [];
  for (let i = 0, next = 0; i < s.length; i++) if (A[i] >= next) { out.push(s[i]); next += gap; }
  return out;
}

// brush ribbon: the painted line swells and thins; open strokes taper at both ends
function ribbonS(s, closed, w, ph) {
  const N = normals(s, closed), A = arclen(s), T = A[A.length - 1] || 1, L = [], R = [];
  s.forEach((p, i) => {
    let k = 0.8 + 0.2 * Math.sin(A[i] * 0.06 + ph * 2.1) + 0.12 * Math.sin(A[i] * 0.19 + ph);
    if (!closed) k *= 0.3 + 0.7 * Math.min(1, A[i] / 10, (T - A[i]) / 10);
    const h = (w * k) / 2;
    L.push([p[0] + N[i][0] * h, p[1] + N[i][1] * h]); R.push([p[0] - N[i][0] * h, p[1] - N[i][1] * h]);
  });
  R.reverse();
  return closed ? `M${fmt(L)}ZM${fmt(R)}Z` : `M${fmt(L)}L${fmt(R)}Z`;
}
const ribbon = (pts, closed, w, ph = 0, amp = 1, step = 2.5) => ribbonS(wob(sample(pts, closed, step), amp), closed, w, ph);

// colour
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (c, d, k) => '#' + rgb(c).map((v, i) => Math.round(v + (rgb(d)[i] - v) * k).toString(16).padStart(2, '0')).join('');
export const dark = (c, k = 0.3) => mix(c, '#1a0702', k);
export const light = (c, k = 0.25) => mix(c, '#fff1c4', k);
export const HIDE = '#d9a45a';

function rng(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
const inside = (poly, x, y) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const holeDot = (x, y, r) => `<circle class="hole" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"/>`;
const drop = (x, y, a, L, W) => {
  const c = Math.cos(a), s = Math.sin(a), P = (u, v) => `${r1(x + u * c - v * s)} ${r1(y + u * s + v * c)}`;
  return `M${P(-L / 2, 0)}Q${P(0, W)} ${P(L / 2, 0)}Q${P(0, -W)} ${P(-L / 2, 0)}Z`;
};
export const T = (pts, dx, dy = 0) => pts.map(([x, y, c]) => (c ? [x + dx, y + dy, c] : [x + dx, y + dy]));
export const circle = (x, y, r, n = 14) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);

export class Part {
  constructor(fig, id, shift) { Object.assign(this, { fig, id, shift, clips: [], dye: [], ink: [], holes: [], top: [], n: 0, rnd: rng(fig + id) }); }
  put(layer, svg, clip) { this[layer].push(clip ? `<g clip-path="url(#${clip})">${svg}</g>` : svg); return this; }

  // a dyed leather region: base dye, clipped same-hue washes and edge pooling, brush outline; returns its clip id
  region(pts, color, { sw = 2.4, wash = true, ink = true, amp = 1, step = 4, clip } = {}) {
    const d = path(pts, true, amp, step), id = `${this.fig}-${this.id}-${this.n++}`;
    this.clips.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
    this.put('dye', `<path class="fill" fill="${color}" d="${d}"/>`, clip);
    if (wash) this.put('dye', this.washes(pts, color, d), id);
    if (ink) this.put('ink', `<path class="ink" d="${ribbon(pts, true, sw, this.n, amp, Math.min(step, 2.5))}"/>`, clip);
    return id;
  }
  washes(pts, color, d) {
    const s = sample(pts, true, 6), xs = s.map((p) => p[0]), ys = s.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), size = Math.min(w, h), cx = xs.reduce((a, b) => a + b) / s.length, cy = ys.reduce((a, b) => a + b) / s.length;
    let o = `<path class="fill" fill="none" stroke="${dark(color, 0.4)}" stroke-width="${r1(clamp(size * 0.22, 3, 13))}" stroke-opacity=".5" d="${d}"/>`;
    const nb = 2 + Math.floor(this.rnd() * 3);
    for (let i = 0; i < nb; i++) {
      const e = s[Math.floor(this.rnd() * s.length)], k = 0.15 + 0.45 * this.rnd(), x = e[0] + (cx - e[0]) * k, y = e[1] + (cy - e[1]) * k;
      const R = Math.max(w, h) * (0.18 + 0.22 * this.rnd()), a = this.rnd() * Math.PI, el = 1.4 + this.rnd();
      const blob = Array.from({ length: 9 }, (_, j) => { const t = (j / 9) * 2 * Math.PI, rr = R * (0.65 + 0.5 * this.rnd()), u = rr * el * Math.cos(t) * 0.7, v = rr * Math.sin(t) * 0.6;
        return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; });
      const c = i % 2 ? light(color, 0.16 + 0.14 * this.rnd()) : dark(color, 0.16 + 0.16 * this.rnd());
      o += `<path class="fill" fill="${c}" opacity="${r1(0.45 + 0.3 * this.rnd())}" d="${path(blob, true, 1.5, 6)}"/>`;
    }
    return o;
  }
  // a band of width w along an open curve, starting at offset o (positive = left of travel); ornament inside
  band(pts, w, color, { clip, o = 0, orn = 'dots', sw = 1.1, gap } = {}) {
    const s = sample(pts, false, 2.5), N = normals(s, false), a = wob(offset(s, N, o)), b = wob(offset(s, N, o + w)), mid = wob(offset(s, N, o + w / 2));
    this.put('dye', `<path class="fill" fill="${color}" d="M${fmt([...a, ...b.slice().reverse()])}Z"/>`, clip);
    this.put('ink', `<path class="ink" d="${ribbonS(a, false, sw, 1)}"/><path class="ink" d="${ribbonS(b, false, sw, 2)}"/>`, clip);
    const r = clamp(w * 0.17, 0.8, 1.5), A = arclen(mid), L = A[A.length - 1], g = gap ?? Math.max(4, w * 0.95);
    const at = (dist) => { let i = A.findIndex((x) => x >= dist); if (i < 0) i = A.length - 1; return [mid[i], N[i]]; };
    let ink = '', hol = '';
    for (let dd = g / 2, k = 0; dd < L; dd += g, k++) {
      const [[x, y], [nx, ny]] = at(dd), tx = -ny, ty = nx;
      if (orn === 'dots') hol += holeDot(x, y, r);
      else if (orn === 'beads') { ink += `<circle class="ink" fill="none" stroke-width="${r1(sw)}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(w * 0.36)}"/>`; hol += holeDot(x, y, r * 0.8); }
      else if (orn === 'zig') { const h = w * 0.36, q = g / 2;
        ink += `<path class="ink" fill="none" stroke-width="${r1(sw)}" d="M${r1(x - tx * q - nx * h)} ${r1(y - ty * q - ny * h)}L${r1(x + nx * h)} ${r1(y + ny * h)}L${r1(x + tx * q - nx * h)} ${r1(y + ty * q - ny * h)}"/>`;
        hol += holeDot(x - nx * h * 0.45, y - ny * h * 0.45, r * 0.75); }
      else if (orn === 'petal') hol += k % 2 ? holeDot(x, y, r * 0.8) : `<path class="hole" d="${drop(x, y, Math.atan2(ny, nx), w * 0.7, w * 0.2)}"/>`;
      else if (orn === 'tick') ink += `<path class="ink" fill="none" stroke-width="${r1(sw * 0.9)}" d="M${r1(x - nx * w * 0.38)} ${r1(y - ny * w * 0.38)}L${r1(x + nx * w * 0.38)} ${r1(y + ny * w * 0.38)}"/>`;
    }
    if (ink) this.put('ink', ink, clip);
    if (hol) this.put('holes', hol, clip);
    return this;
  }
  // stacked bands, outermost first: [{w, c, orn}]
  border(pts, bands, clip, o = 0) { for (const b of bands) { this.band(pts, b.w, b.c, { clip, o, orn: b.orn, gap: b.gap }); o += b.w; } return this; }
  row(pts, gap = 6, r = 1.2, { closed = false, layer = 'holes', clip } = {}) { return this.put(layer, along(pts, gap, closed).map(([x, y]) => holeDot(x, y, r * (0.9 + 0.2 * this.rnd()))).join(''), clip); }
  dot(x, y, r = 1.3, layer = 'holes') { return this.put(layer, holeDot(x, y, r)); }
  rosette(x, y, R = 5, n = 6, layer = 'holes', clip) {
    let o = holeDot(x, y, R * 0.28);
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI + 0.4; o += `<path class="hole" d="${drop(x + R * 0.62 * Math.cos(a), y + R * 0.62 * Math.sin(a), a, R * 0.7, R * 0.22)}"/>`; }
    return this.put(layer, o, clip);
  }
  // painted flower: coloured disc with ink ring and a punched rosette
  flower(x, y, R, color, clip) {
    this.put('dye', `<path class="fill" fill="${color}" d="${path(circle(x, y, R, 8), true, 0.3, 2)}"/>`, clip);
    this.put('ink', `<path class="ink" d="${ribbon(circle(x, y, R, 8), true, 0.9, 3, 0.3, 2)}"/>`, clip);
    return this.rosette(x, y, R * 0.95, 6, 'holes', clip);
  }
  // all-over fabric perforation: offset dot grid, with rosettes on a coarser grid
  field(poly, { gap = 8, r = 1, m = 5, ros = 0, rosR = 4.5, clip, jit = 0.14 } = {}) {
    const s = sample(poly, true, 3), xs = s.map((p) => p[0]), ys = s.map((p) => p[1]), R = [], o = [];
    const ok = (x, y, mm) => [[0, 0], [mm, 0], [-mm, 0], [0, mm], [0, -mm]].every(([a, b]) => inside(s, x + a, y + b));
    if (ros) for (let y = Math.min(...ys) + m, row = 0; y < Math.max(...ys); y += ros * 0.87, row++)
      for (let x = Math.min(...xs) + (row % 2) * ros / 2; x < Math.max(...xs); x += ros) if (ok(x, y, m + rosR)) R.push([x, y]);
    for (let y = Math.min(...ys) + m, row = 0; y < Math.max(...ys); y += gap * 0.87, row++)
      for (let x = Math.min(...xs) + (row % 2) * gap / 2; x < Math.max(...xs); x += gap)
        if (ok(x, y, m) && R.every(([a, b]) => Math.hypot(a - x, b - y) > rosR + gap * 0.6)) o.push(holeDot(x + gap * jit * (this.rnd() - 0.5) * 2, y + gap * jit * (this.rnd() - 0.5) * 2, r * (0.85 + 0.3 * this.rnd())));
    this.put('holes', o.join(''), clip);
    for (const [x, y] of R) this.rosette(x, y, rosR, 6, 'holes', clip);
    return this;
  }
  // bead string: ink-ringed coloured beads, each punched
  beads(pts, gap, r, color, { clip, layer = 'ink' } = {}) {
    let d = '', k = '', h = '';
    for (const [x, y] of along(pts, gap)) {
      d += `<circle class="fill" fill="${color}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"/>`;
      k += `<circle class="ink" fill="none" stroke-width="${r1(Math.max(0.8, r * 0.28))}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"/>`;
      h += holeDot(x, y, Math.max(0.7, r * 0.3));
    }
    return this.put(layer === 'top' ? 'top' : 'dye', d, clip).put(layer === 'top' ? 'top' : 'ink', k, clip).put(layer === 'top' ? 'top' : 'holes', h, clip);
  }
  // joint plate: round overlap disc with a punched ring and the string knot at the pin
  disc(x, y, R, color, { ring = true } = {}) {
    const c = this.region(circle(x, y, R, 16), color, { sw: 1.8, amp: 0.5, step: 2 });
    this.put('ink', `<path class="ink" d="${ribbon(circle(x, y, R * 0.78, 16), true, 0.9, 5, 0.4, 2)}"/>`, c);
    if (ring) this.row(circle(x, y, R * 0.58, 16), Math.max(4, R * 0.42), 1, { closed: true, clip: c });
    this.put('top', `<path class="ink" d="${path(circle(x, y, R * 0.26, 7), true, 0.3, 1)}"/>`);
    return this.dot(x, y, R * 0.1 + 0.6, 'top');
  }
  // large open hand, drawn hanging (fingers down, thumb forward); wrist at x,y; ang turns it (rad, clockwise)
  hand(x, y, ang, s, color, ring) {
    const F = [[-12.5, 23, 13, 5.6], [-6.5, 24, 17, 5.8], [-0.3, 24, 19, 5.9], [5.9, 23, 17, 5.6]];  // x, base y, length, width
    const pts = [[-9.5, 0], [-12, 12], [-13, 22.5, 'c']];
    F.forEach(([fx, by, L, W], i) => {
      const c = L * 0.2;
      pts.push([fx, by + 1], [fx + c * 0.4, by + L * 0.55], [fx + c * 0.9, by + L - 1.6], [fx + W / 2 + c, by + L + 0.6], [fx + W + c * 0.9, by + L - 1.8], [fx + W + c * 0.45, by + L * 0.5]);
      pts.push(i < 3 ? [fx + W + 0.3, by + 1.4, 'c'] : [fx + W, by - 0.5, 'c']);
    });
    pts.push([14.5, 19], [18.5, 24], [21, 23], [20.5, 16], [16, 7], [11.5, 0]);
    const tf = ([px, py, c]) => { const u = px * s, v = py * s, cs = Math.cos(ang), sn = Math.sin(ang); const q = [x + u * cs - v * sn, y + u * sn + v * cs]; return c ? [...q, c] : q; };
    const H = pts.map(tf), id = this.region(H, color, { sw: 1.8, amp: 0.35, step: 1.2 });
    const tl = (p) => p.map(tf);
    this.line(tl([[-10, 21], [-2, 22.5], [6, 21]]), 0.9).line(tl([[12, 6], [13, 15], [11.5, 20]]), 0.9);
    F.forEach(([fx, by, L, W]) => { const c = L * 0.2; this.line(tl([[fx + c * 0.6 + 1, by + L * 0.62], [fx + W + c * 0.6 - 1, by + L * 0.6]]), 0.7); });
    if (ring) { const [fx, by, L, W] = F[1]; this.band(tl([[fx - 0.4, by + L * 0.3], [fx + W + 0.8, by + L * 0.3]]), 2.6 * s, ring, { orn: 'dots', sw: 0.7, gap: 3 * s, clip: id }); }
    const palm = tf([1, 12]).map(r1);
    this.dot(...palm, 1.9, 'top');  // stick peg hole in the palm
    return { id, palm };
  }
  line(pts, w = 1.6, closed = false, layer = 'ink', amp = 0.6) { return this.put(layer, `<path class="ink" d="${ribbon(pts, closed, w, this.n++, amp)}"/>`); }
  solid(pts, { amp = 0.6, layer = 'ink', step = 2.5, clip } = {}) { return this.put(layer, `<path class="ink" d="${path(pts, true, amp, step)}"/>`, clip); }
  paint(pts, color, { amp = 0.6, layer = 'dye', step = 2.5, clip } = {}) { return this.put(layer, `<path class="fill" fill="${color}" d="${path(pts, true, amp, step)}"/>`, clip); }
  hole(pts, { layer = 'holes', amp = 0.4, step = 2, clip } = {}) { return this.put(layer, `<path class="hole" d="${path(pts, true, amp, step)}"/>`, clip); }
  svg() {
    return `<g id="${this.id}"${this.shift ? ` transform="translate(${this.shift})"` : ''}>${this.clips.join('')}<g filter="url(#tleather)">${this.dye.join('')}</g>${this.ink.join('')}${this.holes.join('')}${this.top.join('')}</g>`;
  }
}

const pin = (id, [x, y]) => `<circle id="pin-${id}" cx="${x}" cy="${y}" r="3" fill="#e0f"/>`;
export function figure(file, title, parts, pins) {
  writeFileSync(OUT + file, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-240 -340 480 660" width="480" height="660">
<title>${title}</title>
${parts.map((p) => p.svg()).join('\n')}
<g id="pins">${Object.entries(pins).map(([k, v]) => pin(k, v)).join('')}</g>
</svg>
`);
}

export const C = { Y: '#f0b21a', RED: '#d42a1c', CRIM: '#b8173f', GRN: '#1f8a3e', IND: '#28368f', BLK: '#1a0f0a', WH: '#f4e6c4' };
