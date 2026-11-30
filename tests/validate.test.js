import test from 'node:test'; import assert from 'node:assert/strict';
import { validateVideo } from '../src/validate.js';
const mk = (actions, extra = {}) => ({ data:{ scenes:[{ id:'s1', type:'stage', lines:[0], cast:[{ id:'parshuram' }, { id:'drummer' }], actions, shots:[{ at:'start', shot:'wide' }, { at:'start', shot:'push' }, { at:'start', shot:'follow' }, { at:'start', shot:'close' }] }], ...extra }, research:'' });
test('tier-1 actor cannot hop', () => { const { data, research } = mk([{ who:'parshuram', move:'hop', at:'start' }]);
  assert.ok(validateVideo(data, { stage:'pre-voice', research }).includes("s1: parshuram (tier 1) cannot use move 'hop'")); });
test('tier-3 actor can hop', () => { const { data, research } = mk([{ who:'drummer', move:'hop', at:'start' }]);
  assert.deepEqual(validateVideo(data, { stage:'pre-voice', research }).filter(e => !e.startsWith('warn:')), []); });
test('actor must be in the scene cast and the move must exist', () => { const { data, research } = mk([{ who:'ravan', move:'glide', at:'start' }, { who:'drummer', move:'fly', at:'start' }]);
  const e = validateVideo(data, { stage:'pre-voice', research });
  assert.ok(e.includes("s1: action by 'ravan' who is not in this scene's cast")); assert.ok(e.includes("s1: unknown move 'fly'")); });
test('citation must exist in research.md', () => {
  const data = { scenes:[{ id:'e1', type:'evidence', lines:[0], evidence:{ citation:'वाल्मीकि रामायण (गीता प्रेस) 1.1.1', verse:'x', highlight:'x' } }] };
  assert.ok(validateVideo(data, { stage:'pre-voice', research:'## Sources\n' }).some(e => /e1: citation .*1\.1\.1.* not found in research\.md/.test(e))); });
test('fewer than 4 shot kinds is an error', () => { const { data, research } = mk([]); data.scenes[0].shots = [{ at:'start', shot:'wide' }];
  assert.ok(validateVideo(data, { stage:'pre-voice', research }).some(e => /at least 4 camera shot kinds/.test(e))); });
test('opening move must differ from the previous video', () => { const { data, research } = mk([{ who:'parshuram', move:'lower-in', at:'start' }]);
  assert.ok(validateVideo(data, { stage:'pre-voice', research, previousOpening:'lower-in' }).some(e => /opens with 'lower-in', same as the previous video/.test(e))); });
test('post-voice: a missing anchor is reported, not thrown', () => {
  const { data, research } = mk([{ who:'parshuram', move:'blink', at:'गायब' }]);
  data.lines = [{ i:0, section:'story', text:'सुनो कथा' }]; data.timings = [{ text:'सुनो', line:0, start:2.6, end:3 }, { text:'कथा', line:0, start:3, end:3.4 }];
  assert.ok(validateVideo(data, { stage:'post-voice', research }).some(e => /s1: anchor 'गायब' not found/.test(e))); });
test('post-voice: captions too short are reported', () => {
  const { data, research } = mk([]); data.scenes.push({ id:'s2', type:'stage', lines:[1], cast:[{ id:'drummer' }], shots:[{ at:'start', shot:'wide' }] });
  data.lines = [{ i:0, section:'evidence', text:'क' }, { i:1, section:'evidence', text:'ख' }];
  data.timings = [{ text:'क', line:0, start:3, end:3.2 }, { text:'ख', line:1, start:3.5, end:3.7 }];
  assert.ok(validateVideo(data, { stage:'post-voice', research }).some(e => /caption .* on screen only/.test(e))); });
