// String physics for tier-3 puppets (ported from spike/motion2-part.js). A puppet hangs from its bar on a
// rope (max-length constraint), lands on its floor, swings, and its arms are two-segment pendulums pulled
// by hand strings. Fixed 1/240 s steps; seeking forward steps only the gap, seeking back resets to t=0.
const GRAV = 2400, DT = 1 / 240;
const P2 = (x, y) => ({ x, y, px: x, py: y });
function stick(p, q, L, maxOnly) {
  const dx = q[0] - p.x, dy = q[1] - p.y, d = Math.hypot(dx, dy) || 1e-6;
  if (maxOnly && d <= L) return;
  p.x += dx * (d - L) / d; p.y += dy * (d - L) / d;
}
function integ(p, damp) {
  const vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
  p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + GRAV * DT * DT;
}

export function createStringPuppet({ stand, barY, ua = 72, fa = 66, shoulderW = 52, shoulderY = -96 }) {
  let s = null, simT = 0;
  const shoulder = side => { const r = s.rot, lx = side * shoulderW, ly = shoulderY + s.squash * 40;
    return [s.R.x + lx * Math.cos(r) - ly * Math.sin(r), s.R.y + lx * Math.sin(r) + ly * Math.cos(r)]; };
  function reset(control) {
    const c = control(0), R = P2(c.x, stand);
    s = { R, rot: 0, vrot: 0, squash: 0, vsq: 0, arms: [] };
    for (const side of [-1, 1]) {
      const sh = [R.x + side * shoulderW, R.y + shoulderY], e = P2(sh[0] + side * 8, sh[1] + ua), h = P2(sh[0] + side * 12, sh[1] + ua + fa);
      const a = side < 0 ? c.aL : c.aR, anc = [c.x + a[0], c.y + a[1]];
      s.arms.push({ s: side, e, h, rope: Math.hypot(h.x - anc[0], h.y - anc[1]) + 30 });
    }
    simT = 0;
  }
  function step(t, control) {
    const c = control(t), R = s.R, vy0 = (R.y - R.py) / DT;
    integ(R, 0.99);
    for (let i = 0; i < 4; i++) stick(R, [c.x, c.y], stand - barY, true);
    R.x += (c.x - R.x) * 0.02;                                     // hangs, so it trails the bar
    const floor = stand + (c.sink ?? 0);
    if (R.y > floor) { R.y = floor; R.py = R.y; if (vy0 > 300) s.vsq += vy0 * 0.00035; }
    const vx = (R.x - R.px) / DT;
    s.vrot += (Math.max(-0.3, Math.min(0.3, -vx * 0.0004)) - s.rot) * 60 * DT - s.vrot * 8 * DT; s.rot += s.vrot * DT;
    s.vsq += -s.squash * 220 * DT - s.vsq * 9 * DT; s.squash += s.vsq * DT;
    for (const a of s.arms) {
      integ(a.e, 0.985); integ(a.h, 0.985);
      const an = a.s < 0 ? c.aL : c.aR, A = [c.x + an[0], c.y + an[1]], sh = shoulder(a.s);
      for (let i = 0; i < 8; i++) { stick(a.e, sh, ua); stick(a.h, [a.e.x, a.e.y], fa); stick(a.h, A, a.rope, true); stick(a.h, sh, ua + fa - 4, true); }
    }
  }
  return {
    at(t, control) {
      if (!s || t < simT - 1e-9) reset(control);
      while (simT + DT <= t + 1e-9) { simT += DT; step(simT, control); }
      return { R: { x: s.R.x, y: s.R.y }, rot: s.rot, squash: s.squash,
        arms: s.arms.map(a => ({ s: a.s, e: { x: a.e.x, y: a.e.y }, h: { x: a.h.x, y: a.h.y }, sh: shoulder(a.s) })) };
    },
  };
}
