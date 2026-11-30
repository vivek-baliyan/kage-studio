// Style registry: each style bundles its cast, stage renderer, defs, overlay, scene transition and the moves it can't do.
// A video picks one with `style` (default 'kathputli').
import { CAST } from '../cast/index.js';
import { renderStage } from '../scene-stage.js';
import { DEFS, W, H } from '../kit/draw.js';
import { OPENING_CLIP } from '../kit/stage-set.js';
import { clothWipe } from '../effects.js';

export const STYLES = {
  kathputli: {
    name: 'kathputli', CAST, renderStage,
    defs: `${DEFS}<defs>${OPENING_CLIP}</defs>`,
    overlay: () => `<rect width="${W}" height="${H}" fill="url(#spot)"/>`,
    transition: clothWipe,
    unsupportedMoves: new Set(['press-in', 'pull-away', 'flip']),
  },
};

export function styleOf(data) {
  const name = data.style ?? 'kathputli';
  if (!Object.hasOwn(STYLES, name)) throw new Error(`unknown style '${name}' (known: ${Object.keys(STYLES).join(', ')})`);
  return STYLES[name];
}
