import test from 'node:test'; import assert from 'node:assert/strict';
import { CAST, tierOf } from '../src/cast/index.js';
const ctx = (speaking = false) => ({ speaking, beatT: 0, events: {} });
test('tiers', () => assert.deepEqual(['parshuram','ravan','sutradhar','drummer','attendant'].map(tierOf), [1,2,3,3,3]));
test('unknown character is a clear error', () => assert.throws(() => tierOf('nobody'), /unknown character 'nobody'/));
test('tier-1 draw never contains a back view or open mouth', () => {
  const p = CAST.parshuram; const svg = p.draw(p.base(740), 10, ctx(true));
  assert.doesNotMatch(svg, /data-part="back-head"|data-part="mouth-open"/); });
test('tier-1 halo is drawn once lit', () => { const p = CAST.parshuram;
  assert.match(p.draw({ ...p.base(740), halo: 1, haloT0: 0 }, 5, ctx()), /data-part="halo"/); });
test('sutradhar opens his mouth only while speaking, on 8 fps', () => {
  const s = CAST.sutradhar, pose = s.base(150);
  assert.match(s.draw(pose, 3.0, ctx(true)), /data-part="mouth-open"/);
  assert.doesNotMatch(s.draw(pose, 3.0, ctx(false)), /data-part="mouth-open"/); });
test('every cast drawing is a non-empty svg fragment', () => {
  for (const c of Object.values(CAST)) assert.ok(c.draw(c.base(800), 5, ctx()).length > 200, c.id); });
test('new cast tiers', () => assert.deepEqual(['ram','pulastya','jamadagni','kartavirya'].map(tierOf), [1,1,1,2]));
test('Ram draws a bow once it is drawn', () => { const r = CAST.ram;
  assert.match(r.draw({ ...r.base(1150), prop:{ kind:'bow', angle:-90 } }, 5, ctx()), /data-part="bow"/); });
test('Kartavirya has many arms', () => assert.ok((CAST.kartavirya.draw(CAST.kartavirya.base(1150), 5, ctx()).match(/data-part="extra-arm"/g) ?? []).length >= 8));
