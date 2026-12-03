// Cinematic stage: a full-screen world instead of the booth. A stage scene opts in with
// "beats": [{ "at": <word anchor>, "world": "lanka"|"ashram"|"narmada"|"sky", "who": [{ "id", "x", "y", "s", "raise" }],
//             "card": { "name", "sub", "side": "left"|"right" }, "zoom": [from, to], "focus": [x, y] }]
import { RICH, RICH_DEFS } from './cast/rich.js';
import { resolveAnchor } from './timeline.js';
import { ease, win, lerp } from './kit/ease.js';

const seeded = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const sky = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const sun = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="${c}" opacity=".18" filter="url(#cine-soft)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const full = fill => `<rect x="-200" y="-200" width="2320" height="1480" fill="${fill}"/>`;
const spire = (x, base, w, h, c) => `<path d="M${x - w / 2},${base} V${base - h * 0.55} Q${x - w / 2},${base - h * 0.82} ${x},${base - h} Q${x + w / 2},${base - h * 0.82} ${x + w / 2},${base - h * 0.55} V${base}Z" fill="${c}"/><circle cx="${x}" cy="${base - h - 10}" r="${w / 11}" fill="${c}"/>`;
const city = (rnd, base, c, lit, n, lo, hi) => {
  let o = '';
  for (let i = 0; i < n; i++) {
    const x = i * 1920 / (n - 1) + (rnd() - 0.5) * 60, h = lo + rnd() * (hi - lo), w = 60 + rnd() * 70;
    o += spire(x, base, w, h, c) + `<rect x="${x - w * 0.8}" y="${base - h * 0.3}" width="${w * 1.6}" height="${h * 0.3 + 4}" fill="${c}"/>`;
    if (lit) for (let k = 0; k < 5; k++) o += `<rect x="${x - w * 0.3 + rnd() * w * 0.6}" y="${base - h * 0.5 + rnd() * h * 0.4}" width="6" height="12" rx="3" fill="#ffd27a" opacity="${0.5 + rnd() * 0.5}"/>`;
  }
  return o;
};
const water = (rnd, t, y0, base, glint, sx) => {
  let o = `<rect x="-200" y="${y0}" width="2320" height="500" fill="${base}"/>`;
  for (let i = 0; i < 80; i++) { const y = y0 + 12 + rnd() * 220, x = sx + (rnd() - 0.5) * (240 + (y - y0) * 6) + Math.sin(t * 1.3 + i) * 14; o += `<rect x="${x}" y="${y}" width="${20 + rnd() * 90}" height="3" fill="${glint}" opacity="${0.2 + rnd() * 0.5}"/>`; }
  return o;
};
const motes = (rnd, t, c, n) => { let o = ''; for (let i = 0; i < n; i++) { const x = rnd() * 1920 + Math.sin(t * 0.7 + i) * 18, y = 1080 - ((rnd() * 800 + t * (14 + rnd() * 30)) % 800); o += `<circle cx="${x}" cy="${y}" r="${1 + rnd() * 3}" fill="${c}" opacity="${0.2 + rnd() * 0.7}"/>`; } return o; };
const stars = (rnd, t, n, h) => { let o = ''; for (let i = 0; i < n; i++) o += `<circle cx="${rnd() * 1920}" cy="${rnd() * h}" r="${rnd() * 2.4}" fill="#fff1cc" opacity="${0.35 + 0.6 * Math.abs(Math.sin(t * 0.8 + i))}"/>`; return o; };

const WORLDS = {
  lanka(t) {
    const r = seeded(7);
    return full('url(#cine-lanka)') + sun(640, 560, 170, '#ffe3a0') + stars(r, t, 70, 300) + city(r, 780, '#7a2a3c', false, 16, 90, 230) +
      city(r, 860, '#3a1230', true, 11, 120, 330) + water(r, t, 855, '#170a24', '#ffb45a', 640) + motes(r, t, '#ffb347', 90);
  },
  narmada(t) {
    const r = seeded(23);
    let o = full('url(#cine-narmada)') + sun(1380, 380, 190, '#ffd58a') + stars(r, t, 40, 260);
    o += `<path d="M-200,700 Q300,520 700,670 T1360,640 T2120,600 V1300 H-200Z" fill="#4a1d48"/>` + city(r, 735, '#24102c', true, 9, 110, 300);
    o += `<path d="M-200,760 Q500,690 960,770 T2120,750 V1300 H-200Z" fill="#24102c"/>` + water(r, t, 800, '#10304c', '#ffc470', 1380);
    for (let i = 0; i < 26; i++) { const x = i * 78 + r() * 30, h = 70 + r() * 120, s = Math.sin(t * 1.2 + i) * 8; o += `<path d="M${x},1090 Q${x + s},${1090 - h * 0.6} ${x + s * 2},${1090 - h}" stroke="#0a1420" stroke-width="7" fill="none"/>`; }
    return o + motes(r, t, '#ffd58a', 40);
  },
  ashram(t) {
    const r = seeded(41);
    let o = full('url(#cine-ashram)') + sun(520, 360, 130, '#fff0b8');
    for (const [y, c, n] of [[720, '#5a6a3a', 14], [800, '#2f4a2c', 10], [900, '#132616', 7]]) for (let i = 0; i < n; i++) {
      const x = i * 2000 / (n - 1) - 40 + r() * 80, h = 200 + r() * 220;
      o += `<rect x="${x - 12}" y="${y - h * 0.5}" width="24" height="${h * 0.5 + 400}" fill="${c}"/>`;
      for (let k = 0; k < 6; k++) o += `<circle cx="${x + (r() - 0.5) * 160 + Math.sin(t * 0.9 + i + k) * 4}" cy="${y - h * 0.5 - r() * 130}" r="${55 + r() * 50}" fill="${c}"/>`;
    }
    o += `<path d="M1280,900 L1450,690 L1630,900Z" fill="#3a2410"/><path d="M1400,900 Q1450,780 1500,900Z" fill="#ffb347"/>`;
    return o + `<path d="M-200,900 Q960,850 2120,900 V1300 H-200Z" fill="#1a120a"/>` + motes(r, t, '#ffe9a0', 50);
  },
  sky(t) {
    const r = seeded(5);
    let o = full('url(#cine-sky)') + stars(r, t, 160, 900) + sun(960, 470, 150, '#ffeab0');
    for (let i = 0; i < 20; i++) o += `<ellipse cx="${(r() * 2200 + t * (6 + r() * 14)) % 2200 - 140}" cy="${620 + r() * 420}" rx="${200 + r() * 220}" ry="${40 + r() * 50}" fill="${i % 2 ? '#7a4a8a' : '#d9895a'}" opacity=".4" filter="url(#cine-soft)"/>`;
    return o + motes(r, t, '#ffe9a0', 60);
  },
};

