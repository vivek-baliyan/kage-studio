// Ink crane: shared drawing code for index.html (browser) and the offline renderer.
(function (root) {
function createArt(env) {

const S = 1080, END = 8;
const ctx = env.ctx, Path2D = env.Path2D;
const mk = () => { const c = env.canvas(S, S); return [c, c.getContext('2d')]; };

// ---------- deterministic randomness ----------
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const noise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);

// ---------- paper ----------
const [paper, pc] = mk();
(() => {
  const g = pc.createRadialGradient(540, 470, 120, 540, 540, 780);
  g.addColorStop(0, '#f6f0e1'); g.addColorStop(.7, '#efe6d0'); g.addColorStop(1, '#ddd0b2');
  pc.fillStyle = g; pc.fillRect(0, 0, S, S);
  const id = pc.getImageData(0, 0, S, S), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - .5) * 14;
    d[i] += n; d[i + 1] += n; d[i + 2] += n * .9;
  }
  pc.putImageData(id, 0, 0);
  // fibres
  for (let i = 0; i < 900; i++) {
    const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI, l = 6 + rnd() * 26;
    pc.strokeStyle = rnd() < .5 ? 'rgba(120,96,60,.07)' : 'rgba(255,255,250,.18)';
    pc.lineWidth = .6 + rnd() * .8;
    pc.beginPath(); pc.moveTo(x, y);
    pc.quadraticCurveTo(x + Math.cos(a) * l * .5 + (rnd() - .5) * 6, y + Math.sin(a) * l * .5 + (rnd() - .5) * 6, x + Math.cos(a) * l, y + Math.sin(a) * l);
    pc.stroke();
  }
  // soft mottling
  for (let i = 0; i < 40; i++) {
    const x = rnd() * S, y = rnd() * S, r = 60 + rnd() * 200;
    const gg = pc.createRadialGradient(x, y, 0, x, y, r);
    gg.addColorStop(0, `rgba(170,140,90,${.025 + rnd() * .03})`); gg.addColorStop(1, 'rgba(170,140,90,0)');
    pc.fillStyle = gg; pc.fillRect(x - r, y - r, r * 2, r * 2);
  }
})();

// granulation texture, reused by all washes
const [gran, gc] = mk();
(() => {
  const id = gc.createImageData(S, S), d = id.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const n = .72 + .28 * noise(x * .045 + noise(y * .03) * 4) * noise(y * .05 + x * .01) + (rnd() - .5) * .18;
    d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = clamp(n) * 255;
  }
  gc.putImageData(id, 0, 0);
})();

const [tooth, tc] = mk();
(() => {
  for (let i = 0; i < 26000; i++) {
    const x = rnd() * S, y = rnd() * S;
    tc.fillStyle = `rgba(0,0,0,${.2 + rnd() * .8})`;
    tc.fillRect(x, y, .6 + rnd() * 1.6, .6 + rnd() * 1.2);
  }
})();

// ---------- brush strokes ----------
// minimal SVG path sampler (absolute M, L, C only), evenly spaced by arc length
const sample = (d, step = 2.5) => {
  const tok = d.match(/[MLC]|-?[\d.]+/g); let i = 0, cmd = 'M', cur = [0, 0]; const dense = [];
  const num = () => +tok[i++];
  while (i < tok.length) {
    if (/[MLC]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'M') { cur = [num(), num()]; dense.push(cur); cmd = 'L'; }
    else if (cmd === 'L') { const p = [num(), num()]; for (let k = 1; k <= 40; k++) dense.push([cur[0] + (p[0] - cur[0]) * k / 40, cur[1] + (p[1] - cur[1]) * k / 40]); cur = p; }
    else { const a = [num(), num()], b = [num(), num()], p = [num(), num()];
      for (let k = 1; k <= 120; k++) { const t = k / 120, u = 1 - t;
        dense.push([u*u*u*cur[0] + 3*u*u*t*a[0] + 3*u*t*t*b[0] + t*t*t*p[0], u*u*u*cur[1] + 3*u*u*t*a[1] + 3*u*t*t*b[1] + t*t*t*p[1]]); }
      cur = p; }
  }
  const acc = [0]; for (let k = 1; k < dense.length; k++) acc.push(acc[k - 1] + Math.hypot(dense[k][0] - dense[k-1][0], dense[k][1] - dense[k-1][1]));
  const L = acc[acc.length - 1], n = Math.max(8, Math.ceil(L / step)), pts = []; let j = 0;
  for (let k = 0; k <= n; k++) { const s = L * k / n; while (j < acc.length - 2 && acc[j + 1] < s) j++;
    const f = (s - acc[j]) / ((acc[j + 1] - acc[j]) || 1); pts.push([dense[j][0] + (dense[j+1][0] - dense[j][0]) * f, dense[j][1] + (dense[j+1][1] - dense[j][1]) * f]); }
  return { pts, L };
};

