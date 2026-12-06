// Text audit rules (engine-upgrade Phase 1b). Pure: the capture page measures (auditText in render/capture.mjs), this
// judges. Floors and the safe box come from the channel's brand.json, not from here.
//   ROLE_CLASSES             which classes count as which role when no data-text-role is set (untagged text: label)
//   readTime(text)           seconds a viewer needs to read it: 0.6 s for 1-3 words, else 1.0 s + 0.045 s a letter
//   textFindings(samples, o) samples: [{ t, items: [{ text, role, size, x, y, w, h, opacity, clipped }] }] every 0.25 s
//                            -> [{ kind, severity, t, text, fix }]   severity 'fail' (plainly broken) or 'warn' (look at it)
// Fails: text cut off (by its box or the frame edge) or two texts on top of each other, held 0.5 s or more at full
// opacity. Warns: under the role's floor (one line per role and size, 2 % slack), on screen too short to read (labels
// and cards; captions follow the voice, sources are read on pause), outside the safe box, more than 3 text sizes in one
// frame.

export const ROLE_CLASSES = {
  caption: ['cap3', 'cap'],
  card: ['big3', 'verdict3', 'stamp3'],
  source: ['src3', 'cred', 'hud-src'],
  label: ['small3', 'sub', 'log', 'n', 'chip', 'rg-kick', 'rg-t', 'rg-ev'],
  ui: ['mark3', 'hud-*', 'rg-rail'],
};
// The CSS selector the page uses to find the block a piece of text belongs to (most specific role first).
export const ROLE_SELECTOR = ['[data-text-role]', ...Object.values(ROLE_CLASSES).flat().map(c => c.endsWith('*') ? `[class*="${c.slice(0, -1)}"]` : `.${c}`)].join(',');

export function roleOf(classList, tagged) {
  if (tagged) return tagged;
  const cs = [...classList];
  for (const [role, list] of Object.entries(ROLE_CLASSES))
    if (list.some(c => c.endsWith('*') ? cs.some(x => x.startsWith(c.slice(0, -1))) : cs.includes(c))) return role;
  return 'label';
}

// Smallest allowed size in px for a role: brand roleFloors are shares of the frame height; never under textFloor.
export function floorOf(role, brand, frameHeight) {
  const share = brand.roleFloors?.[role];
  return Math.max(brand.textFloor ?? 0, share ? Math.round(share * frameHeight) : 0);
}

export function readTime(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return words <= 3 ? 0.6 : 1.0 + 0.045 * text.replace(/\s+/g, '').length;
}

const SOLID = 0.9, SEEN = 0.5, PERSIST = 0.5, SLACK = 0.02;
const area = r => Math.max(0, r.w) * Math.max(0, r.h);
const inter = (a, b) => area({ w: Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h: Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) });
// a line box carries leading above and below the letters; overlap is judged on the letters (top 12 %, bottom 18 % of a line off)
const core = (b, size) => ({ x: b.x, y: b.y + 0.12 * size, w: b.w, h: b.h - 0.3 * size });
// the letters of an item: its line boxes when the page gave them (a card's text is several separate lines), else its box
const letters = i => (i.boxes?.length ? i.boxes.map(([x, y, w, h]) => ({ x, y, w, h })) : [i]).map(b => core(b, i.size));
const sum = xs => xs.reduce((a, b) => a + b, 0);
const short = s => (s.length > 48 ? s.slice(0, 47) + '…' : s);
const isNumber = s => !/\p{L}{2}/u.test(s); // counters and numbers that tick: not text to read
const nested = (a, b) => a.within?.includes(b.id) || b.within?.includes(a.id);

