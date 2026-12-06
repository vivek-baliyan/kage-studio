// Speech check (engine/src/speech.mjs): alignment on fixed heard lists, no Whisper in the tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missedWords, norm, soundsClose, numberWords, parseWhisper, applyLexicon } from '../src/speech.mjs';

// script words on a clock: [text, start, line]
const S = ws => ws.map(([text, start, line = 0]) => ({ text, start, end: start + 0.3, line }));
const H = ws => ws.map(([text, start]) => ({ text, start, end: start + 0.3 }));
const line0 = S([['Two', 0.3], ['ways', 0.5], ['to', 0.8], ['pass', 0.9], ['a', 1.2], ['failing', 1.3], ['test:', 1.7]]);

test('a clean take: every word heard, nothing missed', () => {
  const r = missedWords(line0, H([['Two', 0.31], ['ways', 0.55], ['to', 0.88], ['pass', 1.04], ['a', 1.37], ['failing', 1.45], ['test.', 2.03]]));
  assert.deepEqual(r.missed, []);
  assert.deepEqual(r.close, []);
  assert.equal(r.lines[0].fail, false);
});

test('a swapped word is missed, with its time and the nearest heard word', () => {
  const r = missedWords(line0, H([['Two', 0.3], ['ways', 0.5], ['to', 0.8], ['fail', 0.9], ['a', 1.2], ['failing', 1.3], ['test', 1.7]]));
  assert.equal(r.missed.length, 1);
  assert.deepEqual(r.missed[0], { text: 'pass', t: 0.9, line: 0, nearest: 'fail' });
  assert.equal(r.lines[0].fail, false, 'one miss in seven words is a warning, not a failure');
});

test('a dropped line fails; words outside the 1.5 s window do not count', () => {
  const script = [...line0, ...S([['fix', 3, 1], ['the', 3.2, 1], ['code', 3.4, 1]])];
  const r = missedWords(script, H([['Two', 0.3], ['ways', 0.5], ['to', 0.8], ['pass', 0.9], ['a', 1.2], ['failing', 1.3], ['test', 1.7], ['fix', 9], ['the', 9.2], ['code', 9.4]]));
  assert.deepEqual(r.missed.map(m => m.text), ['fix', 'the', 'code']);
  assert.deepEqual(r.lines.map(l => l.fail), [false, true]);
});

test('a near miss is a "check this", not a miss', () => {
  const r = missedWords(S([['sabotaging', 1]]), H([['sabotagin', 1.1]]));
  assert.deepEqual(r.missed, []);
  assert.equal(r.close[0].heard, 'sabotagin');
  assert.ok(soundsClose('test', 'tests') && !soundsClose('test', 'pass'));
});

test('numbers, percent and punctuation are said as words', () => {
  assert.equal(numberWords(99), 'ninety nine');
  assert.equal(numberWords(2026), 'two thousand twenty six');
  assert.deepEqual(norm('99%'), norm('ninety-nine percent'));
  const r = missedWords(S([['12', 1]]), H([['twelve', 1.1]]));
  assert.deepEqual(r.missed, []);
});

test('Devanagari and romanised forms meet, and the lexicon is applied', () => {
  assert.deepEqual(norm('कृष्ण'), norm('Krishna'));
  assert.deepEqual(norm('परशुराम'), norm('Parshuram'));
  assert.deepEqual(norm('शिव'), norm('Shiva'));
  assert.deepEqual(norm('फ़िल्म'), norm('film'));
  assert.equal(applyLexicon('शिव धनुष टूटा', { 'शिव धनुष': 'शिव-धनुष' }), 'शिव-धनुष टूटा');
  // the script says शिव-धनुष (two tokens); Whisper hears it as one romanised word
  const r = missedWords(S([['शिव-धनुष', 2]]), H([['Shivdhanush', 2.1]]));
  assert.deepEqual(r.missed, []);
  const lex = { 'ACE': 'ace' }, r2 = missedWords(S([['ACE', 1]]), H([['ace', 1]]), { lexicon: lex });
  assert.deepEqual(r2.missed, []);
});

test('parseWhisper reads whisper-cli word segments and shifts them by the intro', () => {
  const json = JSON.stringify({ transcription: [
    { text: '', offsets: { from: 0, to: 0 } },
    { text: ' Two', offsets: { from: 10, to: 250 } },
    { text: ' [BLANK_AUDIO]', offsets: { from: 300, to: 900 } },
    { text: ' ways', offsets: { from: 250, to: 580 } }] });
  assert.deepEqual(parseWhisper(json, 0.3), [{ text: 'Two', start: 0.31, end: 0.55 }, { text: 'ways', start: 0.55, end: 0.88 }]);
});
