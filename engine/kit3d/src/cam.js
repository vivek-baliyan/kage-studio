// Camera presets (master plan 1.7b) aimed at named stations, compiled to meta.shots keys, so shots.js is unchanged.
// Pure (no THREE): the page (main.js) and the engine (validate, tests) both compile the same plan.
//
// In scene3d.js, meta may be a function of the cue (cue.js) and the presets:
//   export const meta = ({ at, end, span, cam }) => ({
//     duration: at('end', .4),
//     stations: { desk: { look: [0, .3, 0], from: [0, .6, 7] }, key: { look: [...], from: [...] } },
//     moves: [cam.wide('desk', 0), cam.travel('key', at('key')), cam.hold('key', at('leaked'), at('so'), { read: 'TEXT' })],
//   });
// Each move starts at a time (a word anchor) and lasts until its `to`, or the next move, or the end:
//   wide(st, from, to?, { push = .10 })     the whole world with a slow push (10 % over the move)
//   travel(st, from, { dur = .8 })          glide from where the camera is to st's frame (0.6–1.0 s, ease in-out)
//   push(st, from, to?, { rate = .045 })    slow push-in on what is said (3–6 % a second)
//   turn(st, from, to?, { deg = 20, object = st, push = 0 })   the object turns (<= 30°), the camera stays; scene3d.js
//                                           reads the angle with kit.turn(object, t)
//   hold(st, from, to?, { read })           stopped, no drift: a proof beat, at least its reading time
//   crash(st, from, { dur = .25, punch = .06 })  the one fast push that settles (the claim), once per video
//   cut(st, from)                           a hard cut to st's frame (only to change world, at most 10 per Short)
// wide, push, turn, hold and crash act on the station the camera is already at; travel or cut moves it.
// hold, turn and crash switch the hand-held drift off (meta.camera.still windows, read by shots.js).
// Free coordinates stay possible: a meta with `shots` and no `moves` is used as it is.
export const MOVES = ['wide', 'travel', 'push', 'turn', 'hold', 'crash', 'cut'];

export const cam = {
  wide: (station, from, to, o = {}) => ({ move: 'wide', station, from, to, ...o }),
  travel: (station, from, o = {}) => ({ move: 'travel', station, from, ...o }),
  push: (station, from, to, o = {}) => ({ move: 'push', station, from, to, ...o }),
  turn: (station, from, to, o = {}) => ({ move: 'turn', station, from, to, ...o }),
  hold: (station, from, to, o = {}) => ({ move: 'hold', station, from, to, ...o }),
  crash: (station, from, o = {}) => ({ move: 'crash', station, from, ...o }),
  cut: (station, from, o = {}) => ({ move: 'cut', station, from, ...o }),
};

const inOut = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const out = k => 1 - Math.pow(1 - k, 3);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const r4 = v => Math.round(v * 1e4) / 1e4;
// p moved toward l so its distance is s times what it was
const scaleTo = (pose, s) => ({ p: pose.l.map((v, i) => v + (pose.p[i] - v) * s), l: pose.l });
const STEP = .05;   // seconds between compiled keys: dense enough that the spline follows the easing
const STILL = ['hold', 'turn', 'crash'];

