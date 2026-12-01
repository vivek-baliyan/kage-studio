// Cast registry. Add a character: create src/cast/<id>.js (default export {id, tier, name, base, draw}) and list it here.
import parshuram from './parshuram.js';
import ravan from './ravan.js';
import sutradhar from './sutradhar.js';
import drummer from './drummer.js';
import attendant from './attendant.js';
import ram from './ram.js';
import pulastya from './pulastya.js';
import jamadagni from './jamadagni.js';
import kartavirya from './kartavirya.js';

export const CAST = Object.fromEntries([parshuram, ravan, sutradhar, drummer, attendant, ram, pulastya, jamadagni, kartavirya].map(c => [c.id, c]));
export function tierOf(id) {
  const c = CAST[id];
  if (!c) throw new Error(`unknown character '${id}' (known: ${Object.keys(CAST).join(', ')})`);
  return c.tier;
}
