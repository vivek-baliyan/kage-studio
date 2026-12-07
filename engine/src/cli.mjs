#!/usr/bin/env node
// kage pipeline CLI. Stages 3–6 of the spec; stages 1–2 (research, script, scenes) are done by the make-video skill.
//   lines <slug>            script.md -> lines.json
//   validate <slug> [--post] structure/tiers/citations (+ anchors, caption holds, length with --post)
//   voice <slug>            narration (Kokoro, or the scenes.json "voice" profile) -> voice.wav + timings.json
//   evidence <slug>         Shorts: run each terminal scene's command (cwd relative to assets/), save its output to assets/evidence/<id>.json
//   render <slug> [--preview] frames -> out/video-silent.mp4 (--preview: placeholder timings, no voice -> out/video-preview.mp4)
//   music <slug>            picks the cues and lays each on its bar lines (assets/music/cues.json grids from
//                           engine/pipeline/beats.py) -> out/music.json, with the beat and bar grid in film seconds
//   sfx <slug> [--audition] places the sound effects (scenes.json sfxKit and scene sfx, 3D moments from
//                           out/cues3d.json) and checks them -> out/sfx.json; --audition lets unapproved sounds play
//   mix <slug> [--audition] out/music.json + out/sfx.json + voice -> out/mix.wav (-14 LUFS); runs music and sfx first
//                           when their files are missing or older than what they are made from
//   package <slug>          out/: video.mp4, captions.srt, description.md, CREDITS, contact.jpg; fails if loudness is off
//   all <slug>              voice -> validate --post -> music -> sfx -> render -> review --strict -> mix -> package -> review --strict
//   review <slug|file.mp4> [--strict] [--short] [--script timings.json]  motion, cuts and pops, black and silence,
//                           loudness and true peak, brand palette and leak colour, text (size, clipped, overlap, safe
//                           box, reading time), speech (Whisper vs the script) -> out/review.json, review.jpg, cuts.jpg
//   still <slug> <scene> <t> [--preview] one frame -> out/still.jpg (approval frames for new characters)
//   approve-cue <id>        mark an assets/music cue approved after listening
//   sfx-scan [--source "..." --licence "..."]  add new files under assets/sfx/ to sfx.json (not approved, role
//                           guessed from the name) and measure every sound's loudness and peak
//   approve-sfx <id>        mark a sound approved after listening
//   studio <slug>           serves out/video.mp4 on 127.0.0.1 for pinning notes on frames (C) -> notes.json, out/notes/<n>.jpg
//   notes <slug> [all|done <n> "reply"]  lists the open notes; done closes one with a one-line reply
//   coldreview <slug> [--check]  builds out/cold-review/ for a fresh subagent (PROMPT.md); --check: out/cold-review.md is of
//                           this render and has no P0
//   still <slug> <t>        3D videos: one frame at t seconds (or a scene id) -> out/still.jpg
// <slug> is found in films/<channel>/<slug>/ or shorts/<channel>/<slug>/ (fixtures: engine/fixtures/_<name>/).
// A folder with scene3d.js is a 3D Short (engine/kit3d): render and still run engine/kit3d/render.mjs (theme from
// scenes.json), mix takes one scene per shot (engine/src/kit3d.mjs), validate adds the 3D checks.
import { readFileSync, writeFileSync, existsSync, statSync, copyFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, relative, basename, dirname } from 'node:path';
import { ROOT, GLOBAL_ASSETS, videoDir, allVideos } from './paths.mjs';
import { parseScript, scriptGate } from './script.js';
import { validateVideo } from './validate.js';
import { sceneSpans, gridAt } from './timeline.js';
import { captionGroups } from './captions.js';
import { shortCaptionGroups, placeholderTimings } from './short/frame.js';
import { captureFrames, encodeVideo, requireFfmpeg, auditText, auditLeak } from './render/capture.mjs';
import { pickCues, arrangeCue, moodOf, runMix, measureLoudness } from './audio.mjs';
import { placeSfx, checkSfx, sfxGain, measureSfx, guessRole, ROLES } from './sfx.mjs';
import { at as beatAt } from './short/beats.js';
import { makeCue } from '../kit3d/src/cue.js';
import { toSrt, buildDescription, buildShortDescription, writeCredits, contactSheet } from './package.mjs';
import { LIMITS, motionReport, measureDiffs, videoInfo, reviewSheet, pops, cutsOnBeat, cutSheet, measureBasics, basicsFindings, measurePalette, paletteFindings, leakFindings } from './review.mjs';
import { textFindings, ROLE_SELECTOR, roleOf } from './textcheck.js';
import { transcribe, missedWords, whisperAvailable } from './speech.mjs';
import { is3d, loadScene3d, spans3d, validate3d } from './kit3d.mjs';
import { BRAND } from './brand.js';
import { buildPacket, checkReview } from './coldreview.mjs';
import { startStudio, loadNotes, openNotes, closeNote, formatNote } from './studio.mjs';
import { loudSeries, loudnessJumps, decode, bedUnderVoice, voiced, soundFindings, soundSheet } from './sound.mjs';

