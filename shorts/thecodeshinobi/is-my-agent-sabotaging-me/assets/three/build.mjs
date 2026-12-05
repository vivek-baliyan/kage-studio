// Pre-renders bar.html (three.js) to 000.png ... in this folder. The engine's capture runs Chrome without a GPU,
// so the rig scene swaps these PNGs by time instead. Run: node build.mjs [frames]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), N = Number(process.argv[2] ?? 96), port = 9800 + Math.floor(Math.random() * 100);
const proc = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'bar-'))}`, '--window-size=1080,760', 'about:blank'], { stdio: 'ignore' });
let target; for (let i = 0; i < 75 && !target; i++) { await new Promise(r => setTimeout(r, 200)); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); pend.get(m.id)?.(m); };
const cdp = (method, params = {}) => new Promise(r => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async x => (await cdp('Runtime.evaluate', { expression: x, returnByValue: true })).result?.result?.value;
await cdp('Page.navigate', { url: pathToFileURL(join(HERE, 'bar.html')).href });
for (let i = 0; i < 100 && !(await ev('window.ready === true')); i++) await new Promise(r => setTimeout(r, 150));
for (let i = 0; i < N; i++) writeFileSync(join(HERE, `${String(i).padStart(3, '0')}.png`), Buffer.from((await ev(`window.frame(${i},${N})`)).split(',')[1], 'base64'));
console.log(`wrote ${N} frames`); ws.close(); proc.kill(); process.exit(0);
