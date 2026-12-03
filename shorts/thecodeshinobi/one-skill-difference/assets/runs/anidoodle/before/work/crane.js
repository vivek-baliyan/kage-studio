// Ink crane: shared drawing code for index.html (browser) and the offline renderer.
// render(t) is a pure function of t (seconds), so any frame can be drawn on its own.
(function (root) {
function createArt(env) {
const S = 1080, END = 8, HOLD = 6.5; // everything is finished by HOLD; the rest of the piece is a still
const ctx = env.ctx, Path2D = env.Path2D;
const mk = (w = S, h = S) => { const c = env.canvas(w, h); return [c, c.getContext('2d')]; };

// ---------- helpers ----------
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const noise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = t => t * t * (3 - 2 * t);
const sine = t => (1 - Math.cos(Math.PI * t)) / 2;

// ---------- paper ----------
const [paper, pc] = mk();
(() => {
  const g = pc.createRadialGradient(560, 470, 140, 540, 540, 800);
  g.addColorStop(0, '#f6f0e2'); g.addColorStop(.7, '#f0e8d4'); g.addColorStop(1, '#e2d6bb');
  pc.fillStyle = g; pc.fillRect(0, 0, S, S);
  const id = pc.getImageData(0, 0, S, S), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - .5) * 12; d[i] += n; d[i + 1] += n; d[i + 2] += n * .9; }
  pc.putImageData(id, 0, 0);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI, l = 6 + rnd() * 26;
    pc.strokeStyle = rnd() < .5 ? 'rgba(120,96,60,.06)' : 'rgba(255,255,250,.16)';
    pc.lineWidth = .6 + rnd() * .8;
    pc.beginPath(); pc.moveTo(x, y);
    pc.quadraticCurveTo(x + Math.cos(a) * l * .5 + (rnd() - .5) * 6, y + Math.sin(a) * l * .5 + (rnd() - .5) * 6, x + Math.cos(a) * l, y + Math.sin(a) * l);
    pc.stroke();
  }
  for (let i = 0; i < 36; i++) {
    const x = rnd() * S, y = rnd() * S, r = 60 + rnd() * 200;
    const gg = pc.createRadialGradient(x, y, 0, x, y, r);
    gg.addColorStop(0, `rgba(170,140,90,${.02 + rnd() * .025})`); gg.addColorStop(1, 'rgba(170,140,90,0)');
    pc.fillStyle = gg; pc.fillRect(x - r, y - r, r * 2, r * 2);
  }
})();

// pigment granulation, used by the washes
const [gran, gc] = mk();
(() => {
  const id = gc.createImageData(S, S), d = id.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const n = .74 + .26 * noise(x * .045 + noise(y * .03) * 4) * noise(y * .05 + x * .01) + (rnd() - .5) * .16;
    d[i + 3] = clamp(n) * 255;
  }
  gc.putImageData(id, 0, 0);
})();

// paper tooth: specks where the ink skips over the fibres
const [tooth, tc] = mk();
for (let i = 0; i < 24000; i++) {
  tc.fillStyle = `rgba(0,0,0,${.2 + rnd() * .8})`;
  tc.fillRect(rnd() * S, rnd() * S, .6 + rnd() * 1.5, .6 + rnd() * 1.1);
}

// ---------- path sampling (absolute M and C), evenly spaced by arc length ----------
const sample = (d, step = 2) => {
  const tok = d.match(/[MC]|-?[\d.]+/g); let i = 0, cmd = 'M', cur = [0, 0]; const dense = [];
  const num = () => +tok[i++];
  while (i < tok.length) {
    if (/[MC]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'M') { cur = [num(), num()]; dense.push(cur); cmd = 'C'; continue; }
    const a = [num(), num()], b = [num(), num()], p = [num(), num()];
    for (let k = 1; k <= 120; k++) { const t = k / 120, u = 1 - t;
      dense.push([u*u*u*cur[0] + 3*u*u*t*a[0] + 3*u*t*t*b[0] + t*t*t*p[0], u*u*u*cur[1] + 3*u*u*t*a[1] + 3*u*t*t*b[1] + t*t*t*p[1]]); }
    cur = p;
  }
  const acc = [0]; for (let k = 1; k < dense.length; k++) acc.push(acc[k - 1] + Math.hypot(dense[k][0] - dense[k-1][0], dense[k][1] - dense[k-1][1]));
  const L = acc[acc.length - 1], n = Math.max(6, Math.ceil(L / step)), pts = []; let j = 0;
  for (let k = 0; k <= n; k++) { const s = L * k / n; while (j < acc.length - 2 && acc[j + 1] < s) j++;
    const f = (s - acc[j]) / ((acc[j + 1] - acc[j]) || 1); pts.push([dense[j][0] + (dense[j+1][0] - dense[j][0]) * f, dense[j][1] + (dense[j+1][1] - dense[j][1]) * f]); }
  return { pts, L };
};