// frame: { width, height }. brand: the channel's brand.json. step: seconds between samples.
// safe box only when the frame is the brand's own frame size (the Shorts frame).
export function textFindings(samples, { brand, frame, step = 0.25 }) {
  const out = [], seenOnce = new Set();
  const once = (key, f) => { if (!seenOnce.has(key)) { seenOnce.add(key); out.push(f); } };
  const useSafe = brand.safe && brand.frame && brand.frame.width === frame.width && brand.frame.height === frame.height;
  const persist = new Map(); // key -> first t it was seen in a row; fails when held PERSIST s
  const spans = new Map();   // text -> { role, runs: [{ from, to }] } visible runs, for reading time
  const small = new Map();   // role|px -> { role, px, floor, t, texts }
  let prev = new Set();

  for (const { t, items } of samples) {
    const vis = items.filter(i => i.text && i.opacity >= SEEN);
    const now = new Set();
    const hold = (key, f) => {
      now.add(key);
      const t0 = persist.has(key) && prev.has(key) ? persist.get(key) : t;
      persist.set(key, t0);
      if (t - t0 + step >= PERSIST - 1e-9) once(key, { ...f, t: t0 });
    };
    for (const i of vis) {
      const floor = floorOf(i.role, brand, frame.height);
      if (i.size < floor * (1 - SLACK)) {
        const k = `${i.role}|${Math.round(i.size)}`, g = small.get(k) ?? { role: i.role, px: Math.round(i.size), floor, t, texts: new Set() };
        small.set(k, g); g.texts.add(short(i.text));
      }
      if (i.opacity < SOLID) continue;
      const offFrame = i.x < -1 || i.y < -1 || i.x + i.w > frame.width + 1 || i.y + i.h > frame.height + 1;
      if (i.clipped || offFrame) hold(`clip|${i.text}`, { kind: 'clipped', severity: 'fail', text: short(i.text),
        fix: offFrame ? 'text runs off the frame edge; shorten it or move it in' : 'text is cut off by its box; shorten it or let the box grow' });
      if (useSafe && i.role !== 'ui' && !offFrame) {
        const s = brand.safe;
        if (i.x < s.x0 - 1 || i.x + i.w > s.x1 + 1 || i.y < s.y0 - 1 || i.y + i.h > s.y1 + 1)
          once(`unsafe|${i.text}`, { kind: 'unsafe', severity: 'warn', t, text: short(i.text),
            fix: `outside the safe box (x ${s.x0}-${s.x1}, y ${s.y0}-${s.y1}); the YouTube Shorts buttons and title cover it` });
      }
    }
    // overlap: two solid texts sharing more than 20 % of the smaller one's letters (ui text sits on its own rail and is
    // left out; a block and the blocks inside it are not compared)
    const solid = vis.filter(i => i.opacity >= SOLID && i.role !== 'ui');
    for (let a = 0; a < solid.length; a++) for (let b = a + 1; b < solid.length; b++) {
      const A = solid[a], B = solid[b];
      if (nested(A, B)) continue;
      const lA = letters(A), lB = letters(B), shared = sum(lA.flatMap(a => lB.map(b => inter(a, b))));
      if (shared > 0.2 * Math.min(sum(lA.map(area)), sum(lB.map(area)))) hold(`over|${A.text}|${B.text}`, { kind: 'overlap', severity: 'fail', text: `${short(A.text)} / ${short(B.text)}`,
        fix: 'two texts sit on top of each other; move one or show them at different times' });
    }
    // too many sizes in one frame: no clear hierarchy
    const sizes = [...new Set(vis.filter(i => i.role !== 'ui').map(i => Math.round(i.size / 4) * 4))].sort((p, q) => q - p);
    if (sizes.length > 3) once(`mixed|${sizes.join(',')}`, { kind: 'mixed-sizes', severity: 'warn', t, text: '',
      fix: `${sizes.length} text sizes on screen (${sizes.join(', ')} px); keep it to 3` });
    // reading time: each label or card text's visible runs (a gap of one sample does not end a run)
    for (const text of new Set(vis.filter(i => i.role === 'label' || i.role === 'card').map(i => i.text))) {
      if (isNumber(text)) continue;
      const S = spans.get(text) ?? { runs: [] }; spans.set(text, S);
      const last = S.runs[S.runs.length - 1];
      if (last && t - last.to <= 2 * step + 1e-6) last.to = t; else S.runs.push({ from: t, to: t });
    }
    prev = now;
  }
  for (const g of small.values()) out.push({ kind: 'small', severity: 'warn', t: g.t, text: [...g.texts].slice(0, 3).join(' / ') + (g.texts.size > 3 ? ` (+${g.texts.size - 3} more)` : ''),
    fix: `${g.texts.size} ${g.role} text(s) at ${g.px} px; the ${g.role} floor is ${g.floor} px` });
  const end = samples.length ? samples[samples.length - 1].t : 0;
  for (const [text, { runs }] of spans) for (const r of runs) {
    if (r.to >= end - 1e-9) continue; // still on screen when the video ends
    const shown = r.to - r.from + step, need = readTime(text);
    if (shown < need - 1e-9) once(`short|${text}|${r.from}`, { kind: 'short', severity: 'warn', t: r.from, text: short(text),
      fix: `on screen about ${shown.toFixed(2)} s; reading it takes ${need.toFixed(2)} s` });
  }
  return out.sort((a, b) => (a.severity === b.severity ? a.t - b.t : a.severity === 'fail' ? -1 : 1));
}
