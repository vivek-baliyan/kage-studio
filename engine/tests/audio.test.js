import test from 'node:test'; import assert from 'node:assert/strict';
import { pickCues, buildMixArgs, parseLoudness, arrangeCue, moodOf } from '../src/audio.mjs';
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

// arrangeCue on a fixed grid: 0.5 s beats, 2 s bars from 1 s; bars 0-9 (1-21 s), its last 2 loud bars 17-21 s,
// ring-out to 23 s
const grid = { grid: 'tight', bpm: 120, beat: .5, bars: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21], barDb: Array(10).fill(-16), ending: 17, stop: 21, duration: 23 };
test('arrangeCue: first downbeat on the hit, pre-roll back to the segment start, ends on a bar line plus one beat', () => {
  const r = arrangeCue(grid, 0, 8.2, { hit: .6 });
  assert.deepEqual(r.pieces, [{ from: .4, to: 9.5, at: 0, fadeIn: .5, fadeOut: .5 }]);   // 4 bars from 0.6 s end at 8.6 s
  assert.deepEqual(r.bars, [.6, 2.6, 4.6, 6.6, 8.6]);
  assert.equal(r.beats.length, 16);
});
test('arrangeCue: a long segment repeats whole bars from a stable stretch', () => {
  const r = arrangeCue(grid, 0, 30, { hit: 0 });     // 15 bars: 0-9, then 1-5
  assert.deepEqual(r.pieces.map(p => [p.from, p.to, p.at]), [[1, 21.02, 0], [3, 13.5, 20]]);
});
test('arrangeCue: no stable stretch to repeat falls back', () => {
  const jumpy = { ...grid, barDb: [-16, -30, -16, -30, -16, -30, -16, -30, -16, -30] };
  assert.equal(arrangeCue(jumpy, 0, 30).pieces, null);
});
test('arrangeCue: the last segment ends with the cue ending, music stopping half a second before the video ends', () => {
  const r = arrangeCue(grid, 0, 20.5, { hit: 0, endsVideo: true });
  // 8 bars from 0 s run straight into the ending bars (17-21 s of the track), so it is one piece; the music
  // stops at 20 s and the ring-out plays to 20.5 s with a 0.3 s fade
  assert.deepEqual(r.pieces, [{ from: 1, to: 21.5, at: 0, fadeIn: .5, fadeOut: .3 }]);
  const late = arrangeCue(grid, 0, 30.5, { hit: 0, endsVideo: true }).pieces;   // 13 bars: 0-7, repeat 1-5, ending
  assert.deepEqual(late.at(-1), { from: 17, to: 21.5, at: 26, fadeIn: .02, fadeOut: .3 });
});
test('arrangeCue: a loose grid or no grid keeps the old trim, with the reason', () => {
  assert.match(arrangeCue({ ...grid, grid: 'loose', why: 'drifts' }, 0, 9).why, /drifts/);
  assert.match(arrangeCue({ file: 'a.wav' }, 0, 9).why, /beats\.py/);
});
test('arrangeCue: a segment shorter than the ending fades out by the end of the video', () => {
  const r = arrangeCue(grid, 0, 3, { endsVideo: true });
  const p = r.pieces.at(-1);
  assert.ok(p.at + p.to - p.from <= 3 + 1e-9); assert.match(r.note, /shorter than the cue's ending/);
});
test('music may be { mood, hit }', () => {
  assert.equal(moodOf({ mood: 'code-pulse', hit: 'leaked' }), 'code-pulse'); assert.equal(moodOf('evidence'), 'evidence');
  assert.equal(pickCues([{ id: 's1', music: { mood: 'story-calm', hit: 'x' } }], [{ id: 's1', start: 0, end: 5 }], cues).length, 1);
});
test('mix arguments for cues without pieces are unchanged', () => assert.deepEqual(
  buildMixArgs({ voice:'v.wav', voiceOffset:2.6, cues:[{ file:'a.wav', start:0, end:5 }, { file:'b.wav', start:5, end:9, duck:false }], duration:9, out:'m.wav' }),
  ["-loglevel","error","-y","-i","v.wav","-stream_loop","-1","-i","a.wav","-stream_loop","-1","-i","b.wav","-filter_complex","[0]aresample=44100,adelay=2600|2600,apad,volume=1.6,asplit[vk][vo];[1]aresample=44100,atrim=0:5.400,asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st=4.800:d=0.6,adelay=0|0,apad[c0];[2]aresample=44100,atrim=0:4.000,asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st=3.400:d=0.6,adelay=5000|5000,apad[c1];[c0]amix=inputs=1:normalize=0:duration=longest,atrim=0:9.000,volume=0.8[m];[m][vk]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=400[md];[c1]amix=inputs=1:normalize=0:duration=longest,atrim=0:9.000,volume=0.8[ms];[md][ms][vo]amix=inputs=3:normalize=0:duration=longest,atrim=0:9.000,alimiter=limit=0.7:level=false[a]","-map","[a]","-ar","44100","m.wav"]));
test('mix places each piece on its own trimmed input, no loop', () => {
  const a = buildMixArgs({ voice:'v.wav', cues:[{ file:'a.wav', start:0, end:9, pieces:[{ from:1, to:5.02, at:0, fadeIn:.5, fadeOut:.02 }, { from:3, to:8.5, at:4, fadeIn:.02, fadeOut:.5 }] }], duration:9, out:'m.wav' });
  const g = a.join(' ');
  assert.doesNotMatch(g, /stream_loop/);
  assert.match(g, /\[1\]aresample=44100,atrim=1\.000:5\.020,asetpts=PTS-STARTPTS,afade=t=in:d=0\.500,afade=t=out:st=4\.000:d=0\.020,adelay=0\|0,apad\[c0\]/);
  assert.match(g, /\[2\][^;]*atrim=3\.000:8\.500[^;]*adelay=4000\|4000/);
  assert.match(g, /\[c0\]\[c1\]amix=inputs=2/);
});
