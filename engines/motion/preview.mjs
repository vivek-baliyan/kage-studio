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

const [dirArg, ...only] = process.argv.slice(2);
if (!dirArg) { console.error('usage: node engines/motion/preview.mjs shorts/<channel>/<slug> [shot ...]'); process.exit(1); }
const dir = path.resolve(dirArg), stills = path.join(dir, 'out/stills'), out = path.join(dir, 'out/motion-preview');
const FPS = 30, W = 1080, H = 1920;
const plan = JSON.parse(fs.readFileSync(path.join(dir, 'motion.json'), 'utf8'));
const lines = scriptLines(fs.readFileSync(path.join(dir, 'script.md'), 'utf8'));
const eases = fs.readFileSync(new URL('./eases.mjs', import.meta.url), 'utf8').replace(/^export /gm, '')
  + `\nObject.assign(EASE, refEases(${fs.readFileSync(new URL('./measured.json', import.meta.url), 'utf8')}));`;
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');

// shot spans from the shots.md table: "| 3 | 2 | 5.5–9.5 |" or "0:00–3.0"
const span = {};
for (const m of fs.readFileSync(path.join(dir, 'shots.md'), 'utf8').matchAll(/^\|\s*(\d+)\s*\|[^|]*\|\s*([\d:.]+)\s*[–-]\s*([\d:.]+)\s*\|/gm)) {
  const sec = s => s.split(':').reduce((a, b) => a * 60 + +b, 0);
  span[m[1]] = [sec(m[2]), sec(m[3])];
}

// words of each shot: shots sharing a line split it after the previous shot's last trigger; spread evenly before the hold
function shotWords() {
  const res = {}, byLine = {};
  for (const s of plan.shots) (byLine[[].concat(s.line)[0]] ||= []).push(s);
  for (const [ln, shots] of Object.entries(byLine)) {
    const ws = (lines[ln] || '').replace(/^"|"$/g, '').split(/\s+/).filter(Boolean);
    let from = 0;
    shots.forEach((s, k) => {
      let to = ws.length;
      const cap = (fs.readFileSync(path.join(stills, String(s.shot).padStart(2, '0') + (s.still || 'b') + '.html'), 'utf8').match(/class="w[ "]/g) || []).length;
      if (k < shots.length - 1) {  // up to the last trigger, or further if the still's caption shows more words
        const idx = s.steps.map(st => ws.findIndex((w, i) => i >= from && norm(w) === norm(st.on.split(' ')[0])));
        to = Math.max(from + cap, Math.max(...idx) + 1 + (s.steps.at(-1).on.split(' ').length - 1));
      }
      const mine = ws.slice(from, to); from = to;
      const [a, b] = span[s.shot] || [0, 3], end = Math.max(a + 0.6, b - (s.hold || 1)), per = (end - a - 0.15) / mine.length;
      res[s.shot] = { words: mine.map((w, i) => ({ w, t: 0.15 + i * per })), len: b - a, start: a };
    });
  }
  return res;
}

