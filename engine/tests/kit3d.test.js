// 3D Shorts in the pipeline (engine/src/kit3d.mjs, engine/kit3d/src/words.js, util.js tones). No GPU: these read
// scene3d.js meta and source; the frames themselves are checked by rendering (cli.mjs all _kit3d).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, copyFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { autoWords } from '../kit3d/src/words.js';
import { tone, toneHex } from '../kit3d/src/util.js';
import { is3d, loadScene3d, spans3d, validate3d, warmProps, shotList, cameraChecks } from '../src/kit3d.mjs';
import { makeCue } from '../kit3d/src/cue.js';
import { compileMoves, resolveMeta, turnAt, cam } from '../kit3d/src/cam.js';
import { STATIONS } from '../kit3d/src/world-shinobi.js';
import { ROOT } from '../src/paths.mjs';

const FIX = join(ROOT, 'engine', 'fixtures', '_kit3d');
const w = (text, start, line) => ({ text, start, end: start + 0.2, line });

test('autoWords: boxes of up to 3 words of one line, closed by punctuation; no lone last word', () => {
  const timings = [w('One', 0.1, 0), w('kit,', 0.39, 0), w('any', 0.94, 0), w('short.', 1.16, 0),
    w('The', 2.4, 1), w('rest', 2.59, 1), w('is', 2.83, 1), w('done', 2.96, 1)];
  const { words, groups } = autoWords(timings, [{ i: 0 }, { i: 1 }]);
  assert.deepEqual(groups, [2, 2, 4], '"One kit," / "any short." / "The rest is done" (done joins the box before)');
  assert.equal(words.split('|')[0], '0.10 One');
  assert.equal(words.split('|').length, 8);
  assert.ok(!autoWords([w('a|b', 0, 0)]).words.includes('a|b'), "'|' is the word separator, so it is dropped from text");
});

test('tone(k) is k percent from ground to ink on the stage scale, the greys props.js used before', () => {
  assert.equal(tone(0), '#0b0b0b');
  assert.equal(tone(100), '#ffffff');
  assert.equal(tone(14), '#2e2e2e');
  assert.equal(toneHex(72), 0xbbbbbb);
});

test('spans3d: one mix scene per shot; none: one scene over the whole video with meta.music', () => {
  const meta = { duration: 4, music: 'code-pulse', shots: [[[0, [], []], [2.3, [], []]], [[2.3, [], []], [4, [], []]]] };
  assert.deepEqual(spans3d(meta, [{ id: 'a', music: 'x' }, { id: 'b', music: 'y' }]).spans, [{ id: 'a', start: 0, end: 2.3 }, { id: 'b', start: 2.3, end: 4 }]);
  assert.deepEqual(spans3d(meta), { scenes: [{ id: 'all', music: 'code-pulse' }], spans: [{ id: 'all', start: 0, end: 4 }] });
  assert.throws(() => spans3d(meta, [{ id: 'a' }]), /one scene per shot/);
});

test('warmProps: the mascot only with leak: true, any prop given a warm hex; comments and cool colours do not count', () => {
  assert.deepEqual(warmProps(`const b = kit.mascot(); const p = kit.phone({ glow: 0xe07f5f }); kit.grid({ color: 0x3366ff });`), ['phone']);
  assert.deepEqual(warmProps(`const b = kit.mascot({ leak: true });`), ['mascot']);
  assert.deepEqual(warmProps(`// kit.mascot()\nkit.mascot({ color: 0x8899aa, shade: 0x778899 })`), []);
});

test('cameraChecks: at most 10 cuts per 60 s, never under 10', () => {
  const shots = n => Array.from({ length: n + 1 }, () => [[0, [0, 0, 5], [0, 0, 0]]]);
  const cutWarn = meta => cameraChecks(meta).some(l => / cuts in /.test(l));
  assert.equal(cutWarn({ duration: 45, shots: shots(10) }), false);
  assert.equal(cutWarn({ duration: 45, shots: shots(11) }), true);
  assert.equal(cutWarn({ duration: 180, shots: shots(30) }), false);
  assert.equal(cutWarn({ duration: 180, shots: shots(31) }), true);
});

