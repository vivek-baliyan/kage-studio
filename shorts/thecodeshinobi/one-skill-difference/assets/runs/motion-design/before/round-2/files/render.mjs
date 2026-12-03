// Render scene.js to out.mp4 (1080×1080, 60 fps, 6 s) with @napi-rs/canvas and ffmpeg.
// Usage: node render.mjs [out.mp4] [--stills 0.5,1.2,...]   (--stills writes PNGs to ./stills instead)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { drawFrame, SIZE, DURATION } = require('./scene.js');

const F = './node_modules/@fontsource/';
for (const w of [400, 500, 600, 700]) GlobalFonts.registerFromPath(`${F}inter/files/inter-latin-${w}-normal.woff2`, 'Inter');
GlobalFonts.registerFromPath(`${F}jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2`, "JetBrains Mono");

const args = process.argv.slice(2);
const canvas = createCanvas(SIZE, SIZE);
const ctx = canvas.getContext('2d');

const si = args.indexOf('--stills');
if (si >= 0) {
  mkdirSync('stills', { recursive: true });
  for (const t of args[si + 1].split(',').map(Number)) {
    ctx.clearRect(0, 0, SIZE, SIZE);
    drawFrame(ctx, t);
    writeFileSync(`stills/t${t.toFixed(2)}.png`, canvas.toBuffer('image/png'));
  }
  process.exit(0);
}

const out = args[0] ?? 'out.mp4', FPS = 60, N = Math.round(DURATION * FPS);
const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${SIZE}x${SIZE}`, '-r', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-tune', 'animation', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < N; f++) {
  ctx.clearRect(0, 0, SIZE, SIZE);
  drawFrame(ctx, f === N - 1 ? DURATION : f / FPS); // last frame is the settled end state
  const buf = ctx.getImageData(0, 0, SIZE, SIZE).data;
  if (!ff.stdin.write(Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength))) await new Promise(r => ff.stdin.once('drain', r));
}
ff.stdin.end();
await new Promise(r => ff.on('close', r));
console.log(`wrote ${out}: ${N} frames`);