// ---------- the painting, in the order a painter would lay it down ----------
// [path, width, ink tone 0..1, opts]
//   a: length of the touch-down, press: how much wider the touch-down is than the body,
//   swell: extra width mid-stroke, b: length of the lift (taper to a point), dry: flying-white streaks,
//   pause: extra time before the stroke (reloading the brush, moving to a new part), speed: duration factor
const STROKES = [
  // 1. bill and head: fine, controlled strokes with the tip of the brush
  ['M 405 214 C 372 222 332 234 286 248', 6, .88, { a: .1, press: .45, swell: .1, b: .6 }],
  ['M 405 231 C 370 239 330 245 291 249', 4.2, .78, { a: .1, press: .35, b: .65, pause: .02 }],
  ['M 401 214 C 402 196 420 185 438 189 C 452 193 459 207 453 222', 4.6, .82, { a: .12, press: .5, swell: .2, b: .35 }],
  // 2. the black neck: reload with heavy ink and lay it in with the belly of the brush
  ['M 410 236 C 407 270 402 310 405 350 C 408 392 422 420 446 446', 34, 1, { a: .07, press: .15, swell: .1, b: .26, dry: .28, pause: .28 }],
  ['M 430 238 C 436 272 432 314 434 352 C 436 380 442 398 450 412', 18, .92, { a: .08, press: .15, swell: .1, b: .4, dry: .4, pause: .04 }],
  ['M 418 213 C 420 212 423 213 424 215', 6.5, 1, { a: .5, press: .2, b: .4, speed: 1.4, pause: .06 }],
  // 3. the white body: one long confident contour each, lighter ink
  ['M 453 222 C 461 262 457 306 459 350 C 463 398 495 432 549 446', 4.2, .72, { a: .08, press: .4, swell: .3, b: .25, pause: .2 }],
  ['M 549 446 C 610 424 690 426 748 456 C 768 466 782 480 790 498', 6.4, .8, { a: .08, press: .5, swell: .35, b: .45 }],
  ['M 428 432 C 458 466 474 536 530 580 C 580 614 660 616 720 594 C 744 584 760 570 770 556', 6.8, .8, { a: .06, press: .45, swell: .35, b: .4 }],
  ['M 550 478 C 594 490 640 504 690 522', 3.2, .55, { a: .12, press: .4, swell: .2, b: .6, pause: .06 }],
  ['M 574 520 C 610 532 646 545 680 556', 2.8, .48, { a: .12, press: .4, swell: .2, b: .65 }],
  ['M 520 512 C 538 530 556 544 580 556', 2.4, .42, { a: .15, press: .4, b: .65 }],
  // 4. the black tail plumes: fast, heavy, the brush pressed flat and dragged off dry
  ['M 716 458 C 780 470 840 514 868 578', 22, 1, { a: .07, press: -.45, swell: .3, b: .6, dry: .9, pause: .28, speed: .8 }],
  ['M 704 470 C 766 490 822 544 842 622', 31, 1, { a: .07, press: -.45, swell: .3, b: .6, dry: .9, speed: .8 }],
  ['M 692 488 C 746 518 786 572 794 646', 28, .97, { a: .07, press: -.45, swell: .3, b: .62, dry: .95, speed: .8 }],
  ['M 680 506 C 724 540 750 592 748 652', 22, .95, { a: .07, press: -.45, swell: .3, b: .62, dry: 1, speed: .8 }],
  ['M 668 522 C 700 556 716 596 712 636', 15, .9, { a: .08, press: -.45, swell: .3, b: .65, dry: 1, speed: .8 }],
  // 5. legs: thigh feathers, then each leg as two "bone" strokes so the knee shows as a press
  ['M 603 590 C 605 600 607 612 609 626', 10, .3, { a: .2, press: .2, b: .6, pause: .24 }],
  ['M 648 588 C 651 598 653 610 654 622', 10, .3, { a: .2, press: .2, b: .6 }],
  ['M 610 618 C 611 652 612 684 613 712', 5, .95, { a: .14, press: .15, swell: -.15, b: .06 }],
  ['M 613 716 C 611 760 608 806 605 852', 4.6, .95, { a: .12, press: .6, swell: -.15, b: .12 }],
  ['M 653 614 C 657 648 661 680 664 708', 5, .95, { a: .14, press: .15, swell: -.15, b: .06, pause: .05 }],
  ['M 664 712 C 670 756 677 800 683 848', 4.6, .95, { a: .12, press: .6, swell: -.15, b: .12 }],
  // 6. water: rings at the legs, broken reflections, a few pale level lines
  ['M 576 853 C 588 862 624 862 636 853', 3.2, .68, { a: .15, press: .4, b: .45, pause: .24 }],
  ['M 655 849 C 667 858 703 858 715 849', 3.2, .68, { a: .15, press: .4, b: .45 }],
  ['M 590 846 C 598 842 614 842 622 846', 2, .4, { a: .2, press: .3, b: .5 }],
  ['M 669 842 C 677 838 693 838 701 842', 2, .4, { a: .2, press: .3, b: .5 }],
  ['M 546 868 C 580 880 690 880 744 865', 2.4, .42, { a: .15, press: .4, b: .5 }],
  ['M 606 872 C 602 896 610 920 604 952', 3.6, .3, { a: .2, press: .3, b: .7, speed: .8 }],
  ['M 685 868 C 689 894 681 920 689 948', 3.6, .3, { a: .2, press: .3, b: .7, speed: .8 }],
  ['M 452 876 C 480 873 506 874 528 872', 2.2, .3, { a: .2, press: .3, b: .55, speed: .7 }],
  ['M 762 874 C 796 871 826 873 852 871', 2.2, .28, { a: .2, press: .3, b: .55, speed: .7 }],
  ['M 382 912 C 430 907 480 910 524 908', 2, .24, { a: .2, press: .3, b: .6, speed: .7 }],
  ['M 724 930 C 766 926 800 928 832 927', 2, .22, { a: .2, press: .3, b: .6, speed: .7 }],
  // 7. reeds: mid-grey, quick, so they frame the bird without pulling the eye
  ['M 962 940 C 956 840 942 760 920 670', 9, .55, { a: .08, press: -.4, swell: .15, b: .7, pause: .26, speed: .75 }],
  ['M 986 942 C 992 860 1006 780 1030 704', 8, .5, { a: .08, press: -.4, swell: .15, b: .7, speed: .75 }],
  ['M 946 940 C 936 870 922 812 948 756 C 958 734 978 722 1000 720', 9, .46, { a: .08, press: -.4, swell: .1, b: .6, dry: .45, speed: .75 }],
  ['M 1008 942 C 1004 890 986 846 960 816', 6, .45, { a: .08, press: -.4, b: .7, speed: .75 }],
  ['M 98 930 C 100 878 108 838 126 798', 7, .45, { a: .08, press: -.4, swell: .1, b: .7, pause: .14, speed: .75 }],
  ['M 120 932 C 134 892 158 864 192 848', 5.5, .4, { a: .08, press: -.4, b: .7, speed: .75 }],
  ['M 82 932 C 76 902 66 880 50 864', 5, .4, { a: .08, press: -.4, b: .7, speed: .75 }],
];

