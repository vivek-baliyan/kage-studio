// Sound effects (master plan Phase 5, engine-upgrade 2). The engine plays committed, approved files from
// assets/sfx/sfx.json; it never makes sounds at render time.
//
// assets/sfx/sfx.json, shaped like cues.json: [{ id, file, role, approved, source, licence, lufs, peak }]
//   role   hit, pop, tick, whoosh, rise, land or ui
//   lufs   the loudest 400 ms (EBU momentary max), so a 0.2 s tick and a 2 s riser are set by how loud they sound
//   peak   sample peak, dBFS
// scenes.json:
//   "sfxKit": { "hit": "<id>", "cut": "<id>", "title": "<id>" }   which sound plays for each kind of moment; a kind
//            left out gets no default sound. Kinds the engine finds by itself:
//              hit    every `big` hit and `comic.sfx` word (2D); every crash move and sparks burst (3D)
//              cut    every hard cut between shots (3D only: in 2D the music carries the cuts)
//              title  each title line as it starts to light up (3D)
//            A 3D scene adds its own with kit.cue(t, kind) (or kit.cue(t, { id, gain })).
//   scene "sfx": [{ "at": "<anchor>", "id": "<id>" | "kind": "<kind>", "gain": -3 }]   sounds placed by hand
//   scene "sfx": false                                                             no default sounds in this scene
// The mix sets each sound GAP dB under the voice (by loudness), plus its gain; effects are not ducked.
import { spawnSync } from 'node:child_process';

export const ROLES = ['hit', 'pop', 'tick', 'whoosh', 'rise', 'land', 'ui'];
export const GAP = 8;            // dB under the voice
export const MIN_APART = 0.12;   // seconds between two sounds
export const SHORT_EVERY = 2.5;  // a Short averages at most one sound per this many seconds
export const FILM_PER_MIN = 5;   // a film has at most this many sounds a minute
const r3 = x => Math.round(x * 1000) / 1000;

/** A role from a file name (earshot names its film and ui sets by what they are), or null. */
export function guessRole(name) {
  const n = name.toLowerCase();
  const map = [[/whoosh|swish|swoosh/, 'whoosh'], [/rise|riser|swell/, 'rise'], [/land|settle/, 'land'], [/tick|click|clack/, 'tick'],
    [/pop|blip/, 'pop'], [/key|toggle|success|error|ui|notif/, 'ui'], [/hit|thump|impact|boom|slap|punch|shine/, 'hit']];
  return map.find(([re]) => re.test(n))?.[1] ?? null;
}

/**
 * Every sound in a video, in film seconds, before checks: [{ t, id?, kind?, gain, scene, how }].
 * scenes: the mix scenes; spans: their [start, end]; resolve(at, scene) -> seconds (throws on a bad anchor);
 * moments3d: [{ t, kind | id, gain? }] from the 3D page (out/cues3d.json), already in film seconds.
 */
export function placeSfx({ scenes, spans, resolve, moments3d = [] }) {
  const out = [], spanOf = id => spans.find(s => s.id === id);
  const sceneAt = t => scenes.find(s => { const p = spanOf(s.id); return p && t >= p.start - 1e-6 && t < p.end; }) ?? scenes.at(-1);
  for (const sc of scenes) {
    if (Array.isArray(sc.sfx)) for (const s of sc.sfx) out.push({ t: resolve(s.at, sc), ...(s.id ? { id: s.id } : { kind: s.kind ?? 'hit' }), gain: s.gain ?? 0, scene: sc.id, how: 'placed' });
    if (sc.sfx === false) continue;
    const big = Array.isArray(sc.big) ? sc.big : [];
    for (const b of [...big, ...(sc.comic?.sfx ?? [])]) if (b?.at != null) out.push({ t: resolve(b.at, sc), kind: 'hit', gain: 0, scene: sc.id, how: 'default' });
  }
  for (const m of moments3d) {
    const sc = sceneAt(m.t);
    if (sc?.sfx === false && !m.id) continue;
    out.push({ t: m.t, ...(m.id ? { id: m.id } : { kind: m.kind }), gain: m.gain ?? 0, scene: sc?.id, how: m.id ? 'placed' : 'default' });
  }
  return out.map(s => ({ ...s, t: r3(s.t) })).sort((a, b) => a.t - b.t || (a.how === 'placed' ? -1 : 1));
}

