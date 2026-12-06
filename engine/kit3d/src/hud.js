// The HUD over the 3D stage: two-line titles that light up letter by letter, word-by-word captions
// on a dark box with a pill on the spoken word, and a progress bar with a flag and the series name.
import { parseWords, prog, lerp, E } from './util.js';

/**
 * meta fields used:
 *   words     "0.08 Here's|0.28 how|…" (whisper word starts, seconds)
 *   groups    words per caption box, e.g. [4, 2, 2, …]; leftover words form one more box
 *   capsEnd   time the captions clear (default: duration)
 *   titles    [{ from, to, lines: [{ text, at }, { text, at }], size: [line1 alone, line1 with line2, line2] }]
 *   bar       { total: seconds the bar pretends the piece lasts, name, flag: { at, label } } or false
 */
export function createHud(meta) {
  const root = document.getElementById('hud');
  root.innerHTML = `
    <div id="title" data-text-role="card"><span class="ln" id="l1"></span><span class="ln" id="l2"></span><div id="rule"><i></i></div></div>
    <div id="cap" data-text-role="caption"></div>
    <div id="bar" data-text-role="ui"><div class="track"><div class="fill"></div><div class="knob"></div><div class="flag"></div></div>
      <div class="ticks"></div><div class="time"></div><div class="name"></div></div>`;
  const $ = s => root.querySelector(s);
  const el = { l1: $('#l1'), l2: $('#l2'), title: $('#title'), rule: $('#rule i'), cap: $('#cap'), bar: $('#bar'),
    fill: $('#bar .fill'), knob: $('#bar .knob'), flag: $('#bar .flag'), time: $('#bar .time'), name: $('#bar .name') };

  const words = meta.words ? parseWords(meta.words) : [];
  const caps = []; { let i = 0; for (const n of meta.groups ?? []) { caps.push(words.slice(i, i + n)); i += n; } if (i < words.length) caps.push(words.slice(i)); }
  const capsEnd = meta.capsEnd ?? meta.duration;
  const titles = meta.titles ?? [];
  const bar = meta.bar === false ? null : { total: meta.duration, name: '', ...meta.bar };
  if (!bar) el.bar.style.display = 'none';
  else { el.name.textContent = bar.name; if (bar.flag) el.flag.textContent = bar.flag.label; }
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  let lastTitle = '', lastCap = '';
  const letters = (node, text, k) => {
    const on = Math.floor(k * text.length + 0.001);
    // two runs (lit, then not yet lit), so the text reads as words to the review's text audit
    const run = (str, cls) => str ? `<span class="${cls}">${str.replace(/ /g, '&nbsp;')}</span>` : '';
    node.innerHTML = run(text.slice(0, on), 'on') + run(text.slice(on), '');
  };

  return function update(t) {
    // titles
    const T = titles.find(x => t >= x.from && t < x.to);
    if (!T) { el.title.style.opacity = 0; lastTitle = ''; }
    else {
      const L1 = T.lines[0], L2 = T.lines[1];
      const has2 = !!L2 && t >= L2.at, k1 = prog(t, L1.at, L1.at + .3), k2 = L2 ? prog(t, L2.at, L2.at + .38) : 0;
      const key = `${T.from}|${Math.floor(k1 * 40)}|${has2}|${Math.floor(k2 * 40)}`;
      if (key !== lastTitle) {
        lastTitle = key;
        el.l1.style.fontSize = (has2 ? T.size[1] : T.size[0]) + 'px'; letters(el.l1, L1.text, k1);
        el.title.dataset.text = has2 ? `${L1.text} ${L2.text}` : L1.text; // the whole visible title, for the text audit
        el.l2.style.display = has2 ? 'block' : 'none'; el.l2.style.fontSize = (T.size[2] ?? T.size[1]) + 'px'; if (has2) letters(el.l2, L2.text, k2);
      }
      const out = prog(t, T.to - .12, T.to), inn = E.out(prog(t, T.from, T.from + .2));
      el.title.style.opacity = Math.min(inn, 1 - out); el.title.style.transform = `translateY(${(1 - inn) * 16}px)`;
      el.rule.style.width = (140 + 120 * prog(t, T.from, T.to)) + 'px';
    }
    // captions
    let gi = caps.findIndex((g, i) => t >= g[0].t && (i === caps.length - 1 || t < caps[i + 1][0].t));
    if (t >= capsEnd) gi = -1;
    if (gi < 0) { if (lastCap) { el.cap.innerHTML = ''; lastCap = ''; } }
    else {
      const g = caps[gi]; let wi = 0; g.forEach((w, i) => { if (t >= w.t) wi = i; });
      const key = gi + ':' + wi;
      if (key !== lastCap) { lastCap = key; el.cap.innerHTML = g.map((w, i) => `<span class="w ${i === wi ? 'now' : i > wi ? 'next' : ''}">${w.w}</span>`).join(''); }
      const now = el.cap.querySelector('.now'); if (now) now.style.transform = `scale(${lerp(.86, 1, E.back(prog(t, g[wi].t, g[wi].t + .14)))})`;
    }
    // progress bar
    if (bar) {
      const f = Math.min(1, t / bar.total);
      el.fill.style.width = (f * 100) + '%'; el.knob.style.left = (f * 100) + '%';
      if (bar.flag) { el.flag.style.display = t >= bar.flag.at ? 'block' : 'none'; el.flag.style.left = (bar.flag.at / bar.total * 100) + '%'; }
      el.time.textContent = `${clock(t)} / ${clock(bar.total)}`;
    }
  };
}

/** Colour the HUD for a theme ({ground, ink}): page.html builds every shade from these two. */
export function themeHud(theme) {
  const r = document.documentElement.style;
  r.setProperty('--ink', theme.ink); r.setProperty('--ground', theme.ground);
}
