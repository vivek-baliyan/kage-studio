// Frame capture: serves the project over http (so ES modules load), drives headless Chrome over the DevTools
// Protocol, calls window.render(t) per frame and saves JPEGs. No npm dependencies.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, rmSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { tmpdir } from 'node:os';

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

// Opens the capture page for a video and waits until it is ready. Returns { browser, close }.
async function openPage({ root = process.cwd(), slug, dir, width, height, timings, chrome = DEFAULT_CHROME, test = false, theme, worker }) {
  if (!existsSync(chrome)) throw new Error(`Chrome not found at ${chrome} — install Google Chrome or pass --chrome <path>`);
  const server = await serve(root), port = server.address().port;
  const browser = await openChrome(chrome, worker == null ? join(resolve(root), '.chrome-profile') : join(tmpdir(), `kage-chrome-${process.pid}-${worker}`), width, height);
  const close = () => { browser.close(); server.close(); };
  try {
    await browser.cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await browser.cdp('Page.navigate', { url: `http://127.0.0.1:${port}/engine/src/render/page.html?dir=${encodeURIComponent(dir ?? '')}${test ? '&test=1' : ''}${timings ? `&timings=${encodeURIComponent(timings)}` : ''}${theme ? `&theme=${encodeURIComponent(theme)}` : ''}` });
    for (let i = 0; i < 100; i++) { if (await browser.evaluate('window.ready === true').catch(() => false)) break; await new Promise(r => setTimeout(r, 100)); }
    if (!(await browser.evaluate('window.ready === true'))) throw new Error(`page for '${slug}' never became ready (check ${dir}/scenes.json, lines.json, timings.json)`);
  } catch (e) { close(); throw e; }
  return { browser, close };
}

// Renders frames for [from, to) at fps (width x height; 1080x1920 for Shorts) into outDir as 0000.jpg ... (outDir is emptied first). Returns the count.
// dir: the video folder relative to root (films/<channel>/<slug>). timings: another timings file in it, e.g. a placeholder for a silent preview.
// times: render exactly these seconds instead of [from, to) (check sheets). theme: override scenes.json "theme".
// workers: Chrome instances, each on a contiguous range of frames with its own profile; frame t is the same however it is
// rendered, so the images are identical (tests/capture.test.js). Default 1.
export async function captureFrames({ width = 1920, height = 1080, fps = 24, from = 0, to, outDir, quality = 92, onProgress, stats, times, workers = 1, ...page }) {
  if (!existsSync(page.chrome ?? DEFAULT_CHROME)) throw new Error(`Chrome not found at ${page.chrome ?? DEFAULT_CHROME} — install Google Chrome or pass --chrome <path>`);
  rmSync(outDir, { recursive: true, force: true }); mkdirSync(outDir, { recursive: true });
  const ts = times ?? Array.from({ length: Math.round((to - from) * fps) }, (_, f) => from + f / fps), n = ts.length;
  const k = Math.max(1, Math.min(workers, n)), size = Math.ceil(n / k);
  const run = async w => {
    const lo = w * size, hi = Math.min(n, lo + size);
    const { browser, close } = await openPage({ ...page, width, height, worker: k > 1 ? w : undefined });
    try {
      for (let f = lo; f < hi; f++) {
        const a = performance.now();
        await browser.evaluate(`window.render(${ts[f]})`);
        const b = performance.now();
        const shot = await browser.cdp('Page.captureScreenshot', { format: 'jpeg', quality });
        if (stats) { stats.renderMs = (stats.renderMs ?? 0) + b - a; stats.shotMs = (stats.shotMs ?? 0) + performance.now() - b; }
        writeFileSync(join(outDir, `${String(f).padStart(4, '0')}.jpg`), Buffer.from(shot.result.data, 'base64'));
        if (onProgress && w === 0 && (f - lo) % 240 === 0) onProgress(f, n);
      }
    } finally { close(); if (k > 1) rmSync(join(tmpdir(), `kage-chrome-${process.pid}-${w}`), { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); }
  };
  await Promise.all(Array.from({ length: k }, (_, w) => run(w)));
  return n;
}

// Runs in the page: every visible piece of text in the frame, grouped by the block it belongs to (the nearest element
// matching sel, see textcheck.js ROLE_SELECTOR). Size is the smallest font size in the block times its on-screen scale;
// the text is the block's own text (not that of blocks inside it); the box is the union of the text's own boxes (not the block's, which may span the frame), and boxes the line boxes themselves; opacity is the most opaque
// word's (words fade in one by one); a block's data-text, when set, is its text (text drawn as styled runs); clipped when an element between the text and its block hides overflowing text.
export function collectText(sel) {
  const root = document.getElementById('f') ?? document.body, blocks = new Map();
  const opacityOf = el => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return 0; o *= +cs.opacity; } return o; };
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) {
    if (!n.nodeValue.trim() || !n.parentElement) continue;
    const el = n.parentElement, op = opacityOf(el);
    if (op <= 0.01) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    let block = el.closest(sel); if (!block || !root.contains(block)) block = el;
    let b = blocks.get(block);
    if (!b) { b = { block, text: '', boxes: [], x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity, size: Infinity, opacity: 0, clipped: false }; blocks.set(block, b); }
    b.text += ' ' + n.nodeValue;
    let scale = 1;
    if (el instanceof SVGElement) { const m = el.getScreenCTM(); scale = m ? Math.hypot(m.a, m.b) : 1; }
    else { let e = el; while (e && getComputedStyle(e).display === 'inline') e = e.parentElement; if (e?.offsetHeight) scale = e.getBoundingClientRect().height / e.offsetHeight; }
    if (op >= 0.5 || b.size === Infinity) b.size = Math.min(b.size, parseFloat(getComputedStyle(el).fontSize) * scale);
    b.opacity = Math.max(b.opacity, op);
    for (const q of range.getClientRects()) if (q.width && q.height) b.boxes.push([q.left, q.top, q.width, q.height].map(v => Math.round(v)));
    b.x0 = Math.min(b.x0, r.left); b.y0 = Math.min(b.y0, r.top); b.x1 = Math.max(b.x1, r.right); b.y1 = Math.max(b.y1, r.bottom);
    for (let e = el; e && !(e instanceof SVGElement); e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.overflow !== 'visible' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) { b.clipped = true; break; }
      if (e === block) break;
    }
  }
  const r1 = x => Math.round(x * 10) / 10, list = [...blocks.values()];
  // within: the blocks this one sits inside (a chip inside a log line); they are not checked against each other for overlap
  return list.map((b, i) => ({ id: i, within: list.flatMap((a, j) => a.block !== b.block && a.block.contains(b.block) ? [j] : []),
    text: (b.block.dataset?.text ?? b.text).replace(/\s+/g, ' ').trim(), cls: [...(b.block.classList ?? [])], tagged: b.block.getAttribute('data-text-role'),
    size: r1(b.size), x: r1(b.x0), y: r1(b.y0), w: r1(b.x1 - b.x0), h: r1(b.y1 - b.y0), opacity: Math.round(b.opacity * 100) / 100, clipped: b.clipped, boxes: b.boxes }));
}