const tint = tone => [160 - 144 * tone, 156 - 141 * tone, 152 - 132 * tone].map(Math.round);
const strokes = STROKES.map(([d, w, tone, opt], k) => {
  const o = Object.assign({ a: .12, press: .3, swell: .15, b: .4, dry: 0, pause: 0, speed: 1 }, opt);
  const { pts, L } = sample(d);
  const n = pts.length, left = [], right = [], hws = [], ang = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)];
    let tx = p1[0] - p0[0], ty = p1[1] - p0[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const t = i / (n - 1);
    const press = t < o.a ? 1 + o.press * Math.cos(Math.PI / 2 * t / o.a) : 1;           // touch-down knob
    const body = 1 + o.swell * Math.sin(Math.PI * clamp((t - o.a) / Math.max(.05, 1 - o.a - o.b))); // swell
    const lift = t > 1 - o.b ? Math.pow(clamp((1 - t) / o.b), .8) : 1;                  // lift to a point
    let wob = 1 + .16 * (noise(i * .05 + k * 13) - .5) + .06 * (noise(i * .5 + k * 7) - .5);
    if (o.dry) wob += o.dry * .3 * (noise(i * .7 + k) - .5) * clamp((t - .4) * 2);
    const hw = Math.max(.35, w * press * body * Math.max(.04, lift) * wob / 2);
    const el = hw * (1 + .1 * (noise(i * .3 + k * 3.1) - .5)), er = hw * (1 + .1 * (noise(i * .3 + k * 5.7) - .5));
    left.push([pts[i][0] - ty * el, pts[i][1] + tx * el]);
    right.push([pts[i][0] + ty * er, pts[i][1] - tx * er]);
    hws.push(hw); ang.push(Math.atan2(ty, tx));
  }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const pad = w * 1.5 + 12;
  return { pts, left, right, hws, ang, L, w, o, k, col: tint(tone), box: [Math.floor(x0 - pad), Math.floor(y0 - pad), Math.ceil(x1 - x0 + pad * 2), Math.ceil(y1 - y0 + pad * 2)] };
});