/**
 * Picks the files and checks the list. Returns { sounds: [{ t, id, file, gain, ... }], errors, notes }.
 *   kit: scenes.json sfxKit; catalog: sfx.json; audition: let unapproved sounds play (a listening mix, not for package)
 * A default without a kit entry is left out. A default within MIN_APART of another sound is left out (a note);
 * two placed sounds that close are an error. Over the density limit is an error.
 */
export function checkSfx(list, { kit = {}, catalog = [], format = 'short', duration, audition = false } = {}) {
  const byId = Object.fromEntries(catalog.map(c => [c.id, c])), errors = [], notes = [], sounds = [];
  for (const s of list) {
    const id = s.id ?? kit[s.kind];
    if (!id) { if (s.how === 'placed') errors.push(`${s.scene}: sound at ${s.t} s has kind '${s.kind}' but sfxKit has no '${s.kind}'`); continue; }
    const c = byId[id];
    if (!c) { errors.push(`${s.scene}: sound '${id}' at ${s.t} s is not in assets/sfx/sfx.json`); continue; }
    if (!c.approved && !audition) { errors.push(`${s.scene}: sound '${id}' is not approved (listen, then: node engine/src/cli.mjs approve-sfx ${id}; or mix --audition to hear it in the video)`); continue; }
    const near = sounds.find(o => Math.abs(o.t - s.t) < MIN_APART);
    if (near) {
      if (s.how === 'placed' && near.how === 'placed') errors.push(`${s.scene}: '${id}' at ${s.t} s is ${r3(Math.abs(near.t - s.t))} s from '${near.id}' (at least ${MIN_APART} s apart)`);
      else if (s.how !== 'placed') notes.push(`${s.scene}: default '${id}' at ${s.t} s left out, ${r3(Math.abs(near.t - s.t))} s from '${near.id}'`);
      else notes.push(`${near.scene}: default '${near.id}' at ${near.t} s left out for the placed '${id}' at ${s.t} s`);
      if (s.how !== 'placed' || near.how === 'placed') continue;
      sounds.splice(sounds.indexOf(near), 1);   // a placed sound wins over a default
    }
    sounds.push({ t: s.t, id, file: c.file, gain: s.gain ?? 0, lufs: c.lufs, scene: s.scene, how: s.how, ...(s.kind ? { kind: s.kind } : {}) });
  }
  sounds.sort((a, b) => a.t - b.t);
  if (duration > 0 && sounds.length) {
    const max = format === 'short' ? Math.floor(duration / SHORT_EVERY) : Math.floor(duration / 60 * FILM_PER_MIN);
    if (sounds.length > Math.max(1, max)) errors.push(`${sounds.length} sounds in ${r3(duration)} s; at most ${Math.max(1, max)} (${format === 'short' ? `one per ${SHORT_EVERY} s` : `${FILM_PER_MIN} a minute`})`);
  }
  return { sounds, errors: [...new Set(errors)], notes };
}

/** dB to apply to a sound so its loudness sits GAP dB under the voice's, then its own gain. voiceLufs: as mixed. */
export const sfxGain = (s, voiceLufs) => r3(voiceLufs - GAP - (s.lufs ?? voiceLufs) + (s.gain ?? 0));

/** { lufs: momentary max, peak: sample peak dBFS } from ffmpeg ebur128 output. */
export function parseSfxLevels(text) {
  const m = [...String(text).matchAll(/\bM:\s*(-?[\d.]+|-inf)/g)].map(x => Number(x[1])).filter(Number.isFinite);
  const p = String(text).match(/Peak:\s+(-?[\d.]+|-inf) dBFS/);
  if (!m.length || !p) throw new Error('could not read loudness from ffmpeg output');
  return { lufs: Math.max(...m), peak: Number(p[1]) };
}
export function measureSfx(file) {
  const r = spawnSync('ffmpeg', ['-nostats', '-i', file, '-af', 'apad=pad_dur=0.4,ebur128=framelog=info:peak=sample', '-f', 'null', '-'], { encoding: 'utf8' });
  if (r.error) throw new Error('ffmpeg not found — brew install ffmpeg');
  return parseSfxLevels(r.stderr);
}
