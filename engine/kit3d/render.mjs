// Renders a kit3d video frame by frame in headless Chrome (GPU on), then encodes it with ffmpeg.
//   node engine/kit3d/render.mjs <slug|dir> [--fps 30] [--from 0] [--to <duration>] [--theme indigo]
//        [--still 3.0,5.8] [--mb 5] [--audio file] [--ref reel.mp4] [--out name.mp4] [--serve]
// <slug> is looked up in shorts/*/ and films/*/; the folder must hold scene3d.js.
// Writes <video>/out/video.mp4 (video-<theme>.mp4 with --theme). --still writes out/stills/<t>.jpg.
// --audio (or meta.audio in scene3d.js, relative to the video folder) is muxed in.
// --ref also writes out/compare.mp4: the reference (left) next to ours (right), with the reference audio.
// --serve only starts the server and prints the preview URL (open it in a browser; &t=, &play, &theme=).
// The theme is --theme, else scenes.json "theme" in the video folder, else the brand default.
// --silent leaves meta.audio out (cli.mjs render: picture only, then cli.mjs mix). --audit 0.25 measures the HUD text
// every 0.25 s (render/capture.mjs collectText, the same rules as 2D) and writes out/text-audit.json, no video.
// --cues plays the video at 10 fps without screenshots and writes its sound moments to out/cues3d.json (cli.mjs sfx).
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(KIT, '../..');
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const flag = k => argv.includes('--' + k);
const VALUED = ['fps', 'from', 'to', 'theme', 'still', 'mb', 'audio', 'ref', 'out', 'port', 'audit'];
const target = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && VALUED.includes(argv[i - 1].slice(2))));
if (!target) { console.error('usage: node engine/kit3d/render.mjs <slug|dir> [--theme t] [--still 1,2] [--from a --to b]'); process.exit(1); }

function findVideo(x) {
  if (existsSync(join(x, 'scene3d.js'))) return resolve(x);
  for (const kind of ['shorts', 'films']) {
    const root = join(REPO, kind); if (!existsSync(root)) continue;
    for (const ch of readdirSync(root)) { const d = join(root, ch, x); if (existsSync(join(d, 'scene3d.js'))) return d; }
  }
  throw new Error(`no scene3d.js for "${x}" (looked in shorts/*/ and films/*/)`);
}
const VIDEO = findVideo(target);
const OUT = join(VIDEO, 'out'); mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
// /engine/src/ and /channels/ serve the brand (engine/src/brand.js imports channels/thecodeshinobi/brand.json)
const ROUTES = [['/kit/', KIT], ['/v/', VIDEO], ['/fonts/', join(REPO, 'assets', 'fonts')], ['/engine/src/', join(REPO, 'engine', 'src')], ['/channels/', join(REPO, 'channels')]];
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const route = ROUTES.find(([p]) => path.startsWith(p));
  const file = route && resolve(route[1], '.' + sep + path.slice(route[0].length));
  if (!file || !file.startsWith(route[1]) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise(r => server.listen(flag('serve') ? +(arg('port', 0)) : 0, '127.0.0.1', r));
const port = server.address().port;
const scenesFile = join(VIDEO, 'scenes.json');
const theme = arg('theme') ?? (existsSync(scenesFile) ? JSON.parse(readFileSync(scenesFile, 'utf8')).theme : undefined);
const page = q => `http://127.0.0.1:${port}/kit/page.html?video=/v/scene3d.js${theme ? '&theme=' + theme : ''}${q}`;
if (flag('serve')) { console.log('preview:', page('')); await new Promise(() => {}); }

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const dbg = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--hide-scrollbars',
  `--remote-debugging-port=${dbg}`, `--user-data-dir=${join(OUT, '.chrome')}`, '--window-size=1080,1920', 'about:blank'], { stdio: 'ignore' });

