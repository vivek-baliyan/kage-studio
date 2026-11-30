import test from 'node:test'; import assert from 'node:assert/strict';
import { DEFS, hand, lids, head } from '../src/kit/draw.js';
import { dropCurtain } from '../src/kit/stage-set.js';
test('DEFS declares every pattern and filter the scenes use', () => {
  for (const id of ['mir','bandhani','frontcloth','cloth','wood','glow','bl2','bl3','bl4','spot','beam'])
    assert.match(DEFS, new RegExp(`id="${id}"`)); });
test('each mudra draws differently', () => {
  const k = ['open','fist','abhaya','varada','tarjani','namaskar','dhyana','ashirvad'].map(m => hand(0,0,m,'#e7a46a',1));
  assert.equal(new Set(k).size, k.length); assert.match(hand(0,0,'abhaya','#e7a46a',1), /#c4161c/); }); // kumkum dot
test('lids: 0 draws nothing, 1 draws a closed lash line', () => { assert.equal(lids(0,0,0,'#fff','p'), ''); assert.match(lids(0,0,1,'#fff','p'), /Q-20,1/); });
test('lid clip ids are unique per prefix', () => assert.notEqual(lids(0,0,.5,'#fff','a'), lids(0,0,.5,'#fff','b')));
test('raised drop curtain is fully above the opening', () => assert.match(dropCurtain(1), /translate\(0,-720\)/));
test('head draws a face', () => assert.ok(head(0,0,'#e7a46a',{}).length > 300));
