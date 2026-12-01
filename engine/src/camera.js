// Camera grammar (spec §7 stage 5). Shots: wide, push, follow, close, crash, locked. Crash is refused on tier-1
// subjects (falls back to push). push/close keep scale >= 1.7 so the subject fills >= 1/3 of the frame height.
import { lerp, ease, win, clamp } from './kit/ease.js';

export function clampView(c) {
  if (c.s <= 1.4) return c;
  const hw = 960 / c.s, hh = 540 / c.s;
  return { ...c, fx: clamp(c.fx, 260 + hw, 1660 - hw), fy: clamp(c.fy, 60 + hh, 1076 - hh) };
}

// shots: [{t, shot, on?, tier?}] sorted by t; subjects: {id: [x, y]} (y = waist line).
export function cameraAt(shots, subjects, t) {
  let i = 0; for (let k = 0; k < shots.length; k++) if (shots[k].t <= t) i = k;
  const sh = shots[i] ?? { t: 0, shot: 'wide' }, end = shots[i + 1]?.t ?? sh.t + 6, u = ease(win(t, sh.t, end));
  const [x, y] = subjects[sh.on] ?? [960, 590];
  const kind = sh.shot === 'crash' && sh.tier === 1 ? 'push' : sh.shot;
  let c;
  switch (kind) {
    case 'push':   c = { s: lerp(1.7, 2.05, u), fx: x + 20, fy: y - 170, blur: 3 }; break;
    case 'follow': c = { s: 1.5, fx: x, fy: y - 140, blur: 2 }; break;
    case 'close':  c = { s: lerp(1.75, 1.9, u), fx: x, fy: y - 120, blur: 3 }; break;
    case 'crash':  c = { s: 1.8 * (1 + 0.2 * Math.exp(-(t - sh.t) * 7)), fx: x, fy: y - 120, blur: 3 }; break;
    case 'locked': c = { s: 1.15, fx: 900, fy: 560, blur: 0 }; break;
    default:       c = { s: lerp(1, 1.1, u), fx: lerp(960, 900, u), fy: 540, blur: 0 };          // wide: audience seat, slow push
  }
  return clampView(c);
}