test('the _kit3d fixture is a 3D video that validates before and after the voice', async () => {
  assert.ok(is3d(FIX));
  const { meta } = await loadScene3d(FIX);
  assert.equal(meta.words, undefined, 'captions come from timings.json');
  assert.ok(meta.anchored, 'meta is a function of the voice');
  assert.deepEqual(meta.plan.map(m => m.move), ['wide', 'travel', 'crash', 'cut', 'hold']);
  assert.equal(meta.shots.length, 2);
  assert.deepEqual((await validate3d(FIX)).filter(l => !l.startsWith('warn:')), []);
  assert.deepEqual((await validate3d(FIX, { stage: 'post-voice' })).filter(l => !l.startsWith('warn:')), []);
});

test('validate3d catches undated or unlisted sources, uncovered numbers, randomness, gaps and a wrong duration', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kit3d-'));
  for (const f of ['lines.json', 'timings.json', 'research.md']) copyFileSync(join(FIX, f), join(dir, f));
  writeFileSync(join(dir, 'scenes.json'), JSON.stringify({ intro: 0.1, scenes: [{ id: 's1', music: 'code-pulse', source: 'no date here' }] }));
  writeFileSync(join(dir, 'scene3d.js'), `export const meta = { duration: 9, music: 'code-pulse',
    sources: [{ at: 1, text: 'x', source: 'Somewhere else', date: '2026' }],
    titles: [{ from: 3, to: 4, lines: [{ text: '79% FAIL', at: 3 }] }],
    shots: [[[0.5, [0, 0, 5], [0, 0, 0]], [6, [0, 0, 5], [0, 0, 0]]], [[0.4, [0, 0, 5], [0, 0, 0]], [8, [0, 0, 5], [0, 0, 0]]]] };
  export function build(kit) { const b = kit.mascot({ leak: true }); kit.paper({ journal: 'Nature', title: ['a'] }); return t => { b.position.x = Math.random() * t; }; }`);
  const errs = await validate3d(dir, { stage: 'post-voice' }), has = re => assert.ok(errs.some(e => re.test(e)), `${re} in:\n${errs.join('\n')}`);
  has(/first shot starts at 0.5/);
  has(/shot 2 cuts in at 0.4 s, not after/);
  has(/must cover the duration/);
  has(/1 scene\(s\) and scene3d.js has 2 shot/);
  has(/s1: source has no YYYY-MM-DD date/);
  has(/source "x": no YYYY-MM-DD date/);
  has(/"Somewhere else" is not in research.md/);
  has(/paper 'Nature' has no entry/);
  has(/title "79% FAIL" shows a number with no source/);
  has(/Math.random/);
  has(/^warn: warm prop\(s\) mascot and no meta.accent/);
  has(/meta.duration is 9 s; the voice ends at 3\.\d\d s/);
});

const T = [w('One', 0.1, 0), w('kit,', 0.39, 0), w('any', 0.94, 0), w('short.', 1.16, 0), w('The', 2.4, 1), w('kit', 2.8, 1)];

test('makeCue: words by name (case and punctuation ignored), #n, end, offsets; guessed times before the voice', () => {
  const c = makeCue(T);
  assert.equal(c.at('KIT'), 0.39);
  assert.equal(c.at('kit#2'), 2.8);
  assert.equal(c.at('short', .1), 1.26);
  assert.equal(c.end('short.'), 1.36);
  assert.deepEqual(c.span('The', 'kit#2'), [2.4, 3.0]);
  assert.equal(c.at('end', .4), 3.4);
  assert.equal(c.at(1.5), 1.5);
  assert.throws(() => c.at('missing'), /anchor 'missing' is not a word/);
  assert.throws(() => c.at('kit#3'), /it has 2/);
  const g = makeCue(null, [{ i: 0, text: 'one two' }], { intro: .1, wpm: 120 });
  assert.ok(g.estimated);
  assert.deepEqual([g.at('one'), g.at('two'), g.voiceEnd], [0.1, 0.6, 1.1]);
});

