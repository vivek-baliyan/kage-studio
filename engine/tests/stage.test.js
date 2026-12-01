import test from 'node:test'; import assert from 'node:assert/strict';
import { cameraAt, clampView } from '../src/camera.js';
import { captionGroups } from '../src/captions.js';
import { renderVideoFrame } from '../src/frame.js';
test('close-ups never show outside the booth', () => {
  for (const fx of [0, 300, 960, 1700]) { const c = clampView({ s:2, fx, fy:100, blur:3 });
    assert.ok(c.fx - 960/c.s >= 260 - 1e-6 && c.fx + 960/c.s <= 1660 + 1e-6 && c.fy - 540/c.s >= 60 - 1e-6); } });
test('crash zoom is refused on a tier-1 subject', () =>
  assert.equal(cameraAt([{ t:0, shot:'crash', on:'parshuram', tier:1 }], { parshuram:[740,590] }, 0.1).s < 2.2, true));
test('close shots fill a third of the frame', () => assert.ok(cameraAt([{ t:0, shot:'close', on:'ravan', tier:2 }], { ravan:[1250,590] }, 0.5).s >= 1.7));
test('caption groups hold at least 1.8 s', () => {
  const lines = [{ i:0, section:'evidence', text:'न' }], timings = [{ text:'न', line:0, start:5, end:5.2 }];
  const g = captionGroups(lines, timings); assert.ok(g[0].hide - g[0].show >= 1.8 - 1e-9); });
test('rhyme flag only on story line endings', () => {
  const lines = [{ i:0, section:'story', text:'कथा पुरानी,' }], timings = [{ text:'कथा', line:0, start:1, end:1.2 }, { text:'पुरानी,', line:0, start:1.2, end:1.6 }];
  assert.deepEqual(captionGroups(lines, timings)[0].lines[0].map(w => w.rhyme), [false, true]); });
test('a whole frame renders to one svg with the cast inside the booth clip', () => {
  const lines = [{ i:0, section:'story', text:'सुनो कथा' }], timings = [{ text:'सुनो', line:0, start:2.6, end:3 }, { text:'कथा', line:0, start:3, end:3.5 }];
  const data = { scenes:[{ id:'s1', type:'stage', lines:[0], cast:[{ id:'parshuram', mark:740 }, { id:'sutradhar' }],
    actions:[{ who:'parshuram', move:'mudra', args:{ name:'abhaya' }, at:'कथा', dur:0.5 }], shots:[{ at:'start', shot:'wide' }] }], lines, timings };
  const svg = renderVideoFrame(data, 4); assert.match(svg, /^<svg[\s\S]*<\/svg>$/); assert.match(svg, /clip-path="url\(#opening\)"/); assert.match(svg, /data-part="halo"/); });
test('an actor keeps a mudra made in an earlier stage scene', () => {
  const lines = [{ i:0, section:'story', text:'सुनो कथा' }, { i:1, section:'story', text:'फिर क्यों' }];
  const timings = [{ text:'सुनो', line:0, start:2.6, end:3 }, { text:'कथा', line:0, start:3, end:3.5 }, { text:'फिर', line:1, start:6, end:6.4 }, { text:'क्यों', line:1, start:6.4, end:6.8 }];
  const cast = [{ id:'parshuram', mark:740 }];
  const data = { scenes:[
    { id:'s1', type:'stage', lines:[0], cast, actions:[{ who:'parshuram', move:'mudra', args:{ name:'abhaya' }, at:'कथा', dur:0.5 }] },
    { id:'s2', type:'stage', lines:[1], cast, actions:[] }], lines, timings };
  const abhaya = /<circle cy="-8" r="4" fill="#c4161c"\/>/;                 // the kumkum dot only the abhaya palm has
  assert.match(renderVideoFrame(data, 7), abhaya); });
