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
