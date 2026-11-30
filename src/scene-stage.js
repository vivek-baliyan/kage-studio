// Stage scene: booth set + cast (posed by composed moves) + light effects, back to front.
// Layers: backdrop (camera blur) > beam > booth actors (clipped to #opening) > effects > drop curtain (first scene)
// > side curtains > front actors (e.g. drummer) > valance, posts, ledge, diyas > outside actors (sutradhar).
import { CAST, tierOf } from './cast/index.js';
import { composePose } from './moves.js';
import { resolveActions, resolveAnchor } from './timeline.js';
import { ease, win } from './kit/ease.js';
import { FLOOR } from './kit/draw.js';
import { backdrop, valance, post, curtain, ledgeAndFront, diyas, dropCurtain } from './kit/stage-set.js';
import { effectSvg } from './effects.js';
import { cameraAt } from './camera.js';

const ACCENT_MOVES = new Set(['effect', 'big-hit', 'aura-fire', 'release-arrow']);
const cache = new WeakMap();

function prepare(scene, ctx) {
  if (cache.has(scene)) return cache.get(scene);
  // Continuity: actors keep what they did in earlier stage scenes (a mudra held, a prop raised, a halo lit).
  const earlier = (ctx.scenes ?? []).slice(0, ctx.index ?? 0).filter(s => s.type === 'stage').flatMap(s => resolveActions(s, ctx.timings, ctx.spans));
  const actions = resolveActions(scene, ctx.timings, ctx.spans);
  const actors = scene.cast.map(m => {
    const c = CAST[m.id]; if (!c) throw new Error(`scene ${scene.id}: unknown character '${m.id}'`);
    const mine = [...earlier, ...actions].filter(a => a.who === m.id), base = c.base(m.mark);
    return { c, poseAt: tt => composePose(base, mine, tt, c.tier) };
  });
  const shots = (scene.shots ?? [{ at: 'start', shot: 'wide' }]).map(s => ({
    t: resolveAnchor(s.at, scene, ctx.timings, ctx.spans) + (s.offset ?? 0), shot: s.shot, on: s.on, tier: s.on ? tierOf(s.on) : undefined,
  })).sort((a, b) => a.t - b.t);
  const accents = actions.filter(a => ACCENT_MOVES.has(a.move)).map(a => a.t0);
  const p = { actions, actors, shots, accents };
  cache.set(scene, p); return p;
}

export function renderStage(scene, ctx, t) {
  const { actors, shots, accents } = prepare(scene, ctx);
  const poses = actors.map(a => a.poseAt(t));
  const subjects = Object.fromEntries(actors.map((a, i) => [a.c.id, [poses[i].x, poses[i].y]]));
  const events = { wrath: actors.some((a, i) => a.c.tier === 1 && poses[i].expr === 'raudra'),
    accent: accents.filter(x => x <= t).pop() ?? null };
  const dctx = { speaking: ctx.wordActive(t), speakingAt: ctx.wordActive, events };
  const draw = layer => actors.map((a, i) => ((a.c.layer ?? 'booth') === layer ? a.c.draw(poses[i], t, { ...dctx, poseAt: a.poseAt }) : '')).join('');
  let fx = '';
  actors.forEach((a, i) => { for (const e of poses[i].effects ?? []) {
    const from = [poses[i].x, poses[i].y - 160], target = e.args?.at ? subjects[e.args.at] : null;
    fx += effectSvg(e.kind, t, e.t0, from, target ? [target[0], target[1] - 120] : from);
  } });
  const cam = cameraAt(shots, subjects, t);
  let w = `<rect x="-500" y="-500" width="2920" height="2080" fill="#1e0a08"/>`;
  w += `<g filter="${cam.blur ? `url(#bl${cam.blur})` : ''}">${backdrop()}</g>`;
  w += `<path d="M760,150 L540,${FLOOR} H1380 L1160,150Z" fill="url(#beam)"/>`;
  w += `<g clip-path="url(#opening)">${draw('booth')}${fx}</g>`;
  if (ctx.isFirst) w += dropCurtain(ease(win(t, 0.6, 2.4)));
  w += curtain(-1) + curtain(1) + draw('front') + valance() + post(260) + post(1560) + ledgeAndFront() + diyas() + draw('outside');
  return { world: w, cam };
}
