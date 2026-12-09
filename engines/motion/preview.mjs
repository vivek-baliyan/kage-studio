#!/usr/bin/env node
// preview.mjs <video-folder> [shot ...]: render shots moving, from motion.json on top of the approved keyframe stills
// (out/stills/NN{a,b}.html), so the owner can judge the motion before approving it. Word times are ESTIMATED from the
// shot spans in shots.md until a voice exists. Writes out/motion-preview/NN.mp4 and preview.mp4 (all shots in a row).
// Needs Google Chrome ($CHROME) and ffmpeg. A step's `sel` must match an element in its shot's still, or it stops.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';
import { scriptLines } from './check.mjs';
import { shotWords } from './words.mjs';

const [dirArg, ...only] = process.argv.slice(2);
if (!dirArg) { console.error('usage: node engines/motion/preview.mjs shorts/<channel>/<slug> [shot ...]'); process.exit(1); }
const dir = path.resolve(dirArg), stills = path.join(dir, 'out/stills'), out = path.join(dir, 'out/motion-preview');
const FPS = 30, W = 1080, H = 1920;
const plan = JSON.parse(fs.readFileSync(path.join(dir, 'motion.json'), 'utf8'));
const lines = scriptLines(fs.readFileSync(path.join(dir, 'script.md'), 'utf8'));
const eases = fs.readFileSync(new URL('./eases.mjs', import.meta.url), 'utf8').replace(/^export /gm, '')
  + `\nObject.assign(EASE, refEases(${fs.readFileSync(new URL('./measured.json', import.meta.url), 'utf8')}));`;

const RUNTIME = fs.readFileSync(new URL('./runtime.js', import.meta.url), 'utf8');


function page(s, w) {
  const id = String(s.shot).padStart(2, '0'), still = path.join(stills, `${id}${s.still || 'b'}.html`);
  let html = fs.readFileSync(still, 'utf8').replace(/<script>[\s\S]*?<\/script>/g, '').replace(/url\((ground-[a-z]+\.svg)\)/g, `url(file://${stills}/$1)`);
  const C = { steps: s.steps, words: w.words, lead: s.lead ?? 2, punch: !!s.punch, alive: s.alive, alive_move: s.alive_move };
  return html + `<script>${eases}\nconst C = ${JSON.stringify(C)}, FPS = ${FPS}, W = ${W}, H = ${H};\n${RUNTIME}\ntry { window.seek = makeSeek(document, C); window.seek(0); window.__ready = true; } catch (e) { document.title = 'ERROR ' + e.message; window.__ready = true; }</script>`;
}

async function chrome() {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-preview-'));
  const bin = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const p = spawn(bin, ['--headless=new', `--user-data-dir=${prof}`, '--remote-debugging-port=0', '--allow-file-access-from-files', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let port; for (let i = 0; i < 100 && !port; i++) { await new Promise(r => setTimeout(r, 100)); try { port = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  if (!port) throw new Error('Chrome did not start (set $CHROME)');
  const ws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); pend.get(d.id)?.(d); pend.delete(d.id); };
  const send = (method, params = {}) => new Promise(r => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;
  return { send, evaluate, close: async () => { ws.close(); const gone = new Promise(r => p.once('exit', r)); p.kill(); await gone; fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); } };
}

const words = shotWords(plan, lines, fs.readFileSync(path.join(dir, 'shots.md'), 'utf8'), stills);
const shots = plan.shots.filter(s => !only.length || only.includes(String(s.shot)));
fs.mkdirSync(out, { recursive: true });
const c = await chrome(), made = [];
try {
  await c.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  for (const s of shots) {
    const id = String(s.shot).padStart(2, '0'), w = words[s.shot], fr = fs.mkdtempSync(path.join(os.tmpdir(), `mp-${id}-`));
    const file = path.join(fr, `${id}.html`); fs.writeFileSync(file, page(s, w));
    await c.send('Page.navigate', { url: 'file://' + file });
    for (let i = 0; i < 80 && !(await c.evaluate('window.__ready === true && document.fonts.status === "loaded"')); i++) await new Promise(r => setTimeout(r, 100));
    const err = await c.evaluate('document.title.startsWith("ERROR") ? document.title : ""');
    if (err) throw new Error(`shot ${s.shot}: ${err}`);
    await c.evaluate('seek(0)'); await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 10 });  // throwaway: lets Chrome finish its first paint
    const n = Math.round(w.len * FPS);
    for (let f = 0; f < n; f++) {
      await c.evaluate(`seek(${f / FPS})`);
      const shot = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
      fs.writeFileSync(path.join(fr, String(f).padStart(4, '0') + '.jpg'), Buffer.from(shot.result.data, 'base64'));
    }
    const mp4 = path.join(out, `${id}.mp4`);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(fr, '%04d.jpg'), '-vf', 'scale=720:-2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', mp4]);
    fs.rmSync(fr, { recursive: true, force: true }); made.push(mp4);
    console.log(`shot ${s.shot}: ${n} frames, ${w.words.length} words -> ${mp4}`);
  }
} finally { await c.close(); }
const list = path.join(out, 'list.txt'); const all = plan.shots.map(s => path.join(out, String(s.shot).padStart(2, '0') + '.mp4')).filter(f => fs.existsSync(f));  // every shot rendered so far
fs.writeFileSync(list, all.map(m => `file '${m}'`).join('\n'));
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(out, 'preview.mp4')]);
fs.rmSync(list);
console.log(`preview: ${path.join(out, 'preview.mp4')} (word times estimated, no sound)`);
