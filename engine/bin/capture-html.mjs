#!/usr/bin/env node
// Record any self-contained HTML animation to MP4, frame by frame, on a virtual clock.
// Usage: node engine/bin/capture-html.mjs <file.html> <out.mp4> [--size 1080x1080] [--secs 7] [--fps 30]
// Before the page loads, it swaps in a virtual clock (performance.now, Date.now, requestAnimationFrame,
// setTimeout, setInterval), seeks any paused GSAP timelines registered on window.__timelines, and pauses every Web Animation (CSS animations, transitions, WAAPI), setting each one's
// time per frame. So JS (GSAP, three.js), CSS and WAAPI all advance exactly 1/fps per frame, however slow the machine.
// The file's folder is served over http; CDN scripts load over the network. No npm dependencies.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const [W, H] = opt('--size', '1080x1080').split('x').map(Number);
const SECS = Number(opt('--secs', '7')), FPS = Number(opt('--fps', '30'));
const PROBE = opt('--probe', null); // JS expression logged per frame, for debugging
const [file, out] = args;
if (!file || !out) { console.error('usage: capture-html.mjs <file.html> <out.mp4> [--size WxH] [--secs N] [--fps N]'); process.exit(1); }
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const CLOCK = `(() => {
  let vt = 0; const t0 = Date.now(); const _raf = window.requestAnimationFrame.bind(window); let seq = 0; const timers = new Map(); let rafs = []; const born = new WeakMap();
  performance.now = () => vt; Date.now = () => t0 + vt;
  const _Date = Date; window.Date = class extends _Date { constructor(...a) { a.length ? super(...a) : super(t0 + vt); } static now() { return t0 + vt; } };
  window.requestAnimationFrame = cb => { rafs.push([++seq, cb]); return seq; };
  window.cancelAnimationFrame = id => { rafs = rafs.filter(r => r[0] !== id); };
  window.setTimeout = (cb, ms = 0, ...a) => { timers.set(++seq, { at: vt + Math.max(0, ms), cb, a }); return seq; };
  window.setInterval = (cb, ms = 0, ...a) => { timers.set(++seq, { at: vt + Math.max(1, ms), cb, a, every: Math.max(1, ms) }); return seq; };
  window.clearTimeout = window.clearInterval = id => timers.delete(id);
  const anims = () => { for (const an of document.getAnimations()) { if (!born.has(an)) { born.set(an, vt); an.pause(); } an.currentTime = vt - born.get(an); } };
  window.__step = ms => {
    const end = vt + ms;
    for (;;) {
      let next = null; for (const [id, t] of timers) if (t.at <= end && (!next || t.at < next[1].at)) next = [id, t];
      if (!next) break; const [id, t] = next; vt = Math.max(vt, t.at);
      if (t.every) t.at += t.every; else timers.delete(id);
      try { typeof t.cb === 'function' ? t.cb(...t.a) : eval(t.cb); } catch (e) { console.error(e); }
    }
    vt = end; const run = rafs; rafs = []; for (const [, cb] of run) { try { cb(vt); } catch (e) { console.error(e); } }
    if (window.__timelines) for (const tl of Object.values(window.__timelines)) { try { tl.seek?.(vt / 1000, false); } catch (e) { console.error(e); } } // HyperFrames-style paused GSAP timelines
    anims(); return vt;
  };
  window.__anims = anims;
  window.__painted = () => new Promise(r => _raf(() => _raf(() => r(true))));
})();`;

const root = dirname(resolve(file));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = createServer((req, res) => {
  const p = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(root) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream' }); res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));

const profile = mkdtempSync(join(tmpdir(), 'cap-')), frames = mkdtempSync(join(tmpdir(), 'frames-'));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--use-angle=metal', '--enable-unsafe-swiftshader', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 75 && !target; i++) { await new Promise(r => setTimeout(r, 200)); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
if (!target) { chrome.kill(); throw new Error('Chrome DevTools endpoint never answered'); }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pending = new Map(); const errors = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); };
const cdp = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async x => (await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result?.result?.value;

try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${basename(file)}` });
  for (let i = 0; i < 150; i++) { if (await ev('document.readyState') === 'complete') break; await new Promise(r => setTimeout(r, 100)); }
  await ev('document.fonts.ready.then(() => true)'); await new Promise(r => setTimeout(r, 300)); await ev('window.__anims()');
  const n = Math.round(SECS * FPS);
  for (let f = 0; f < n; f++) {
    if (f > 0) await ev(`window.__step(${1000 / FPS})`); else await ev('window.__step(0)');
    await ev('window.__painted()');
    if (PROBE) console.log(f, JSON.stringify(await ev(PROBE)));
    const shot = await cdp('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(frames, `${String(f).padStart(4, '0')}.png`), Buffer.from(shot.result.data, 'base64'));
  }
  mkdirSync(dirname(resolve(out)), { recursive: true });
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', join(frames, '%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', out], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr);
  console.log(`${out}: ${n} frames, ${W}x${H}, ${FPS} fps${errors.length ? `, page errors: ${errors.slice(0, 3).join(' | ')}` : ''}`);
} finally {
  ws.close(); server.close();
  await new Promise(r => { chrome.once('exit', r); chrome.kill(); setTimeout(r, 3000); });
  for (const d of [profile, frames]) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
