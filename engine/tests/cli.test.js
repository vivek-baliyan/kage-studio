import test from 'node:test'; import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
const cli = (...a) => spawnSync('node', ['engine/src/cli.mjs', ...a], { encoding: 'utf8' });
test('still with a bad scene id exits 1 naming it', () => { const r = cli('still', '_spike', 'nope', '1');
  assert.equal(r.status, 1); assert.match(r.stderr, /unknown scene 'nope'/); });
test('unknown command prints usage and exits 1', () => { const r = cli('fly', 'x'); assert.equal(r.status, 1); assert.match(r.stderr, /usage: node engine\/src\/cli\.mjs/); });
test('validate passes on the spike video', () => assert.equal(cli('validate', '_spike').status, 0));
test('unknown slug names where it looked', () => { const r = cli('validate', 'no-such-video');
  assert.equal(r.status, 1); assert.match(r.stderr, /no video 'no-such-video' in films\/\*\/ or shorts\/\*\//); });
import { scriptGate } from '../src/script.js';
test('scriptGate lists unticked boxes only in the Gate section', () => {
  const md = '# t\n\n## Gate\n- [x] a\n- [ ] b\n\n## [hook]\n- [ ] not a gate item\n> hi\n';
  assert.deepEqual(scriptGate(md), ['b']); assert.deepEqual(scriptGate('## Gate\n- [ ] last'), ['last']); assert.deepEqual(scriptGate('# t\n## [hook]\n> hi\n'), []);
});
