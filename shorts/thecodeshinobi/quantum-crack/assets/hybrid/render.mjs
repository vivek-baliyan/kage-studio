#!/usr/bin/env node
// render.mjs: hybrid scenes -> out/hybrid/NN.mp4 and draft.mp4 (all scenes in a row). 1080x1920, 30 fps; word times from ../../timings.json (voice engine) when it exists, else estimated.
// usage: node render.mjs                 all scenes
//        node render.mjs 1 5 8           only these scenes (draft.mp4 is rebuilt from every NN.mp4 present)
//        node render.mjs still 4:6.9 8:5 write PNG stills "scene:seconds" to out/hybrid/stills/ and stop
// Needs Google Chrome ($CHROME) and ffmpeg.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn, execFileSync } from 'node:child_process';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.resolve(here, '../../../../..');
const out = path.resolve(here, '../../out/hybrid'); fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(path.join(here, 'scenes.html'), 'utf8').replace('BRAND_JSON', fs.readFileSync(path.join(root, 'channels/thecodeshinobi/brand.json'), 'utf8'))
  .replace('TIMINGS_JSON', fs.existsSync(path.resolve(here, '../../timings.json')) ? fs.readFileSync(path.resolve(here, '../../timings.json'), 'utf8') : 'null')
  .replace('FONT_INTER', 'file://' + path.join(root, 'assets/fonts/inter.woff2')).replace('FONT_MONO', 'file://' + path.join(root, 'assets/fonts/jetbrains-mono.woff2'));
const page = path.join(out, 'scenes.html'); fs.writeFileSync(page, html);
const args = process.argv.slice(2), stills = args[0] === 'still', FPS = 30;
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'hyb-'));
const p = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--user-data-dir=${prof}`, '--remote-debugging-port=0', '--allow-file-access-from-files', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let port; for (let i = 0; i < 100 && !port; i++) { await new Promise(r => setTimeout(r, 100)); try { port = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
const ws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); pend.get(d.id)?.(d); pend.delete(d.id); };
const send = (method, params = {}) => new Promise(r => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async e => { const r = (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result; if (r?.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r?.result?.value; };
try {
  await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'file://' + page });
  for (let i = 0; i < 100 && !(await ev('window.__ready===true')); i++) await new Promise(r => setTimeout(r, 100));
  const paint = () => ev('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');  // wait for paint before every capture: without it a frame can be half-drawn (published video, frame 146, 4.87 s)
  const shot = async f => fs.writeFileSync(f, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
  if (stills) {
    const d = path.join(out, 'stills'); fs.mkdirSync(d, { recursive: true });
    for (const a of args.slice(1)) { const [n, t] = a.split(':'); await ev(`load(${n})`); await ev(`seek(${t})`); await paint(); await shot(path.join(d, `${n}-${t}.png`)); }
    console.log('stills in', d);
  } else {
    const all = Object.keys(JSON.parse(await ev('JSON.stringify(Object.keys(SC))'))).length ? JSON.parse(await ev('JSON.stringify(Object.keys(SC))')) : [];
    const want = args.length ? args : all;
    for (const n of want) {
      await ev(`load(${n})`); const dur = await ev(`SC[${n}].dur`), nf = Math.round(dur * FPS), fr = path.join(out, `f${n}`);
      fs.rmSync(fr, { recursive: true, force: true }); fs.mkdirSync(fr);
      for (let f = 0; f < nf; f++) { await ev(`seek(${f / FPS})`); await paint(); await shot(path.join(fr, String(f).padStart(4, '0') + '.png')); }
      const mp4 = path.join(out, `${String(n).padStart(2, '0')}.mp4`);
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(fr, '%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4]);
      fs.rmSync(fr, { recursive: true, force: true }); console.log('scene', n, nf, 'frames');
    }
    const files = all.map(n => path.join(out, `${String(n).padStart(2, '0')}.mp4`)).filter(f => fs.existsSync(f));
    fs.writeFileSync(path.join(out, 'list.txt'), files.map(f => `file '${f}'`).join('\n'));
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(out, 'list.txt'), '-c', 'copy', path.join(out, 'draft.mp4')]);
    const voice = path.resolve(here, '../../out/voice.wav');  // the approved voice, when it exists, under the picture
    if (fs.existsSync(voice)) { execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(out, 'draft.mp4'), '-i', voice, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', path.join(out, 'draft-voice.mp4')]); console.log('with voice:', path.join(out, 'draft-voice.mp4')); }
    console.log('draft:', path.join(out, 'draft.mp4'));
  }
} finally { ws.close(); p.kill(); fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); }
