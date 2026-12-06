import test from 'node:test'; import assert from 'node:assert/strict';
import { parseScript, splitWords } from '../src/script.js';
import { resolveAnchor, resolveActions, sceneSpans } from '../src/timeline.js';
const md = '# T\n## [story]\n> सुनो सुनो, कथा पुरानी, आज सुनाएँ एक कहानी।\n## [evidence]\n> न हुआ रावण-संहार?\n';
const T = [['सुनो',0,2.6],['सुनो,',0,3.07],['कथा',0,3.8],['पुरानी,',0,4.2],['आज',0,5.2],['सुनाएँ',0,5.4],['एक',0,6.0],['कहानी।',0,6.3],['न',1,8.0],['हुआ',1,8.2],['रावण-संहार?',1,8.5]]
  .map(([text,line,start]) => ({ text, line, start, end: start + 0.3 }));
test('parseScript keeps order and sections', () => assert.deepEqual(parseScript(md).map(l => l.section), ['story','evidence']));
test('splitWords keeps punctuation attached', () => assert.deepEqual(splitWords('न हुआ रावण-संहार?'), ['न','हुआ','रावण-संहार?']));
test('anchor #n picks nth occurrence', () => assert.equal(resolveAnchor('सुनो#1', { id:'s1', lines:[0] }, T), 2.6));
test('anchor matches the word as written, punctuation included', () => assert.equal(resolveAnchor('कहानी।', { id:'s1', lines:[0] }, T), 6.3));
test('missing anchor names scene and word', () =>
  assert.throws(() => resolveAnchor('परशुराम', { id:'s1', lines:[0] }, T), /scene s1: anchor 'परशुराम' not found/));
test('actions resolve with offset and default dur', () => assert.deepEqual(
  resolveActions({ id:'s1', lines:[0], actions:[{ who:'p', move:'blink', at:'कथा', offset:-0.2 }] }, T),
  [{ who:'p', move:'blink', args:{}, t0:3.6, dur:0.6 }]));
test('scene spans tile the timeline', () => assert.deepEqual(
  sceneSpans({ tail:1.5, scenes:[{ id:'a', lines:[0] },{ id:'b', lines:[1] }] }, T),
  [{ id:'a', start:0, end:7.6 },{ id:'b', start:7.6, end:10.3 }]));

// ---- moves on the beat (Phase 6) ----
import { gridAt, snapTo, phaseAt, resolveSpec } from '../src/timeline.js';
const MUSIC = { segments: [{ start: 0, end: 10, bpm: 120, beats: [0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5], bars: [0.1, 2.1, 4.1, 6.1, 8.1] }] };
const TB = [{ line: 0, text: 'first', start: .46, end: .8 }, { line: 0, text: 'second', start: 3.3, end: 3.6 }, { line: 0, text: 'third', start: 5.5, end: 5.9 }];
const SC = { id: 's1', lines: [0] }, SP = [{ id: 's1', start: 0, end: 10 }];
test('snap inside the window moves to the beat', () => assert.deepEqual(snapTo(0.46, gridAt(MUSIC, .46), 'beat'), { t: .5, snapped: true, miss: false }));
test('snap outside the window keeps the time and says so', () => assert.deepEqual(snapTo(3.3, gridAt(MUSIC, 3.3), 'bar'), { t: 3.3, snapped: false, miss: true }));
test('no grid: no snap, today\'s time', () => assert.deepEqual(snapTo(3.3, null, 'beat'), { t: 3.3, snapped: false, miss: false }));
test('a spec snaps the word, then adds the offset', () => assert.equal(resolveSpec({ at: 'first', snap: 'beat', offset: .2 }, SC, TB, SP, MUSIC), .7));
test('bar:N is the Nth bar line of the music segment, 1-based', () => { assert.equal(resolveAnchor('bar:1', SC, TB, SP, MUSIC), .1); assert.equal(resolveAnchor('bar:5', SC, TB, SP, MUSIC), 8.1); });
test('bar:N past the last bar is an error', () => assert.throws(() => resolveAnchor('bar:6', SC, TB, SP, MUSIC), /bar:6.*5 bar/));
test('bar:N with no grid is the scene start', () => assert.equal(resolveAnchor('bar:3', SC, TB, SP, null), 0));
test('phase counts from the last beat; with no grid it is 112 BPM from 0', () => {
  assert.equal(phaseAt(gridAt(MUSIC, 1.25), 1.25), .5);
  assert.ok(Math.abs(phaseAt(null, 60 / 112 * 3.25) - .25) < 1e-9);
});
test('"cuts": "beat" moves a scene start to the nearest beat within 0.15 s', () => {
  const d = { scenes: [{ id: 'a', lines: [0] }, { id: 'b', lines: [1] }], cuts: 'beat', music: MUSIC };
  const T = [{ line: 0, text: 'x', start: .2, end: .5 }, { line: 1, text: 'y', start: 2.95, end: 3.2 }];
  assert.equal(sceneSpans(d, T)[1].start, 2.5);
  assert.equal(sceneSpans({ ...d, cuts: undefined }, T)[1].start, 2.55);
});
