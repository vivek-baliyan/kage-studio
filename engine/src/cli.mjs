#!/usr/bin/env node
// kage pipeline CLI. Stages 3–6 of the spec; stages 1–2 (research, script, scenes) are done by the make-video skill.
//   lines <slug>            script.md -> lines.json
//   validate <slug> [--post] structure/tiers/citations (+ anchors, caption holds, length with --post)
//   voice <slug>            narration (Kokoro, or the scenes.json "voice" profile) -> voice.wav + timings.json
//   evidence <slug>         Shorts: run each terminal scene's command (cwd relative to assets/), save its output to assets/evidence/<id>.json
//   render <slug> [--preview] frames -> out/video-silent.mp4 (--preview: placeholder timings, no voice -> out/video-preview.mp4)
//   mix <slug>              music cues + voice -> out/mix.wav (-14 LUFS)
//   package <slug>          out/: video.mp4, captions.srt, description.md, CREDITS, contact.jpg; fails if loudness is off
//   all <slug>              voice -> validate --post -> render -> mix -> package -> review
//   review <slug|file.mp4>  motion check (opening, dead air, end hold) + out/review.jpg, 8 frames to look at
//   still <slug> <scene> <t> [--preview] one frame -> out/still.jpg (approval frames for new characters)
//   approve-cue <id>        mark an assets/music cue approved after listening
// <slug> is found in films/<channel>/<slug>/ or shorts/<channel>/<slug>/ (fixtures: engine/fixtures/_<name>/).
import { readFileSync, writeFileSync, existsSync, statSync, copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { ROOT, GLOBAL_ASSETS, videoDir, allVideos } from './paths.mjs';
import { parseScript } from './script.js';
import { validateVideo } from './validate.js';
import { sceneSpans } from './timeline.js';
import { captionGroups } from './captions.js';
import { shortCaptionGroups, placeholderTimings } from './short/frame.js';
import { captureFrames, encodeVideo, requireFfmpeg } from './render/capture.mjs';
import { pickCues, runMix, measureLoudness } from './audio.mjs';
import { toSrt, buildDescription, buildShortDescription, writeCredits, contactSheet } from './package.mjs';
import { LIMITS, motionReport, measureDiffs, videoInfo, reviewSheet } from './review.mjs';

const readJ = p => JSON.parse(readFileSync(p, 'utf8'));
const die = msg => { console.error(msg); process.exit(1); };
const vdir = slug => { let d; try { d = videoDir(slug); } catch (e) { die(e.message); } if (!d || !existsSync(d)) die(`no video '${slug}' in films/*/ or shorts/*/`); return d; };
const rel = (slug, file) => relative(ROOT, join(vdir(slug), file));
// out/<file> in the video folder (created on first use): every generated media file goes here
const out = (slug, file = '') => { const d = join(vdir(slug), 'out'); mkdirSync(d, { recursive: true }); return join(d, file); };
const MUSIC = join(GLOBAL_ASSETS, 'music', 'cues.json'), VOICES = join(GLOBAL_ASSETS, 'voices', 'voices.json');
function need(slug, file) { const p = join(vdir(slug), file); if (!existsSync(p)) die(`missing ${rel(slug, file)}`); return p; }
// withTimings: true for timings.json, or a file name (the preview's placeholder timings)
function load(slug, withTimings) {
  const data = readJ(need(slug, 'scenes.json'));
  data.lines = readJ(need(slug, 'lines.json'));
  if (withTimings) data.timings = readJ(need(slug, withTimings === true ? 'timings.json' : withTimings));
  if (data.format === 'short') {
    data.evidence = {};
    for (const s of data.scenes.filter(s => s.type === 'terminal' || s.type === 'shot')) {
      const f = join(vdir(slug), 'assets', 'evidence', `${s.id}.json`);
      if (existsSync(f)) data.evidence[s.id] = readJ(f);
    }
  }
  return data;
}
const size = data => data.format === 'short' ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
// --preview: write placeholder timings (no voice yet) and use them instead of timings.json
function previewTimings(slug) {
  const data = readJ(need(slug, 'scenes.json')), lines = readJ(need(slug, 'lines.json'));
  writeFileSync(join(vdir(slug), 'timings-preview.json'), JSON.stringify(placeholderTimings(lines, { intro: data.intro ?? 0.3 }), null, 1));
  return 'timings-preview.json';
}
// The folder of the newest other video (films and shorts), for opening and music variety.
function previousVideo(slug) {
  const dirs = allVideos().filter(v => v.slug !== slug && existsSync(join(v.dir, 'scenes.json'))).map(v => v.dir);
  dirs.sort((a, b) => statSync(join(b, 'scenes.json')).mtimeMs - statSync(join(a, 'scenes.json')).mtimeMs);
  return dirs[0] ?? null;
}

const cmds = {
  lines(slug) {
    const lines = parseScript(readFileSync(need(slug, 'script.md'), 'utf8'));
    if (!lines.length) die(`${rel(slug, 'script.md')} has no narration lines ("> ...")`);
    writeFileSync(join(vdir(slug), 'lines.json'), JSON.stringify(lines, null, 1));
    console.log(`lines.json: ${lines.length} lines`);
  },
  validate(slug, flag) {
    const post = flag === '--post', data = load(slug, post), prev = previousVideo(slug);
    const research = existsSync(join(vdir(slug), 'research.md')) ? readFileSync(join(vdir(slug), 'research.md'), 'utf8') : '';
    const previousOpening = prev && data.format !== 'short' ? readJ(join(prev, 'scenes.json')).scenes.find(s => s.type === 'stage')?.actions?.[0]?.move : null;
    const out = validateVideo(data, { stage: post ? 'post-voice' : 'pre-voice', research, previousOpening });
    out.forEach(l => console.log(l));
    if (out.some(l => !l.startsWith('warn:'))) process.exit(1);
    console.log(`validate ${post ? '--post ' : ''}${slug}: ok`);
  },
  voice(slug) {
    need(slug, 'lines.json');
    // scenes.json "voice" names a profile in assets/voices/voices.json; no profile = Kokoro defaults (Kathputli)
    const sf = join(vdir(slug), 'scenes.json'), name = existsSync(sf) ? readJ(sf).voice : null;
    const profiles = readJ(VOICES), p = name ? profiles[name] : null;
    if (name && !p) die(`unknown voice profile '${name}' (known: ${Object.keys(profiles).join(', ')})`);
    const args = p?.engine === 'elevenlabs'
      ? ['--with', 'numpy', '--with', 'soundfile', '--with', 'certifi', 'python', join(ROOT, 'engine', 'pipeline', 'voice_elevenlabs.py'), slug, name]
      : ['--with', 'kokoro>=0.9', '--with', 'soundfile', 'python', join(ROOT, 'engine', 'pipeline', 'voice.py'), slug, ...(p ? [p.voice, String(p.speed)] : [])];
    // a fresh voice replaces any earlier raw take, so pace.py never tightens a stale one
    for (const f of ['out/voice-raw.wav', 'timings-raw.json']) rmSync(join(vdir(slug), f), { force: true });
    const r = spawnSync('uv', ['run', '--python', '3.12', ...args], { stdio: 'inherit', cwd: ROOT });
    if (r.error) die('uv not found — install uv: https://docs.astral.sh/uv/');
    if (r.status !== 0) process.exit(r.status);
    const vs = existsSync(sf) ? readJ(sf).voiceSettings ?? {} : {};
    if (vs.maxGap || (vs.tempo && vs.tempo !== 1)) {
      const p2 = spawnSync('uv', ['run', '--python', '3.12', '--with', 'numpy', '--with', 'soundfile', 'python', join(ROOT, 'engine', 'pipeline', 'pace.py'), slug], { stdio: 'inherit', cwd: ROOT });
      if (p2.status !== 0) process.exit(p2.status);
    }
  },
  evidence(slug) {
    const data = readJ(need(slug, 'scenes.json')), terms = data.scenes.filter(s => s.type === 'terminal' || (s.type === 'shot' && s.shot?.cmd));
    if (!terms.length) die(`${rel(slug, 'scenes.json')} has no terminal scenes or shot scenes with a cmd`);
    const assets = join(vdir(slug), 'assets');
    mkdirSync(join(assets, 'evidence'), { recursive: true });
    for (const s of terms) {
      const { cmd, cwd = '.' } = s.terminal ?? s.shot ?? {};
      if (!cmd) die(`${s.id}: terminal scene has no cmd`);
      const r = spawnSync('/bin/sh', ['-c', cmd], { cwd: join(assets, cwd), encoding: 'utf8' });
      if (r.error) die(`${s.id}: ${r.error.message}`);
      if (!r.stdout.trim()) die(`${s.id}: '${cmd}' printed nothing (exit ${r.status}); fix the command, nothing saved`);
      writeFileSync(join(assets, 'evidence', `${s.id}.json`), JSON.stringify({ cmd, cwd, output: r.stdout, exit: r.status, ranAt: new Date().toISOString() }, null, 1));
      console.log(`assets/evidence/${s.id}.json: ${r.stdout.split('\n').filter(Boolean).length} line(s) from '${cmd}'`);
    }
  },
  async render(slug, flag) {
    const preview = flag === '--preview', tf = preview ? previewTimings(slug) : true;
    const data = load(slug, tf), spans = sceneSpans(data, data.timings), to = spans[spans.length - 1].end;
    const t0 = Date.now(), frames = out(slug, preview ? 'frames-preview' : 'frames'), file = preview ? 'video-preview.mp4' : 'video-silent.mp4';
    const n = await captureFrames({ root: ROOT, slug, dir: relative(ROOT, vdir(slug)), ...size(data), timings: preview ? tf : undefined, fps: 24, from: 0, to, outDir: frames,
      onProgress: (f, total) => console.log(`  frame ${f}/${total}`) });
    encodeVideo({ framesDir: frames, fps: 24, out: out(slug, file) });
    console.log(`render: ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s -> out/${file}`);
  },
  mix(slug) {
    const data = load(slug, true), spans = sceneSpans(data, data.timings);
    const cues = readJ(MUSIC).map(c => ({ ...c, file: join(ROOT, c.file) }));
    const prev = previousVideo(slug), prevIds = prev && existsSync(join(prev, 'cues-used.json')) ? readJ(join(prev, 'cues-used.json')) : [];
    let picked; try { picked = pickCues(data.scenes, spans, cues, prevIds); } catch (e) { die(e.message); }
    runMix({ voice: need(slug, 'out/voice.wav'), voiceOffset: data.intro ?? 2.6, cues: picked, duration: spans[spans.length - 1].end, out: out(slug, 'mix.wav') });
    writeFileSync(join(vdir(slug), 'cues-used.json'), JSON.stringify(picked.map(c => c.id)));
    console.log(`out/mix.wav: ${picked.map(c => c.id).join(', ')}`);
  },
  package(slug) {
    requireFfmpeg();
    const data = load(slug, true), spans = sceneSpans(data, data.timings), dur = spans[spans.length - 1].end, d = vdir(slug), o = out(slug);
    const lufs = measureLoudness(need(slug, 'out/mix.wav'));
    if (Math.abs(lufs + 14) > 1) die(`out/mix.wav is ${lufs} LUFS; target -14 ±1 — re-run mix`);
    const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', need(slug, 'out/video-silent.mp4'), '-i', join(o, 'mix.wav'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', join(o, 'video.mp4')], { encoding: 'utf8' });
    if (r.status !== 0) die(`mux failed: ${r.stderr}`);
    writeFileSync(join(o, 'captions.srt'), toSrt((data.format === 'short' ? shortCaptionGroups : captionGroups)(data.lines, data.timings)));
    const research = existsSync(join(d, 'research.md')) ? readFileSync(join(d, 'research.md'), 'utf8') : '## Sources\n(none — test video)\n';
    const title = (readFileSync(need(slug, 'script.md'), 'utf8').match(/^# (.+)$/m) ?? [, slug])[1];
    const used = existsSync(join(d, 'cues-used.json')) ? readJ(join(d, 'cues-used.json')) : [];
    const usedCues = readJ(MUSIC).filter(c => used.includes(c.id));
    const short = data.format === 'short', voiceName = short && data.voice ? readJ(VOICES)[data.voice]?.voice_name : undefined;
    writeFileSync(join(o, 'description.md'), short ? buildShortDescription(research, title, usedCues) : buildDescription(research, title));
    writeCredits(join(o, 'CREDITS'), usedCues, { format: data.format, voiceName });
    contactSheet(join(o, 'video.mp4'), join(o, 'contact.jpg'), dur);
    console.log(`package: out/video.mp4 (${data.format === 'short' ? `${dur.toFixed(1)} s` : `${(dur / 60).toFixed(1)} min`}, ${lufs} LUFS), captions.srt, description.md, CREDITS, contact.jpg`);
  },
  async all(slug) {
    cmds.voice(slug); cmds.validate(slug, '--post'); await cmds.render(slug); cmds.mix(slug); cmds.package(slug); cmds.review(slug);
  },
  // Measures; never fails the run. The newest of video.mp4 / video-silent.mp4 / video-preview.mp4, or any mp4 path.
  review(slug, flag) {
    requireFfmpeg();
    let video, sheet, short;
    if (slug.endsWith('.mp4')) {
      if (!existsSync(slug)) die(`no file ${slug}`);
      video = slug; sheet = slug.replace(/\.mp4$/, '-review.jpg'); short = flag === '--short';
    } else {
      const d = vdir(slug), found = ['video.mp4', 'video-silent.mp4', 'video-preview.mp4'].map(f => join(d, 'out', f)).filter(existsSync);
      if (!found.length) die(`no rendered video in ${rel(slug, 'out')}; run render first`);
      video = found.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0]; sheet = out(slug, 'review.jpg');
      short = readJ(need(slug, 'scenes.json')).format === 'short';
    }
    const { fps, duration } = videoInfo(video), r = motionReport(measureDiffs(video), fps, short ? LIMITS.short : LIMITS.film);
    reviewSheet(video, sheet, duration);
    console.log(`review: ${relative(ROOT, video)} (${short ? 'short' : 'film'}, ${duration.toFixed(1)} s): first move ${r.firstMove == null ? 'never' : `${r.firstMove.toFixed(2)} s`}, end hold ${r.endHold.toFixed(1)} s, ${r.deadAir.length} dead-air stretch(es)`);
    for (const p of r.problems) console.log(`  warn: ${p}`);
    console.log(`  look at ${relative(ROOT, sheet)} before showing anyone (8 frames, the last one 0.1 s from the end)`);
    return r;
  },
  async still(slug, sceneId, t, flag) {
    if (t === '--preview') [t, flag] = [undefined, t];
    const tf = flag === '--preview' ? previewTimings(slug) : true;
    const data = load(slug, tf), k = data.scenes.findIndex(s => s.id === sceneId);
    if (k < 0) die(`unknown scene '${sceneId}' in ${rel(slug, 'scenes.json')}`);
    const at = t != null ? Number(t) : sceneSpans(data, data.timings)[k].start + 2;
    await captureFrames({ root: ROOT, slug, dir: relative(ROOT, vdir(slug)), ...size(data), timings: tf === true ? undefined : tf, fps: 24, from: at, to: at + 1 / 24, outDir: out(slug, 'still') });
    copyFileSync(out(slug, 'still/0000.jpg'), out(slug, 'still.jpg'));
    console.log(`out/still.jpg at ${at.toFixed(2)} s`);
  },
  'approve-cue'(id) {
    const f = MUSIC, cues = readJ(f), c = cues.find(x => x.id === id);
    if (!c) die(`unknown cue '${id}' (known: ${cues.map(x => x.id).join(', ')})`);
    c.approved = true; writeFileSync(f, JSON.stringify(cues, null, 1)); console.log(`approved ${id}`);
  },
};

const [cmd, ...args] = process.argv.slice(2);
if (!cmds[cmd]) die(`usage: node engine/src/cli.mjs <${Object.keys(cmds).join('|')}> <slug> ...`);
if (!args[0]) die(`usage: node engine/src/cli.mjs ${cmd} <${cmd === 'approve-cue' ? 'id' : 'slug'}>`);
await cmds[cmd](...args);
