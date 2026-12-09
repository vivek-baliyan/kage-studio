// The 12 measured eases: t in [0,1] -> progress, f(0)=0, f(1)=1.
// Math copied from motionmaxxing runtime/motion.js (github.com/Tejashmakwana/motionmaxxing, commit 8c8ec0f,
// Copyright Tejas Makwana, Apache License 2.0), fitted to 4,288 moves in 53 professional motion moments.
const powerOut = p => t => 1 - Math.pow(1 - t, p);
const powerIn = p => t => Math.pow(t, p);
const expoOut = k => { const d = 1 - Math.exp(-k); return t => (1 - Math.exp(-k * t)) / d; };
const snapRamp = (w, tau) => { const n = w * (1 - Math.exp(-1 / tau)) + (1 - w); return t => (w * (1 - Math.exp(-t / tau)) + (1 - w) * t) / n; };
const snapOver = (A, ta, td) => { const f = t => (1 + A * Math.exp(-t / td)) * (1 - Math.exp(-t / ta)); const n = f(1); return t => f(t) / n; };
const spring = (c, om) => { const f = t => 1 - Math.exp(-c * t) * (Math.cos(om * t) + (c / om) * Math.sin(om * t)); const n = f(1); return t => f(t) / n; };
const smoothP = p => t => { const a = Math.pow(t, p), b = Math.pow(1 - t, p); return a / (a + b); };
const guard = f => t => (t <= 0 ? 0 : t >= 1 ? 1 : f(t));

export const EASE = {
  snapSettle: guard(snapRamp(0.942, 0.118)), // hero entry: most of the travel at once, soft tail
  softLand: guard(expoOut(3.41)),            // the workhorse landing: text, panels, strokes
  whip: guard(powerOut(2.52)),               // big fast decelerating move
  glide: guard(powerOut(1.7)),               // medium lands, list items, pushes
  cruise: guard(t => t),                     // linear: drift, bars, counters only
  softInOut: guard(smoothP(1.42)),           // colour and state ramps
  gentleIn: guard(powerIn(2.07)),            // fade-out starts, slow push into a cut
  accelExit: guard(powerIn(2.6)),            // the leaving curve
  crashOut: guard(powerIn(3.97)),            // hard acceleration into a cut
  popOver: guard(spring(2.67, 4.36)),        // overshoot 1.08 late; exception only
  crashIn: guard(snapOver(2.0, 0.19, 0.218)),// overshoot 1.18 early; exception only
  bounceHard: guard(spring(1.34, 5.07)),     // overshoot 1.48; exception only
};

// Typical length in frames @30 (motionmaxxing median per ease).
export const FRAMES = { snapSettle: 11, softLand: 12, whip: 7, glide: 10, cruise: 9, softInOut: 9, gentleIn: 9, accelExit: 13, crashOut: 17, popOver: 15, crashIn: 10, bounceHard: 22 };

export const OVERSHOOT = ['popOver', 'crashIn', 'bounceHard'];

// A measured curve from the ledger (measured.json) as an ease: progress sampled once per frame, ending at 1.
export const sampled = c => guard(t => { const x = t * (c.length - 1), i = Math.floor(x); return i >= c.length - 1 ? c.at(-1) : c[i] + (c[i + 1] - c[i]) * (x - i); });
// Every ledger row as an ease named ref:<id>, for a shot that copies a reference.
export const refEases = ledger => Object.fromEntries(ledger.map(r => ['ref:' + r.id, sampled(r.curve)]));
