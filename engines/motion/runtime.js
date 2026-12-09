// The motion runtime, shared by preview.mjs and the render engine: makeSeek(R, C) reads motion steps for one shot whose
// still is inside root R and returns seek(t), which writes every element's state at time t (seconds) from scratch, so any
// frame renders on its own. Needs EASE (eases.mjs, plus ref: curves) and FPS, W, H in scope.
// C = { steps, words: [{ w, t }], lead, punch, alive, alive_move }.
function makeSeek(R, C) {
const at = w => { const k = C.words.findIndex(x => norm(x.w) === norm(w.split(' ')[0])); if (k < 0) throw new Error('trigger "' + w + '" not in this shot\'s words'); return C.words[k].t - C.lead / FPS; };
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
const lerp = (a, b, p) => a + (b - a) * p, clamp = x => Math.min(1, Math.max(0, x));
const tracks = [];
for (const st of C.steps) {
  let els = [...R.querySelectorAll(st.sel)];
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
for (const s of R.querySelectorAll('.cap .w i')) s.remove();
const caps = [...R.querySelectorAll('.cap .w')];
const capT = []; { let k = 0; for (const c of caps) { while (k < C.words.length && norm(C.words[k].w) !== norm(c.textContent)) k++; capT.push(k < C.words.length ? C.words[k++].t : -1); } }
const ground = R.querySelector('.f');
const seek = t => {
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
  if (C.alive_move) { const v = get(R.querySelector(C.alive_move.sel)); if (!base.has(v.el)) base.set(v.el, { tf: baseOf(v.el), o: 1, f: '' }); v.y += t * FPS * (C.alive_move.y || 0); v.rot += t * FPS * (C.alive_move.rot || 0); }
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
return seek;
}
