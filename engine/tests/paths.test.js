import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { allVideos, videoDir } from '../src/paths.mjs';
test('finds films and shorts by slug, fixtures by leading underscore, and rejects a slug used twice', () => {
  const r = mkdtempSync(join(tmpdir(), 'kage-paths-'));
  for (const d of ['films/a/one', 'shorts/a/two', 'shorts/b/two']) mkdirSync(join(r, d), { recursive: true });
  assert.equal(videoDir('one', r), join(r, 'films/a/one'));
  assert.equal(videoDir('_spike', r), join(r, 'engine/fixtures/_spike'));
  assert.equal(videoDir('nope', r), null);
  assert.throws(() => videoDir('two', r), /more than once/);
  assert.equal(allVideos(r).length, 3);
  rmSync(r, { recursive: true, force: true });
});
