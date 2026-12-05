// Renders index.html frame by frame in headless Chrome (GPU on), then encodes out/proof.mp4.
// node render.mjs [--fps 30] [--from 0] [--to 12] [--still 3.0,5.8] [--ref path/to/reel.mp4]
// With --ref, also writes out/compare.mp4: the reference (left) next to ours (right), with the reference audio.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const fps = +arg('fps', 30), from = +arg('from', 0), to = +arg('to', 12), ref = arg('ref'), still = arg('still'), theme = arg('theme');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };

const server = createServer((req, res) => {
  const p = resolve(here, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(here) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream' }); res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port, dbg = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--hide-scrollbars',
  `--remote-debugging-port=${dbg}`, `--user-data-dir=${join(here, 'out', '.chrome')}`, '--window-size=1080,1920', 'about:blank'], { stdio: 'ignore' });

let target;
for (let i = 0; i < 75 && !target; i++) { await new Promise(r => setTimeout(r, 200)); try { target = (await (await fetch(`http://127.0.0.1:${dbg}/json`)).json()).find(t => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map(); const logs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown' || m.method === 'Runtime.consoleAPICalled') logs.push(JSON.stringify(m.params).slice(0, 400)); };
const cdp = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async expr => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };

try {
  await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?render=1&t=0${theme ? '&theme=' + theme : ''}` });
  for (let i = 0; i < 150; i++) { if (await evaluate('window.ready === true').catch(() => false)) break; await new Promise(r => setTimeout(r, 100)); }
  if (!(await evaluate('window.ready === true'))) throw new Error('page never became ready\n' + logs.join('\n'));
  console.log('renderer:', await evaluate(`(() => { const gl = document.querySelector('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; })()`));
  const shot = async (t, file) => { await evaluate(`window.render(${t})`); const s = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 92 }); writeFileSync(file, Buffer.from(s.result.data, 'base64')); };

  if (still) {
    mkdirSync(join(here, 'out', 'stills'), { recursive: true });
    for (const t of still.split(',')) await shot(+t, join(here, 'out', 'stills', `${theme ? theme + '-' : ''}${(+t).toFixed(2)}.jpg`));
    console.log('stills written');
  } else {
    const dir = join(here, 'out', 'frames'); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const n = Math.round((to - from) * fps), t0 = Date.now();
    for (let f = 0; f < n; f++) { await shot(from + f / fps, join(dir, `${String(f).padStart(4, '0')}.jpg`)); if (f % 60 === 0) process.stdout.write(`frame ${f}/${n}\n`); }
    console.log(`${n} frames in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    const out = join(here, 'out', theme ? `proof-${theme}.mp4` : 'proof.mp4');
    const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', join(dir, '%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out], { encoding: 'utf8' });
    if (r.status) throw new Error(r.stderr);
    console.log('wrote', out);
    if (ref) {
      const cmp = join(here, 'out', 'compare.mp4');
      const c = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(from), '-t', String(to - from), '-i', ref, '-i', out, '-filter_complex',
        '[0:v]scale=540:960,setsar=1[a];[1:v]scale=540:960,setsar=1[b];[a][b]hstack[v]', '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', cmp], { encoding: 'utf8' });
      if (c.status) throw new Error(c.stderr); console.log('wrote', cmp);
    }
  }
  if (logs.length) console.log('page logs:\n' + logs.slice(0, 10).join('\n'));
} finally { ws.close(); chrome.kill(); server.close(); }