export const CINEMA_DEFS = RICH_DEFS + `<defs>${sky('cine-lanka', [[0, '#0b0a24'], [0.45, '#4a1440'], [0.75, '#c2412b'], [1, '#f6a94a']])}${sky('cine-narmada', [[0, '#101035'], [0.55, '#54174a'], [1, '#d9703a']])}${sky('cine-ashram', [[0, '#21405a'], [0.5, '#c98a4a'], [1, '#f4cf80']])}${sky('cine-sky', [[0, '#05061a'], [0.6, '#241450'], [1, '#6a2a50']])}
<radialGradient id="cine-vig" cx=".5" cy=".48" r=".75"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>
<filter id="cine-soft" x="-60%" y="-120%" width="220%" height="340%"><feGaussianBlur stdDeviation="24"/></filter></defs>`;

function card(c, k) {
  const left = c.side !== 'right', x = left ? lerp(-420, 400, k) : lerp(2340, 1520, k);
  return `<g transform="translate(${x},190)" opacity="${k}"><path d="M-300,-66 H300 L336,0 L300,66 H-300 L-336,0Z" fill="#5c0f12" stroke="#e8b23a" stroke-width="5"/>` +
    `<text y="2" text-anchor="middle" font-family="'Kohinoor Devanagari','Devanagari Sangam MN',sans-serif" font-weight="700" font-size="52" fill="#ffd978">${c.name}</text>` +
    `<text y="46" text-anchor="middle" font-family="'Kohinoor Devanagari','Devanagari Sangam MN',sans-serif" font-size="28" fill="#f4ead8">${c.sub}</text></g>`;
}

export function renderCinema(scene, ctx, t) {
  const beats = scene.beats.map(b => ({ ...b, t: resolveAnchor(b.at, scene, ctx.timings, ctx.spans) })).sort((a, b) => a.t - b.t);
  let i = 0; for (let k = 0; k < beats.length; k++) if (beats[k].t <= t) i = k;
  const b = beats[i], t0 = i === 0 ? ctx.start : b.t, t1 = beats[i + 1]?.t ?? ctx.end;
  const u = win(t, t0, t1), [za, zb] = b.zoom ?? [1, 1.08], z = lerp(za, zb, u), [fx, fy] = b.focus ?? [960, 540];
  const cam = (s, p) => `translate(960,540) scale(${s}) translate(${-lerp(960, fx, p)},${-lerp(540, fy, p)})`;
  const world = WORLDS[b.world];
  if (!world) throw new Error(`scene ${scene.id}: unknown world '${b.world}'`);
  // parallax: the world moves less than the puppets
  let o = `<g transform="${cam(1 + (z - 1) * 0.45, 0.4)}">${world(t)}</g><g transform="${cam(z, 1)}">`;
  for (const p of b.who ?? []) {
    const draw = RICH[p.id];
    if (!draw) throw new Error(`scene ${scene.id}: no rich puppet '${p.id}'`);
    const land = ease(win(t, t0, t0 + 0.9)), enter = p.enter === false ? 0 : -(1 - land) * 760;
    o += `<g filter="url(#rich-rim)"><g transform="translate(${p.x},${(p.y ?? 640) + enter + Math.sin(t * 1.4 + p.x) * 5}) rotate(${Math.sin(t * 0.9 + p.x) * 0.8}) scale(${p.s ?? 1})">${draw(t, (p.raise ?? 0) * ease(win(t, t0 + 0.5, t0 + 1.4)))}</g></g>`;
  }
  o += '</g><rect width="1920" height="1080" fill="url(#cine-vig)"/>';
  if (b.card) o += card(b.card, ease(win(t, t0 + 0.4, t0 + 1.0)));
  // a short dip to black at each cut, then the letterbox
  const dip = 1 - win(t, t0, t0 + 0.25);
  o += `<rect width="1920" height="1080" fill="#000" opacity="${dip}"/><rect width="1920" height="62" fill="#000"/><rect y="1052" width="1920" height="28" fill="#000"/>`;
  return o;
}
