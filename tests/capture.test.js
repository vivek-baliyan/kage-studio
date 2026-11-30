import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readdirSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { captureFrames } from '../src/render/capture.mjs';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
test('capture writes exactly the requested frames and clears stale ones', { skip: !existsSync(CHROME) }, async () => {
  const out = 'videos/_test/frames'; mkdirSync(out, { recursive:true }); writeFileSync(`${out}/9999.jpg`, 'stale');
  const n = await captureFrames({ root: process.cwd(), slug:'_test', fps:24, from:0, to:0.125, outDir: out, test:true });
  assert.equal(n, 3); assert.deepEqual(readdirSync(out).sort(), ['0000.jpg','0001.jpg','0002.jpg']); rmSync('videos/_test', { recursive:true, force:true }); });
test('missing Chrome gives a one-line actionable error', async () =>
  assert.rejects(captureFrames({ chrome:'/nope', root:'.', slug:'_test', fps:24, from:0, to:0.1, outDir:'videos/_test/f2' }), /Chrome not found at \/nope/));