const ST = { a: { look: [0, 0, 0], from: [0, 0, 10] }, b: { look: [5, 0, 0], from: [5, 0, 10] }, c: { look: [9, 0, 0], from: [9, 0, 4] } };

test('compileMoves: presets become shots keys; a cut starts a shot; hold, turn and crash switch the drift off', () => {
  const r = compileMoves({ stations: ST, duration: 6, moves: [cam.wide('a', 0, null, { push: .1 }), cam.travel('b', 1), cam.crash('b', 2), cam.cut('c', 3), cam.turn('c', 3.5, 4.5, { deg: 25, object: 'box' }), cam.hold('c', 4.5)] });
  assert.equal(r.shots.length, 2);
  assert.deepEqual(r.shots[0][0], [0, [0, 0, 10], [0, 0, 0]], 'the first key is the opening frame at 0');
  const at = (shot, t) => shot.find(k => Math.abs(k[0] - t) < 1e-6);
  assert.deepEqual(at(r.shots[0], 1)[1], [0, 0, 9], 'the wide pushed 10 % by the time the travel starts');
  assert.deepEqual(at(r.shots[0], 1.8)[1], [5, 0, 10], 'travel lands on b after 0.8 s');
  assert.deepEqual(at(r.shots[0], 2.25)[1], [5, 0, 9.4], 'crash: 6 % closer in 0.25 s');
  assert.deepEqual(r.shots[0].at(-1), [3, [5, 0, 9.4], [5, 0, 0]], 'the shot rests up to the cut');
  assert.deepEqual(r.shots[1][0][0], 3);
  assert.deepEqual(r.shots[1].at(-1)[0], 6, 'the last key reaches the duration');
  assert.deepEqual(r.still, [[2, 3], [3.5, 4.5], [4.5, 6]]);
  for (const s of r.shots) for (let i = 1; i < s.length; i++) assert.ok(s[i][0] > s[i - 1][0], 'keys in time order');
  assert.equal(turnAt(r.turns, 'box', 3.5), 0);
  assert.ok(Math.abs(turnAt(r.turns, 'box', 6) - 25 * Math.PI / 180) < 1e-9);
  assert.equal(turnAt(r.turns, 'other', 6), 0);
});

test('compileMoves refuses a plan that cannot run', () => {
  const bad = moves => () => compileMoves({ stations: ST, duration: 5, moves });
  assert.throws(bad([cam.travel('a', 0)]), /first move is travel/);
  assert.throws(bad([cam.wide('a', 0), cam.push('b', 1)]), /camera is at 'a'; travel or cut there first/);
  assert.throws(bad([cam.wide('nowhere', 0)]), /station 'nowhere' is not in meta.stations/);
  assert.throws(bad([cam.wide('a', 0), cam.travel('b', 1), cam.hold('b', 1.5)]), /before the move before it ends/);
  assert.throws(bad([{ move: 'zoom', station: 'a', from: 0 }]), /'zoom' is not one of/);
  assert.throws(bad([cam.wide('a', 0, 0)]), /not after it starts/);
});

test('resolveMeta: a meta function gets anchors, presets and the channel stations; an object meta is used as it is', () => {
  const m = resolveMeta(({ at, cam, stations }) => ({ duration: at('end', .4), stations: { mine: ST.a }, moves: [cam.wide('desk', 0), cam.cut('mine', at('The'))], seen: Object.keys(stations).length }), makeCue(T), { stations: STATIONS });
  assert.ok(m.anchored);
  assert.equal(m.duration, 3.4);
  assert.ok(m.seen > 5 && m.stations.desk && m.stations.mine);
  assert.deepEqual(m.shots.map(s => s[0][0]), [0, 2.4]);
  const o = resolveMeta({ shots: [[[0, [0, 0, 5], [0, 0, 0]]]] }, makeCue(T));
  assert.equal(o.anchored, false);
  assert.equal(o.duration, 12);
});

