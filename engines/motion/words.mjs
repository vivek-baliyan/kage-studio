// Word times per shot, ESTIMATED from the shot spans in shots.md until a voice with word timestamps exists.
// shotWords(plan, lines, shotsMd, stillsDir) -> { [shot]: { words: [{ w, t }], len, start } }; t is seconds into the shot.
import fs from 'node:fs';
import path from 'node:path';
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');

// words of each shot: shots sharing a line split it after the previous shot's last trigger; spread evenly before the hold
export function shotWords(plan, lines, shotsMd, stills) {
  // shot spans from the shots.md table: "| 3 | 2 | 5.5–9.5 |" or "0:00–3.0"
  const span = {}, sec = s => s.split(':').reduce((a, b) => a * 60 + +b, 0);
  for (const m of shotsMd.matchAll(/^\|\s*(\d+)\s*\|[^|]*\|\s*([\d:.]+)\s*[–-]\s*([\d:.]+)\s*\|/gm)) span[m[1]] = [sec(m[2]), sec(m[3])];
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

