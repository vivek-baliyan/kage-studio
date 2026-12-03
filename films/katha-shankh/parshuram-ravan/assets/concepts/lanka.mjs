// Concept still only: cinematic Lanka world behind the existing Ravan puppet. Run: node <this file>
import { writeFileSync } from 'node:fs';
const R = new URL('../../../../../', import.meta.url).pathname;
const { styleOf } = await import(R + 'engine/src/styles/index.js');
const ravan = (await import(R + 'engine/src/cast/ravan.js')).default;
const style = styleOf({});
let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
const tower = (x, base, w, h, c) => `<path d="M${x-w/2},${base} V${base-h*.55} Q${x-w/2},${base-h*.82} ${x},${base-h} Q${x+w/2},${base-h*.82} ${x+w/2},${base-h*.55} V${base}Z" fill="${c}"/><circle cx="${x}" cy="${base-h-10}" r="${w/12}" fill="${c}"/>`;
const city = (base, c, win, count, hmin, hmax) => { let o = ''; for (let i = 0; i < count; i++) { const x = i * 1920 / (count-1) + (rnd()-.5)*60, h = hmin + rnd()*(hmax-hmin), w = 60 + rnd()*70;
  o += tower(x, base, w, h, c) + `<rect x="${x-w*.8}" y="${base-h*.3}" width="${w*1.6}" height="${h*.3+4}" fill="${c}"/>`;
  if (win) for (let k = 0; k < 5; k++) o += `<rect x="${x-w*.3+rnd()*w*.6}" y="${base-h*.5+rnd()*h*.4}" width="6" height="12" rx="3" fill="#ffd27a" opacity="${.5+rnd()*.5}"/>`; } return o; };
let s = `<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0a24"/><stop offset=".45" stop-color="#4a1440"/><stop offset=".75" stop-color="#c2412b"/><stop offset="1" stop-color="#f6a94a"/></linearGradient>
<radialGradient id="sun"><stop offset="0" stop-color="#fff3c4"/><stop offset=".35" stop-color="#ffb347"/><stop offset="1" stop-color="#ff6a2a" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx=".42" cy=".5" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".78"/></radialGradient>
<filter id="far"><feGaussianBlur stdDeviation="3"/></filter><filter id="soft"><feGaussianBlur stdDeviation="22"/></filter>
<filter id="rim" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="-9" dy="-5" stdDeviation="3" flood-color="#ffb45a" flood-opacity=".95"/><feDropShadow dx="22" dy="18" stdDeviation="18" flood-color="#000" flood-opacity=".6"/></filter></defs>`;
s += `<rect width="1920" height="1080" fill="url(#sky)"/><circle cx="760" cy="560" r="420" fill="url(#sun)"/><circle cx="760" cy="560" r="170" fill="#ffe3a0"/>`;
for (let i = 0; i < 12; i++) s += `<ellipse cx="${rnd()*1920}" cy="${130+rnd()*340}" rx="${180+rnd()*260}" ry="${14+rnd()*22}" fill="#2a0d33" opacity="${.25+rnd()*.3}" filter="url(#soft)"/>`;
for (let i = 0; i < 90; i++) s += `<circle cx="${rnd()*1920}" cy="${rnd()*300}" r="${rnd()*2.2}" fill="#fff1cc" opacity="${rnd()}"/>`;
s += `<g filter="url(#far)" opacity=".75">${city(760, '#7a2a3c', false, 16, 90, 230)}</g>`;
s += city(840, '#3a1230', true, 11, 120, 330);
s += `<rect y="835" width="1920" height="245" fill="#170a24"/>`;
for (let i = 0; i < 70; i++) { const y = 850 + rnd()*130, near = Math.max(0, 1 - Math.abs(0)), x = 760 + (rnd()-.5)*(200+(y-850)*5); s += `<rect x="${x}" y="${y}" width="${20+rnd()*90}" height="3" fill="#ffb45a" opacity="${.25+rnd()*.5*near}"/>`; }
s += `<path d="M900,1080 L1010,930 H1640 L1780,1080Z" fill="#241026"/><path d="M1010,930 H1640 L1660,958 H990Z" fill="#c99a2e"/>`;
const p = { ...ravan.base(0), x: 0, y: 0, shake: 0, L: { at: [-215, -150], kind: 'open' } };
s += `<g filter="url(#rim)"><g transform="translate(1300,735) scale(1.5)">${ravan.draw(p, 0.4)}</g></g>`;
for (const x of [90, 1830]) s += `<rect x="${x-90}" width="180" height="1080" fill="#0d0510"/>` + [200,420,640,860].map(y => `<rect x="${x-90}" y="${y}" width="180" height="20" fill="#7a5a1c" opacity=".7"/>`).join('');
for (let x = 120; x < 1900; x += 190) { const h = 70 + rnd()*70, y = 1010 - rnd()*30; if (x > 900 && x < 1700) continue;
  s += `<path d="M${x-70},1080 Q${x-60},${y} ${x},${y-10} Q${x+60},${y} ${x+70},1080Z" fill="#07020a"/><circle cx="${x}" cy="${y-45}" r="38" fill="#07020a"/><line x1="${x+55}" y1="${y+40}" x2="${x+75}" y2="${y-h-60}" stroke="#07020a" stroke-width="9"/><path d="M${x+75},${y-h-95} l14,38 h-28z" fill="#07020a"/>`; }
for (let i = 0; i < 110; i++) s += `<circle cx="${rnd()*1920}" cy="${380+rnd()*650}" r="${1+rnd()*3.5}" fill="#ffb347" opacity="${.25+rnd()*.7}"/>`;
s += `<rect width="1920" height="1080" fill="url(#vig)"/><rect width="1920" height="80" fill="#000"/><rect y="1000" width="1920" height="80" fill="#000"/>`;
const here = new URL('.', import.meta.url).pathname;
writeFileSync(here + 'lanka.html', `<!doctype html><meta charset="utf-8"><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">${style.defs}${s}</svg>`);