// [path, width, alpha, opts]  opts: a = attack taper, b = release taper, dry = dry-brush streaks
const STROKES = [
  // head and bill
  ['M 398 238 C 402 214 428 201 450 209 C 467 216 471 235 462 251', 6.5, .95, { a: .2, b: .3 }],
  ['M 401 234 C 370 240 335 250 295 262', 5, .95, { a: .05, b: .6 }],
  ['M 298 263 C 336 258 372 255 404 250', 3.4, .85, { a: .4, b: .2 }],
  ['M 425 227 C 428 226 431 227 432 229', 6, 1, { a: .3, b: .3 }],
  // neck
  ['M 404 251 C 418 300 392 344 414 392 C 426 418 448 436 476 446', 7.5, .95, { a: .12, b: .3 }],
  ['M 462 250 C 480 290 452 336 470 378 C 482 404 506 418 530 422', 7, .95, { a: .15, b: .2 }],
  // body
  ['M 526 423 C 590 402 660 400 712 426', 8.5, .93, { a: .1, b: .45 }],
  ['M 700 424 C 724 436 742 448 756 466', 6, .85, { a: .3, b: .5 }],
  ['M 476 447 C 486 520 560 578 660 578 C 700 578 730 566 750 548', 7.5, .9, { a: .1, b: .4 }],
  ['M 552 450 C 612 468 668 494 742 516', 3.4, .55, { a: .3, b: .6 }],
  ['M 584 486 C 626 504 664 522 704 538', 2.8, .42, { a: .3, b: .6 }],
  ['M 532 500 C 552 514 572 526 596 536', 2.4, .3, { a: .3, b: .6 }],
  // black tertial plumes
  ['M 700 438 C 762 450 818 492 842 556', 20, .95, { a: .12, b: .6, dry: 1 }],
  ['M 688 452 C 742 470 792 522 812 598', 26, .97, { a: .1, b: .6, dry: 1 }],
  ['M 674 470 C 720 500 760 548 770 616', 22, .95, { a: .1, b: .62, dry: 1 }],
  ['M 658 494 C 700 522 724 562 722 612', 16, .9, { a: .12, b: .62, dry: 1 }],
  // thighs and legs
  ['M 588 560 C 592 572 596 584 598 596', 9, .85, { a: .2, b: .5 }],
  ['M 634 558 C 638 570 641 582 642 594', 9, .85, { a: .2, b: .5 }],
  ['M 597 577 C 598 620 600 660 603 690 C 600 730 594 770 590 803', 5, .95, { a: .06, b: .08 }],
  ['M 640 573 C 646 620 652 660 657 690 C 664 730 672 768 677 801', 5, .95, { a: .06, b: .08 }],
  ['M 598 686 C 603 689 606 693 604 698', 7.5, .9, { a: .3, b: .3 }],
  ['M 653 686 C 658 689 661 694 659 699', 7.5, .9, { a: .3, b: .3 }],
  // ripples where the legs enter the water
  ['M 556 805 C 566 814 614 815 626 805', 3.2, .8, { a: .3, b: .4 }],
  ['M 568 799 C 578 795 600 795 612 798', 2, .45, { a: .4, b: .4 }],
  ['M 643 803 C 653 812 701 813 713 803', 3.2, .8, { a: .3, b: .4 }],
  ['M 655 797 C 666 793 688 793 700 796', 2, .45, { a: .4, b: .4 }],
  ['M 528 816 C 552 830 640 832 700 826 C 724 823 740 818 744 812', 2.2, .4, { a: .3, b: .4 }],
  // reflections of the legs, broken by the water
  ['M 590 818 C 586 846 596 874 588 918', 3.2, .3, { a: .2, b: .6 }],
  ['M 677 817 C 682 846 672 876 683 914', 3.2, .3, { a: .2, b: .6 }],
  // water
  ['M 150 832 C 230 826 300 830 380 828', 2.8, .55, { a: .3, b: .5 }],
  ['M 410 830 C 450 828 480 829 510 827', 2.2, .4, { a: .4, b: .5 }],
  ['M 770 836 C 840 830 900 836 960 832', 2.8, .5, { a: .3, b: .5 }],
  ['M 250 876 C 330 868 420 874 500 872', 2.4, .42, { a: .3, b: .5 }],
  ['M 760 884 C 800 880 840 884 870 882', 2, .35, { a: .3, b: .5 }],
  ['M 110 934 C 200 926 300 936 400 930', 2.4, .4, { a: .3, b: .5 }],
  ['M 600 956 C 700 948 820 958 940 950', 2.4, .36, { a: .3, b: .5 }],
  ['M 380 1004 C 460 998 540 1004 600 1000', 2, .28, { a: .3, b: .5 }],
  // reeds
  ['M 948 904 C 942 760 922 610 898 452', 11, .92, { a: .04, b: .7 }],
  ['M 972 906 C 978 790 990 660 1018 540', 9, .9, { a: .04, b: .7 }],
  ['M 930 904 C 922 800 910 720 940 640 C 950 616 968 600 990 596', 12, .9, { a: .04, b: .55, dry: 1 }],
  ['M 994 906 C 990 840 960 770 920 732', 8, .85, { a: .04, b: .6 }],
  ['M 960 904 C 958 850 962 800 978 760', 7, .8, { a: .04, b: .6 }],
  ['M 102 886 C 104 820 112 770 136 716', 9, .85, { a: .04, b: .7 }],
  ['M 128 890 C 144 840 172 800 214 778', 7, .8, { a: .04, b: .65 }],
  ['M 86 888 C 80 850 70 820 52 796', 6, .75, { a: .04, b: .65 }],
  // far shore
  ['M 40 776 C 120 744 210 744 300 762 C 360 774 410 780 456 782', 2.4, .35, { a: .3, b: .5 }],
];

