// Motion grammar shared by every channel. Lessons from the 2026-12-03 skill test
// (engine/docs/reference/skill-test-2026-12-03.md; the motion-design and anidoodle skills won there):
//   - Things arriving decelerate (easeOut), things leaving accelerate (easeIn), things moving on screen use easeInOut.
//   - Never linear for spatial movement; never opacity alone for an important change (move it, scale it, or draw it).
//   - Each channel has one motion personality: a signature easing, three durations, one entrance. Use PROFILES,
//     not new numbers per scene, so every video on a channel moves the same way.
//   - A group enters as a stagger whose total stays under 0.5 s, so the eye reads one gesture, not a queue.
// Pure functions, u in 0..1 (clamped). Browser and Node.
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);                   // cubic: arrivals
export const easeIn = x => Math.pow(clamp01(x), 3);                             // cubic: exits
export const easeInOut = x => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const sine = x => (1 - Math.cos(Math.PI * clamp01(x))) / 2;              // calm: drifts, breathing, cloth
// Arrives, passes the mark by `over` (0.04 = 4 %) and settles. Paper and puppets 0.03-0.05, rigid UI 0.
export const settle = (x, over = 0.04) => {
  x = clamp01(x); if (!over || x === 1) return easeOut(x);
  const c = over * 25.6; // back-ease constant whose peak overshoot is ~`over`
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
};
// Progress of item i of n in a staggered entrance starting at t0, each item lasting dur, the whole group within total s.
export const stagger = (t, t0, i, n, dur, total = 0.5) => {
  const gap = n > 1 ? Math.min(dur / 3, Math.max(0, total - dur) / (n - 1)) : 0;
  return clamp01((t - t0 - i * gap) / dur);
};

// One personality per channel. ease: the signature easing; dur: [fast, base, slow] in s;
// entrance: how an element arrives; over: overshoot on arrival; pulse: scale kick on a beat for "pulse": "beat" scenes; ambient: the slow motion that keeps a frame alive.
export const PROFILES = {
  // Code, comic panels, terminals: snappy, decisive, rigid UI with a little punch on the claim.
  thecodeshinobi: { ease: 'easeOut', dur: [0.18, 0.35, 0.6], entrance: 'slide 40 px + scale 0.96 -> 1', over: 0, punch: 0.06, ambient: 'cursor blink until the end hold, panel drift 0.2-0.5 %/s', pulse: 0.012 },
  // Folk-art puppets and painted paper: calm and weighted, things are drawn or lowered in, never popped.
  'katha-shankh': { ease: 'sine', dur: [0.4, 0.8, 1.4], entrance: 'drawn in stroke order, or lowered on strings', over: 0.04, punch: 0, ambient: 'puppet sway, lamp flicker, dust; a slow camera push', pulse: 0.006 },
};
export const profile = channel => PROFILES[channel] ?? PROFILES.thecodeshinobi;
