// Caption groups: two story lines (a couplet) per group, other sections one line each. Rhyme word = last word of a
// story line (shown gold). Held >= 1.8 s and >= last word + 0.6 s, but never past the next group's start.
import { GOLD, zig } from './kit/draw.js';

const ms = x => Math.round(x * 1000) / 1000;
export function captionGroups(lines, timings) {
  const groups = [];
  for (let k = 0; k < lines.length; k++) {
    const l = lines[k], members = [l];
    if (l.section === 'story' && lines[k + 1]?.section === 'story') members.push(lines[++k]);
    const ws = members.map(m => {
      const w = timings.filter(x => x.line === m.i);
      return w.map((x, j) => ({ text: x.text, start: x.start, end: x.end, rhyme: m.section === 'story' && j === w.length - 1 }));
    });
    const flat = ws.flat(); if (!flat.length) continue;
    groups.push({ show: ms(flat[0].start - 0.3), lastEnd: flat[flat.length - 1].end, lines: ws });
  }
  groups.forEach((g, k) => {
    const want = Math.max(ms(g.show + 1.8), ms(g.lastEnd + 0.6)), next = groups[k + 1]?.show;
    g.hide = ms(next != null ? Math.min(want, next) : want);
  });
  return groups;
}

export function renderCaptions(groups, t) {
  const G = groups.find(g => t >= g.show && t < g.hide); if (!G) return '';
  const two = G.lines.length > 1, cy = two ? 940 : 960, hh = two ? 112 : 72;
  let o = `<path d="M420,${cy} H1500 L1540,${cy + hh / 2} L1500,${cy + hh} H420 L380,${cy + hh / 2}Z" fill="#7a1410"/>` +
    zig(420, 1500, cy + 4, 7, 14, GOLD, 2.5) + zig(420, 1500, cy + hh - 12, 7, 14, GOLD, 2.5);
  G.lines.forEach((ws, li) => {
    o += `<text x="960" y="${cy + 48 + li * 44 - (two ? 0 : 2)}" text-anchor="middle" font-family="'Kohinoor Devanagari','Devanagari Sangam MN',sans-serif" font-weight="600" font-size="36">` +
      ws.map(w => `<tspan fill="${w.rhyme ? '#ffcf4a' : '#fbeed0'}" opacity="${t >= w.start ? 1 : 0.35}">${w.text}</tspan>`).join(' ') + `</text>`;
  });
  return o;
}
