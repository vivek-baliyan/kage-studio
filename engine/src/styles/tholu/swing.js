// Free swing for loose limbs: damped springs kicked by the figure's own acceleration (the stick moves, limbs lag).
// Fixed 1/240 s steps; seeking forward steps only the gap, seeking back resets to t = 0 (same contract as createStringPuppet).
const DT = 1 / 240, W2 = [90, 60, 40], KICK = [0.012, 0.02, 0.03];  // thigh, shin, fore: stiffness, drive gain (rad per px/s^2 x k)
export function createSwing({ k = 0.9, damp = 0.985 } = {}) {
  let a, v, n, pv, px;
  const reset = (drive) => { a = [0, 0, 0]; v = [0, 0, 0]; n = 0; px = drive(0).x; pv = 0; };
  return {
    at(t, drive) {
      const target = Math.floor(t / DT + 1e-6);
      if (!a || target < n) reset(drive);
      while (n < target) {
        n++;
        const x = drive(n * DT).x, vx = (x - px) / DT, ax = (vx - pv) / DT;
        px = x; pv = vx;
        for (let i = 0; i < 3; i++) {
          v[i] = (v[i] + (-W2[i] * a[i] - ax * KICK[i] * k) * DT) * damp;
          a[i] += v[i] * DT;
        }
      }
      return { thigh: a[0], shin: a[1], fore: a[2] };
    },
  };
}
