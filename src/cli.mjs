#!/usr/bin/env node
// kage pipeline CLI. Stages 3–6 of the spec; stages 1–2 (research, script, scenes) are done by the make-video skill.
//   lines <slug>            script.md -> lines.json
//   validate <slug> [--post] structure/tiers/citations (+ anchors, caption holds, length with --post)
//   voice <slug>            narration (Kokoro, or the scenes.json "voice" profile) -> voice.wav + timings.json
//   evidence <slug>         Shorts: run each terminal scene's command, save its real output to evidence/<id>.json
//   render <slug> [--preview] frames -> video-silent.mp4 (--preview: placeholder timings, no voice -> video-preview.mp4)
//   mix <slug>              music cues + voice -> mix.wav (-14 LUFS)
//   package <slug>          video.mp4, captions.srt, description.md, CREDITS, contact.jpg; fails if loudness is off
//   all <slug>              voice -> validate --post -> render -> mix -> package
//   still <slug> <scene> <t> [--preview] one frame -> still.jpg (approval frames for new characters)
//   approve-cue <id>        mark a music-library cue approved after listening
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { parseScript } from './script.js';
import { validateVideo } from './validate.js';
import { sceneSpans } from './timeline.js';
import { captionGroups } from './captions.js';
import { shortCaptionGroups, placeholderTimings } from './short/frame.js';
import { captureFrames, encodeVideo, requireFfmpeg } from './render/capture.mjs';
import { pickCues, runMix, measureLoudness } from './audio.mjs';
import { toSrt, buildDescription, buildShortDescription, writeCredits, contactSheet } from './package.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const vdir = slug => join(ROOT, 'videos', slug);
const readJ = p => JSON.parse(readFileSync(p, 'utf8'));
const die = msg => { console.error(msg); process.exit(1); };
function need(slug, file) { const p = join(vdir(slug), file); if (!existsSync(p)) die(`missing videos/${slug}/${file}`); return p; }
// withTimings: true for timings.json, or a file name (the preview's placeholder timings)
function load(slug, withTimings) {
  const data = readJ(need(slug, 'scenes.json'));
  data.lines = readJ(need(slug, 'lines.json'));
  if (withTimings) data.timings = readJ(need(slug, withTimings === true ? 'timings.json' : withTimings));
  if (data.format === 'short') {
    data.evidence = {};
    for (const s of data.scenes.filter(s => s.type === 'terminal')) {
      const f = join(vdir(slug), 'evidence', `${s.id}.json`);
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
// The newest other (non-underscore) video, for opening and music variety.
function previousVideo(slug) {
  const dirs = existsSync(join(ROOT, 'videos')) ? readdirSync(join(ROOT, 'videos')).filter(d => d !== slug && !d.startsWith('_') && existsSync(join(ROOT, 'videos', d, 'scenes.json'))) : [];
  dirs.sort((a, b) => statSync(join(ROOT, 'videos', b, 'scenes.json')).mtimeMs - statSync(join(ROOT, 'videos', a, 'scenes.json')).mtimeMs);
  return dirs[0] ?? null;
}

const cmds = {
  lines(slug) {
    const lines = parseScript(readFileSync(need(slug, 'script.md'), 'utf8'));
    if (!lines.length) die(`videos/${slug}/script.md has no narration lines ("> ...")`);
    writeFileSync(join(vdir(slug), 'lines.json'), JSON.stringify(lines, null, 1));
    console.log(`lines.json: ${lines.length} lines`);
  },
  validate(slug, flag) {
    const post = flag === '--post', data = load(slug, post), prev = previousVideo(slug);
    const research = existsSync(join(vdir(slug), 'research.md')) ? readFileSync(join(vdir(slug), 'research.md'), 'utf8') : '';
    const previousOpening = prev && data.format !== 'short' ? readJ(join(ROOT, 'videos', prev, 'scenes.json')).scenes.find(s => s.type === 'stage')?.actions?.[0]?.move : null;
    const out = validateVideo(data, { stage: post ? 'post-voice' : 'pre-voice', research, previousOpening });
    out.forEach(l => console.log(l));
    if (out.some(l => !l.startsWith('warn:'))) process.exit(1);
    console.log(`validate ${post ? '--post ' : ''}${slug}: ok`);
  },
  voice(slug) {
    need(slug, 'lines.json');
    // scenes.json "voice" names a profile in pipeline/voices.json; no profile = Kokoro defaults (Kathputli)
    const sf = join(vdir(slug), 'scenes.json'), name = existsSync(sf) ? readJ(sf).voice : null;
    const profiles = readJ(join(ROOT, 'pipeline', 'voices.json')), p = name ? profiles[name] : null;
    if (name && !p) die(`unknown voice profile '${name}' (known: ${Object.keys(profiles).join(', ')})`);
    const args = p?.engine === 'elevenlabs'
      ? ['--with', 'numpy', '--with', 'soundfile', '--with', 'certifi', 'python', join(ROOT, 'pipeline', 'voice_elevenlabs.py'), slug, name]
      : ['--with', 'kokoro>=0.9', '--with', 'soundfile', 'python', join(ROOT, 'pipeline', 'voice.py'), slug, ...(p ? [p.voice, String(p.speed)] : [])];
    // a fresh voice replaces any earlier raw take, so pace.py never tightens a stale one
    for (const f of ['voice-raw.wav', 'timings-raw.json']) rmSync(join(vdir(slug), f), { force: true });
    const r = spawnSync('uv', ['run', '--python', '3.12', ...args], { stdio: 'inherit', cwd: ROOT });
    if (r.error) die('uv not found — install uv: https://docs.astral.sh/uv/');
    if (r.status !== 0) process.exit(r.status);
    const vs = existsSync(sf) ? readJ(sf).voiceSettings ?? {} : {};
    if (vs.maxGap || (vs.tempo && vs.tempo !== 1)) {
      const p2 = spawnSync('uv', ['run', '--python', '3.12', '--with', 'numpy', '--with', 'soundfile', 'python', join(ROOT, 'pipeline', 'pace.py'), slug], { stdio: 'inherit', cwd: ROOT });
      if (p2.status !== 0) process.exit(p2.status);
    }
  },
  evidence(slug) {
    const data = readJ(need(slug, 'scenes.json')), terms = data.scenes.filter(s => s.type === 'terminal');
    if (!terms.length) die(`videos/${slug}/scenes.json has no terminal scenes`);
    mkdirSync(join(vdir(slug), 'evidence'), { recursive: true });
    for (const s of terms) {
      const { cmd, cwd = '.' } = s.terminal ?? {};
      if (!cmd) die(`${s.id}: terminal scene has no cmd`);
      const r = spawnSync('/bin/sh', ['-c', cmd], { cwd: join(vdir(slug), cwd), encoding: 'utf8' });
      if (r.error) die(`${s.id}: ${r.error.message}`);
      if (!r.stdout.trim()) die(`${s.id}: '${cmd}' printed nothing (exit ${r.status}); fix the command, nothing saved`);
      writeFileSync(join(vdir(slug), 'evidence', `${s.id}.json`), JSON.stringify({ cmd, cwd, output: r.stdout, exit: r.status, ranAt: new Date().toISOString() }, null, 1));
      console.log(`evidence/${s.id}.json: ${r.stdout.split('\n').filter(Boolean).length} line(s) from '${cmd}'`);
    }
  },
  async render(slug, flag) {
    const preview = flag === '--preview', tf = preview ? previewTimings(slug) : true;
    const data = load(slug, tf), spans = sceneSpans(data, data.timings), to = spans[spans.length - 1].end;
    const t0 = Date.now(), frames = join(vdir(slug), preview ? 'frames-preview' : 'frames'), out = preview ? 'video-preview.mp4' : 'video-silent.mp4';
    const n = await captureFrames({ root: ROOT, slug, ...size(data), timings: preview ? tf : undefined, fps: 24, from: 0, to, outDir: frames,
      onProgress: (f, total) => console.log(`  frame ${f}/${total}`) });
    encodeVideo({ framesDir: frames, fps: 24, out: join(vdir(slug), out) });
    console.log(`render: ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${out}`);
  },
  mix(slug) {
    const data = load(slug, true), spans = sceneSpans(data, data.timings);
    const cues = readJ(join(ROOT, 'music-library', 'cues.json')).map(c => ({ ...c, file: join(ROOT, c.file) }));
    const prev = previousVideo(slug), prevIds = prev && existsSync(join(ROOT, 'videos', prev, 'cues-used.json')) ? readJ(join(ROOT, 'videos', prev, 'cues-used.json')) : [];
    let picked; try { picked = pickCues(data.scenes, spans, cues, prevIds); } catch (e) { die(e.message); }
    runMix({ voice: need(slug, 'voice.wav'), voiceOffset: data.intro ?? 2.6, cues: picked, duration: spans[spans.length - 1].end, out: join(vdir(slug), 'mix.wav') });
    writeFileSync(join(vdir(slug), 'cues-used.json'), JSON.stringify(picked.map(c => c.id)));
    console.log(`mix.wav: ${picked.map(c => c.id).join(', ')}`);
  },
  package(slug) {
    requireFfmpeg();
    const data = load(slug, true), spans = sceneSpans(data, data.timings), dur = spans[spans.length - 1].end, d = vdir(slug);
    const lufs = measureLoudness(need(slug, 'mix.wav'));
    if (Math.abs(lufs + 14) > 1) die(`mix.wav is ${lufs} LUFS; target -14 ±1 — re-run mix`);
    const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', need(slug, 'video-silent.mp4'), '-i', join(d, 'mix.wav'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', join(d, 'video.mp4')], { encoding: 'utf8' });
    if (r.status !== 0) die(`mux failed: ${r.stderr}`);
    writeFileSync(join(d, 'captions.srt'), toSrt((data.format === 'short' ? shortCaptionGroups : captionGroups)(data.lines, data.timings)));
    const research = existsSync(join(d, 'research.md')) ? readFileSync(join(d, 'research.md'), 'utf8') : '## Sources\n(none — test video)\n';
    const title = (readFileSync(need(slug, 'script.md'), 'utf8').match(/^# (.+)$/m) ?? [, slug])[1];
    const used = existsSync(join(d, 'cues-used.json')) ? readJ(join(d, 'cues-used.json')) : [];
    const usedCues = readJ(join(ROOT, 'music-library', 'cues.json')).filter(c => used.includes(c.id));
    const short = data.format === 'short', voiceName = short && data.voice ? readJ(join(ROOT, 'pipeline', 'voices.json'))[data.voice]?.voice_name : undefined;
    writeFileSync(join(d, 'description.md'), short ? buildShortDescription(research, title, usedCues) : buildDescription(research, title));
    writeCredits(join(d, 'CREDITS'), usedCues, { format: data.format, voiceName });
    contactSheet(join(d, 'video.mp4'), join(d, 'contact.jpg'), dur);
    console.log(`package: video.mp4 (${data.format === 'short' ? `${dur.toFixed(1)} s` : `${(dur / 60).toFixed(1)} min`}, ${lufs} LUFS), captions.srt, description.md, CREDITS, contact.jpg`);
  },
  async all(slug) {
    cmds.voice(slug); cmds.validate(slug, '--post'); await cmds.render(slug); cmds.mix(slug); cmds.package(slug);
  },
  async still(slug, sceneId, t, flag) {
    if (t === '--preview') [t, flag] = [undefined, t];
    const tf = flag === '--preview' ? previewTimings(slug) : true;
    const data = load(slug, tf), k = data.scenes.findIndex(s => s.id === sceneId);
    if (k < 0) die(`unknown scene '${sceneId}' in videos/${slug}/scenes.json`);
    const at = t != null ? Number(t) : sceneSpans(data, data.timings)[k].start + 2;
    await captureFrames({ root: ROOT, slug, ...size(data), timings: tf === true ? undefined : tf, fps: 24, from: at, to: at + 1 / 24, outDir: join(vdir(slug), 'still') });
    copyFileSync(join(vdir(slug), 'still', '0000.jpg'), join(vdir(slug), 'still.jpg'));
    console.log(`still.jpg at ${at.toFixed(2)} s`);
  },
  'approve-cue'(id) {
    const f = join(ROOT, 'music-library', 'cues.json'), cues = readJ(f), c = cues.find(x => x.id === id);
    if (!c) die(`unknown cue '${id}' (known: ${cues.map(x => x.id).join(', ')})`);
    c.approved = true; writeFileSync(f, JSON.stringify(cues, null, 1)); console.log(`approved ${id}`);
  },
};

const [cmd, ...args] = process.argv.slice(2);
if (!cmds[cmd]) die(`usage: node src/cli.mjs <${Object.keys(cmds).join('|')}> <slug> ...`);
if (!args[0]) die(`usage: node src/cli.mjs ${cmd} <${cmd === 'approve-cue' ? 'id' : 'slug'}>`);
await cmds[cmd](...args);
