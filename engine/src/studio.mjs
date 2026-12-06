// Notes on frames (master plan Phase 11). `cli.mjs studio <slug>` serves out/video.mp4 on 127.0.0.1 with a scrub bar and a
// scene strip; press C on a frame, click the spot, type the change. Notes go to <video>/notes.json, the frame with the pin
// drawn on it to out/notes/<n>.jpg. `cli.mjs notes <slug>` lists the open ones for Claude; `notes <slug> done <n> "reply"`
// closes one. Local only: the server listens on 127.0.0.1 and nothing is uploaded.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync, createReadStream, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

export const loadNotes = file => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
const save = (file, notes) => writeFileSync(file, JSON.stringify(notes, null, 1));

/** Adds a note { t seconds, x, y (0..1 of the frame), text, scene }; returns it with its number. */
export function addNote(file, { t, x, y, text, scene }) {
  const notes = loadNotes(file), n = (notes.at(-1)?.n ?? 0) + 1;
  const note = { n, t: Math.round(t * 100) / 100, scene: scene ?? null, x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)), text: String(text).trim(), done: false, reply: null, at: new Date().toISOString() };
  if (!note.text) throw new Error('a note needs text');
  save(file, [...notes, note]); return note;
}

/** Marks note n done with a one-line reply. */
export function closeNote(file, n, reply = '') {
  const notes = loadNotes(file), note = notes.find(x => x.n === Number(n));
  if (!note) throw new Error(`no note ${n}`);
  note.done = true; note.reply = reply; save(file, notes); return note;
}

export const openNotes = file => loadNotes(file).filter(x => !x.done);
export const formatNote = (n, root = '') => `#${n.n} @${n.t.toFixed(2)}s${n.scene ? ` [${n.scene}]` : ''} at ${(n.x * 100).toFixed(0)}%,${(n.y * 100).toFixed(0)}%: ${n.text}${root ? `   (frame: ${root}/${n.n}.jpg)` : ''}`;

/** The frame at t with a pin: a ring and cross at (x, y). Returns the file, or null if ffmpeg failed. */
export function pinFrame(video, t, x, y, out, size = [1080, 1920]) {
  const cx = Math.round(x * size[0]), cy = Math.round(y * size[1]), box = (dx, dy, w, h) => `drawbox=x=${cx + dx}:y=${cy + dy}:w=${w}:h=${h}:color=0xff3b30:t=fill`;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', video, '-frames:v', '1', '-vf', [box(-30, -3, 60, 6), box(-3, -30, 6, 60), `drawbox=x=${cx - 34}:y=${cy - 34}:w=68:h=68:color=0xff3b30:t=4`].join(','), '-q:v', '2', out]);
  return r.status === 0 ? out : null;
}

