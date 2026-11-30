// One full video frame as an <svg> string: picks the scene for time t, applies its camera, adds the cloth wipe
// at scene cuts and the captions. data = { scenes, lines, timings, spans?, intro?, tail? }.
import { DEFS, W, H } from './kit/draw.js';
import { OPENING_CLIP } from './kit/stage-set.js';
import { sceneSpans } from './timeline.js';
import { captionGroups, renderCaptions } from './captions.js';
import { clothWipe } from './effects.js';
import { renderStage } from './scene-stage.js';

const prepared = new WeakMap();
function prep(data) {
  if (prepared.has(data)) return prepared.get(data);
  const spans = data.spans ?? sceneSpans(data, data.timings);
  const groups = captionGroups(data.lines, data.timings);
  const wordActive = t => data.timings.some(w => t >= w.start && t < w.end);
  const p = { spans, groups, wordActive, cuts: spans.slice(1).map(s => s.start), evidence: null };
  prepared.set(data, p); return p;
}
export function registerEvidenceRenderer(fn) { evidenceRenderer = fn; }
let evidenceRenderer = null;

export function renderVideoFrame(data, t) {
  const p = prep(data);
  let k = p.spans.findIndex(s => t >= s.start && t < s.end); if (k < 0) k = p.spans.length - 1;
  const scene = data.scenes[k], span = p.spans[k];
  const ctx = { scenes: data.scenes, index: k, timings: data.timings, spans: p.spans, lines: data.lines, isFirst: k === 0, wordActive: p.wordActive, start: span.start, end: span.end };
  let inner;
  if (scene.type === 'stage') {
    const { world, cam } = renderStage(scene, ctx, t);
    inner = `<g transform="translate(960,540) scale(${cam.s}) translate(${-cam.fx},${-cam.fy})">${world}</g><rect width="${W}" height="${H}" fill="url(#spot)"/>`;
  } else if (scene.type === 'evidence') {
    if (!evidenceRenderer) throw new Error(`scene ${scene.id}: evidence renderer not registered`);
    inner = evidenceRenderer(scene, ctx, t);
  } else throw new Error(`scene ${scene.id}: unknown scene type '${scene.type}'`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${DEFS}<defs>${OPENING_CLIP}</defs>${inner}${clothWipe(t, p.cuts)}${renderCaptions(p.groups, t)}</svg>`;
}
