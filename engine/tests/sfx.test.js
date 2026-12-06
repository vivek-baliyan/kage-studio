import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeSfx, checkSfx, sfxGain, guessRole, parseSfxLevels, GAP } from '../src/sfx.mjs';
import { buildMixArgs } from '../src/audio.mjs';
import { writeCredits } from '../src/package.mjs';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// anchors are words with a fixed time each; 2D resolve gets (at, scene)
const T = { boom: 1, crack: 2, here: 2.05, end: 9, late: 6 };
const resolve = a => { const w = typeof a === 'object' ? a.at : a; if (!(w in T)) throw new Error(`anchor '${w}' not found`); return T[w] + (a.offset ?? 0); };
const spans = [{ id: 'a', start: 0, end: 5 }, { id: 'b', start: 5, end: 10 }];
const catalog = [
  { id: 'thump', file: 'assets/sfx/film/thump.wav', role: 'hit', approved: true, lufs: -12, source: 'Earshot (MIT), design thump', licence: 'public domain' },
  { id: 'tick', file: 'assets/sfx/film/tick.wav', role: 'tick', approved: true, lufs: -20 },
  { id: 'raw', file: 'assets/sfx/film/raw.wav', role: 'hit', approved: false, lufs: -15 },
];

test('defaults: big and comic.sfx are hits; sfx false turns a scene off; placed sounds come first at a tie', () => {
  const scenes = [
    { id: 'a', big: [{ at: 'boom' }], comic: { sfx: [{ at: 'crack', text: 'CRACK' }] }, sfx: [{ at: 'crack', id: 'tick', gain: -3 }] },
    { id: 'b', big: [{ at: 'late' }], sfx: false },
  ];
  const l = placeSfx({ scenes, spans, resolve });
  assert.deepEqual(l.map(s => [s.t, s.id ?? s.kind, s.how]), [[1, 'hit', 'default'], [2, 'tick', 'placed'], [2, 'hit', 'default']]);
  assert.equal(l[1].gain, -3);
});

test('a poster big (a string) is not a hit', () => {
  assert.deepEqual(placeSfx({ scenes: [{ id: 'a', big: 'NO' }], spans, resolve }), []);
});

test('a bad anchor throws', () => {
  assert.throws(() => placeSfx({ scenes: [{ id: 'a', sfx: [{ at: 'nope', id: 'thump' }] }], spans, resolve }), /nope/);
});

test('3D moments land in the scene of their time; a scene with sfx false drops its defaults but keeps placed ones', () => {
  const l = placeSfx({ scenes: [{ id: 'a' }, { id: 'b', sfx: false }], spans, resolve, moments3d: [{ t: 2.4, kind: 'cut' }, { t: 6, kind: 'hit' }, { t: 7, id: 'tick', gain: 2 }] });
  assert.deepEqual(l.map(s => [s.t, s.scene, s.id ?? s.kind]), [[2.4, 'a', 'cut'], [7, 'b', 'tick']]);
});

test('check: the kit names the files; kinds not in the kit get no default', () => {
  const r = checkSfx([{ t: 1, kind: 'hit', how: 'default', scene: 'a' }, { t: 3, kind: 'cut', how: 'default', scene: 'a' }], { kit: { hit: 'thump' }, catalog, duration: 10 });
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.sounds.map(s => [s.t, s.id, s.file]), [[1, 'thump', 'assets/sfx/film/thump.wav']]);
});

test('check: unknown and unapproved sounds are errors; --audition lets unapproved play', () => {
  const l = [{ t: 1, id: 'nope', how: 'placed', scene: 'a' }, { t: 3, id: 'raw', how: 'placed', scene: 'a' }];
  const r = checkSfx(l, { catalog, duration: 10 });
  assert.equal(r.errors.length, 2); assert.match(r.errors[0], /not in assets\/sfx/); assert.match(r.errors[1], /not approved.*approve-sfx raw/);
  assert.deepEqual(checkSfx(l.slice(1), { catalog, duration: 10, audition: true }).sounds.map(s => s.id), ['raw']);
});

test('check: a placed kind missing from the kit is an error', () => {
  assert.match(checkSfx([{ t: 1, kind: 'whoosh', how: 'placed', scene: 'a' }], { catalog, duration: 10 }).errors[0], /sfxKit has no 'whoosh'/);
});

