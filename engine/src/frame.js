// One full video frame as an <svg> string: picks the scene for time t, applies its camera, adds the cloth wipe
// at scene cuts and the captions. data = { scenes, lines, timings, spans?, intro?, tail? }.
import { W, H } from './kit/draw.js';
import { styleOf } from './styles/index.js';
import { sceneSpans } from './timeline.js';
import { captionGroups, renderCaptions } from './captions.js';
import { renderEvidence } from './scene-evidence.js';
import { renderCinema, CINEMA_DEFS } from './scene-cinema.js';

const prepared = new WeakMap();
function prep(data) {
  if (prepared.has(data)) return prepared.get(data);
  const spans = data.spans ?? sceneSpans(data, data.timings);
  const groups = captionGroups(data.lines, data.timings);
  const wordActive = t => data.timings.some(w => t >= w.start && t < w.end);
  const p = { spans, groups, wordActive, cuts: spans.slice(1).map(s => s.start), evidence: null };
  prepared.set(data, p); return p;
}

export function renderVideoFrame(data, t) {
  const style = styleOf(data), p = prep(data);
  let k = p.spans.findIndex(s => t >= s.start && t < s.end); if (k < 0) k = p.spans.length - 1;
  const scene = data.scenes[k], span = p.spans[k];
  const ctx = { scenes: data.scenes, index: k, timings: data.timings, spans: p.spans, lines: data.lines, isFirst: k === 0, wordActive: p.wordActive, start: span.start, end: span.end };
  let inner;
  const cinema = scene.type === 'stage' && scene.beats;
  if (cinema) {
    inner = renderCinema(scene, ctx, t);
  } else if (scene.type === 'stage') {
    const { world, cam } = style.renderStage(scene, ctx, t);
    inner = `<g transform="translate(960,540) scale(${cam.s}) translate(${-cam.fx},${-cam.fy})">${world}</g>${style.overlay(t)}`;
  } else if (scene.type === 'evidence') {
    inner = renderEvidence(scene, ctx, t);
  } else throw new Error(`scene ${scene.id}: unknown scene type '${scene.type}'`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${style.defs}${cinema ? CINEMA_DEFS : ''}${inner}${cinema ? '' : style.transition(t, p.cuts)}${renderCaptions(p.groups, t)}</svg>`;
}
