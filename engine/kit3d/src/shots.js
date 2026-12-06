// Camera shots. A shot is a list of keys [time, [x,y,z] position, [x,y,z] look-at]; the camera glides
// through them on a smooth curve. Where one shot ends and the next begins is a hard cut.
import * as THREE from 'three';
import { clamp } from './util.js';

/**
 * shots: [[key, key, …], …]; each shot's first key time is its cut-in.
 * wobble: [x amp, y amp] of the slow hand-held drift (0 to turn off).
 * still: [[from, to], …] windows with no drift (hold, turn, crash in cam.js); it fades out over the 0.2 s before
 * each window and back in over the 0.2 s after. Without windows nothing changes.
 * Returns apply(camera, t).
 */
export function makeShots(shots, { wobble = [.05, .035], still = [] } = {}) {
  const calm = t => { let k = 0; for (const [a, b] of still) k = Math.max(k, clamp((t - a + .2) / .2) * clamp((b + .2 - t) / .2)); return 1 - k; };
  const S = shots.map(K => ({
    K, start: K[0][0],
    pos: new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(...k[1])), false, 'centripetal'),
    look: new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(...k[2] ?? k[1])), false, 'centripetal'),
  }));
  const at = t => {
    let s = S[0]; for (const x of S) if (t >= x.start) s = x;
    const K = s.K; if (K.length === 1) return { p: s.pos.points[0], l: s.look.points[0] };
    let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const u = (i + clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0]))) / (K.length - 1);
    return { p: s.pos.getPoint(u), l: s.look.getPoint(u) };
  };
  const tmp = new THREE.Vector3();
  const apply = (camera, t) => {
    const c = at(t), w = still.length ? calm(t) : 1;
    camera.position.copy(c.p).add(tmp.set(w * wobble[0] * Math.sin(t * .7), w * wobble[1] * Math.sin(t * .93 + 1), 0));
    camera.lookAt(c.l);
  };
  apply.at = at;
  apply.cuts = S.slice(1).map(s => s.start);
  return apply;
}