// Text audit: renders each time in times (seconds) and measures the text on screen. Returns [{ t, items }] with each
// item's role filled in (roleOf in textcheck.js); textFindings judges them.
export async function auditText({ width = 1920, height = 1080, times, selector, roleOf, ...page }) {
  const { browser, close } = await openPage({ ...page, width, height });
  try {
    await browser.evaluate(`window.__collectText = ${collectText.toString()}`);
    const out = [];
    for (const t of times) {
      await browser.evaluate(`window.render(${t})`);
      const items = await browser.evaluate(`window.__collectText(${JSON.stringify(selector)})`);
      out.push({ t, items: items.map(({ cls, tagged, ...i }) => ({ ...i, role: roleOf(cls, tagged) })) });
    }
    return out;
  } finally { close(); }
}

// Runs in the page: the elements under #f painted in the leak colour (text colour, fill, stroke or background) that are
// visible and have no [data-leak] ancestor. Returns one entry per element: a short path of its classes and tag.
function collectLeak(leak) {
  const hex = c => { const m = c && c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/); return m && (m[4] == null || Number(m[4]) > 0) ? '#' + [m[1], m[2], m[3]].map(v => Number(v).toString(16).padStart(2, '0')).join('') : null; };
  const seen = el => { for (let e = el; e && e.id !== 'f'; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.05) return false; } return true; };
  const name = el => { const parts = []; for (let e = el; e && e.id !== 'f' && parts.length < 3; e = e.parentElement) { const c = typeof e.className === 'string' ? e.className.trim().split(/\s+/)[0] : e.className?.baseVal?.split(/\s+/)[0]; parts.unshift(c ? `${e.tagName.toLowerCase()}.${c}` : e.tagName.toLowerCase()); if (c) break; } return parts.join(' > '); };
  const out = [];
  for (const el of document.querySelectorAll('#f *')) {
    if (el.closest('[data-leak]')) continue;
    const s = getComputedStyle(el), own = el.childNodes.length && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const hit = (own && hex(s.color) === leak) || hex(s.backgroundColor) === leak || (el instanceof SVGElement && (hex(s.fill) === leak || hex(s.stroke) === leak));
    if (hit && seen(el)) { const r = el.getBoundingClientRect(); if (r.width * r.height > 4) out.push(name(el)); }
  }
  return out;
}

// Leak-colour audit: renders each time in `times` and lists what wears the leak colour untagged.
// Returns [{ t, els: ['span.em', 'svg.rg-svg > line', ...] }].
export async function auditLeak({ width = 1920, height = 1080, times, leak, ...page }) {
  const { browser, close } = await openPage({ ...page, width, height });
  try {
    await browser.evaluate(`window.__collectLeak = ${collectLeak.toString()}`);
    const out = [];
    for (const t of times) {
      await browser.evaluate(`window.render(${t})`);
      out.push({ t, els: await browser.evaluate(`window.__collectLeak(${JSON.stringify(leak.toLowerCase())})`) });
    }
    return out;
  } finally { close(); }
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
