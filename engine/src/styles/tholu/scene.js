// Tholu stage: lit cloth screen > set pieces > booth actors > effects > front actors (jesters). No booth, no opening clip.
import { CAST } from './cast.js';
import { screen } from './screen.js';
import { composePose } from '../../moves.js';
import { resolveActions, resolveAnchor } from '../../timeline.js';
import { effectSvg } from '../../effects.js';
import { cameraAt } from '../../camera.js';

const ACCENT_MOVES = new Set(['effect', 'big-hit', 'aura-fire', 'release-arrow']);
const cache = new WeakMap();
const need = (id, sc) => CAST[id] ?? (() => { throw new Error(`scene ${sc}: unknown character '${id}'`); })();

function prepare(scene, ctx) {
  if (cache.has(scene)) return cache.get(scene);
  const earlier = (ctx.scenes ?? []).slice(0, ctx.index ?? 0).filter(s => s.type === 'stage').flatMap(s => resolveActions(s, ctx.timings, ctx.spans));
  const actions = resolveActions(scene, ctx.timings, ctx.spans);
  const actors = scene.cast.map(m => {
    const c = need(m.id, scene.id), mine = [...earlier, ...actions].filter(a => a.who === m.id);
    const base = c.base(m.mark, m.face ?? (m.mark < 960 ? 'right' : 'left'));
    return { c, poseAt: tt => composePose(base, mine, tt, c.tier) };
  });
  const set = (scene.set ?? []).map(s => { const c = need(s.id, scene.id), m = s.x;
    return c.draw({ ...c.base(m, s.face ?? (m < 960 ? 'right' : 'left')), ...(s.y !== undefined && { y: s.y }) }, 0, {}); });
  const shots = (scene.shots ?? [{ at: 'start', shot: 'wide' }]).map(s => ({
    t: resolveAnchor(s.at, scene, ctx.timings, ctx.spans) + (s.offset ?? 0), shot: s.shot, on: s.on, tier: s.on ? need(s.on, scene.id).tier : undefined,
  })).sort((a, b) => a.t - b.t);
  const p = { actors, shots, set, accents: actions.filter(a => ACCENT_MOVES.has(a.move)).map(a => a.t0) };
  cache.set(scene, p); return p;
}

export function renderTholuStage(scene, ctx, t) {
  const { actors, shots, accents, set } = prepare(scene, ctx);
  const poses = actors.map(a => a.poseAt(t));
  const subjects = Object.fromEntries(actors.map((a, i) => [a.c.id, [poses[i].x, poses[i].y]]));
  const events = { wrath: actors.some((a, i) => a.c.tier === 1 && poses[i].expr === 'raudra'), accent: accents.filter(x => x <= t).pop() ?? null };
  const dctx = { speaking: ctx.wordActive(t), speakingAt: ctx.wordActive, events };
  const draw = layer => actors.map((a, i) => ((a.c.layer ?? 'booth') === layer ? a.c.draw(poses[i], t, { ...dctx, poseAt: a.poseAt }) : '')).join('');
  let fx = '';
  actors.forEach((a, i) => { for (const e of poses[i].effects ?? []) {
    const from = [poses[i].x, poses[i].y - 160], target = e.args?.at ? subjects[e.args.at] : null;
    fx += effectSvg(e.kind, t, e.t0, from, target ? [target[0], target[1] - 120] : from);
  } });
  return { world: screen(t) + set.join('') + draw('booth') + fx + draw('front'), cam: cameraAt(shots, subjects, t) };
}