const INK = [22, 21, 26];
const strokes = STROKES.map(([d, w, alpha, o], k) => {
  const { pts, L } = sample(d);
  const n = pts.length, left = [], right = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)];
    let tx = p1[0] - p0[0], ty = p1[1] - p0[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const t = i / (n - 1);
    const att = Math.pow(clamp(t / o.a), .55), rel = Math.pow(clamp((1 - t) / o.b), .8);
    const prof = .12 + .88 * att * rel;
    const swell = 1 + .18 * Math.sin(Math.PI * clamp((t - o.a) / Math.max(.05, 1 - o.a - o.b)));
    const wob = swell * (1 + .34 * (noise(i * .07 + k * 13) - .5) + .12 * (noise(i * .6 + k * 7) - .5));
    const hw = w * prof * wob / 2;
    // edges wobble independently for a hand-made outline
    const el = hw * (1 + .12 * (noise(i * .35 + k * 3.1) - .5)), er = hw * (1 + .12 * (noise(i * .35 + k * 5.7) - .5));
    left.push([pts[i][0] - ty * el, pts[i][1] + tx * el]);
    right.push([pts[i][0] + ty * er, pts[i][1] - tx * er]);
  }
  return { pts, left, right, L, w, alpha, o, k };
});

// schedule: sequential, each stroke's time grows with its length, gentle overlap
(() => {
  const T0 = .35, T1 = 5.25;
  const raw = strokes.map(s => .18 + Math.pow(s.L, .62) * .028);
  const sum = raw.reduce((a, b, i) => a + b * (i < raw.length - 1 ? .82 : 1), 0);
  const k = (T1 - T0) / sum; let t = T0;
  strokes.forEach((s, i) => { s.start = t; s.dur = raw[i] * k; t += s.dur * .82; });
})();

