// 3D Shorts in the pipeline (engine/src/kit3d.mjs, engine/kit3d/src/words.js, util.js tones). No GPU: these read
// scene3d.js meta and source; the frames themselves are checked by rendering (cli.mjs all _kit3d).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { autoWords } from '../kit3d/src/words.js';
import { tone, toneHex } from '../kit3d/src/util.js';
import { is3d, loadScene3d, spans3d, validate3d, warmProps } from '../src/kit3d.mjs';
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

test('warmProps: the mascot by default, any prop given a warm hex; comments and cool colours do not count', () => {
  assert.deepEqual(warmProps(`const b = kit.mascot(); const p = kit.phone({ glow: 0xe07f5f }); kit.grid({ color: 0x3366ff });`), ['mascot', 'phone']);
  assert.deepEqual(warmProps(`// kit.mascot()\nkit.mascot({ color: 0x8899aa, shade: 0x778899 })`), []);
});

test('the _kit3d fixture is a 3D video that validates before and after the voice', async () => {
  assert.ok(is3d(FIX));
  const { meta } = await loadScene3d(FIX);
  assert.equal(meta.words, undefined, 'captions come from timings.json');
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
  export function build(kit) { const b = kit.mascot(); kit.paper({ journal: 'Nature', title: ['a'] }); return t => { b.position.x = Math.random() * t; }; }`);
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
