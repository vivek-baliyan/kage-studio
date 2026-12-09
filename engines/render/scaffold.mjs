#!/usr/bin/env node
// scaffold.mjs <video-folder>: write the HyperFrames project for one approved Short into <video>/out/render/
// (generated, not committed: re-run this after any change to the stills or motion.json; hand edits there are lost).
// One scene per shot (compositions/sNN.html): the approved still's markup and CSS as they are, and a paused GSAP
// timeline that plays motion.json through the motion engine's own runtime (engines/motion/runtime.js), so the render
// moves exactly like the approved preview. index.html mounts the scenes back to back and the voice and mix when they
// exist (<video>/out/voice.* and out/mix.*); without a voice, word times are estimated and the render is a DRAFT.
// Then: hyperframes check, the match check, the review, and render only after the owner's yes (SKILL.md).
import fs from 'node:fs';
import path from 'node:path';
import { scriptLines } from '../motion/check.mjs';
import { shotWords } from '../motion/words.mjs';

const dir = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !fs.existsSync(path.join(dir, 'motion.json'))) { console.error('usage: node engines/render/scaffold.mjs shorts/<channel>/<slug>'); process.exit(1); }
const ROOT = path.resolve(import.meta.dirname, '../..'), MOTION = path.join(ROOT, 'engines/motion');
const stills = path.join(dir, 'out/stills'), out = path.join(dir, 'out/render'), FPS = 30, W = 1080, H = 1920;
for (const f of ['shots.md', 'motion.md']) {
  const t = fs.readFileSync(path.join(dir, f), 'utf8');
  if (/AWAITING/.test(t.split('\n').filter(l => /^Status:/.test(l)).join(' '))) { console.error(`${f} is not approved yet`); process.exit(1); }
}
const plan = JSON.parse(fs.readFileSync(path.join(dir, 'motion.json'), 'utf8'));
const lines = scriptLines(fs.readFileSync(path.join(dir, 'script.md'), 'utf8'));
const timings = path.join(dir, 'timings.json');  // from the voice, when it exists: { [shot]: { words: [{ w, t }], len } }
const draft = !fs.existsSync(timings);
const words = draft ? shotWords(plan, lines, fs.readFileSync(path.join(dir, 'shots.md'), 'utf8'), stills) : JSON.parse(fs.readFileSync(timings, 'utf8'));
const eases = fs.readFileSync(path.join(MOTION, 'eases.mjs'), 'utf8').replace(/^export /gm, '')
  + `\nObject.assign(EASE, refEases(${fs.readFileSync(path.join(MOTION, 'measured.json'), 'utf8')}));`;
const runtime = fs.readFileSync(path.join(MOTION, 'runtime.js'), 'utf8');

fs.mkdirSync(path.join(out, 'compositions'), { recursive: true });
fs.mkdirSync(path.join(out, 'assets/fonts'), { recursive: true });
for (const f of fs.readdirSync(stills).filter(f => /^ground-.*\.svg$/.test(f))) fs.copyFileSync(path.join(stills, f), path.join(out, 'assets', f));

let t = 0; const hosts = [];
for (const s of plan.shots) {
  const id = 's' + String(s.shot).padStart(2, '0'), w = words[s.shot];
  let html = fs.readFileSync(path.join(stills, String(s.shot).padStart(2, '0') + (s.still || 'b') + '.html'), 'utf8').replace(/<script>[\s\S]*?<\/script>/g, '');
  let css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n').replace(/\bbody\{/g, '#root{');
  css = css.replace(/url\(file:\/\/[^)]*\/([a-z0-9-]+\.woff2)\)/g, (_, f) => { fs.copyFileSync(path.join(ROOT, 'assets/fonts', f), path.join(out, 'assets/fonts', f)); return `url(assets/fonts/${f})`; })
           .replace(/url\((ground-[a-z]+\.svg)\)/g, 'url(assets/$1)');
  const body = html.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/^[\s\S]*?<title>[^<]*<\/title>/, '').trim();
  const C = { steps: s.steps, words: w.words, lead: s.lead ?? 2, punch: !!s.punch, alive: s.alive, alive_move: s.alive_move };
  fs.writeFileSync(path.join(out, 'compositions', `${id}.html`), `<template>
<style>#root{position:absolute;inset:0} ${css}</style>
<div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}">${body}</div>
<script>
${eases}
${runtime}
const FPS = ${FPS}, W = ${W}, H = ${H}, LEN = ${w.len}, C = ${JSON.stringify(C)};
const tl = gsap.timeline({ paused: true });
// shot ${s.shot} (${s.recipe}): motion.json plays through the motion runtime, one frame-exact seek per timeline time
document.fonts.ready.then(() => {
  const seek = makeSeek(document.getElementById('${id}'), C), p = { t: 0 };
  tl.fromTo(p, { t: 0 }, { t: LEN, duration: LEN, ease: 'none', onUpdate: () => seek(p.t) }, 0);
  seek(0);
  window.__timelines['${id}'] = tl;
});
</script>
</template>
`);
  hosts.push(`<div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${+t.toFixed(3)}" data-duration="${w.len}" data-track-index="1" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>`);
  t += w.len;
}
const audio = [];
for (const [name, lane] of [['voice', 2], ['mix', 3]]) {
  const f = fs.existsSync(path.join(dir, 'out')) && fs.readdirSync(path.join(dir, 'out')).find(f => new RegExp(`^${name}\\.(wav|mp3|m4a)$`).test(f));
  if (f) { fs.copyFileSync(path.join(dir, 'out', f), path.join(out, 'assets', f)); audio.push(`<audio id="${name}" class="clip" src="assets/${f}" data-start="0" data-track-index="${lane}" data-volume="1"></audio>`); }
}
const ground = JSON.parse(fs.readFileSync(path.join(ROOT, 'channels', path.basename(path.dirname(dir)), 'brand.json'), 'utf8'));
fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=${W}, height=${H}" />
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>*{margin:0;padding:0;box-sizing:border-box} html,body{width:${W}px;height:${H}px;overflow:hidden;background:${ground.themes[ground.defaultTheme].ground}}</style></head>
<body><div id="root" data-composition-id="main" data-start="0" data-duration="${+t.toFixed(3)}" data-width="${W}" data-height="${H}">
${[...hosts, ...audio].join('\n')}
</div><script>window.__timelines["main"] = gsap.timeline({ paused: true });</script></body></html>
`);
if (!fs.existsSync(path.join(out, 'hyperframes.json'))) fs.writeFileSync(path.join(out, 'hyperframes.json'), JSON.stringify({ paths: { blocks: 'compositions', assets: 'assets' }, authoringSkill: 'hyperframes' }, null, 2) + '\n');
console.log(`${plan.shots.length} scenes, ${t.toFixed(1)} s${draft ? ', DRAFT (estimated word times, no voice)' : ''}${audio.length ? ', audio: ' + audio.length : ', silent'} -> ${out}`);