const [inkC, ic] = mk();
function drawStroke(s, p) {
  const n = s.pts.length, m = p * (n - 1), k = Math.floor(m);
  if (m <= 0) return;
  const f = m - k;
  const lerp = (a, b) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const L = s.left.slice(0, k + 1), R = s.right.slice(0, k + 1);
  if (k < n - 1) { L.push(lerp(s.left[k], s.left[k + 1])); R.push(lerp(s.right[k], s.right[k + 1])); }
  const poly = () => {
    ic.beginPath(); ic.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < L.length; i++) ic.lineTo(L[i][0], L[i][1]);
    for (let i = R.length - 1; i >= 0; i--) ic.lineTo(R[i][0], R[i][1]);
    ic.closePath();
  };
  // bleed halo
  ic.save();
  // the brush loses ink as it travels: fade from start to end
  const a0 = s.pts[0], a1 = s.pts[n - 1];
  const grad = ic.createLinearGradient(a0[0], a0[1], a1[0] + .01, a1[1]);
  grad.addColorStop(0, `rgba(${INK},1)`); grad.addColorStop(1, `rgba(${INK},.68)`);
  ic.globalAlpha = s.alpha * .2; ic.lineJoin = 'round';
  ic.fillStyle = ic.strokeStyle = grad; ic.lineWidth = 2.4;
  poly(); ic.fill(); ic.stroke();
  // body of the stroke
  ic.globalAlpha = s.alpha * .92; ic.lineWidth = .5;
  poly(); ic.fill(); ic.stroke();
  ic.fillStyle = `rgb(${INK})`;
  // wet head of the brush: a little darker pool where the brush currently is
  if (p < 1) {
    const h = s.pts[Math.min(n - 1, k)], hw = Math.hypot(L[L.length - 1][0] - R[R.length - 1][0], L[L.length - 1][1] - R[R.length - 1][1]) / 2;
    ic.globalAlpha = s.alpha * .5;
    ic.beginPath(); ic.arc(h[0], h[1], Math.max(1.2, hw * 1.05), 0, Math.PI * 2); ic.fill();
  }
  // dry-brush streaks in the tail of heavy strokes
  if (s.o.dry) {
    ic.globalCompositeOperation = 'destination-out';
    const from = Math.floor((n - 1) * .35);
    for (let j = 0; j < 5; j++) {
      const off = (j - 2) / 2.6 + (hash(s.k * 9 + j) - .5) * .25;
      ic.globalAlpha = .35 + hash(s.k * 3 + j) * .45;
      ic.lineWidth = .8 + hash(s.k + j * 5) * 1.6;
      ic.beginPath(); let started = false;
      for (let i = from; i < L.length; i++) {
        const tt = (i - from) / Math.max(1, n - 1 - from);
        if (noise(i * .08 + j * 17 + s.k) < .35 - tt * .1) { started = false; continue; }
        const x = (L[i][0] + R[i][0]) / 2 + (L[i][0] - R[i][0]) / 2 * off * (.6 + tt * .5);
        const y = (L[i][1] + R[i][1]) / 2 + (L[i][1] - R[i][1]) / 2 * off * (.6 + tt * .5);
        started ? ic.lineTo(x, y) : ic.moveTo(x, y); started = true;
      }
      ic.stroke();
    }
    ic.globalCompositeOperation = 'source-over';
  }
  ic.restore();
}

