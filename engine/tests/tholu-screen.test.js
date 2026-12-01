import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THOLU_DEFS, screen, flicker, overlay, lampDip } from '../src/styles/tholu/screen.js';

test('flicker stays in range', () => {
  for (let i = 0; i <= 6000; i++) { const f = flicker(i / 100); assert.ok(f >= 0 && f <= 0.06, `${i / 100}: ${f}`); }
});
test('flicker is deterministic', () => assert.equal(flicker(3.37), flicker(3.37)));
test('lamp dip is dark at the cut and clear 0.3 s away', () => {
  const op = s => +(/opacity="([\d.]+)"/.exec(s)?.[1] ?? 0);
  assert.ok(op(lampDip(5, [5])) > 0.9);
  assert.equal(op(lampDip(5.3, [5])), 0);
  assert.equal(op(lampDip(4.7, [5])), 0);
});
test('defs define every referenced id', () => {
  for (const s of [screen(1), overlay(1)]) for (const [, id] of s.matchAll(/url\(#(\w+)\)/g)) assert.ok(THOLU_DEFS.includes(`id="${id}"`), id);
  for (const id of ['tweave', 'thot', 'tglow', 'tleather', 'tdepth1', 'tdepth2', 'tdepth3', 'tdepth4']) assert.ok(THOLU_DEFS.includes(`id="${id}"`), id);
});
test('ink styles both filled and stroked outlines; fills do not multiply', () => {
  assert.match(THOLU_DEFS, /\.ink\{fill:#120a06/);
  assert.match(THOLU_DEFS, /\.ink\[stroke\]:not\(\[stroke=none\]\),\[data-figure\] \.ink\[fill=none\]\{fill:none;stroke:#120a06\}/);
  assert.ok(!THOLU_DEFS.includes('mix-blend-mode'));
});
test('backlit look: warm screen-blended bloom, worn-edge dye filter, bright punched holes', () => {
  const glow = THOLU_DEFS.match(/<filter id="tglow".*?<\/filter>/)[0], leather = THOLU_DEFS.match(/<filter id="tleather".*?<\/filter>/)[0];
  assert.match(glow, /feGaussianBlur/); assert.match(glow, /mode="screen"/); assert.match(glow, /type="saturate"/);
  assert.match(leather, /feMorphology[^>]*erode/);  // amber bare hide at worn edges
  assert.match(THOLU_DEFS, /\.hole\{fill:#fffbea\}/);
});