// schedule: each stroke takes time with its length, with a short lift between strokes and longer pauses to reload
(() => {
  const T0 = .3, T1 = 4.75; let t = 0;
  const plan = strokes.map(s => { const gap = .07 + s.o.pause; const dur = (.12 + Math.pow(s.L, .6) * .022) * s.o.speed; return [gap, dur]; });
  plan[0][0] = 0;
  const total = plan.reduce((a, [g, d]) => a + g + d, 0), k = (T1 - T0) / total;
  strokes.forEach((s, i) => { t += plan[i][0] * k; s.start = T0 + t; s.dur = plan[i][1] * k; t += plan[i][1] * k; });
})();

const [inkC, ic] = mk();
const [dryC, dc] = mk();
function drawStroke(s, p, t) {
  const n = s.pts.length, m = p * (n - 1), k = Math.floor(m);
  if (m <= 0) return;
  const f = m - k;
  const lerp = (a, b) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const L = s.left.slice(0, k + 1), R = s.right.slice(0, k + 1);
  if (k < n - 1) { L.push(lerp(s.left[k], s.left[k + 1])); R.push(lerp(s.right[k], s.right[k + 1])); }
  const dry = s.o.dry > 0, g = dry ? dc : ic, [bx, by, bw, bh] = s.box;
  if (dry) g.clearRect(bx, by, bw, bh);
  const poly = () => {
    g.beginPath(); g.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < L.length; i++) g.lineTo(L[i][0], L[i][1]);
    for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
    // round touch-down: an arc behind the point where the brush first met the paper
    g.arc(s.pts[0][0], s.pts[0][1], s.hws[0], s.ang[0] - Math.PI / 2, s.ang[0] - 1.5 * Math.PI, true);
    g.closePath();
  };
  g.save();
  g.globalCompositeOperation = dry ? 'source-over' : 'multiply';
  g.lineJoin = 'round';
  // the brush runs out of ink along the stroke
  const a0 = s.pts[0], a1 = s.pts[n - 1], c = s.col.join(',');
  const grad = g.createLinearGradient(a0[0], a0[1], a1[0] + .01, a1[1]);
  grad.addColorStop(0, `rgba(${c},1)`); grad.addColorStop(1, `rgba(${c},.74)`);
  g.fillStyle = g.strokeStyle = grad;
  // wet bleed: the ink creeps into the paper for a moment after it is laid
  const settle = smooth(clamp((t - s.start) / (s.dur + .6)));
  g.globalAlpha = .13; g.lineWidth = 1 + 3.2 * settle; poly(); g.fill(); g.stroke();
  g.globalAlpha = .92; g.lineWidth = .5; poly(); g.fill(); g.stroke();
  // the loaded tip of the brush, a little darker, where it is now
  if (p < 1) {
    const j = Math.min(n - 1, k), h = s.pts[j];
    g.globalAlpha = .32; g.beginPath(); g.ellipse(h[0], h[1], s.hws[j] * 1.06, s.hws[j] * .9, s.ang[j], 0, Math.PI * 2); g.fill();
  }
  // flying white: bristles run dry and leave streaks of paper, more towards the lift
  if (dry) {
    g.globalCompositeOperation = 'destination-out';
    const N = 8;
    for (let j = 0; j < N; j++) {
      const off = -.9 + 1.8 * j / (N - 1) + (hash(s.k * 9 + j) - .5) * .14;
      g.lineWidth = Math.max(.7, s.w * (.035 + hash(s.k + j * 5) * .05));
      g.globalAlpha = .45 + hash(s.k * 3 + j) * .5;
      const from = Math.floor((n - 1) * (.12 + hash(j * 7 + s.k) * .2));
      g.beginPath(); let on = false;
      for (let i = from; i < L.length; i++) {
        const tt = i / (n - 1);
        const thr = .64 - s.o.dry * .5 * clamp((tt - .25) / .75) - Math.abs(off) * .12;
        if (noise(i * .06 + j * 17.3 + s.k * 3) < thr) { on = false; continue; }
        const x = (L[i][0] + R[i][0]) / 2 + (L[i][0] - R[i][0]) / 2 * off;
        const y = (L[i][1] + R[i][1]) / 2 + (L[i][1] - R[i][1]) / 2 * off;
        on ? g.lineTo(x, y) : g.moveTo(x, y); on = true;
      }
      g.stroke();
    }
  }
  g.restore();
  if (dry) {
    ic.save(); ic.globalCompositeOperation = 'multiply';
    ic.drawImage(dryC, bx, by, bw, bh, bx, by, bw, bh);
    ic.restore();
  }
}

