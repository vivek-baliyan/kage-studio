// Cast registry. Add a character: create src/cast/<id>.js (default export {id, tier, name, base, draw}) and list it here.
import parshuram from './parshuram.js';
import ravan from './ravan.js';
import sutradhar from './sutradhar.js';
import drummer from './drummer.js';
import attendant from './attendant.js';

export const CAST = Object.fromEntries([parshuram, ravan, sutradhar, drummer, attendant].map(c => [c.id, c]));
export function tierOf(id) {
  const c = CAST[id];
  if (!c) throw new Error(`unknown character '${id}' (known: ${Object.keys(CAST).join(', ')})`);
  return c.tier;
}
