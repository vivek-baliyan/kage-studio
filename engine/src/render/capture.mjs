// Frame capture: serves the project over http (so ES modules load), drives headless Chrome over the DevTools
// Protocol, calls window.render(t) per frame and saves JPEGs. No npm dependencies.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, rmSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';

export const DEFAULT_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const MIME = { '.css': 'text/css', '.woff2': 'font/woff2', '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

function serve(root) {
  const server = createServer((req, res) => {
    const p = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(resolve(root)) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream' }); res.end(readFileSync(p));
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

async function openChrome(chrome, profileDir, width, height) {
  const port = 9300 + Math.floor(Math.random() * 500);
  const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`, `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 75 && !target; i++) {
    await new Promise(r => setTimeout(r, 200));
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {}
  }
  if (!target) { proc.kill(); throw new Error('Chrome started but its DevTools endpoint never answered'); }
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const cdp = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async expr => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(`page error: ${r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text}`);
    return r.result?.result?.value;
  };
  return { cdp, evaluate, close: () => { ws.close(); proc.kill(); } };
}

// Renders frames for [from, to) at fps (width x height; 1080x1920 for Shorts) into outDir as 0000.jpg ... (outDir is emptied first). Returns the count.
// dir: the video folder relative to root (films/<channel>/<slug>). timings: another timings file in it, e.g. a placeholder for a silent preview.
// times: render exactly these seconds instead of [from, to) (check sheets). theme: override scenes.json "theme".
export async function captureFrames({ root = process.cwd(), slug, dir, width = 1920, height = 1080, timings, fps = 24, from = 0, to, outDir, chrome = DEFAULT_CHROME, test = false, quality = 92, onProgress, stats, times, theme }) {
  if (!existsSync(chrome)) throw new Error(`Chrome not found at ${chrome} — install Google Chrome or pass --chrome <path>`);
  rmSync(outDir, { recursive: true, force: true }); mkdirSync(outDir, { recursive: true });
  const server = await serve(root), port = server.address().port;
  const browser = await openChrome(chrome, join(resolve(root), '.chrome-profile'), width, height);
  try {
    await browser.cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await browser.cdp('Page.navigate', { url: `http://127.0.0.1:${port}/engine/src/render/page.html?dir=${encodeURIComponent(dir ?? '')}${test ? '&test=1' : ''}${timings ? `&timings=${encodeURIComponent(timings)}` : ''}${theme ? `&theme=${encodeURIComponent(theme)}` : ''}` });
    for (let i = 0; i < 100; i++) { if (await browser.evaluate('window.ready === true').catch(() => false)) break; await new Promise(r => setTimeout(r, 100)); }
    if (!(await browser.evaluate('window.ready === true'))) throw new Error(`page for '${slug}' never became ready (check ${dir}/scenes.json, lines.json, timings.json)`);
    const ts = times ?? Array.from({ length: Math.round((to - from) * fps) }, (_, f) => from + f / fps), n = ts.length;
    for (let f = 0; f < n; f++) {
      const a = performance.now();
      await browser.evaluate(`window.render(${ts[f]})`);
      const b = performance.now();
      const shot = await browser.cdp('Page.captureScreenshot', { format: 'jpeg', quality });
      if (stats) { stats.renderMs = (stats.renderMs ?? 0) + b - a; stats.shotMs = (stats.shotMs ?? 0) + performance.now() - b; }
      writeFileSync(join(outDir, `${String(f).padStart(4, '0')}.jpg`), Buffer.from(shot.result.data, 'base64'));
      if (onProgress && f % 240 === 0) onProgress(f, n);
    }
    return n;
  } finally { browser.close(); server.close(); }
}

export function requireFfmpeg() {
  if (spawnSync('ffmpeg', ['-version']).error) throw new Error('ffmpeg not found — brew install ffmpeg');
}

// Encodes frames (and optional audio) into an H.264 MP4.
export function encodeVideo({ framesDir, fps = 24, audio, out }) {
  requireFfmpeg();
  const args = ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', join(framesDir, '%04d.jpg')];
  if (audio) args.push('-i', audio);
  args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20');
  if (audio) args.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
  args.push(out);
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg encode failed: ${r.stderr}`);
  return out;
}