// Chrome instances for 2D rendering (measured 2026-12-06: 2 workers render 1.57x faster, identical frames); KAGE_WORKERS=1 turns it off
const WORKERS = Math.max(1, Number(process.env.KAGE_WORKERS ?? 2));
const readJ = p => JSON.parse(readFileSync(p, 'utf8'));
const die = msg => { console.error(msg); process.exit(1); };
const vdir = slug => { let d; try { d = videoDir(slug); } catch (e) { die(e.message); } if (!d || !existsSync(d)) die(`no video '${slug}' in films/*/ or shorts/*/`); return d; };
const rel = (slug, file) => relative(ROOT, join(vdir(slug), file));
// out/<file> in the video folder (created on first use): every generated media file goes here
const out = (slug, file = '') => { const d = join(vdir(slug), 'out'); mkdirSync(d, { recursive: true }); return join(d, file); };
const MUSIC = join(GLOBAL_ASSETS, 'music', 'cues.json'), VOICES = join(GLOBAL_ASSETS, 'voices', 'voices.json'), SFX = join(GLOBAL_ASSETS, 'sfx', 'sfx.json');
// true when f is missing or any of the inputs is newer than it
const olderThan = (f, inputs) => !existsSync(f) || inputs.some(i => existsSync(i) && statSync(i).mtimeMs > statSync(f).mtimeMs);
function need(slug, file) { const p = join(vdir(slug), file); if (!existsSync(p)) die(`missing ${rel(slug, file)}`); return p; }
// withTimings: true for timings.json, or a file name (the preview's placeholder timings)
function load(slug, withTimings) {
  const data = readJ(need(slug, 'scenes.json'));
  data.lines = readJ(need(slug, 'lines.json'));
  if (withTimings) data.timings = readJ(need(slug, withTimings === true ? 'timings.json' : withTimings));
  const mj = join(vdir(slug), 'out', 'music.json');   // the beat grid: snaps, bar:N anchors, "cuts": "beat"
  if (withTimings === true && existsSync(mj)) data.music = readJ(mj);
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
// Scene spans: the 2D timeline, or for a 3D video one per shot (kit3d.mjs spans3d). Also returns the mix scenes.
async function spansOf(slug, data) {
  if (!is3d(vdir(slug))) return { scenes: data.scenes, spans: sceneSpans(data, data.timings) };
  const { meta } = await loadScene3d(vdir(slug));
  try { return spans3d(meta, data?.scenes ?? []); } catch (e) { die(e.message); }
}
// engine/kit3d/render.mjs on this video; the theme comes from scenes.json there
function render3d(slug, ...args) {
  const r = spawnSync('node', [join(ROOT, 'engine', 'kit3d', 'render.mjs'), vdir(slug), ...args], { stdio: 'inherit', cwd: ROOT });
  if (r.status !== 0) die(`engine/kit3d/render.mjs ${args.join(' ')} failed`);
}
// The folder of the newest other video (films and shorts), for opening and music variety.
function previousVideo(slug) {
  const dirs = allVideos().filter(v => v.slug !== slug && existsSync(join(v.dir, 'scenes.json'))).map(v => v.dir);
  dirs.sort((a, b) => statSync(join(b, 'scenes.json')).mtimeMs - statSync(join(a, 'scenes.json')).mtimeMs);
  return dirs[0] ?? null;
}

// Film time of a music segment's first downbeat: the scene's music.hit word (a "word" or "word#n" at or after the
// segment start), else the first word spoken in the segment, else the segment start.
const normW = w => String(w).toLowerCase().replace(/[^\p{L}\p{N}']/gu, '');
function hitOf(scene, seg, timings = []) {
  const inSeg = timings.filter(w => w.start >= seg.start - 1e-3 && w.start < seg.end);
  const spec = typeof scene?.music === 'object' ? scene.music.hit : null;
  if (spec) {
    const [word, nth] = spec.split('#'), hits = inSeg.filter(w => normW(w.text) === normW(word)), h = hits[(nth ? +nth : 1) - 1];
    if (!h) die(`${scene.id}: music.hit '${spec}' is not a word in its music segment (${seg.start}–${seg.end} s)`);
    return h.start;
  }
  return inSeg[0]?.start ?? seg.start;
}

const cmds = {
  lines(slug) {
    const lines = parseScript(readFileSync(need(slug, 'script.md'), 'utf8'));
    if (!lines.length) die(`${rel(slug, 'script.md')} has no narration lines ("> ...")`);
    writeFileSync(join(vdir(slug), 'lines.json'), JSON.stringify(lines, null, 1));
    console.log(`lines.json: ${lines.length} lines`);
  },
  async validate(slug, flag) {
    const sp = join(vdir(slug), 'script.md');
    const open = existsSync(sp) ? scriptGate(readFileSync(sp, 'utf8')) : [];
    if (open.length) die(`${rel(slug, 'script.md')}: ${open.length} unticked in "## Gate":\n- ${open.join('\n- ')}`);
    if (is3d(vdir(slug))) {
      const out = await validate3d(vdir(slug), { stage: flag === '--post' ? 'post-voice' : 'pre-voice' });
      out.forEach(l => console.log(l));
      if (out.some(l => !l.startsWith('warn:'))) process.exit(1);
      return console.log(`validate ${flag === '--post' ? '--post ' : ''}${slug} (3D): ok`);
    }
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
    if (is3d(vdir(slug))) {
      // picture only; the sound comes from mix and package. --preview: one motion-blur sample, no voice needed
      render3d(slug, '--silent', ...(flag === '--preview' ? ['--mb', '1', '--out', 'video-preview.mp4'] : ['--out', 'video-silent.mp4']));
      return;
    }
    const preview = flag === '--preview', tf = preview ? previewTimings(slug) : true;
    const data = load(slug, tf), spans = sceneSpans(data, data.timings), to = spans[spans.length - 1].end;
    const t0 = Date.now(), frames = out(slug, preview ? 'frames-preview' : 'frames'), file = preview ? 'video-preview.mp4' : 'video-silent.mp4';
    const n = await captureFrames({ root: ROOT, slug, dir: relative(ROOT, vdir(slug)), ...size(data), timings: preview ? tf : undefined, fps: 24, from: 0, to, outDir: frames,
      workers: WORKERS, onProgress: (f, total) => console.log(`  frame ${f}/${total}`) });
    encodeVideo({ framesDir: frames, fps: 24, out: out(slug, file) });
    console.log(`render: ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s -> out/${file}`);
  },
  async music(slug) {
    const data = load(slug, true); delete data.music;   // the music is picked from the unsnapped spans
    const { scenes, spans } = await spansOf(slug, data);
    const cues = readJ(MUSIC), byId = Object.fromEntries(cues.map(c => [c.id, c]));
    const prev = previousVideo(slug), prevIds = prev && existsSync(join(prev, 'cues-used.json')) ? readJ(join(prev, 'cues-used.json')) : [];
    let picked; try { picked = pickCues(scenes, spans, cues, prevIds); } catch (e) { die(e.message); }
    const end = spans[spans.length - 1].end;
    const segments = picked.map((c, i) => {
      const scene = scenes.find(s => s.id === c.scene), hit = hitOf(scene, c, data.timings);
      const a = arrangeCue(byId[c.id], c.start, c.end, { hit, endsVideo: i === picked.length - 1 });
      return { id: c.id, file: c.file, mood: moodOf(scene?.music), start: c.start, end: c.end, hit, ...(c.duck === false && { duck: false }), ...a };
    });
    writeFileSync(out(slug, 'music.json'), JSON.stringify({ duration: end, segments }, null, 1));
    writeFileSync(join(vdir(slug), 'cues-used.json'), JSON.stringify(picked.map(c => c.id)));
    for (const g of segments) console.log(`  ${g.id} ${g.start}–${g.end} s: ${g.pieces ? `${g.pieces.length} piece(s) on bar lines, first downbeat ${g.hit} s, ${g.bpm} BPM` : `trimmed (${g.why})`}`);
    console.log(`out/music.json: ${segments.length} segment(s)`);
  },
  // Sound effects -> out/sfx.json (sfx.mjs). A 3D video's moments (cuts, titles, crash, sparks, kit.cue) come from
  // out/cues3d.json, which render.mjs --cues makes when it is missing or older than scene3d.js or timings.json.
  async sfx(slug, ...flags) {
    const audition = flags.includes('--audition'), d = vdir(slug);
    const data = load(slug, true), { scenes, spans } = await spansOf(slug, data), duration = spans.at(-1).end;
    let resolve, moments3d = [];
    if (is3d(d)) {
      const cue = makeCue(data.timings, data.lines);
      resolve = a => typeof a === 'number' ? a : typeof a === 'object' ? cue.at(a.at, a.offset ?? 0) : cue.at(a);
      const cf = join(out(slug), 'cues3d.json');
      if (data.sfxKit || readFileSync(join(d, 'scene3d.js'), 'utf8').includes('kit.cue(')) {
        if (olderThan(cf, [join(d, 'scene3d.js'), join(d, 'timings.json')])) render3d(slug, '--cues');
        moments3d = readJ(cf);
      }
    } else resolve = (a, sc) => beatAt(a, sc, { timings: data.timings, spans });
    let list; try { list = placeSfx({ scenes, spans, resolve, moments3d }); } catch (e) { die(e.message); }
    const { sounds, errors, notes } = checkSfx(list, { kit: data.sfxKit ?? {}, catalog: existsSync(SFX) ? readJ(SFX) : [], format: data.format, duration, audition });
    for (const n of notes) console.log(`  note: ${n}`);
    if (errors.length) die(`sfx:\n  ${errors.join('\n  ')}`);
    writeFileSync(out(slug, 'sfx.json'), JSON.stringify({ audition, sounds }, null, 1));
    for (const x of sounds) console.log(`  ${x.t.toFixed(2)} s  ${x.id}${x.kind ? ` (${x.kind})` : ''}${x.gain ? ` ${x.gain > 0 ? '+' : ''}${x.gain} dB` : ''}  ${x.scene}`);
    console.log(`out/sfx.json: ${sounds.length} sound(s)${audition ? ', AUDITION (unapproved sounds allowed; package refuses this mix)' : ''}`);
  },
  async mix(slug, ...flags) {
    const data = load(slug, true), d = vdir(slug), mj = join(out(slug), 'music.json'), sj = join(out(slug), 'sfx.json');
    const inputs = ['scenes.json', 'timings.json'].map(f => join(d, f));
    if (olderThan(mj, [...inputs, MUSIC])) await cmds.music(slug);
    const audition = flags.includes('--audition');
    if (olderThan(sj, [...inputs, SFX, join(d, 'scene3d.js'), join(out(slug), 'cues3d.json')]) || readJ(sj).audition !== audition) await cmds.sfx(slug, ...flags);
    const { duration, segments } = readJ(mj), { sounds } = readJ(sj), voice = need(slug, 'out/voice.wav');
    // the voice goes into the mix at volume 1.6 (+4.1 dB): effects sit GAP dB under that
    const voiceLufs = sounds.length ? measureLoudness(voice) + 20 * Math.log10(1.6) : 0;
    runMix({ voice, voiceOffset: data.intro ?? 2.6, cues: segments.map(g => ({ ...g, file: join(ROOT, g.file) })), duration, out: out(slug, 'mix.wav'),
      sfx: sounds.map(x => ({ file: join(ROOT, x.file), at: x.t, gain: sfxGain(x, voiceLufs) })) });
    console.log(`out/mix.wav: ${segments.map(c => c.id).join(', ')}${sounds.length ? `, ${sounds.length} sound(s)${audition ? ' (audition)' : ''}` : ''}`);
  },
  async package(slug) {
    requireFfmpeg();
    const data = load(slug, true), { spans } = await spansOf(slug, data), dur = spans[spans.length - 1].end, d = vdir(slug), o = out(slug);
    // the picture must have been reviewed since it was rendered, with no broken text and no missing words
    const rj = join(o, 'review.json'), silent = need(slug, 'out/video-silent.mp4');
    if (!existsSync(rj) || statSync(rj).mtimeMs < statSync(silent).mtimeMs) die(`out/video-silent.mp4 is newer than out/review.json; run review ${slug} first`);
    const broken = readJ(rj).findings.filter(f => f.severity === 'fail' && f.kind !== 'peak');
    if (broken.length) die(`out/review.json has ${broken.length} hard failure(s) (${[...new Set(broken.map(f => f.kind))].join(', ')}); fix them and re-run render and review`);
    const sfxUsed = existsSync(join(o, 'sfx.json')) ? readJ(join(o, 'sfx.json')) : { sounds: [] };
    if (sfxUsed.audition) die('out/mix.wav was mixed with --audition (unapproved sounds); approve them, then run mix again');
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
    const catalog = existsSync(SFX) ? readJ(SFX) : [], sfxIds = [...new Set(sfxUsed.sounds.map(x => x.id))];
    writeCredits(join(o, 'CREDITS'), usedCues, { format: data.format, voiceName, sfx: sfxIds.map(id => catalog.find(c => c.id === id) ?? { id }) });
    contactSheet(join(o, 'video.mp4'), join(o, 'contact.jpg'), dur);
    console.log(`package: out/video.mp4 (${data.format === 'short' ? `${dur.toFixed(1)} s` : `${(dur / 60).toFixed(1)} min`}, ${lufs} LUFS), captions.srt, description.md, CREDITS, contact.jpg`);
  },
  async all(slug) {
    cmds.voice(slug); await cmds.validate(slug, '--post'); await cmds.music(slug); await cmds.sfx(slug); await cmds.render(slug); await cmds.review(slug, '--strict'); await cmds.mix(slug); await cmds.package(slug); await cmds.review(slug, '--strict');
  },
  // Measures, then says what to look at (out/review.json, hard failures first). The newest of video.mp4 /
  // video-silent.mp4 / video-preview.mp4, or any mp4 path (--short for the Shorts limits, --script timings.json to
  // check its speech). --strict: exit 1 when anything plainly broken was found (missing words, clipped or overlapping
  // text, true peak over -1 dBTP).
  async review(slug, ...flags) {
    requireFfmpeg();
    const opt = k => { const i = flags.indexOf(k); return i < 0 ? null : flags[i + 1]; };
    const strict = flags.includes('--strict'), F = [], d = slug.endsWith('.mp4') ? null : vdir(slug);
    let video, sheet, short, data = null, timingsFile = null;
    if (!d) {
      if (!existsSync(slug)) die(`no file ${slug}`);
      video = slug; sheet = slug.replace(/\.mp4$/, '-review.jpg'); short = flags.includes('--short');
    } else {
      const found = ['video.mp4', 'video-silent.mp4', 'video-preview.mp4'].map(f => join(d, 'out', f)).filter(existsSync);
      if (!found.length) die(`no rendered video in ${rel(slug, 'out')}; run render first`);
      video = found.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0]; sheet = out(slug, 'review.jpg');
      timingsFile = video.endsWith('video-preview.mp4') ? 'timings-preview.json' : 'timings.json';
      data = existsSync(join(d, timingsFile)) ? load(slug, timingsFile) : null;
      short = is3d(d) || readJ(need(slug, 'scenes.json')).format === 'short';
    }
    const { fps, duration } = videoInfo(video), diffs = measureDiffs(video), r = motionReport(diffs, fps, short ? LIMITS.short : LIMITS.film);
    reviewSheet(video, sheet, duration);
    console.log(`review: ${relative(ROOT, video)} (${short ? 'short' : 'film'}, ${duration.toFixed(1)} s): first move ${r.firstMove == null ? 'never' : `${r.firstMove.toFixed(2)} s`}, end hold ${r.endHold.toFixed(1)} s, ${r.deadAir.length} dead-air stretch(es)`);
    for (const p of r.problems) F.push({ kind: 'motion', severity: 'warn', t: null, text: '', fix: p });
    const three = !!d && is3d(d), spans = data ? (await spansOf(slug, data)).spans : [], cuts = spans.slice(1).map(s => s.start);
    const sceneAt = t => t == null ? null : spans.find(s => t >= s.start && t < s.end)?.id ?? null;
    F.push(...pops(diffs, fps, { cuts }));
    if (data?.music) { const b = cutsOnBeat(cuts, data.music, fps, gridAt); if (b.graded) console.log(`  cuts on the beat: ${b.on} of ${b.graded} within one frame of a beat${b.total > b.graded ? ` (${b.total - b.graded} outside a beat grid)` : ''}`); }
    const cs = d && cuts.length ? cutSheet(video, out(slug, 'cuts.jpg'), cuts, fps, duration) : null;
    // seeing the sound (sound.mjs): out/sound.jpg, ducking under speech, loudness jumps that are not a planned hit
    const mixWav = d && out(slug, 'mix.wav'), voiceWav = d && out(slug, 'voice.wav');
    if (mixWav && existsSync(mixWav) && existsSync(voiceWav) && data?.timings) {
      const series = loudSeries(mixWav), stretches = voiced(data.timings), sfxF = out(slug, 'sfx.json');
      const sfxAt = existsSync(sfxF) ? (readJ(sfxF).sounds ?? []).map(x => x.at).filter(x => x != null) : [];
      const segs = data.music?.segments ?? [], planned = [...cuts, ...sfxAt, ...segs.flatMap(g => [g.start, ...(g.pieces ?? []).map(p => p.at)])];
      const { corr, bed } = bedUnderVoice(decode(mixWav), decode(voiceWav), 8000, data.intro ?? 2.6, stretches);
      F.push(...soundFindings({ bed, corr, jumps: loudnessJumps(series, planned) }));
      const sheetOut = soundSheet({ wav: mixWav, out: out(slug, 'sound.jpg'), duration, series, stretches, marks: { cuts, sfx: sfxAt, bars: segs.flatMap(g => g.bars ?? []) } });
      console.log(`  sound sheet: ${sheetOut ? relative(ROOT, sheetOut) : 'not made'}; music under speech at most ${bed.length ? Math.max(...bed.map(b => b.db)) : 'n/a'} dB (voice match ${corr.toFixed(2)})`);
    }
    // picture and sound basics
    const basics = measureBasics(video, duration);
    F.push(...basicsFindings({ ...basics, duration, short }));
    // brand checks, when the channel has a brand.json: palette, leak colour, text floors and the safe box
    const channel = d ? basename(dirname(d)) : null, brandFile = channel && join(ROOT, 'channels', channel, 'brand.json');
    // a 3D video takes the brand the kit renders with (engine/src/brand.js) when its folder has no channel brand
    const brand = brandFile && existsSync(brandFile) ? readJ(brandFile) : three ? BRAND : null;
    if (brand) {
      const th = { ...brand.themes[data?.theme ?? brand.defaultTheme] };
      F.push(...paletteFindings(measurePalette(video, duration, th)));
      if (data && three) {
        // the HUD is DOM text over the canvas: render.mjs --audit measures it the same way as 2D (text drawn into the
        // 3D scene is pixels and is not measured). No leak check: the stage grade paints warm pixels by itself.
        render3d(slug, '--audit', '0.25');
        const samples = readJ(out(slug, 'text-audit.json')).map(s => ({ t: s.t, items: s.items.map(({ cls, tagged, ...i }) => ({ ...i, role: roleOf(cls, tagged) })) }));
        F.push(...textFindings(samples, { brand, frame: size(data) }));
      } else if (data) {
        const page = { root: ROOT, slug, dir: relative(ROOT, d), ...size(data), timings: timingsFile === 'timings.json' ? undefined : timingsFile };
        const times = Array.from({ length: Math.floor(duration / 0.25) }, (_, k) => k * 0.25);
        F.push(...textFindings(await auditText({ ...page, times, selector: ROLE_SELECTOR, roleOf }), { brand, frame: size(data) }));
        F.push(...leakFindings(await auditLeak({ ...page, times: times.filter((_, k) => k % 4 === 0), leak: th.leak }), th.leak));
      }
    }
    // speech: did the voice say the script?
    const words = data && timingsFile === 'timings.json' ? data.timings : opt('--script') ? readJ(opt('--script')) : null;
    const wav = d && existsSync(join(d, 'out', 'voice.wav')) ? join(d, 'out', 'voice.wav') : d ? null : video;
    let heardNote = 'skipped (no voice or timings)';
    if (words && wav && !whisperAvailable()) heardNote = 'skipped (whisper-cli or ~/models/whisper/ggml-small.bin missing)';
    else if (words && wav) {
      const lang = readJ(join(ROOT, 'channels', 'channels.json')).channels.find(c => c.id === channel)?.language ?? 'en';
      const prof = data?.voice ? readJ(VOICES)[data.voice] : null, lexF = prof?.lexicon && join(GLOBAL_ASSETS, 'voices', prof.lexicon);
      const lexicon = lexF && existsSync(lexF) ? readJ(lexF) : {};
      const heard = transcribe(wav, lang, { offset: wav === video ? 0 : (data?.intro ?? 0) });
      const s = missedWords(words, heard, { lexicon });
      for (const l of s.lines.filter(l => l.fail)) {
        const lw = s.missed.filter(m => m.line === l.line);
        F.push({ kind: 'speech', severity: 'fail', t: lw[0]?.t ?? null, text: lw.map(m => m.text).join(' '), fix: `line ${l.line}: ${l.missed} of ${l.words} words not heard; re-voice the line` });
      }
      const failed = new Set(s.lines.filter(l => l.fail).map(l => l.line));
      for (const m of s.missed.filter(m => !failed.has(m.line))) F.push({ kind: 'speech', severity: 'warn', t: m.t, text: m.text, fix: `not heard (nearest: ${m.nearest ?? 'nothing'}); listen at ${m.t.toFixed(1)} s` });
      if (s.close.length) F.push({ kind: 'speech', severity: 'warn', t: s.close[0].t, text: s.close.slice(0, 5).map(c => `${c.text}→${c.heard}`).join(', ') + (s.close.length > 5 ? ` (+${s.close.length - 5})` : ''), fix: `${s.close.length} word(s) heard close but not exact; listen if a name or number` });
      heardNote = `${words.length} words, ${s.missed.length} not heard, ${s.close.length} close`;
    }
    for (const f of F) f.scene = sceneAt(f.t);
    F.sort((a, b) => (a.severity === b.severity ? (a.t ?? -1) - (b.t ?? -1) : a.severity === 'fail' ? -1 : 1));
    const jsonOut = d ? out(slug, 'review.json') : slug.replace(/\.mp4$/, '-review.json');
    writeFileSync(jsonOut, JSON.stringify({ video: relative(ROOT, video), at: new Date().toISOString(), duration, loudness: basics.loud, findings: F }, null, 1));
    const fails = F.filter(f => f.severity === 'fail');
    if (basics.loud) console.log(`  sound: ${basics.loud.lufs} LUFS, LRA ${basics.loud.lra} LU, true peak ${basics.loud.truePeak} dBTP`);
    console.log(`  speech: ${heardNote}`);
    for (const f of F) console.log(`  ${f.severity}: ${f.kind}${f.t != null ? ` @${f.t.toFixed(2)}s` : ''}${f.scene ? ` [${f.scene}]` : ''}${f.text ? ` "${f.text}"` : ''}: ${f.fix}`);
    console.log(`  ${fails.length} fail(s), ${F.length - fails.length} warning(s) -> ${relative(ROOT, jsonOut)}`);
    console.log(`  look at ${relative(ROOT, sheet)}${cs ? ` and ${relative(ROOT, cs.out)} (${cs.rows} cuts)` : ''} before showing anyone`);
    if (strict && fails.length) die(`review --strict: ${fails.length} hard failure(s)`);
    return { ...r, findings: F };
  },
  async still(slug, sceneId, t, flag) {
    if (is3d(vdir(slug))) {
      // still <slug> <t> or <scene id> [t]: t in video seconds (a scene id: its cut-in + 1 s, or + t)
      let at = Number(sceneId);
      if (Number.isNaN(at)) {
        const data = existsSync(join(vdir(slug), 'scenes.json')) ? readJ(join(vdir(slug), 'scenes.json')) : {};
        const sp = (await spansOf(slug, data)).spans.find(s => s.id === sceneId);
        if (!sp) die(`unknown scene '${sceneId}' (give a time in seconds or a scenes.json scene id)`);
        at = sp.start + (t != null && t !== '--preview' ? Number(t) : 1);
      }
      render3d(slug, '--still', String(at));
      copyFileSync(out(slug, `stills/${at.toFixed(2)}.jpg`), out(slug, 'still.jpg'));
      return console.log(`out/still.jpg at ${at.toFixed(2)} s`);
    }
    if (t === '--preview') [t, flag] = [undefined, t];
    const tf = flag === '--preview' ? previewTimings(slug) : true;
    const data = load(slug, tf), k = data.scenes.findIndex(s => s.id === sceneId);
    if (k < 0) die(`unknown scene '${sceneId}' in ${rel(slug, 'scenes.json')}`);
    const at = t != null ? Number(t) : sceneSpans(data, data.timings)[k].start + 2;
    await captureFrames({ root: ROOT, slug, dir: relative(ROOT, vdir(slug)), ...size(data), timings: tf === true ? undefined : tf, fps: 24, from: at, to: at + 1 / 24, outDir: out(slug, 'still') });
    copyFileSync(out(slug, 'still/0000.jpg'), out(slug, 'still.jpg'));
    console.log(`out/still.jpg at ${at.toFixed(2)} s`);
  },
  'sfx-scan'(...flags) {
    const opt = k => { const i = flags.indexOf(k); return i < 0 ? null : flags[i + 1]; };
    const base = dirname(SFX), files = [];
    const walk = dir => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) walk(p); else if (/\.(wav|mp3|ogg|flac)$/i.test(e.name)) files.push(p); } };
    if (existsSync(base)) walk(base);
    const cat = existsSync(SFX) ? readJ(SFX) : [], known = new Set(cat.map(c => c.file)), added = [];
    for (const f of files) {
      const file = relative(ROOT, f);
      if (known.has(file)) continue;
      if (!opt('--source') || !opt('--licence')) die(`new sound ${file}: give --source "..." and --licence "..." (written on each new sound, for CREDITS)`);
      const set = relative(base, dirname(f)).replace(/[\\/]/g, '-'), name = basename(f).replace(/\.\w+$/, '');
      const id = [set, name].filter(Boolean).join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (cat.some(c => c.id === id)) die(`sound id '${id}' is taken (${file})`);
      cat.push({ id, file, role: guessRole(name), approved: false, source: opt('--source'), licence: opt('--licence') }); added.push(id);
    }
    for (const c of cat) {
      if (!existsSync(join(ROOT, c.file))) { console.log(`  missing: ${c.file}`); continue; }
      const m = measureSfx(join(ROOT, c.file)); c.lufs = +m.lufs.toFixed(1); c.peak = +m.peak.toFixed(1);
    }
    mkdirSync(base, { recursive: true }); writeFileSync(SFX, JSON.stringify(cat, null, 1));
    for (const c of cat) console.log(`  ${c.approved ? 'approved' : 'new     '} ${c.id.padEnd(28)} ${String(c.role ?? 'ROLE?').padEnd(7)} ${c.lufs} LUFS max, peak ${c.peak} dBFS`);
    const noRole = cat.filter(c => !ROLES.includes(c.role));
    console.log(`assets/sfx/sfx.json: ${cat.length} sound(s), ${added.length} new${noRole.length ? `; set a role (${ROLES.join(', ')}) on: ${noRole.map(c => c.id).join(', ')}` : ''}`);
  },
  // notes on frames (studio.mjs): the owner pins notes on the video; Claude lists the open ones and closes each with a reply
  async studio(slug) {
    const o = out(slug), data = load(slug, true), { spans } = await spansOf(slug, data);
    if (!existsSync(join(o, 'video.mp4'))) die(`no out/video.mp4 for ${slug}; render and package first`);
    const server = await startStudio({ slug, videoFile: join(o, 'video.mp4'), notesFile: join(vdir(slug), 'notes.json'), framesDir: join(o, 'notes'), scenes: spans, duration: spans.at(-1).end, port: Number(process.env.PORT ?? 0) });
    console.log(`studio: http://127.0.0.1:${server.address().port}/  (press C on a frame to pin a note; Ctrl-C to stop; notes -> ${relative(ROOT, join(vdir(slug), 'notes.json'))})`);
    await new Promise(() => {});
  },
  notes(slug, sub, n, ...reply) {
    const f = join(vdir(slug), 'notes.json');
    if (sub === 'done') { try { closeNote(f, n, reply.join(' ')); console.log(`note ${n} done`); } catch (e) { die(e.message); } return; }
    const list = sub === 'all' ? loadNotes(f) : openNotes(f);
    if (!list.length) return console.log(sub === 'all' ? 'no notes' : 'no open notes');
    for (const x of list) console.log(`${x.done ? '[done] ' : ''}${formatNote(x, relative(ROOT, join(out(slug), 'notes')))}${x.reply ? `  -> ${x.reply}` : ''}`);
  },
  // the cold review (coldreview.mjs): a packet for a fresh subagent, then a check that its report is of this render
  coldreview(slug, flag) {
    const o = out(slug);
    if (flag === '--check') { const r = checkReview(join(o, 'cold-review.md'), join(o, 'video.mp4')); console.log(`cold review: ${r.ok ? 'ok' : 'NOT ok'}: ${r.why}`); if (!r.ok) process.exit(1); return; }
    if (!existsSync(join(o, 'video.mp4'))) die(`no out/video.mp4 for ${slug}; render and package first`);
    const p = buildPacket(vdir(slug), o, slug);
    console.log(`cold review packet: ${relative(ROOT, p.dir)} (video sha ${p.sha.slice(0, 12)})${p.missing.length ? `; missing: ${p.missing.join(', ')}` : ''}`);
    console.log(`  next: start a fresh subagent with ${relative(ROOT, join(p.dir, 'PROMPT.md'))} as its task, working in that folder; it writes out/cold-review.md. Then: coldreview ${slug} --check`);
  },
  'approve-sfx'(id) {
    const cat = existsSync(SFX) ? readJ(SFX) : [], c = cat.find(x => x.id === id);
    if (!c) die(`unknown sound '${id}' (known: ${cat.map(x => x.id).join(', ') || 'none; run sfx-scan'})`);
    if (!ROLES.includes(c.role)) die(`${id} has no role; set one of ${ROLES.join(', ')} in assets/sfx/sfx.json first`);
    c.approved = true; writeFileSync(SFX, JSON.stringify(cat, null, 1)); console.log(`approved ${id}`);
  },
  'approve-cue'(id) {
    const f = MUSIC, cues = readJ(f), c = cues.find(x => x.id === id);
    if (!c) die(`unknown cue '${id}' (known: ${cues.map(x => x.id).join(', ')})`);
    c.approved = true; writeFileSync(f, JSON.stringify(cues, null, 1)); console.log(`approved ${id}`);
  },
};

const [cmd, ...args] = process.argv.slice(2);
if (!cmds[cmd]) die(`usage: node engine/src/cli.mjs <${Object.keys(cmds).join('|')}> <slug> ...`);
if (!args[0] && cmd !== 'sfx-scan') die(`usage: node engine/src/cli.mjs ${cmd} <${cmd.startsWith('approve-') ? 'id' : 'slug'}>`);
await cmds[cmd](...args);
