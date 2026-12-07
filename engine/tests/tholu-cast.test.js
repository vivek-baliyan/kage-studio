import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAST } from '../src/styles/tholu/cast.js';
import { FIGURES } from '../src/styles/tholu/build-figures.mjs';
import { cameraAt } from '../src/camera.js';

// Figure-unit bounding box of every filled outline point (clipped stroke patterns skipped), through each part's baked matrix. Rest arms differ a little from the drawing: margin.
function bbox(fig, margin = 25) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of Object.values(fig.parts)) {
    const m = p.svg.match(/^<g transform="matrix\(([^)]*)\)">/)[1].split(' ').map(Number);
    for (const [, d] of p.svg.matchAll(/<path class="\w+"(?: fill="#\w+")? d="(M[-\d. LMZ]*)"/g)) {
      const n = d.match(/-?[\d.]+/g).map(Number);
      for (let i = 0; i + 1 < n.length; i += 2) {
        const x = m[0] * n[i] + m[2] * n[i + 1] + m[4], y = m[1] * n[i] + m[3] * n[i + 1] + m[5];
        b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
      }
    }
  }
  return [b[0] - margin, b[1] - margin, b[2] + margin, b[3] + margin];
}

test('jesters stand about 70% of frame height and wide, locked and push shots never crop them sideways', () => {
  for (const id of ['ketigadu', 'bangarakka']) {
    const c = CAST[id], fig = FIGURES[id], tp = fig.parts.torso.pin, p = c.base(), s = c.draw(p, 0, {}).match(/scale\(([\d.]+)\)/)[1] * 1;
    const [x0, y0, x1, y1] = bbox(fig), m = p.facing === 'left' ? -1 : 1;
    const xs = [p.x + m * s * (x0 - tp[0]), p.x + m * s * (x1 - tp[0])], L = Math.min(...xs), R = Math.max(...xs);
    const h = s * (y1 - y0 - 50);
    assert.ok(h > 0.62 * 1080 && h < 0.78 * 1080, `${id} height ${h}`);
    const top = p.y + s * (y0 - tp[1]);
    const views = [[0, 'wide'], [5.99, 'wide'], [0, 'locked'], [0, 'push'], [5.99, 'push']].map(([t, shot]) => cameraAt([{ t: 0, shot, on: id }], { [id]: [p.x, p.y] }, t));
    for (const v of views) {
      const hw = 960 / v.s, hh = 540 / v.s;
      assert.ok(L >= v.fx - hw && R <= v.fx + hw, `${id} cropped sideways at s ${v.s}: [${L}, ${R}] vs [${v.fx - hw}, ${v.fx + hw}]`);
      if (v.s < 1.4) assert.ok(top >= v.fy - hh, `${id} head cropped at s ${v.s}: ${top}`);
    }
  }
});