/** Compiles meta.moves against meta.stations into { shots, still, turns, plan }. Throws on a plan that cannot run. */
export function compileMoves({ moves, stations = {}, duration }) {
  if (!moves?.length) throw new Error('meta.moves is empty');
  const frame = name => { const s = stations[name]; if (!s?.look || !s?.from) throw new Error(`station '${name}' is not in meta.stations (needs look and from)`); return { p: [...s.from], l: [...s.look] }; };
  const shots = [], still = [], turns = [], plan = [];
  let shot = null, cur = null, at = null;
  const key = (t, pose) => {
    if (shot.length && t <= shot.at(-1)[0] + 1e-6) { shot[shot.length - 1] = [shot.at(-1)[0], pose.p.map(r4), pose.l.map(r4)]; return; }
    shot.push([r4(t), pose.p.map(r4), pose.l.map(r4)]);
  };
  const glide = (a, b, f) => { const n = Math.max(1, Math.ceil((b - a) / STEP)); for (let i = 0; i <= n; i++) key(a + (b - a) * i / n, f(i / n)); };
  const startShot = (t, pose) => { shot = []; shots.push(shot); cur = pose; key(t, pose); };

  moves.forEach((m, k) => {
    if (!MOVES.includes(m.move)) throw new Error(`move ${k + 1}: '${m.move}' is not one of ${MOVES.join(', ')}`);
    if (typeof m.from !== 'number' || Number.isNaN(m.from)) throw new Error(`move ${k + 1} (${m.move} ${m.station}): no start time`);
    if (at != null && m.from < at - 1e-6) throw new Error(`move ${k + 1} (${m.move} ${m.station}) starts at ${m.from} s, before the move before it ends (${r4(at)} s)`);
    const next = moves[k + 1]?.from ?? duration;
    if (!shot) {
      if (m.move === 'travel') throw new Error(`the first move is travel; start with wide, cut or hold so the camera has a place to start`);
      startShot(0, frame(m.station)); cur.station = m.station;
    } else if (!['travel', 'cut'].includes(m.move) && m.station !== cur.station) {
      throw new Error(`move ${k + 1}: ${m.move} on '${m.station}' but the camera is at '${cur.station}'; travel or cut there first`);
    }
    // rest at the current pose up to the move
    if (m.move !== 'cut') key(m.from, cur);
    const from = m.from, pose0 = cur;
    let to;
    switch (m.move) {
      case 'cut': if (k > 0) { key(from, cur); startShot(from, frame(m.station)); } to = from; break;   // the old shot rests up to the cut; a first cut is just the opening frame
      case 'travel': { to = from + (m.dur ?? .8); const b = frame(m.station); glide(from, to, u => ({ p: mix(pose0.p, b.p, inOut(u)), l: mix(pose0.l, b.l, inOut(u)) })); cur = b; break; }
      case 'crash': { to = from + (m.dur ?? .25); const s = 1 - (m.punch ?? .06); glide(from, to, u => scaleTo(pose0, 1 - (1 - s) * out(u))); cur = scaleTo(pose0, s); break; }
      default: {
        to = m.to ?? next;
        if (!(to > from)) throw new Error(`move ${k + 1} (${m.move} ${m.station}) ends at ${to} s, not after it starts (${from} s)`);
        const s = m.move === 'wide' ? 1 - (m.push ?? .1) : m.move === 'push' ? 1 - (m.rate ?? .045) * (to - from) : m.move === 'turn' ? 1 - (m.push ?? 0) * (to - from) : 1;
        glide(from, to, u => scaleTo(pose0, 1 - (1 - s) * inOut(u))); cur = scaleTo(pose0, s);
        if (m.move === 'turn') turns.push({ object: m.object ?? m.station, from, to, deg: m.deg ?? 20 });
      }
    }
    cur.station = m.station; at = to;
    if (STILL.includes(m.move)) still.push([from, m.move === 'crash' ? (m.to ?? next) : to]);
    plan.push({ move: m.move, station: m.station, from, to: m.move === 'cut' ? from : to, ...(m.read ? { read: m.read } : {}), ...(m.dur ? { dur: m.dur } : {}), ...(m.rate ? { rate: m.rate } : {}), ...(m.deg != null ? { deg: m.deg } : {}) });
  });
  if (duration != null) key(Math.max(duration, at), cur);
  return { shots, still, turns, plan };
}

/** The angle (radians) an object has turned by time t: the sum of its turn moves, each eased in-out. */
export function turnAt(turns = [], object, t) {
  let a = 0;
  for (const m of turns) if (m.object === object) a += m.deg * Math.PI / 180 * inOut(clamp((t - m.from) / (m.to - m.from)));
  return a;
}

/**
 * The meta a scene3d.js module stands for: meta itself, or meta({ at, end, span, cam, voiceEnd }) when it is a
 * function, then moves compiled to shots. cue: makeCue(...) from cue.js. stations: the channel's world frames
 * (world-shinobi.js), passed to the function and used under meta.stations. Adds meta.anchored (meta is a function).
 */
export function resolveMeta(raw, cue, { stations = {} } = {}) {
  const anchored = typeof raw === 'function';
  const m = { duration: 12, ...(anchored ? raw({ at: cue.at, end: cue.end, span: cue.span, voiceEnd: cue.voiceEnd, cam, stations }) : raw) };
  if (m.moves) {
    m.stations = { ...stations, ...m.stations };
    const c = compileMoves(m);
    m.shots = c.shots; m.turns = c.turns; m.plan = c.plan;
    m.camera = { ...m.camera, still: [...(m.camera?.still ?? []), ...c.still] };
  }
  return Object.assign(m, { anchored });
}
