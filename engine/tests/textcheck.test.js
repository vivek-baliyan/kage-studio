// Text audit rules (engine/src/textcheck.js) on hand-made samples; the page measuring (auditText) runs in review.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textFindings, readTime, roleOf, floorOf, ROLE_SELECTOR } from '../src/textcheck.js';
import { BRAND } from '../src/brand.js';

const frame = { width: 1080, height: 1920 };
const item = (o = {}) => ({ text: 'THE BAR', role: 'label', size: 48, x: 100, y: 400, w: 300, h: 60, opacity: 1, clipped: false, ...o });
// the same items held from 0 to `to` seconds, sampled every 0.25 s, then a frame with nothing
const held = (items, to = 3) => [...Array.from({ length: Math.round(to / 0.25) }, (_, k) => ({ t: k * 0.25, items })), { t: to, items: [] }];
const run = s => textFindings(s, { brand: BRAND, frame });
const kinds = s => run(s).map(f => `${f.severity}:${f.kind}`);

test('roles come from data-text-role, else the class, else label; floors from brand.json', () => {
  assert.equal(roleOf(['cap3'], null), 'caption');
  assert.equal(roleOf(['hud-src'], null), 'source');
  assert.equal(roleOf(['hud-lab', 'on'], null), 'ui');
  assert.equal(roleOf(['whatever'], null), 'label');
  assert.equal(roleOf(['cap3'], 'card'), 'card');
  assert.equal(floorOf('caption', BRAND, 1920), Math.round(BRAND.roleFloors.caption * 1920));
  assert.equal(floorOf('ui', BRAND, 1920), BRAND.textFloor);
  assert.ok(ROLE_SELECTOR.includes('[data-text-role]') && ROLE_SELECTOR.includes('[class*="hud-"]'));
});

test('reading time: 0.6 s for up to 3 words, else 1 s + 0.045 s a letter', () => {
  assert.equal(readTime('THE BAR'), 0.6);
  assert.equal(readTime('a b c d'), 1.0 + 0.045 * 4);
});

test('a clean frame held long enough has no findings', () => {
  assert.deepEqual(run(held([item()])), []);
});

test('text under its role floor is one warning per role and size', () => {
  const f = run(held([item({ size: 28 }), item({ text: 'MY RUNS', size: 28, y: 600 })]));
  assert.equal(f.length, 1);
  assert.equal(f[0].kind, 'small');
  assert.match(f[0].fix, /2 label text\(s\) at 28 px; the label floor is 46 px/);
  assert.deepEqual(run(held([item({ role: 'caption', size: 64.2 })])), [], 'within 2 % of the floor is fine');
});

test('clipped text fails only when it stays 0.5 s at full opacity', () => {
  assert.deepEqual(kinds(held([item({ clipped: true })])), ['fail:clipped']);
  assert.deepEqual(kinds(held([item({ x: 900, w: 300 })])).filter(k => k.startsWith('fail')), ['fail:clipped'], 'off the frame edge');
  const slideIn = [{ t: 0, items: [item({ x: -50 })] }, ...held([item()]).map(s => ({ ...s, t: s.t + 0.25 }))];
  assert.ok(!kinds(slideIn).includes('fail:clipped'), 'one frame off the edge while sliding in');
  assert.ok(!kinds(held([item({ clipped: true, opacity: 0.6 })])).includes('fail:clipped'), 'fading in');
});

test('overlap fails on letters, not on line-box leading, and not for a block inside another', () => {
  const big = item({ text: '>79%', role: 'card', size: 300, y: 778, h: 363 }), under = item({ text: 'lowered the bar', y: 1089, h: 41, size: 34 });
  assert.ok(!kinds(held([big, under])).includes('fail:overlap'), 'touching the 300 px number only in its leading');
  assert.ok(kinds(held([item(), item({ text: 'OTHER', x: 150 })])).includes('fail:overlap'));
  const card = item({ id: 1, text: 'card', h: 500, boxes: [[100, 400, 300, 40], [100, 800, 300, 40]] });
  assert.ok(!kinds(held([card, item({ id: 2, text: 'true.', y: 600, h: 60 })])).includes('fail:overlap'), 'between two lines of a card');
  assert.ok(!kinds(held([item({ id: 1 }), item({ id: 2, text: '●', within: [1] })])).includes('fail:overlap'), 'nested');
});

test('outside the safe box warns on the Shorts frame only; ui text is exempt', () => {
  const low = item({ y: 1480, h: 80 });
  assert.deepEqual(kinds(held([low])), ['warn:unsafe']);
  assert.deepEqual(kinds(held([{ ...low, role: 'ui', size: 30 }])), []);
  assert.deepEqual(textFindings(held([low]), { brand: BRAND, frame: { width: 1920, height: 1080 } }).filter(f => f.kind === 'unsafe'), []);
});

test('a label shown shorter than its reading time warns; captions, sources and numbers do not', () => {
  const long = 'THE AGENT = CLAUDE CODE 2.1.319';
  assert.deepEqual(kinds(held([item({ text: long })], 0.75)), ['warn:short']);
  assert.deepEqual(kinds(held([item({ text: long, role: 'caption', size: 66 })], 0.75)), []);
  assert.deepEqual(kinds(held([item({ text: long, role: 'source', size: 31 })], 0.75)), []);
  assert.deepEqual(kinds(held([item({ text: '>79%' })], 0.25)), []);
  assert.deepEqual(kinds(held([item({ text: long })], 3)), [], 'long enough');
});

test('more than 3 text sizes in one frame warns once', () => {
  const four = [60, 80, 100, 120].map((size, i) => item({ text: `T${i} word`, size, y: 300 + i * 200, h: size * 1.2 }));
  assert.deepEqual(kinds(held(four)), ['warn:mixed-sizes']);
});