const PAGE = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Kage studio</title>
<style>body{margin:0;background:#0a0f1a;color:#dfe6f0;font:15px system-ui;display:flex;gap:16px;padding:16px}
#l{flex:0 0 auto}#wrap{position:relative;display:inline-block}video{height:78vh;display:block;background:#000}
#pin{position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;border:3px solid #ff3b30;border-radius:50%;pointer-events:none;display:none}
#strip{display:flex;height:22px;margin-top:8px;gap:2px}#strip div{background:#1d2b44;font-size:11px;overflow:hidden;white-space:nowrap;padding:2px 4px;cursor:pointer;box-sizing:border-box}
#strip i{position:absolute}#r{flex:1;min-width:260px}.n{border:1px solid #2b3a58;padding:8px;margin:0 0 8px;border-radius:6px;cursor:pointer}.n.d{opacity:.55}.n b{color:#ffb020}
input{width:100%;box-sizing:border-box;padding:8px;background:#101828;color:#fff;border:1px solid #ff3b30;border-radius:6px}small{color:#8da0bd}</style>
<div id=l><div id=wrap><video id=v controls src=/video></video><div id=pin></div></div><div id=strip></div>
<p><small>Pause, press <b>C</b>, click the spot, type the change, Enter. Esc cancels.</small></p></div>
<div id=r><h3 id=h></h3><input id=in placeholder="note (click the frame first)" style="display:none"><div id=ns></div></div>
<script>
const v=document.getElementById('v'),pin=document.getElementById('pin'),inp=document.getElementById('in');let S,mode=0,at=null;
async function load(){S=await (await fetch('/api/state')).json();document.getElementById('h').textContent=S.slug+' — notes';
 const st=document.getElementById('strip');st.innerHTML='';for(const sc of S.scenes){const d=document.createElement('div');d.style.width=((sc.end-sc.start)/S.duration*100)+'%';d.textContent=sc.id;d.onclick=()=>{v.currentTime=sc.start};st.append(d)}
 const ns=document.getElementById('ns');ns.innerHTML='';for(const n of S.notes){const d=document.createElement('div');d.className='n'+(n.done?' d':'');d.innerHTML='<b>#'+n.n+'</b> '+n.t.toFixed(1)+'s '+(n.scene||'')+'<br>'+n.text.replace(/</g,'&lt;')+(n.reply?'<br><small>Claude: '+n.reply.replace(/</g,'&lt;')+'</small>':'');d.onclick=()=>{v.currentTime=n.t;pin.style.display='block';pin.style.left=n.x*100+'%';pin.style.top=n.y*100+'%'};ns.append(d)}}
addEventListener('keydown',e=>{if(e.key==='c'&&document.activeElement!==inp){v.pause();mode=1;v.style.cursor='crosshair'}if(e.key==='Escape'){mode=0;at=null;pin.style.display='none';inp.style.display='none';v.style.cursor=''}});
v.addEventListener('click',e=>{if(!mode)return;e.preventDefault();const r=v.getBoundingClientRect();at={t:v.currentTime,x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};pin.style.display='block';pin.style.left=at.x*100+'%';pin.style.top=at.y*100+'%';inp.style.display='block';inp.value='';inp.focus();mode=0;v.style.cursor=''},true);
inp.addEventListener('keydown',async e=>{if(e.key==='Enter'&&at&&inp.value.trim()){const sc=S.scenes.find(s=>at.t>=s.start&&at.t<s.end);await fetch('/api/note',{method:'POST',body:JSON.stringify({...at,text:inp.value,scene:sc&&sc.id})});at=null;inp.style.display='none';pin.style.display='none';load()}});
load();setInterval(load,4000);
</script>`;

/** Starts the studio for a video; returns the http server. state(): { slug, duration, scenes }. */
export function startStudio({ slug, videoFile, notesFile, framesDir, scenes, duration, port = 0 }) {
  mkdirSync(framesDir, { recursive: true });
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGE); }
    if (url.pathname === '/api/state') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ slug, duration, scenes, notes: loadNotes(notesFile) })); }
    if (url.pathname === '/api/note' && req.method === 'POST') {
      let b = ''; req.on('data', c => { b += c; if (b.length > 1e5) req.destroy(); });
      return req.on('end', () => {
        try { const note = addNote(notesFile, JSON.parse(b)); pinFrame(videoFile, note.t, note.x, note.y, join(framesDir, `${note.n}.jpg`)); res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(note)); }
        catch (e) { res.writeHead(400); res.end(String(e.message)); }
      });
    }
    if (url.pathname === '/video' && existsSync(videoFile)) {
      const size = statSync(videoFile).size, m = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
      const a = m ? Number(m[1] || 0) : 0, z = m && m[2] ? Number(m[2]) : size - 1;
      res.writeHead(m ? 206 : 200, { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-length': z - a + 1, ...(m && { 'content-range': `bytes ${a}-${z}/${size}` }) });
      return createReadStream(videoFile, { start: a, end: z }).pipe(res);
    }
    res.writeHead(404); res.end('not found');
  });
  return new Promise(r => server.listen(port, '127.0.0.1', () => r(server)));
}
