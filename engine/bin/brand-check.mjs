#!/usr/bin/env node
// Brand check sheets: renders one frame from every scene of a Shorts video in each brand theme and tiles them into
// <video>/out/<tag>-<theme>.jpg, so a palette or CSS change can be checked by eye in every theme at once.
//   node engine/bin/brand-check.mjs <slug> [<slug> ...] [--themes indigo,frost] [--tag check]
// Frames are taken 70 % into each scene (at most 1.8 s in). Uses timings.json, or timings-preview.json if there is
// no voice yet. Themes default to every theme in the channel's brand.json.
import { readFileSync, existsSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, videoDir } from '../src/paths.mjs';
import { sceneSpans } from '../src/timeline.js';
import { captureFrames, requireFfmpeg } from '../src/render/capture.mjs';
import { BRAND } from '../src/brand.js';

const args = process.argv.slice(2), opt = k => { const i = args.indexOf(`--${k}`); return i < 0 ? null : args.splice(i, 2)[1]; };
const tag = opt('tag') ?? 'check', themes = (opt('themes') ?? Object.keys(BRAND.themes).join(',')).split(',');
if (!args.length) { console.error('usage: brand-check.mjs <slug> [...] [--themes a,b] [--tag check]'); process.exit(1); }
requireFfmpeg();
const readJ = p => JSON.parse(readFileSync(p, 'utf8'));

for (const slug of args) {
  const dir = videoDir(slug);
  const tf = existsSync(join(dir, 'timings.json')) ? 'timings.json' : 'timings-preview.json';
  const data = readJ(join(dir, 'scenes.json')); data.lines = readJ(join(dir, 'lines.json')); data.timings = readJ(join(dir, tf));
  const times = sceneSpans(data, data.timings).map(s => s.start + Math.min(1.8, (s.end - s.start) * 0.7));
  const cols = Math.min(times.length, 6), rows = Math.ceil(times.length / cols);
  for (const theme of themes) {
    const frames = join(dir, 'out', `${tag}-frames`);
    await captureFrames({ root: ROOT, slug, dir: relative(ROOT, dir), width: 1080, height: 1920, timings: tf, times, theme, outDir: frames });
    const sheet = join(dir, 'out', `${tag}-${theme}.jpg`);
    const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '1', '-i', join(frames, '%04d.jpg'),
      '-vf', `scale=360:-1,pad=368:648:4:4:black,tile=${cols}x${rows}`, '-frames:v', '1', '-q:v', '3', sheet], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`tile failed: ${r.stderr}`);
    rmSync(frames, { recursive: true, force: true });
    console.log(`${relative(ROOT, sheet)}  (${times.length} scenes)`);
  }
}
