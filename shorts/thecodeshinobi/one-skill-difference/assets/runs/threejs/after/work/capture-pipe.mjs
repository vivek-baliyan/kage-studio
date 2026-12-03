#!/usr/bin/env node
// Sandbox-friendly recorder: drives chrome-headless-shell over --remote-debugging-pipe (no TCP/unix sockets),
// single-process, with the same virtual clock as engine/bin/capture-html.mjs.
// CDN requests for three@0.170.0 are answered from a local npm copy (same files) because the sandbox proxy
// needs auth Chrome cannot pass. The page itself is unchanged.
// Usage: node capture-pipe.mjs index.html out.mp4 [--secs 8] [--fps 30]
//        node capture-pipe.mjs index.html stills-dir --stills 0.5,4,8
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir, homedir } from 'node:os';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const SECS = Number(opt('--secs', '8')), FPS = Number(opt('--fps', '30'));
const STILLS = opt('--stills', null);
const THREE_DIR = opt('--three', join(process.env.TMPDIR || tmpdir(), 'npm/node_modules/three'));
const [file, out] = args;
const HS = opt('--chrome', join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell'));
const CLOCK = readFileSync('/Users/zeus/Desktop/Projects/kage-studio/engine/bin/capture-html.mjs', 'utf8').match(/const CLOCK = `([\s\S]*?)`;/)[1];

const profile = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'cap-'));
const chrome = spawn(HS, ['--single-process', '--no-sandbox', '--hide-scrollbars', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--window-size=1080,1080', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
let stderr = ''; chrome.stderr.on('data', d => { stderr = (stderr + d).slice(-4000); });
chrome.on('exit', (code, sig) => { if (!done) { console.error('chrome exited', code, sig, '\n' + stderr.split('\n').filter(l => !/trust settings/.test(l)).slice(-12).join('\n')); process.exit(1); } });
let done = false;
const [toC, fromC] = [chrome.stdio[3], chrome.stdio[4]];
let n = 0, chunks = []; const pending = new Map(); const errors = []; let onEvent = () => {};
fromC.on('data', d => {
  let start = 0;
  for (let i = 0; i < d.length; i++) if (d[i] === 0) {
    chunks.push(d.subarray(start, i)); const m = JSON.parse(Buffer.concat(chunks).toString()); chunks = []; start = i + 1;
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else onEvent(m);
  }
  if (start < d.length) chunks.push(d.subarray(start));
});
let SID;
const cdp = (method, params = {}, sessionId = SID) => new Promise(r => { const id = ++n; pending.set(id, r); toC.write(JSON.stringify({ id, method, params, sessionId }) + '\0'); });
const ev = async x => { const m = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (m.result?.exceptionDetails) errors.push(m.result.exceptionDetails.exception?.description); return m.result?.result?.value; };
const wait = ms => new Promise(r => setTimeout(r, ms));

onEvent = m => {
  if (m.method === 'Fetch.requestPaused') {
    const { requestId, request } = m.params;
    const mm = request.url.match(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)$/);
    const p = mm && join(THREE_DIR, mm[1]);
    if (p && existsSync(p)) cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, body: readFileSync(p).toString('base64'),
      responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }, { name: 'Access-Control-Allow-Origin', value: '*' }] }, m.sessionId);
    else { errors.push('blocked ' + request.url); cdp('Fetch.failRequest', { requestId, errorReason: 'Failed' }, m.sessionId); }
  } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
};

try {
  await wait(500);
  const page = (await cdp('Target.getTargets', {}, undefined)).result.targetInfos.find(t => t.type === 'page');
  SID = (await cdp('Target.attachToTarget', { targetId: page.targetId, flatten: true }, undefined)).result.sessionId;
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }, { urlPattern: 'http://*' }] });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1080, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
  await cdp('Page.navigate', { url: 'file://' + resolve(file) });
  for (let i = 0; i < 300; i++) { if (await ev('!!window.__ready')) break; await wait(100); }
  if (!(await ev('!!window.__ready'))) throw new Error('page never set window.__ready: ' + errors.join(' | '));
  const shoot = async path => { await ev('window.__painted()'); const s = await cdp('Page.captureScreenshot', { format: 'png' }); writeFileSync(path, Buffer.from(s.result.data, 'base64')); };
  if (STILLS) {
    mkdirSync(out, { recursive: true }); let now = 0; await ev('window.__step(0)');
    for (const t of STILLS.split(',').map(Number)) { await ev(`window.__step(${t * 1000 - now})`); now = t * 1000; await shoot(join(out, `t${t.toFixed(2)}.png`)); }
    console.log(`stills in ${out}`);
  } else {
    const frames = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'frames-')); const total = Math.round(SECS * FPS);
    for (let f = 0; f < total; f++) { await ev(f ? `window.__step(${1000 / FPS})` : 'window.__step(0)'); await shoot(join(frames, `${String(f).padStart(4, '0')}.png`)); if (f % 30 === 0) process.stdout.write(`${f} `); }
    const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', join(frames, '%04d.png'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { encoding: 'utf8' });
    rmSync(frames, { recursive: true, force: true });
    if (r.status !== 0) throw new Error(r.stderr);
    console.log(`\n${out}: ${total} frames @ ${FPS} fps`);
  }
  if (errors.length) console.log('page messages:', [...new Set(errors)].slice(0, 6).join(' | '));
} finally {
  done = true; chrome.kill(); await wait(300); rmSync(profile, { recursive: true, force: true });
}
