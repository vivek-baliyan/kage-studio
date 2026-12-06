import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseReview, checkReview, sha256, promptFor } from '../src/coldreview.mjs';

const dir = mkdtempSync(join(tmpdir(), 'cold-')), video = join(dir, 'video.mp4'), rev = join(dir, 'cold-review.md');
writeFileSync(video, 'frames');
const sha = sha256(video);
test('parse counts ranked lines and reads the sha', () => {
  const r = parseReview(`video-sha256: ${'a'.repeat(64)}\n- P0 @3s: x\n- P1 @4s: y\n* P1 @5s: z\nnote P2 in text\n- **P2** @6s: w`);
  assert.deepEqual(r, { sha: 'a'.repeat(64), P0: 1, P1: 2, P2: 1 });
});
test('missing review: not ok', () => assert.equal(checkReview(join(dir, 'none.md'), video).ok, false));
test('a review of another render is stale', () => { writeFileSync(rev, `video-sha256: ${'b'.repeat(64)}\nNo P0.`); assert.match(checkReview(rev, video).why, /another render/); });
test('a P0 blocks', () => { writeFileSync(rev, `video-sha256: ${sha}\n- P0 @1s: text cut off`); assert.equal(checkReview(rev, video).ok, false); });
test('no P0 and the right sha passes', () => { writeFileSync(rev, `video-sha256: ${sha}\nNo P0.\n- P1 @9s: flat`); const r = checkReview(rev, video); assert.equal(r.ok, true); assert.equal(r.P1, 1); });
test('the prompt carries the sha and the ranking', () => assert.match(promptFor('s', sha), new RegExp(`video-sha256: ${sha}[\\s\\S]*- P0 @`)));