// ---------- washes ----------
function wash(color, alpha, paint, blur = 6, edge = .5) {
  const [c, x] = mk();
  x.filter = `blur(${blur}px)`;
  x.fillStyle = x.strokeStyle = color;
  paint(x);
  x.filter = 'none';
  // wet edge: pigment gathers at the boundary
  const [e, ex] = mk();
  ex.drawImage(c, 0, 0);
  ex.globalCompositeOperation = 'destination-out'; ex.filter = `blur(${blur + 8}px)`; ex.drawImage(c, 0, 0);
  ex.globalCompositeOperation = 'source-over'; ex.filter = 'none';
  x.globalAlpha = edge; x.drawImage(e, 0, 0); x.globalAlpha = 1;
  // granulation
  x.globalCompositeOperation = 'destination-in'; x.drawImage(gran, 0, 0);
  x.globalCompositeOperation = 'source-over';
  return { c, alpha };
}
const P = d => new Path2D(d);
const WASHES = [
  // white plumage, laid over the cream paper
  { at: 4.95, dur: 1.0, seed: [600, 480], r: 260, mode: 'source-over',
    w: wash('#fffdf8', .75, x => {
      x.fill(P('M 476 447 C 486 520 560 578 660 578 C 700 578 730 566 750 548 C 770 520 770 480 752 462 C 690 404 600 398 528 423 C 506 418 482 404 470 378 C 452 336 480 290 462 250 L 404 251 C 418 300 392 344 414 392 C 426 418 448 436 476 446 Z'));
      x.beginPath(); x.arc(432, 232, 26, 0, 7); x.fill();
    }, 4, 0) },
  // sun
  { at: 6.05, dur: 1.4, seed: [800, 250], r: 160,
    w: wash('#d8573a', .5, x => { x.beginPath(); x.arc(800, 250, 104, 0, 7); x.fill(); }, 3, .7) },
  // black neck and face
  { at: 5.0, dur: .9, seed: [430, 300], r: 160,
    w: wash('#1b1a20', .95, x => {
      x.fill(P('M 402 246 C 418 300 392 344 414 392 C 430 396 452 390 468 376 C 452 336 480 290 460 246 C 450 256 430 260 402 246 Z'));
      x.fill(P('M 404 236 C 412 226 420 222 430 232 C 440 244 452 244 462 248 L 404 250 Z'));
    }, 2.5, .35) },
  // tail shadow
  { at: 5.15, dur: 1.0, seed: [760, 520], r: 170,
    w: wash('#3a3a42', .55, x => x.fill(P('M 680 440 C 760 450 838 496 848 562 C 826 604 784 622 720 614 C 704 560 682 506 652 486 Z')), 8, .5) },
  // red crown
  { at: 5.3, dur: .6, seed: [432, 212], r: 40,
    w: wash('#c62f28', .9, x => { x.beginPath(); x.ellipse(433, 213, 17, 10, -.15, 0, 7); x.fill(); }, 2.5, .8) },
  // bill
  { at: 5.4, dur: .6, seed: [360, 250], r: 90,
    w: wash('#a99355', .55, x => x.fill(P('M 403 233 C 370 240 335 250 296 262 C 336 258 372 254 405 250 Z')), 1.5, .5) },
  // body: cool shadow on the belly, so the white plumage reads as volume
  { at: 5.5, dur: 1.1, seed: [600, 560], r: 220,
    w: wash('#7f97ab', .32, x => x.fill(P('M 482 470 C 500 530 570 576 660 576 C 710 576 740 560 752 540 C 700 548 640 548 590 530 C 540 512 505 490 482 470 Z')), 10, .6) },
  // legs
  { at: 5.6, dur: .7, seed: [630, 690], r: 140,
    w: wash('#4b4950', .5, x => { x.lineWidth = 7; x.lineCap = 'round';
      x.stroke(P('M 597 577 C 598 620 600 660 603 690 C 600 730 594 770 590 803'));
      x.stroke(P('M 640 573 C 646 620 652 660 657 690 C 664 730 672 768 677 801')); }, 1.5, .3) },
  // water
  { at: 5.65, dur: 1.5, seed: [630, 812], r: 760, wide: true,
    w: wash('#6f9aa0', .42, x => {
      const g = x.createLinearGradient(0, 790, 0, 1080);
      g.addColorStop(0, 'rgba(111,154,160,.15)'); g.addColorStop(.06, 'rgba(111,154,160,.9)'); g.addColorStop(.4, 'rgba(111,154,160,.5)'); g.addColorStop(1, 'rgba(111,154,160,.12)');
      x.fillStyle = g; x.fillRect(-40, 790, S + 80, 300);
      x.globalCompositeOperation = 'destination-out';
      // ragged shoreline: the brush did not hold a ruler
      for (let xx = -40; xx < S + 40; xx += 6) { const h = 4 + noise(xx * .02) * 14 + noise(xx * .11) * 6; x.fillRect(xx, 786, 7, h); }
      x.globalCompositeOperation = 'source-over';
      x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 26; i++) { const y = 830 + rnd() * 230; x.globalAlpha = .25 + rnd() * .4; x.fillRect(rnd() * 900 - 100, y, 120 + rnd() * 400, 2 + rnd() * 5); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }, 5, .12) },
  // the bird's reflection
  { at: 5.95, dur: 1.0, seed: [640, 860], r: 160,
    w: wash('#2e3a44', .16, x => { x.beginPath(); x.ellipse(640, 880, 120, 34, 0, 0, 7); x.fill(); }, 14, .2) },
  // reeds
  { at: 5.85, dur: 1.1, seed: [890, 880], r: 480,
    w: wash('#77894a', .6, x => { x.lineCap = 'round'; x.translate(5, -4);
      [['M 948 904 C 942 760 922 610 898 470', 13], ['M 972 906 C 978 790 990 660 1014 556', 11],
       ['M 930 904 C 922 800 910 720 940 640 C 950 616 968 600 986 597', 13], ['M 994 906 C 990 840 960 770 924 736', 10],
       ['M 102 886 C 104 820 112 770 134 722', 11], ['M 128 890 C 144 840 172 800 208 780', 9], ['M 86 888 C 80 850 70 820 56 800', 8]]
        .forEach(([d, w]) => { x.lineWidth = w; x.stroke(P(d)); }); }, 2.5, .45) },
  // distant hills
  { at: 6.2, dur: 1.2, seed: [240, 770], r: 320,
    w: wash('#8a9fae', .38, x => x.fill(P('M 30 792 C 90 740 150 712 220 722 C 270 730 300 748 340 752 C 390 756 430 776 470 794 Z')), 6, .55) },
];