test('cameraChecks: the 1.7b counts (cuts, one crash, travel, push, turn, crash length, proof hold reading time)', () => {
  const plan = [{ move: 'travel', station: 'b', from: 0, to: 1.4 }, { move: 'crash', station: 'b', from: 2, to: 2.1 }, { move: 'crash', station: 'b', from: 3, to: 3.25 },
    { move: 'push', station: 'b', from: 4, to: 5, rate: .09 }, { move: 'turn', station: 'b', from: 5, to: 6, deg: 45 }, { move: 'hold', station: 'b', from: 6, to: 7, read: 'a long line of proof to read' }];
  const out = cameraChecks({ plan, shots: Array.from({ length: 12 }, () => []) }).join('\n');
  for (const re of [/11 cuts/, /2 crash moves/, /lasts 1.4 s; travel/, /lasts 0.1 s; a crash/, /9.0 % a second/, /turns 45°/, /holds 1 s; reading .* takes 2.26 s/]) assert.match(out, re);
  assert.ok(out.split('\n').every(l => l.startsWith('warn: ')), 'counts warn, they do not fail');
});

test('shotList reads the brief table; validate checks techniques, reasons, proof sources and the plan', async () => {
  const rows = shotList(readFileSync(join(FIX, 'brief.md'), 'utf8'));
  assert.equal(rows.length, 4);
  assert.deepEqual(rows[1], { beat: 'mechanism', words: 'kit, any', anchor: 'kit', station: 'key', technique: 'mechanism', move: 'travel', source: '', energy: '5', why: '' });
  assert.equal(shotList('# no table'), null);
  const dir = mkdtempSync(join(tmpdir(), 'kit3d-'));
  for (const f of ['lines.json', 'timings.json', 'research.md', 'scenes.json', 'scene3d.js']) copyFileSync(join(FIX, f), join(dir, f));
  writeFileSync(join(dir, 'brief.md'), `## Shot list
| beat | words | station | technique | move | source | energy | why |
|---|---|---|---|---|---|---|---|
| hook | One kit | desk | opening | push | — | 3 | |
| b2 | kit any | key | mechanism | crash | — | 5 | the punch lands here |
| claim | short. | key | claim | crash | — | 18 | |
| proof | The rest | evidence | proof | cut+hold | Nobody's blog | 4 | |
| proof2 | rest is | evidence | proof | hold | | 4 | |
| odd | for you | evidence | magic | hold | | 4 | |`);
  const out = await validate3d(dir), has = re => assert.ok(out.some(e => re.test(e)), `${re} in:\n${out.join('\n')}`);
  has(/^warn: shot list row 1 \(hook\): opening is wide by default; 'push' needs a reason/);
  assert.ok(!out.some(e => /row 2 .*needs a reason/.test(e)), 'a reason in the why column is enough');
  has(/^warn: shot list row 2 .*no crash on 'key' in meta.moves at 'kit'/);
  has(/^warn: shot list row 3 .*energy '18'/);
  has(/^shot list row 4 .*source 'Nobody's blog' is not in research.md/);
  has(/^shot list row 5 .*a proof beat needs a source id/);
  has(/^warn: shot list row 5 .*no hold on 'evidence' in meta.moves at 'rest'/);
  has(/^shot list row 6 .*technique 'magic'/);
});

test('validate warns on hand-typed seconds once the voice exists, and on guessed times before it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kit3d-'));
  for (const f of ['lines.json', 'research.md', 'scenes.json', 'scene3d.js', 'brief.md']) copyFileSync(join(FIX, f), join(dir, f));
  assert.ok((await validate3d(dir)).some(e => /^warn: no timings.json yet: word anchors use times guessed/.test(e)));
  writeFileSync(join(dir, 'scene3d.js'), `export const meta = { duration: 4, music: 'code-pulse', shots: [[[0, [0, 0, 5], [0, 0, 0]], [4, [0, 0, 5], [0, 0, 0]]]] };\nexport function build() { return () => {}; }`);
  assert.ok(!(await validate3d(dir)).some(e => /hand-typed/.test(e)), 'no voice yet: typed seconds are fine');
  copyFileSync(join(FIX, 'timings.json'), join(dir, 'timings.json'));
  assert.ok((await validate3d(dir)).some(e => /^warn: scene3d.js meta has hand-typed seconds/.test(e)));
});
