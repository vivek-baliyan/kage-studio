import test from 'node:test'; import assert from 'node:assert/strict';
import { pickCues, buildMixArgs, parseLoudness } from '../src/audio.mjs';
const cues = [{ id:'a', mood:'story-calm', file:'a.wav', approved:true }, { id:'b', mood:'story-calm', file:'b.wav', approved:true }, { id:'c', mood:'evidence', file:'c.wav', approved:false }];
test('no approved cue for a mood is a clear error', () =>
  assert.throws(() => pickCues([{ id:'e1', music:'evidence' }], [{ id:'e1', start:0, end:5 }], cues), /no approved music cue for mood 'evidence'.*pipeline\/music\.py --mood evidence/));
test('same mood in adjacent scenes continues one cue', () => {
  const r = pickCues([{ id:'s1', music:'story-calm' }, { id:'s2', music:'story-calm' }], [{ id:'s1', start:0, end:5 }, { id:'s2', start:5, end:9 }], cues);
  assert.equal(r.length, 1); assert.deepEqual([r[0].start, r[0].end], [0, 9]); });
test('prefers cues not used last video', () =>
  assert.equal(pickCues([{ id:'s1', music:'story-calm' }], [{ id:'s1', start:0, end:5 }], cues, ['a'])[0].file, 'b.wav'));
test('a returning mood prefers a cue not yet used in this video', () => {
  const two = [...cues, { id:'d', mood:'evidence', file:'d.wav', approved:true }];
  const r = pickCues([{ id:'s1', music:'story-calm' }, { id:'e1', music:'evidence' }, { id:'s2', music:'story-calm' }], [{ id:'s1', start:0, end:5 }, { id:'e1', start:5, end:9 }, { id:'s2', start:9, end:14 }], two);
  assert.notEqual(r[0].file, r[2].file); });
test('mix ends with loudnorm to -14', () => assert.match(buildMixArgs({ voice:'v.wav', voiceOffset:2.6, cues:[{ file:'a.wav', start:0, end:5 }], duration:5, out:'m.wav' }).join(' '), /loudnorm=I=-14/));
test('a duck:false cue skips the sidechain and loudnorm', () => {
  const g = buildMixArgs({ voice:'v.wav', cues:[{ file:'a.wav', start:0, end:5, duck:false }], duration:5, out:'m.wav' }).join(' ');
  assert.doesNotMatch(g, /sidechaincompress|loudnorm/); });
test('parses ffmpeg ebur128 summary', () => assert.equal(parseLoudness('  Integrated loudness:\n    I:         -14.3 LUFS\n'), -14.3));