test('check: sounds closer than 0.12 s: a default is left out, a placed one wins, two placed are an error', () => {
  const kit = { hit: 'thump' };
  let r = checkSfx([{ t: 2, id: 'tick', how: 'placed', scene: 'a' }, { t: 2.05, kind: 'hit', how: 'default', scene: 'a' }], { kit, catalog, duration: 10 });
  assert.deepEqual(r.sounds.map(s => s.id), ['tick']); assert.equal(r.notes.length, 1);
  r = checkSfx([{ t: 2, kind: 'hit', how: 'default', scene: 'a' }, { t: 2.05, id: 'tick', how: 'placed', scene: 'a' }], { kit, catalog, duration: 10 });
  assert.deepEqual(r.sounds.map(s => s.id), ['tick']); assert.match(r.notes[0], /default 'thump' at 2 s left out for the placed 'tick'/);
  r = checkSfx([{ t: 2, id: 'tick', how: 'placed', scene: 'a' }, { t: 2.1, id: 'thump', how: 'placed', scene: 'a' }], { kit, catalog, duration: 10 });
  assert.match(r.errors[0], /at least 0.12 s apart/);
});

test('check: density, one per 2.5 s in a Short and 5 a minute in a film', () => {
  const many = n => Array.from({ length: n }, (_, i) => ({ t: i * .5, id: 'tick', how: 'placed', scene: 'a' }));
  assert.deepEqual(checkSfx(many(4), { catalog, duration: 10 }).errors, []);
  assert.match(checkSfx(many(5), { catalog, duration: 10 }).errors[0], /5 sounds in 10 s; at most 4/);
  assert.deepEqual(checkSfx(many(5), { catalog, format: 'film', duration: 60 }).errors, []);
  assert.match(checkSfx(many(6), { catalog, format: 'film', duration: 60 }).errors[0], /at most 5/);
});

test('gain: the sound sits GAP dB under the voice, plus its own gain', () => {
  assert.equal(sfxGain({ lufs: -12 }, -16), -16 - GAP + 12);
  assert.equal(sfxGain({ lufs: -20, gain: 3 }, -16), -16 - GAP + 20 + 3);
});

test('roles are guessed from file names', () => {
  assert.deepEqual(['whoosh-short', 'riser', 'key-tap', 'thump-door', 'tick', 'pop-1', 'mystery'].map(guessRole), ['whoosh', 'rise', 'ui', 'hit', 'tick', 'pop', null]);
});

test('levels from ffmpeg ebur128 output', () => {
  const txt = '[Parsed_ebur128_0 @ 0x1] t: 0.1 TARGET:-23 LUFS M: -70.0 S:-120.7\n[Parsed_ebur128_0 @ 0x1] t: 0.2 M: -14.3 S:-120.7\n M: -inf\nSummary:\n  Sample peak:\n    Peak:       -3.2 dBFS\n';
  assert.deepEqual(parseSfxLevels(txt), { lufs: -14.3, peak: -3.2 });
});

test('mix: effects on their own bus, not ducked, before the limiter; none gives the old arguments', () => {
  const base = { voice: 'v.wav', voiceOffset: 2.6, cues: [{ file: 'a.wav', start: 0, end: 5 }], duration: 5, out: 'm.wav' };
  assert.deepEqual(buildMixArgs({ ...base, sfx: [] }), buildMixArgs(base));
  const a = buildMixArgs({ ...base, sfx: [{ file: 'hit.wav', at: 1.25, gain: -6.5 }, { file: 'tick.wav', at: 3, gain: 0 }] });
  assert.deepEqual(a.filter((x, i) => a[i - 1] === '-i'), ['v.wav', 'a.wav', 'hit.wav', 'tick.wav']);
  const g = a[a.indexOf('-filter_complex') + 1];
  assert.match(g, /\[2\]aresample=44100,aformat=channel_layouts=stereo,volume=-6\.50dB,adelay=1250\|1250,apad\[s0\]/);
  assert.match(g, /\[s0\]\[s1\]amix=inputs=2:normalize=0:duration=longest,atrim=0:5\.000\[fx\]/);
  assert.match(g, /\[md\]\[fx\]\[vo\]amix=inputs=3.*alimiter/);
  assert.doesNotMatch(g, /\[fx\]sidechain|\[s\d\]sidechain/);
});

test('credits name each sound used with its source and licence', () => {
  const f = join(mkdtempSync(join(tmpdir(), 'cred-')), 'CREDITS');
  writeCredits(f, [], { format: 'short', sfx: [catalog[0], { id: 'old' }] });
  const t = readFileSync(f, 'utf8');
  assert.match(t, /Sound effect thump: Earshot \(MIT\), design thump \(public domain\)/);
  assert.match(t, /Sound effect old: source not recorded/);
});
