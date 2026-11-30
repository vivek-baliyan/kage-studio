// THROWAWAY SPIKE: capture kathputli-anim.html frame by frame via Chrome DevTools Protocol (no npm deps).
// usage: node render.mjs [timings.json]  -> frames/0000.jpg ...
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
const FPS = 24, DUR = +(process.env.DUR || 17.5), dir = new URL('.', import.meta.url).pathname;
const timings = process.argv[2] && existsSync(process.argv[2]) ? JSON.parse(readFileSync(process.argv[2], 'utf8')) : null;
rmSync(dir + 'frames', { recursive: true, force: true }); mkdirSync(dir + 'frames');

const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', ...(process.env.WEBGL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--disable-gpu']), '--hide-scrollbars',
  '--remote-debugging-port=9333', `--user-data-dir=${dir}.chrome-profile`, '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 50 && !target; i++) { await new Promise(r => setTimeout(r, 200));
  try { target = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(t => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const cdp = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async expr => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r; };

await cdp('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: process.env.URL || 'file://' + dir + (process.env.PAGE || 'kathputli-anim.html') + '?t=0' });
await new Promise(r => setTimeout(r, 1500));
if (timings) await evalJs(`window.setTimings(${JSON.stringify(timings)})`);
const t0 = Date.now();
for (let f = 0; f < FPS * DUR; f++) {
  await evalJs(`window.render(${f / FPS})`);
  const shot = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
  writeFileSync(`${dir}frames/${String(f).padStart(4, '0')}.jpg`, Buffer.from(shot.result.data, 'base64'));
}
console.log(`${FPS * DUR} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
ws.close(); chrome.kill();
