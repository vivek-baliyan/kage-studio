#!/usr/bin/env node
// capture.mjs <shot.html> <out.mp4> <seconds> [WxH] [theme]: render a 3D shot (Three.js page with window.seek(t)) to mp4, 30 fps.
// The page's `const S = SHOT_JSON` becomes { ground, ink, leak, w, h } from channels/<channel>/brand.json (channel from the path: shorts|films/<channel>/...).
// Then the brand check: the most common colour of the middle and last frames must be the theme's ground exactly, else exit 1
// (bloom and stacked lines lift it; see SKILL.md "3D shot"). Needs Google Chrome ($CHROME) and ffmpeg.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn, execFileSync } from 'node:child_process';
const [src, out, secs, size = '1080x1920', themeArg] = process.argv.slice(2);
if (!src || !out || !secs) { console.error('usage: node engines/render/3d/capture.mjs <shot.html> <out.mp4> <seconds> [WxH] [theme]'); process.exit(1); }
const ROOT = path.resolve(import.meta.dirname, '../../..'), abs = path.resolve(src), FPS = 30, [w, h] = size.split('x').map(Number);
const ch = abs.match(/\/(?:shorts|films)\/([^/]+)\//)?.[1] ?? process.env.CHANNEL;
if (!ch) { console.error('cannot tell the channel from the path; set CHANNEL=<id>'); process.exit(1); }
const brand = JSON.parse(fs.readFileSync(path.join(ROOT, 'channels', ch, 'brand.json'), 'utf8')), th = brand.themes[themeArg || brand.defaultTheme];
const shot = { ground: th.ground, ink: th.ink, leak: th.leak, w, h };
const page = path.join(path.dirname(abs), `.${path.basename(abs)}.page.html`), fr = fs.mkdtempSync(path.join(os.tmpdir(), 'shot3d-'));
const html = fs.readFileSync(abs, 'utf8');
if (!html.includes('const S = SHOT_JSON')) { console.error('the page needs the line: const S = SHOT_JSON'); process.exit(1); }
fs.writeFileSync(page, html.replace('const S = SHOT_JSON', 'const S = ' + JSON.stringify(shot)));
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome3d-'));
const p = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--user-data-dir=${prof}`, '--remote-debugging-port=0', '--allow-file-access-from-files', '--use-angle=metal', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let port; for (let i = 0; i < 100 && !port; i++) { await new Promise(r => setTimeout(r, 100)); try { port = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
const ws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(), errs = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errs.push(d.params.entry.text + ' ' + (d.params.entry.url || '')); pend.get(d.id)?.(d); pend.delete(d.id); };
const send = (method, params = {}) => new Promise(r => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async e => { const r = (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result; if (r?.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r?.result?.value; };
const n = Math.round(secs * FPS); let failed = false;
try {
  await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'file://' + page });
  for (let i = 0; i < 150 && !(await ev('window.__ready===true')); i++) await new Promise(r => setTimeout(r, 100));
  if (!(await ev('window.__ready===true'))) throw new Error('the page never set window.__ready (a script error, or three.js could not load):\n' + errs.join('\n'));
  // Read pixels straight from the WebGL canvas right after seek() draws them (needs preserveDrawingBuffer: true).
  // A page screenshot goes through the compositor and sometimes shows a stale canvas: tested 2026-12-13, dots missing between runs.
  for (let f = 0; f < n; f++) { const url = await ev(`(seek(${f / FPS}), document.querySelector('canvas').toDataURL('image/png'))`); fs.writeFileSync(path.join(fr, String(f).padStart(4, '0') + '.png'), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')); }
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(fr, '%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', out]);
  for (const f of [Math.floor(n / 2), n - 1]) {  // brand check on the PNGs (before compression)
    const px = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', path.join(fr, String(f).padStart(4, '0') + '.png'), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: w * h * 3 + 1024 }), count = new Map();
    for (let i = 0; i < px.length; i += 3 * 7) { const k = '#' + px.subarray(i, i + 3).toString('hex'); count.set(k, (count.get(k) || 0) + 1); }
    const top = [...count].sort((a, b) => b[1] - a[1])[0][0];
    if (top !== th.ground.toLowerCase()) { console.error(`brand check FAILED at frame ${f}: most common colour ${top}, ground is ${th.ground}`); failed = true; }
  }
  console.log(`${n} frames -> ${out}${failed ? '' : ` (ground ${th.ground} exact)`}`);
} finally { ws.close(); p.kill(); fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); fs.rmSync(fr, { recursive: true, force: true }); fs.rmSync(page, { force: true }); }
if (failed) process.exit(1);
