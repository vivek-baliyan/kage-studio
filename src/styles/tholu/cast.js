// Tholu cast registry: one entry per hand-drawn figure in figures/.
import { FIGURES } from './figures.gen.js';
import { makeTholuFigure } from './puppet.js';

const fig = (o) => makeTholuFigure({ ...o, figure: FIGURES[o.id] });
export const CAST = Object.fromEntries([
  fig({ id: 'ketigadu', tier: 3, name: 'केतिगाडु', layer: 'front', speaker: true, mark: 230 }),
  fig({ id: 'bangarakka', tier: 3, name: 'बंगारक्का', layer: 'front', mark: 1690 }),
].map(c => [c.id, c]));