// ---------- washes: few colours, pale, arriving slowly ----------
function wash(color, paint, blur = 6, edge = .4) {
  const [c, x] = mk();
  x.filter = `blur(${blur}px)`;
  x.fillStyle = x.strokeStyle = color;
  paint(x);
  x.filter = 'none';
  if (edge) { // pigment gathers where the wash dries
    const [e, ex] = mk();
    ex.drawImage(c, 0, 0);
    ex.globalCompositeOperation = 'destination-out'; ex.filter = `blur(${blur + 8}px)`; ex.drawImage(c, 0, 0);
    ex.filter = 'none';
    x.globalAlpha = edge; x.drawImage(e, 0, 0); x.globalAlpha = 1;
  }
  x.globalCompositeOperation = 'destination-in'; x.drawImage(gran, 0, 0);
  return c;
}
const P = d => new Path2D(d);
const BODY = 'M 404 222 C 402 196 420 186 438 190 C 452 194 458 208 452 222 C 460 262 456 306 458 350 C 462 398 494 432 548 446 C 610 424 690 426 748 456 C 768 466 782 480 790 498 C 790 520 780 540 770 556 C 744 584 720 594 720 594 C 660 616 580 614 530 580 C 476 540 466 480 440 440 C 420 424 404 392 400 350 C 396 306 402 262 404 222 Z';
const WASHES = [
  // a touch of shell white so the bird lifts off the cream paper
  { at: 4.55, dur: 1.3, seed: [600, 500], r: 340, alpha: .42, mode: 'source-over',
    c: wash('#fffdf7', x => x.fill(P(BODY)), 9, 0) },
  // pale indigo water, a soft pool that spreads out from the legs
  { at: 4.7, dur: 1.6, seed: [640, 860], r: 980, alpha: .55, wide: true,
    c: wash('#8fa8b2', x => {
      x.save(); x.translate(620, 900); x.scale(1, .3);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 560);
      g.addColorStop(0, 'rgba(143,168,178,.9)'); g.addColorStop(.55, 'rgba(143,168,178,.5)'); g.addColorStop(1, 'rgba(143,168,178,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 560, 0, 7); x.fill(); x.restore();
      x.globalCompositeOperation = 'destination-out';
      const top = x.createLinearGradient(0, 820, 0, 866); top.addColorStop(0, '#000'); top.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = top; x.fillRect(0, 700, S, 166);
      for (let i = 0; i < 18; i++) { x.globalAlpha = .2 + rnd() * .35; x.fillRect(200 + rnd() * 700, 885 + rnd() * 120, 60 + rnd() * 200, 2 + rnd() * 3); }
    }, 8, .08) },
  // the bird's soft reflection
  { at: 5.0, dur: 1.2, seed: [640, 900], r: 220, alpha: .16,
    c: wash('#4f5a66', x => { x.beginPath(); x.ellipse(650, 905, 140, 40, 0, 0, 7); x.fill(); }, 18, 0) },
  // a cool grey under the belly and the plumes, for volume
  { at: 4.9, dur: 1.3, seed: [640, 570], r: 260, alpha: .34,
    c: wash('#8c8c93', x => {
      x.fill(P('M 470 500 C 500 560 560 604 640 606 C 700 606 740 590 770 556 C 720 574 660 582 610 572 C 550 560 500 532 470 500 Z'));
      x.beginPath(); x.ellipse(770, 560, 80, 52, .6, 0, 7); x.fill();
    }, 12, .25) },
  // the red crown, a single bloom
  { at: 5.15, dur: 1.0, seed: [426, 199], r: 34, alpha: .88,
    c: wash('#c4372c', x => { x.beginPath(); x.ellipse(427, 199, 15, 8.5, -.12, 0, 7); x.fill(); }, 2.2, .7) },
  // a pale sun
  { at: 5.3, dur: 1.15, seed: [800, 250], r: 120, alpha: .3,
    c: wash('#d8694a', x => { x.beginPath(); x.arc(800, 250, 84, 0, 7); x.fill(); }, 4, .5) },
];
const [mC, mx] = mk();
function drawWash(W, t) {
  const p = clamp((t - W.at) / W.dur);
  if (p <= 0) return;
  const e = sine(p), [sx, sy] = W.seed;
  mx.globalCompositeOperation = 'source-over';
  mx.clearRect(0, 0, S, S);
  const r = W.r * (.2 + .9 * smooth(p)) + 1;
  if (W.wide) {
    const g = mx.createLinearGradient(sx - r, 0, sx + r, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.3, '#000'); g.addColorStop(.7, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mx.fillStyle = g; mx.fillRect(sx - r, 0, r * 2, S);
  } else {
    const g = mx.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, '#000'); g.addColorStop(.6, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mx.fillStyle = g; mx.fillRect(0, 0, S, S);
  }
  mx.globalCompositeOperation = 'source-in';
  mx.drawImage(W.c, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = W.mode || 'multiply';
  ctx.globalAlpha = W.alpha * e;
  ctx.drawImage(mC, 0, 0);
  ctx.restore();
}

// ---------- seal: abstract carved waves, no text ----------
const [seal, sx] = mk(80, 80);
(() => {
  sx.translate(40, 40); sx.rotate(-.03);
  sx.fillStyle = '#b3302a'; sx.beginPath(); sx.roundRect(-20, -23, 40, 46, 3); sx.fill();
  sx.globalCompositeOperation = 'destination-out';
  sx.strokeStyle = '#000'; sx.lineCap = 'round'; sx.lineWidth = 2.4;
  for (let j = 0; j < 3; j++) {
    const y = -10 + j * 10;
    sx.beginPath(); sx.moveTo(-12, y); sx.bezierCurveTo(-7, y - 5, -3, y - 5, 0, y); sx.bezierCurveTo(3, y + 5, 7, y + 5, 12, y); sx.stroke();
  }
  sx.lineWidth = 1.3; sx.strokeRect(-16, -19, 32, 38);
  sx.setTransform(1, 0, 0, 1, 0, 0); sx.globalAlpha = .7; sx.drawImage(tooth, 300, 300, 80, 80, 0, 0, 80, 80);
})();
function drawSeal(t) {
  const p = clamp((t - 5.95) / .4);
  if (p <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .85 * sine(p);
  ctx.drawImage(seal, 64, 84); ctx.restore();
}

// ---------- frame ----------
function render(time) {
  const t = Math.min(time, HOLD);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.drawImage(paper, 0, 0);
  for (const W of WASHES) drawWash(W, t);
  ic.clearRect(0, 0, S, S);
  for (const s of strokes) {
    const p = clamp((t - s.start) / s.dur);
    if (p > 0) drawStroke(s, sine(p), t);
  }
  ic.save(); ic.globalCompositeOperation = 'destination-out'; ic.globalAlpha = .42; ic.drawImage(tooth, 0, 0); ic.restore();
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = .26; ctx.filter = 'blur(2.5px)'; ctx.drawImage(inkC, 0, 0);
  ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.drawImage(inkC, 0, 0);
  ctx.restore();
  drawSeal(t);
}

return { render, END, HOLD, strokes };
}
root.createCraneArt = createArt;
if (typeof module !== 'undefined') module.exports = createArt;
})(typeof window !== 'undefined' ? window : globalThis);
