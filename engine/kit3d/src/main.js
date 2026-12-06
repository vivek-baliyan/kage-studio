// Boots a video: loads fonts, imports the video's scene3d.js, builds the stage, camera, HUD and props,
// then exposes window.render(t) (deterministic: the same t always draws the same frame) and window.ready.
//   page.html?video=/v/scene3d.js           preview, fitted to the window, at meta.preview
//   …&t=3.2                                  draw that time        …&play   loop in real time
//   …&render=1                               1:1 frame for render.mjs (motion blur 5 by default; &mb=1 to turn off)
//   …&theme=indigo|graphite|frost|grey        channel grade and HUD colours (none: the brand default; grey: no grade)
// meta.words missing: captions are built from the video's timings.json and lines.json (src/words.js).
import * as THREE from 'three';
import { createStage, THEMES } from './stage.js';
import { BRAND } from '/engine/src/brand.js';
import { makeShots } from './shots.js';
import { createHud, themeHud } from './hud.js';
import * as util from './util.js';
import * as draw from './draw.js';
import * as props from './props.js';
import { autoWords } from './words.js';

const q = new URLSearchParams(location.search);
const GREY = { ground: '#111111', ink: '#ffffff' };
const FONTS = [['Montserrat', 'montserrat-800.woff2', '800'], ['Montserrat', 'montserrat-900.woff2', '900'], ['JB', 'jetbrains-mono.woff2', '100 900'], ['Inter', 'inter.woff2', '100 900'], ['Anton', 'anton.woff2', '400']];

async function init() {
  await Promise.all(FONTS.map(async ([fam, file, weight]) => { const f = new FontFace(fam, `url(/fonts/${file})`, { weight }); await f.load(); document.fonts.add(f); }));
  const mod = await import(q.get('video') ?? '/v/scene3d.js');
  const meta = { duration: 12, preview: 0, ...mod.meta };
  // no hand-written words: captions from the voice (timings.json, lines.json in the video folder), if it has one
  if (!meta.words) {
    const get = async f => { const r = await fetch('/v/' + f); return r.ok ? r.json() : null; };
    const [timings, lines] = await Promise.all([get('timings.json'), get('lines.json')]);
    if (timings?.length) Object.assign(meta, autoWords(timings, lines ?? []), meta.groups ? { groups: meta.groups } : {});
  }
  // grey is the ungraded many.talks reference look (white on near-black); every other name is a brand theme
  const tn = q.get('theme') ?? BRAND.defaultTheme;
  if (tn !== 'grey' && !THEMES[tn]) throw new Error(`theme '${tn}' is not grey or one of: ${Object.keys(THEMES).join(', ')}`);
  const theme = tn === 'grey' ? null : THEMES[tn];

  const stage = createStage({ ...meta.stage, theme });
  const kit = { THREE, ...util, ...draw, ...stage, theme, meta };
  for (const [name, fn] of Object.entries(props)) kit[name] = (...a) => fn(kit, ...a);

  const update = mod.build(kit);
  const camera = meta.shots ? makeShots(meta.shots, meta.camera) : null;
  const hud = createHud(meta);
  themeHud(theme ?? GREY);

  const MB = +(q.get('mb') ?? (q.has('render') ? 5 : 1));
  const render = t => {
    stage.frame(t, ts => { if (camera) camera(stage.camera, ts); update(ts, t); }, MB);
    hud(t);
  };
  window.render = render; window.meta = { duration: meta.duration, audio: meta.audio ?? null, cuts: camera?.cuts ?? [] };

  if (!q.has('render')) {
    const fit = () => { document.getElementById('root').style.transform = `scale(${Math.min(innerWidth / util.W, innerHeight / util.H)})`; };
    fit(); addEventListener('resize', fit);
  }
  if (q.has('play')) { const t0 = performance.now(); const loop = () => { render(((performance.now() - t0) / 1000) % meta.duration); requestAnimationFrame(loop); }; loop(); }
  else render(q.has('t') ? +q.get('t') : meta.preview);
  window.ready = true;
}
init().catch(e => { console.error(e); window.failed = String(e?.stack ?? e); });