function drawWash(W, t) {
  const p = clamp((t - W.at) / W.dur);
  if (p <= 0) return;
  const e = easeOut(p);
  const [m, mx] = scratch;
  mx.clearRect(0, 0, S, S);
  mx.globalCompositeOperation = 'source-over';
  const r = W.r * e * 1.15 + 1, [sx, sy] = W.seed;
  if (W.wide) { // water floods sideways from the legs
    const g = mx.createLinearGradient(sx - r, 0, sx + r, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.2, '#000'); g.addColorStop(.8, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mx.fillStyle = g; mx.fillRect(sx - r, 0, r * 2, S);
  } else {
    const g = mx.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, '#000'); g.addColorStop(.75, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mx.fillStyle = g; mx.fillRect(0, 0, S, S);
  }
  mx.globalCompositeOperation = 'source-in';
  mx.drawImage(W.w.c, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = W.mode || 'multiply';
  ctx.globalAlpha = W.w.alpha * (.35 + .65 * e);
  ctx.drawImage(m, 0, 0);
  ctx.restore();
}
const scratch = mk();

// ---------- seal (abstract carved waves, no text) ----------
function drawSeal(t) {
  const p = clamp((t - 7.1) / .45);
  if (p <= 0) return;
  const e = easeOut(p), sc = 1.22 - .22 * e;
  ctx.save();
  ctx.translate(132, 214); ctx.scale(sc, sc); ctx.rotate(-.03);
  ctx.globalAlpha = .88 * e;
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#b3302a';
  ctx.beginPath(); ctx.roundRect(-23, -26, 46, 52, 4); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = '#efe5cf'; ctx.lineCap = 'round'; ctx.lineWidth = 2.6;
  for (let j = 0; j < 3; j++) {
    const y = -11 + j * 11;
    ctx.beginPath(); ctx.moveTo(-14, y);
    ctx.bezierCurveTo(-8, y - 6, -4, y - 6, 0, y); ctx.bezierCurveTo(4, y + 6, 8, y + 6, 14, y); ctx.stroke();
  }
  ctx.lineWidth = 1.4; ctx.strokeRect(-19, -22, 38, 44);
  ctx.restore();
}

// ---------- frame ----------
function render(t) {
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.drawImage(paper, 0, 0);
  for (const W of WASHES) drawWash(W, t);
  ic.clearRect(0, 0, S, S);
  for (const s of strokes) {
    const p = clamp((t - s.start) / s.dur);
    if (p > 0) drawStroke(s, ease(p) * .8 + p * .2);
  }
  // paper tooth: tiny gaps where the ink skips over the fibres
  ic.save(); ic.globalCompositeOperation = 'destination-out'; ic.globalAlpha = .55; ic.drawImage(tooth, 0, 0); ic.restore();
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = .28; ctx.filter = 'blur(2.5px)'; ctx.drawImage(inkC, 0, 0);
  ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.drawImage(inkC, 0, 0);
  ctx.restore();
  drawSeal(t);
  // fade in from paper on the first frames
  if (t < .3) { ctx.globalAlpha = 1 - t / .3; ctx.fillStyle = '#1c1a17'; ctx.fillRect(0, 0, S, S); ctx.globalAlpha = 1; }
}

return { render, END };
}
root.createCraneArt = createArt;
if (typeof module !== 'undefined') module.exports = createArt;
})(typeof window !== 'undefined' ? window : globalThis);
