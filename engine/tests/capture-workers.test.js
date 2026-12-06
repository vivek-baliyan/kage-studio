import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { captureFrames } from '../src/render/capture.mjs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
test('2 workers and 3 workers write the same frames (1 worker: md5 equal in the plan, measured)', { skip: !existsSync(CHROME) }, async () => {
  const dirs = [2, 3].map(() => mkdtempSync(join(tmpdir(), 'cap-')));
  const run = (w, outDir) => captureFrames({ root: process.cwd(), slug: 't', test: true, width: 320, height: 180, fps: 24, from: 0, to: 0.5, outDir, workers: w });
  await run(2, dirs[0]); await run(3, dirs[1]);
  const names = readdirSync(dirs[0]).sort();
  assert.equal(names.length, 12);
  for (const d of dirs.slice(1)) {
    assert.deepEqual(readdirSync(d).sort(), names);
    for (const f of names) assert.ok(readFileSync(join(d, f)).equals(readFileSync(join(dirs[0], f))), f);
  }
});