// in-page runtime: one seek(t) that writes every element's state from scratch (seek-safe)
const RUNTIME = String.raw`
const at = w => { const k = C.words.findIndex(x => norm(x.w) === norm(w.split(' ')[0])); if (k < 0) throw new Error('trigger "' + w + '" not in this shot\'s words'); return C.words[k].t - C.lead / FPS; };
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
const lerp = (a, b, p) => a + (b - a) * p, clamp = x => Math.min(1, Math.max(0, x));
const tracks = [];
for (const st of C.steps) {
  let els = [...document.querySelectorAll(st.sel)];
  if (!els.length) throw new Error('sel "' + st.sel + '" matches nothing in the still');
  if (st.split) els = els.flatMap(e => { e.innerHTML = [...e.textContent].map(c => '<span style="display:inline-block;white-space:pre">' + c + '</span>').join(''); return [...e.children]; });
  const gaps = st.children?.gaps || [], t0 = at(st.on);
  const off = k => { let f = 0; for (let i = 0; i < k; i++) f += gaps[Math.min(i, gaps.length - 1)] || 0; return f / FPS; };  // gaps past the list repeat the last
  els.forEach((el, k) => tracks.push({ st, el, t0: t0 + off(k) }));
}
// class switches (was -> cls) for 'moves' (FLIP) and 'state flips'; base transforms in each class state
const base = new Map(), flip = new Map();
const baseOf = el => getComputedStyle(el).transform.replace('none', '');
for (const tr of tracks) if (tr.st.cls !== undefined || tr.st.was) {
  const { el, st } = tr, on = () => { st.was && el.classList.remove(...st.was.split(' ')); st.cls && el.classList.add(...st.cls.split(' ')); },
    off = () => { st.cls && el.classList.remove(...st.cls.split(' ')); st.was && el.classList.add(...st.was.split(' ')); };
  el.style.transform = ''; on(); const rOn = el.getBoundingClientRect(), bOn = baseOf(el); off(); const rOff = el.getBoundingClientRect(), bOff = baseOf(el);
  flip.set(tr, { on, off, rOn, rOff, bOn, bOff });
}
for (const el of new Set(tracks.map(t => t.el))) { const cs = getComputedStyle(el); base.set(el, { tf: baseOf(el), o: +cs.opacity, f: cs.filter.replace('none', '') }); }
for (const s of document.querySelectorAll('.cap .w i')) s.remove();
const caps = [...document.querySelectorAll('.cap .w')];
const capT = []; { let k = 0; for (const c of caps) { while (k < C.words.length && norm(C.words[k].w) !== norm(c.textContent)) k++; capT.push(k < C.words.length ? C.words[k++].t : -1); } }
const ground = document.querySelector('.f');
window.seek = t => {
  const S = new Map(), get = el => S.get(el) || (S.set(el, { el, x: 0, y: 0, s: 1, o: 1, ry: 0, rot: 0, blur: 0, clip: null, dash: null, pre: '' }), S.get(el));
  for (const tr of tracks) {
    const { st, el, t0 } = tr, d = st.frames / FPS, raw = (t - t0) / d, p = st.ease === 'step' ? (raw >= 0 ? 1 : 0) : EASE[st.ease](clamp(raw)), v = get(el);
    const f = flip.get(tr);
    if (f) {
      if (raw < 0) { f.off(); v.pre = f.bOff; }
      else {
        f.on(); v.pre = f.bOn;
        if (st.change === 'moves' || st.change === 'view moves') {
          const k = 1 - p, c = r => [r.left + r.width / 2, r.top + r.height / 2], [a, b] = c(f.rOff), [x, y] = c(f.rOn);
          v.x += (a - x) * k; v.y += (b - y) * k; v.s *= lerp(f.rOff.width / f.rOn.width, 1, p);
        }
      }
    }
    if (st.from) {
      const q = raw < 0 ? 0 : p;
      for (const [k, val] of Object.entries(st.from)) {
        if (k === 'scale') v.s *= lerp(val, 1, q); else if (k === 'x') v.x += lerp(val * W, 0, q); else if (k === 'y') v.y += lerp(val * H, 0, q); else if (k === 'ry') v.ry += lerp(val, 0, q);
      }
      if (st.change === 'arrives' || st.change === 'list or grid fills') v.o *= raw < 0 ? 0 : lerp(0.3, 1, clamp((t - t0) / ((st.fade || 1) / FPS)));
    }
    if (st.to) {
      for (const [k, val] of Object.entries(st.to)) {
        if (k === 'scale') v.s *= lerp(1, val, p); else if (k === 'x') v.x += lerp(0, val * W, p); else if (k === 'y') v.y += lerp(0, val * H, p);
      }
      if (st.change === 'leaves') v.o *= 1 - clamp((t - t0 - d + (st.fade || 4) / FPS) / ((st.fade || 4) / FPS));
    }
    if (st.change === 'drawn' || st.change === 'number, bar') {
      if (el.getTotalLength) v.dash = raw < 0 ? 0 : p; else v.clip = raw < 0 ? 0 : p;
    }
    if (st.change === 'text replaced') v.o *= raw < 0 ? 0 : 1;
    if (st.blur && raw > 0 && raw < 1) v.blur = Math.max(v.blur, st.blur * Math.sin(Math.PI * raw));
    if (C.punch && st === C.steps.at(-1) && raw >= 0) { const pp = (t - t0) / (11 / FPS); v.s *= 1 + 0.06 * (pp < 1 ? EASE.snapSettle(pp) : Math.max(0, 1 - EASE.glide(clamp((pp - 1) / 1.2)))); }
  }
  if (!/^none/.test(C.alive || '')) ground.style.backgroundPosition = 'center, 50% calc(50% - ' + (t * FPS * 0.5) + 'px)';
  if (C.alive_move) { const v = get(document.querySelector(C.alive_move.sel)); if (!base.has(v.el)) base.set(v.el, { tf: baseOf(v.el), o: 1, f: '' }); v.y += t * FPS * (C.alive_move.y || 0); v.rot += t * FPS * (C.alive_move.rot || 0); }
  for (const [el, v] of S) {
    const b = base.get(el);
    el.style.transform = 'translate(' + v.x + 'px,' + v.y + 'px) scale(' + v.s + ') rotateY(' + v.ry + 'deg) rotate(' + v.rot + 'deg) ' + (v.pre || b.tf);
    el.style.opacity = v.o * b.o;
    el.style.filter = (b.f + (v.blur ? ' blur(' + v.blur + 'px)' : '')) || 'none';
    if (v.clip !== null) el.style.clipPath = 'inset(-20% ' + (1 - v.clip) * 100 + '% -20% -5%)';
    if (v.dash !== null) { const L = +el.getAttribute('pathLength') || el.getTotalLength(); el.style.strokeDasharray = L; el.style.strokeDashoffset = L * (1 - v.dash); }
  }
  caps.forEach((c, k) => { c.classList.remove('a'); c.classList.toggle('r', capT[k] >= 0 && t >= capT[k] - C.lead / FPS); });
};
window.seek(0); window.__ready = true;
`;

function page(s, w) {
  const id = String(s.shot).padStart(2, '0'), still = path.join(stills, `${id}${s.still || 'b'}.html`);
  let html = fs.readFileSync(still, 'utf8').replace(/<script>[\s\S]*?<\/script>/g, '').replace(/url\((ground-[a-z]+\.svg)\)/g, `url(file://${stills}/$1)`);
  const C = { steps: s.steps, words: w.words, lead: s.lead ?? 2, punch: !!s.punch, alive: s.alive, alive_move: s.alive_move };
  return html + `<script>${eases}\nconst C = ${JSON.stringify(C)}, FPS = ${FPS}, W = ${W}, H = ${H};\ntry {${RUNTIME}} catch (e) { document.title = 'ERROR ' + e.message; window.__ready = true; }</script>`;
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

const words = shotWords();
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