let tab;
for (let i = 0; i < 75 && !tab; i++) { await new Promise(r => setTimeout(r, 200)); try { tab = (await (await fetch(`http://127.0.0.1:${dbg}/json`)).json()).find(t => t.type === 'page'); } catch {} }
if (!tab) { chrome.kill(); server.close(); throw new Error('Chrome did not start'); }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map(); const logs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown' || m.method === 'Runtime.consoleAPICalled') logs.push(JSON.stringify(m.params).slice(0, 400)); };
const cdp = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async expr => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
const ff = args => { const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', ...args], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); };

try {
  await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: page(`&render=1&t=0${arg('mb') ? '&mb=' + arg('mb') : ''}`) });
  for (let i = 0; i < 200; i++) { if (await evaluate('window.ready === true || !!window.failed').catch(() => false)) break; await new Promise(r => setTimeout(r, 100)); }
  const failed = await evaluate('window.failed || null');
  if (failed || !(await evaluate('window.ready === true'))) throw new Error('page never became ready\n' + (failed ?? '') + '\n' + logs.join('\n'));
  const meta = await evaluate('window.meta');
  console.log('video:', VIDEO.replace(REPO + sep, ''), `(${meta.duration}s, cuts ${meta.cuts.join(', ') || 'none'})`);
  const shot = async (t, file) => { await evaluate(`window.render(${t})`); const s = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 92 }); writeFileSync(file, Buffer.from(s.result.data, 'base64')); };

  if (arg('audit')) {
    const { collectText } = await import('../src/render/capture.mjs'), { ROLE_SELECTOR } = await import('../src/textcheck.js');
    await evaluate(`window.__collectText = ${collectText.toString()}`);
    const step = +arg('audit'), samples = [];
    for (let k = 0; k * step < meta.duration; k++) {
      const t = +(k * step).toFixed(3); await evaluate(`window.render(${t})`);
      samples.push({ t, items: await evaluate(`window.__collectText(${JSON.stringify(ROLE_SELECTOR)})`) });
    }
    writeFileSync(join(OUT, 'text-audit.json'), JSON.stringify(samples));
    console.log(`text audit: ${samples.length} samples -> out/text-audit.json`);
  } else if (flag('cues')) {
    // every frame at 10 fps without screenshots, so each burst and kit.cue call is seen -> out/cues3d.json
    for (let k = 0; k / 10 < meta.duration; k++) await evaluate(`window.render(${k / 10})`);
    const cues = await evaluate('window.cues3d()');
    writeFileSync(join(OUT, 'cues3d.json'), JSON.stringify(cues, null, 1));
    console.log(`sound moments: ${cues.length} -> out/cues3d.json`);
  } else if (arg('still')) {
    const dir = join(OUT, 'stills'); mkdirSync(dir, { recursive: true });
    for (const t of arg('still').split(',')) await shot(+t, join(dir, `${arg('theme') ? theme + '-' : ''}${(+t).toFixed(2)}.jpg`));
    console.log('stills in', dir);
  } else {
    const fps = +arg('fps', 30), from = +arg('from', 0), to = +arg('to', meta.duration);
    const dir = join(OUT, 'frames'); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const n = Math.round((to - from) * fps), t0 = Date.now();
    for (let f = 0; f < n; f++) { await shot(from + f / fps, join(dir, `${String(f).padStart(4, '0')}.jpg`)); if (f % 60 === 0) console.log(`frame ${f}/${n}`); }
    console.log(`${n} frames in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    const out = join(OUT, arg('out', arg('theme') ? `video-${theme}.mp4` : 'video.mp4'));
    const audio = arg('audio') ? resolve(arg('audio')) : meta.audio && !flag('silent') ? resolve(VIDEO, meta.audio) : null;
    if (audio && !existsSync(audio)) throw new Error('audio not found: ' + audio);
    ff(['-framerate', String(fps), '-i', join(dir, '%04d.jpg'), ...(audio ? ['-ss', String(from), '-i', audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', out]);
    console.log('wrote', out);
    if (arg('ref')) {
      const cmp = join(OUT, 'compare.mp4');
      ff(['-ss', String(from), '-t', String(to - from), '-i', resolve(arg('ref')), '-i', out, '-filter_complex',
        '[0:v]scale=540:960,setsar=1[a];[1:v]scale=540:960,setsar=1[b];[a][b]hstack[v]', '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', cmp]);
      console.log('wrote', cmp);
    }
  }
  if (logs.length) console.log('page logs:\n' + logs.slice(0, 10).join('\n'));
} finally { ws.close(); chrome.kill(); server.close(); }
