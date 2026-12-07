// Parses figures/*.svg once at import, so the synchronous renderer needs no fetch and no generated file.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseFigure } from './rig.js';

const dir = fileURLToPath(new URL('./figures/', import.meta.url));
export const FIGURES = Object.fromEntries(
  readdirSync(dir).filter((f) => f.endsWith('.svg')).sort()
    .map((f) => [f.slice(0, -4), parseFigure(readFileSync(dir + f, 'utf8'), f.slice(0, -4))]));
