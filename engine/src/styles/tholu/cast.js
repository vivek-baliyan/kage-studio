// Tholu cast registry: one entry per hand-drawn figure in figures/.
import { FIGURES } from './build-figures.mjs';
import { makeTholuFigure } from './puppet.js';

// SCALE: figures are drawn about 600 tall in pose units; on screen they stand about 70% of frame height.
const SCALE = 1.25, fig = (o) => makeTholuFigure({ scale: SCALE, ...o, figure: FIGURES[o.id] });
export const CAST = Object.fromEntries([
  fig({ id: 'ketigadu', tier: 3, name: 'केतिगाडु', layer: 'front', speaker: true, mark: 390 }),
  fig({ id: 'bangarakka', tier: 3, name: 'बंगारक्का', layer: 'front', mark: 1495 }),
].map(c => [c.id, c]));
