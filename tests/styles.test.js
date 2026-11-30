import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { renderVideoFrame } from '../src/frame.js';
import { validateVideo } from '../src/validate.js';

const lines = [{ i:0, section:'story', text:'सुनो कथा' }], timings = [{ text:'सुनो', line:0, start:2.6, end:3 }, { text:'कथा', line:0, start:3, end:3.5 }];
const data = { scenes:[{ id:'s1', type:'stage', lines:[0], cast:[{ id:'parshuram', mark:740 }, { id:'sutradhar' }],
  actions:[{ who:'parshuram', move:'mudra', args:{ name:'abhaya' }, at:'कथा', dur:0.5 }], shots:[{ at:'start', shot:'wide' }] }], lines, timings };
const golden = readFileSync(new URL('./fixtures/kathputli-frame.sha256', import.meta.url), 'utf8').trim();
const sha = d => createHash('sha256').update(renderVideoFrame(d, 4)).digest('hex');

test('kathputli output is byte-identical', () => {
  assert.equal(sha(data), golden);
  assert.equal(sha({ ...data, style: 'kathputli' }), golden); });
test('unknown style is refused', () => {
  assert.throws(() => renderVideoFrame({ ...data, style: 'nope' }, 4), /unknown style 'nope' \(known: kathputli/); });
test('validator names unknown style', () => {
  assert.ok(validateVideo({ style: 'nope', scenes: [] }).some(e => /unknown style 'nope'/.test(e))); });
