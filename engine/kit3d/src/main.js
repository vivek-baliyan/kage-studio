// Boots a video: loads fonts, imports the video's scene3d.js, builds the stage, camera, HUD and props,
// then exposes window.render(t) (deterministic: the same t always draws the same frame) and window.ready.
//   page.html?video=/v/scene3d.js           preview, fitted to the window, at meta.preview
//   …&t=3.2                                  draw that time        …&play   loop in real time
//   …&render=1                               1:1 frame for render.mjs (motion blur 5 by default; &mb=1 to turn off)
//   …&theme=indigo|graphite|frost|grey        channel grade and HUD colours (none: the brand default; grey: no grade)
// meta.words missing: captions are built from the video's timings.json and lines.json (src/words.js).
// meta may be a function of word anchors and camera presets (src/cue.js, src/cam.js); kit.at/end/span/turn come with it.
// Sound moments (master plan Phase 5): every hard cut ('cut'), each title line as it lights ('title'), each crash move
// and sparks burst ('hit'), and kit.cue(t, kind | { id, gain }) from the scene; window.cues3d() lists them for
// render.mjs --cues (out/cues3d.json), and cli.mjs sfx turns them into sounds with scenes.json sfxKit.
import * as THREE from 'three';
import { createStage, THEMES } from './stage.js';
import { BRAND } from '/engine/src/brand.js';
import { makeShots } from './shots.js';
import { createHud, themeHud } from './hud.js';
import * as util from './util.js';
import * as draw from './draw.js';
import * as props from './props.js';
import * as shinobi from './props-shinobi.js';
import { autoWords } from './words.js';
import { makeCue } from './cue.js';
import { resolveMeta, turnAt } from './cam.js';
import { STATIONS } from './world-shinobi.js';

const q = new URLSearchParams(location.search);
const GREY = { ground: '#111111', ink: '#ffffff' };
const FONTS = [['Montserrat', 'montserrat-800.woff2', '800'], ['Montserrat', 'montserrat-900.woff2', '900'], ['JB', 'jetbrains-mono.woff2', '100 900'], ['Inter', 'inter.woff2', '100 900'], ['Anton', 'anton.woff2', '400']];

async function init() {
  await Promise.all(FONTS.map(async ([fam, file, weight]) => { const f = new FontFace(fam, `url(/fonts/${file})`, { weight }); await f.load(); document.fonts.add(f); }));
  const mod = await import(q.get('video') ?? '/v/scene3d.js');
  const get = async f => { try { const r = await fetch('/v/' + f); return r.ok ? r.json() : null; } catch { return null; } };
  const [timings, lines, scenes] = await Promise.all([get('timings.json'), get('lines.json'), get('scenes.json')]);
  const cue = makeCue(timings, lines ?? [], { intro: scenes?.intro });
  const meta = { preview: 0, ...resolveMeta(mod.meta, cue, { stations: STATIONS }) };
  // no hand-written words: captions from the voice (timings.json, lines.json in the video folder), if it has one
  if (!meta.words && timings?.length) Object.assign(meta, autoWords(timings, lines ?? []), meta.groups ? { groups: meta.groups } : {});
  // saved evidence (cli.mjs evidence) for kit.evidence({ id }), as kit.saved: meta.evidence lists the ids
  const evidence = Object.fromEntries(await Promise.all((meta.evidence ?? []).map(async id => [id, await get(`assets/evidence/${id}.json`)])));
  // grey is the ungraded many.talks reference look (white on near-black); every other name is a brand theme
  const tn = q.get('theme') ?? BRAND.defaultTheme;
  if (tn !== 'grey' && !THEMES[tn]) throw new Error(`theme '${tn}' is not grey or one of: ${Object.keys(THEMES).join(', ')}`);
  const theme = tn === 'grey' ? null : THEMES[tn];

  const stage = createStage({ ...meta.stage, theme });
  const kit = { THREE, ...util, ...draw, ...stage, theme, meta, saved: evidence, at: cue.at, end: cue.end, span: cue.span,
    stations: meta.stations ?? {}, turn: (object, t) => turnAt(meta.turns, object, t), texts: [] };
  for (const [name, fn] of [...Object.entries(props), ...Object.entries(shinobi)]) if (typeof fn === 'function' && !/^[A-Z]/.test(name)) kit[name] = (...a) => fn(kit, ...a);
  const moments = new Map();
  kit.cue = (t, what = 'hit') => {
    if (typeof t !== 'number' || !(t >= 0 && t <= meta.duration)) return;
    const m = typeof what === 'object' ? what : { kind: what }, k = `${t.toFixed(3)} ${m.id ?? m.kind}`;
    if (!moments.has(k)) moments.set(k, { t: Math.round(t * 1000) / 1000, ...m });
  };
  const sparks = kit.sparks;   // a burst is a hit, at the t0 it is played from
  kit.sparks = (...a) => { const burst = sparks(...a); return (t, t0, ...r) => { kit.cue(t0, 'hit'); return burst(t, t0, ...r); }; };

  const update = mod.build(kit);
  const camera = meta.shots ? makeShots(meta.shots, meta.camera) : null;
  const hud = createHud(meta);
  themeHud(theme ?? GREY);

  const MB = +(q.get('mb') ?? (q.has('render') ? 5 : 1));
  const render = t => {
    stage.frame(t, ts => { if (camera) camera(stage.camera, ts); update(ts, t); }, MB);
    hud(t);
    for (const tx of kit.texts) tx(stage.camera);   // canvas-drawn text: place its DOM proxies for the text audit
  };
  window.render = render; window.meta = { duration: meta.duration, audio: meta.audio ?? null, cuts: camera?.cuts ?? [] };
  for (const c of camera?.cuts ?? []) kit.cue(c, 'cut');
  for (const T of meta.titles ?? []) for (const l of T.lines ?? []) if (l?.text) kit.cue(Math.max(l.at ?? T.from, T.from), 'title');
  for (const m of meta.plan ?? []) if (m.move === 'crash') kit.cue(m.from, 'hit');
  window.cues3d = () => [...moments.values()].sort((a, b) => a.t - b.t);

  if (!q.has('render')) {
    const fit = () => { document.getElementById('root').style.transform = `scale(${Math.min(innerWidth / util.W, innerHeight / util.H)})`; };
    fit(); addEventListener('resize', fit);
  }
  if (q.has('play')) { const t0 = performance.now(); const loop = () => { render(((performance.now() - t0) / 1000) % meta.duration); requestAnimationFrame(loop); }; loop(); }
  else render(q.has('t') ? +q.get('t') : meta.preview);
  window.ready = true;
}
init().catch(e => { console.error(e); window.failed = String(e?.stack ?? e); });
