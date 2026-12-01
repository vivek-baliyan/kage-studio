// Timing and geometry helpers shared by moves, cast, camera and effects. Pure functions.
export const lerp = (a, b, u) => a + (b - a) * u;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const ease = u => u * u * (3 - 2 * u);                                  // smoothstep
export const win = (t, a, b) => clamp((t - a) / (b - a), 0, 1);                // 0..1 across [a,b]
export const bump = (t, a, b) => Math.sin(Math.PI * win(t, a, b));             // 0 -> 1 -> 0
export const back = u => { const c = 1.7; return u >= 1 ? 1 : 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; }; // overshoot
export const L2 = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
export const tremor = (t, s, a = 1) => [a * (2.5 * Math.sin(t * 2.1 + s) + 1.5 * Math.sin(t * 3.7 + 2 * s)), a * 2 * Math.sin(t * 2.9 + s)];
export const step8 = t => Math.floor(t * 8) / 8;                               // performance beats on 8 fps

// Two-bone IK: shoulder -> hand target; elbow bends to the outward side (side -1 left, +1 right).
export function ik(sh, tg, side, ua = 72, fa = 66) {
  const dx = tg[0] - sh[0], dy = tg[1] - sh[1];
  const d = clamp(Math.hypot(dx, dy), 12, ua + fa - 1);
  const a = Math.atan2(dy, dx), A = Math.acos(clamp((ua * ua + d * d - fa * fa) / (2 * ua * d), -1, 1));
  const e1 = [sh[0] + ua * Math.cos(a + A), sh[1] + ua * Math.sin(a + A)];
  const e2 = [sh[0] + ua * Math.cos(a - A), sh[1] + ua * Math.sin(a - A)];
  return { e: side * (e1[0] - sh[0]) > side * (e2[0] - sh[0]) ? e1 : e2, h: [sh[0] + Math.cos(a) * d, sh[1] + Math.sin(a) * d] };
}
