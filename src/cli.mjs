#!/usr/bin/env node
// kage pipeline CLI. Stages 3–6 of the spec; stages 1–2 (research, script, scenes) are done by the make-video skill.
//   lines <slug>            script.md -> lines.json
//   validate <slug> [--post] structure/tiers/citations (+ anchors, caption holds, length with --post)
//   voice <slug>            narration (Kokoro, or the scenes.json "voice" profile) -> voice.wav + timings.json
//   render <slug>           frames -> video-silent.mp4
//   mix <slug>              music cues + voice -> mix.wav (-14 LUFS)
//   package <slug>          video.mp4, captions.srt, description.md, CREDITS, contact.jpg; fails if loudness is off
//   all <slug>              voice -> validate --post -> render -> mix -> package
//   still <slug> <scene> <t> one frame -> still.jpg (approval frames for new characters)
//   approve-cue <id>        mark a music-library cue approved after listening
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { parseScript } from './script.js';
import { validateVideo } from './validate.js';
import { sceneSpans } from './timeline.js';
import { captionGroups } from './captions.js';
import { captureFrames, encodeVideo, requireFfmpeg } from './render/capture.mjs';
import { pickCues, runMix, measureLoudness } from './audio.mjs';
import { toSrt, buildDescription, writeCredits, contactSheet } from './package.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const vdir = slug => join(ROOT, 'videos', slug);
const readJ = p => JSON.parse(readFileSync(p, 'utf8'));
const die = msg => { console.error(msg); process.exit(1); };
function need(slug, file) { const p = join(vdir(slug), file); if (!existsSync(p)) die(`missing videos/${slug}/${file}`); return p; }
function load(slug, withTimings) {
  const data = readJ(need(slug, 'scenes.json'));
  data.lines = readJ(need(slug, 'lines.json'));
  if (withTimings) data.timings = readJ(need(slug, 'timings.json'));
  return data;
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
    const previousOpening = prev ? readJ(join(ROOT, 'videos', prev, 'scenes.json')).scenes.find(s => s.type === 'stage')?.actions?.[0]?.move : null;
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
    const r = spawnSync('uv', ['run', '--python', '3.12', ...args], { stdio: 'inherit', cwd: ROOT });
    if (r.error) die('uv not found — install uv: https://docs.astral.sh/uv/');
    if (r.status !== 0) process.exit(r.status);
  },
  async render(slug) {
    const data = load(slug, true), spans = sceneSpans(data, data.timings), to = spans[spans.length - 1].end;
    const t0 = Date.now();
    const n = await captureFrames({ root: ROOT, slug, fps: 24, from: 0, to, outDir: join(vdir(slug), 'frames'),
      onProgress: (f, total) => console.log(`  frame ${f}/${total}`) });
    encodeVideo({ framesDir: join(vdir(slug), 'frames'), fps: 24, out: join(vdir(slug), 'video-silent.mp4') });
    console.log(`render: ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s -> video-silent.mp4`);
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
    writeFileSync(join(d, 'captions.srt'), toSrt(captionGroups(data.lines, data.timings)));
    const research = existsSync(join(d, 'research.md')) ? readFileSync(join(d, 'research.md'), 'utf8') : '## Sources\n(none — test video)\n';
    const title = (readFileSync(need(slug, 'script.md'), 'utf8').match(/^# (.+)$/m) ?? [, slug])[1];
    writeFileSync(join(d, 'description.md'), buildDescription(research, title));
    const used = existsSync(join(d, 'cues-used.json')) ? readJ(join(d, 'cues-used.json')) : [];
    writeCredits(join(d, 'CREDITS'), readJ(join(ROOT, 'music-library', 'cues.json')).filter(c => used.includes(c.id)));
    contactSheet(join(d, 'video.mp4'), join(d, 'contact.jpg'), dur);
    console.log(`package: video.mp4 (${(dur / 60).toFixed(1)} min, ${lufs} LUFS), captions.srt, description.md, CREDITS, contact.jpg`);
  },
  async all(slug) {
    cmds.voice(slug); cmds.validate(slug, '--post'); await cmds.render(slug); cmds.mix(slug); cmds.package(slug);
  },
  async still(slug, sceneId, t) {
    const data = load(slug, true), k = data.scenes.findIndex(s => s.id === sceneId);
    if (k < 0) die(`unknown scene '${sceneId}' in videos/${slug}/scenes.json`);
    const at = t != null ? Number(t) : sceneSpans(data, data.timings)[k].start + 2;
    await captureFrames({ root: ROOT, slug, fps: 24, from: at, to: at + 1 / 24, outDir: join(vdir(slug), 'still') });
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
