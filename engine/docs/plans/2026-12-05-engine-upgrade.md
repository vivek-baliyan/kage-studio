# Engine Upgrade Plan: checks, sound, music fit, rhythm

> **Superseded 2026-12-05 by [`2026-12-05-master-plan.md`](2026-12-05-master-plan.md).** Work from the master plan. This file keeps the detailed task lists it links to.

**Goal:** Every render is checked before the owner sees it: what the voice says, what the eye can read, what the ear hears. Every video gets sound effects on its motion and music that changes on its bar lines. A brief states the rhythm before anything is built.

**Source:** five open-source tools studied on 2026-12-05 (all MIT, clones were read in full where it mattered):

| Tool | Repo | What we take |
|---|---|---|
| Explainroo | [vincentsch/explainroo](https://github.com/vincentsch/explainroo) | the speech check (script words the voice got wrong), the readable-text rule, black frames, silence and true peak |
| Video Director | [SallyRS/video-director](https://github.com/SallyRS/video-director) | reading time per line, text size by role, frames around every cut, music cut on bar lines (`fit_music.py`) |
| Earshot | [Leonxlnx/earshot](https://github.com/Leonxlnx/earshot) | sound effects rendered on the CPU from public-domain recordings; an audio timeline the agent can read |
| Huashu Motion | [alchaincyf/huashu-motion](https://github.com/alchaincyf/huashu-motion) | the rhythm sheet (energy curve, burst, silence before the biggest hit), a cold reviewer, click-the-frame notes, parallel Chrome render |
| Argo | [shreyaskarnik/argo](https://github.com/shreyaskarnik/argo) | nothing for now (see Parked) |

We take ideas and rewrite them in our engine. We don't switch to any of these tools: our engine has the channel looks, the Hindi voices, the evidence rules and the approval gates, and they don't.

## Where the engine is today (2026-12-05)

- `review.mjs` checks motion only: the opening, dead air, the end hold. It writes 8 frames to `out/review.jpg`. It never fails.
- `audio.mjs` mixes voice and music cues: each cue is looped, trimmed at any point, given 0.6 s fades and a 0.4 s overlap, ducked under the voice, normalised to -14 LUFS. Joins can land mid-bar, and the video ends on a fade rather than the cue's own ending.
- There are no sound effects. `comic.sfx` and `big` hits are drawn on screen in silence.
- `validate --post` checks caption hold times. Nothing checks card and label text for size, overlap, clipping or reading time.
- Nobody checks that the voice said the script. ElevenLabs Hindi mispronunciations are found only when the owner listens.
- `capture.mjs` drives one headless Chrome.
- Music: ACE-Step at a fixed 112 BPM (`music.py`), 30 s takes, looped by the mix.
- **The 3D kit (`engine/kit3d/`) is a second, separate pipeline** for CodeShinobi 3D Shorts. It has its own `render.mjs` (GPU Chrome, 30 fps, 5 motion-blur samples, about 45 s per 12 s of video), its own HUD (`#l1`/`#l2` titles, `#cap` captions, `#bar`) and its own `scene3d.js` per video. Nothing in `engine/src` knows about it:
  - `cli.mjs` can't run it, so `validate`, `mix`, `package` and `review --strict` never see a 3D Short
  - word times are pasted by hand into `meta.words` instead of read from `timings.json`
  - the sound is one file muxed straight in: no music, no ducking, no -14 LUFS, no sound effects
  - claims on a `paper()` prop need a dated source, but nothing checks it

## Global constraints

- **No new npm dependencies.** Python extras run through `uv run --with ...` one-offs, as `voice` does today.
- **Machine:** M1 with 8 GB RAM and about 31 GB free disk. Anything that loads a model runs alone. No step may need more than 2 GB of model files without the owner's OK.
- **Rendering stays deterministic:** a frame at time `t` is the same whether it is rendered in order, out of order or alone. This is what makes Phase 6 possible.
- **A video with none of the new fields renders and mixes exactly as before.** Every phase adds fields, never changes old meanings.
- **Every sound file the owner hears in a published video has been approved** by the owner, as cues are now (`approved: true`), and is listed in `CREDITS` with its source and licence.
- **Checks measure, then say what to look at.** Hard failures are only things that are plainly broken: a missing word, clipped text, clipping audio. Taste stays with the owner.
- `npm test` stays green after every task. Each phase lands as its own commit.

## Order

| Phase | What | Size | Needs |
|---|---|---|---|
| 0 | Baseline: what our current renders fail | small | owner OK to run `npx explainroo` once |
| 1 | `review` v2: speech, text, cuts, audio | large | nothing new (whisper-cli is installed) |
| 1K | The 3D kit joins the pipeline | medium | Phase 1 |
| 2 | Sound effects | medium | Earshot base install (~350 MB), owner listens to a kit |
| 3 | Music fitted to the cut | medium | librosa through `uv --with`, once per cue |
| 4 | Rhythm in the brief, cold reviewer | small | docs and skills only |
| 5 | Seeing the sound | small | ffmpeg only; Earshot listening is optional |
| 6 | Parallel render | small | measure first |
| 7 | Notes on frames (studio) | medium | after 1 to 6 |

Phase 1 comes first because it makes every later phase checkable. Phase 1K comes next so that 3D Shorts get everything after it (sound effects, music, cold review, notes) through the same commands as every other video, instead of a second copy of each. Phases 2 and 3 both change `audio.mjs`, so they run one after the other, not side by side.

---

## Phase 0: Baseline

Run Explainroo's checker on two finished renders, to see which problems we really have before building anything.

- [ ] Ask the owner before running: `npx --yes explainroo` downloads about 100 MB, plus its speech model on first use.
- [ ] Run `npx --yes explainroo check <video.mp4> --script <script.txt> --view-width 360 --json` on the newest Kathputli film and the newest CodeShinobi Short. Make the script text from `lines.json`.
- [ ] Write the findings to `engine/docs/reference/review-baseline-2026-12-05.md`: each finding, whether it is real, and which Phase 1 check would catch it.
- [ ] Remove the npx cache if the owner wants the disk space back.

**Done when:** the reference file lists the real problems in two current videos. Phase 1's tests use those as their cases.

---

## Phase 1: `review` v2

`review` grows from a motion check into a check of everything a viewer meets. It writes a report to `out/review.json` and keeps its one-line-per-problem output. A new `--strict` flag (used by `all` and `package`) exits non-zero on hard failures.

### 1a. Speech check: did the voice say the script?

From Explainroo (`src/qa.js`: `missedWords`, `soundsClose`).

- [ ] New `engine/src/speech.mjs`:
  - `transcribe(wav, lang)`: converts to 16 kHz mono with ffmpeg, runs `whisper-cli -m ~/models/whisper/ggml-small.bin -l <hi|en> -ojf`, returns words with times.
  - `missedWords(scriptWords, heard)`: aligns the script words (from `timings.json`, so each has a time) against the heard words in a sliding window of ±1.5 s. Returns words not heard, each with its time, its line and the nearest heard word.
  - Normalise both sides before comparing: lower case, strip punctuation, numbers to words, the voice lexicon applied (`assets/voices/` lexicons), Devanagari and romanised forms folded through one transliteration table, so `कृष्ण` and `krishna` match.
  - `soundsClose(a, b)`: edit distance at most 1 for short words, at most 25% for long ones. A close word is a "check this" warning, not a miss.
- [ ] Whisper `small` on Hindi is imperfect. To keep false alarms low, a word counts as missed only when no close word is heard within the window, and the report gives a per-line miss rate. A line with 40% or more missed is a hard failure (the take is wrong); single misses are warnings with timestamps to listen to.
- [ ] `review` runs it on `out/voice.wav` when the video has one. `review file.mp4 --script lines.json` runs it on any file.
- [ ] Tests in `engine/tests/speech.test.js`: alignment on a fixed heard list, the lexicon and Devanagari folding, a swapped word, a dropped line. No Whisper in the tests; the transcript is a fixture.

### 1b. Text audit: can every line be read?

From Video Director (`check_render.py`) and Explainroo (`readability.js`).

- [ ] `capture.mjs` gets `auditText({ ..., times })`: for each time, call `window.render(t)` and read every visible text element (DOM text and SVG `<text>`): its words, font size in frame pixels after transforms, bounding box, opacity, whether it is clipped (`scrollWidth > clientWidth` or box outside the frame), and its `data-text-role` if set.
- [ ] Sample every 0.25 s. A 60 s Short is 240 samples, a 10 min film 2,400. Both finish in under a minute because nothing is encoded.
- [ ] Roles. The Shorts renderers (`v3.js`, `hud.js`, `comic.js`, `console.js`) and the film scenes tag their text with `data-text-role`: `caption`, `card`, `label`, `source`, `ui`. Untagged text counts as `label`. In the 3D kit (`engine/kit3d/src/hud.js`): `#l1`/`#l2` are `card`, `#cap` is `caption`, `#bar` is `ui`. Text drawn into a 3D texture (`canvasTex`, `paper()`) isn't in the DOM; those props report their words and screen box through a `kit.texts(t)` hook so the audit can see them.
- [ ] The audit runs the page through `window.render(t)` only, so it works on both pages: `capture.mjs` for the 2D engine, and a `--audit` flag on `kit3d/render.mjs` (motion blur off, nothing written but the JSON).
- [ ] Rules (pure functions in `engine/src/textcheck.js`, tested on recorded samples):
  - **small:** font size below the floor for its role, measured as a share of frame height. The starting floors are VD's measured ones, then tuned against Phase 0: caption 3.4%, card 4.5%, label 2.4%, source 1.6% for Shorts. For films, as seen on a phone in landscape, scale by Explainroo's rule: at least 16 px at a 360 px wide player.
  - **short:** a line is readable for less than 1.0 s + 0.045 s per character (0.6 s for one to three words). Readable means at least 95% opacity, unclipped and on screen.
  - **clipped:** text cut by its box or by the frame edge.
  - **overlap:** two text boxes cross while both are readable.
  - **unsafe (Shorts only):** text inside the YouTube Shorts overlay zones (the right action rail and the bottom title band). The zones go in `engine/src/short/safe.js` as fractions of the frame, so one place changes if YouTube moves them.
  - **mixed sizes:** one role uses more than two sizes across the video (warning).
- [ ] Hard failures: clipped and overlap. Everything else is a warning with a time and the text.
- [ ] `validate --post` already knows card and caption times from `timings.json`. Add the reading-time rule there too, so it fails before a render is spent.

### 1c. Frames around every cut

From Video Director (`cut_frames.py`).

- [ ] For a 3D Short, the cuts are the first key of each shot in `meta.shots` (hard cuts).
- [ ] For each scene boundary from `sceneSpans`, take the frames 2 before and 2 after the cut and tile them as one row per cut into `out/cuts.jpg`, with the time and the two scene ids written on each row.
- [ ] Single-frame pops (from Huashu `om qa`): one frame whose change from both neighbours is more than 4x the local median. These come from `measureDiffs`, which `review` already runs. Warning with the time.

### 1d. Picture and sound basics

From Explainroo `check`.

- [ ] Black or blank frames: `blackdetect=d=0.1:pix_th=0.05`, ignoring the first and last 0.2 s.
- [ ] Silence: `silencedetect=n=-50dB:d=0.8` on the mix. Shorts warn at 0.8 s, films at 2 s.
- [ ] True peak above -1 dBTP: hard failure. Use `ebur128=peak=true`; the existing `measureLoudness` reads LUFS from the same pass.
- [ ] Loudness range (LRA) is shown in the report for reference, with no rule yet.

### 1e. Wiring

- [ ] `review` writes `out/review.json` with every finding: `{ kind, severity, t, scene, text, fix }`.
- [ ] The printed summary leads with hard failures, then warnings grouped by kind, then the files to look at: `review.jpg`, `cuts.jpg`, and the sound sheet once Phase 5 exists.
- [ ] `all` runs `review --strict`. `package` refuses when `review.json` is older than `video.mp4` or holds hard failures.
- [ ] Update `CLAUDE.md` (Commands) and `engine/docs/reference/skill-test-2026-12-03.md` with the new checks.

**Done when:** each problem in the Phase 0 file is caught by a test, `review` on the two baseline videos reports them, and `npm test` passes.

---

## Phase 1K: The 3D kit joins the pipeline

A 3D Short is made with the same commands as any other video. `kit3d` stays a separate renderer (it is GPU, Three.js and 30 fps, and it should stay that way); what changes is that `cli.mjs` drives it and that it uses the shared voice, timing, mix and check steps.

- [ ] **One entry point.** A video folder with a `scene3d.js` is a 3D video. `cli.mjs render <slug>` sees that and calls `kit3d/render.mjs` (with `--theme` from the channel, `--mb 1` for `--preview`). `still` calls `--still`. All other commands work as for any Short.
- [ ] **Words from `timings.json`.** When `meta.words` is missing, `kit3d/render.mjs` builds it from `timings.json` (written by `voice`), and `groups` from `lines.json` if not given. A hand-written `meta.words` still wins, so `proof-3d-opening` (timed from a reference reel) renders as before.
- [ ] **Render the picture only, then mix.** `kit3d/render.mjs` writes a silent `out/video.mp4` when `cli.mjs` calls it. `mix` then adds voice, music and (after Phase 2) sound effects through `audio.mjs`, with ducking and -14 LUFS like every other video. Run on its own, `--audio` keeps working for quick tests.
- [ ] **Scenes for the mix.** `audio.mjs` needs scene spans and moods. A 3D Short gets them from a `scenes.json` as usual (one scene per shot group, each with `music`, `source`, and later `sfx` and `energy`), or, if there is none, one scene spanning the whole video with the mood in `meta.music`.
- [ ] **Validation.** `validate` checks a 3D Short like a 2D one, plus:
  - every `paper()` call's claims and every on-screen number has a dated source in `research.md` (`meta.sources: [{ at, text, source, date }]`, the same shape as a scene's sources)
  - `meta.duration` matches the voice length within 0.3 s
  - the shots cover the whole duration
  - `scene3d.js` uses no `Math.random`, `Date` or `performance.now` (a simple scan; the kit's rule)
- [ ] **Accent check.** The look rule says the accent belongs to "the leak" only. `validate` warns when a prop other than the one named in `meta.accent` uses a warm colour.
- [ ] **Tests:** `engine/tests/kit3d.test.js`: the 3D-video check, words built from a `timings.json` fixture, the validate rules on `engine/fixtures/_kit3d`. No GPU in tests.
- [ ] Update `engine/kit3d/README.md` ("Make a Short" becomes the normal `new.sh` → `voice` → `render` → `mix` → `review` → `package`) and `CLAUDE.md`.

**Done when:** `engine/fixtures/_kit3d` goes through `node engine/src/cli.mjs all _kit3d` (with a test voice) to a packaged MP4 at -14 LUFS with a `review.json`, and `proof-3d-opening` still renders as before on its own.

---

## Phase 2: Sound effects

Motion lands with a sound. Earshot renders the sounds once. The engine plays files that were approved and committed, so a render never needs Earshot.

### 2a. A sound kit per channel

- [ ] Install the Earshot base package only, with no listening models: `uv tool install "earshot @ git+https://github.com/Leonxlnx/earshot"`. Note the commit in the kit's `README`.
- [ ] Make the starter kits in `assets/sfx/`:
  - `assets/sfx/film/`: `earshot make --set film -o assets/sfx/film --format wav`. This gives 17 short, dry sounds (pop, thump, tick, title hit, whoosh, riser, impact, shine).
  - `assets/sfx/ui/`: `--set ui` for CodeShinobi's interface moments (key tap, toggle, success, error).
  - Kathputli: hand percussion and wood (`earshot make "a single dholak slap"`, `"a khartal click"`, `"a wooden puppet clack"`, `"a cloth swish"`), and drums from its learned acoustic kit. Earshot is English-only for requests; write them in English.
- [ ] `assets/sfx/sfx.json`, shaped like `cues.json`: `{ id, file, role, approved: false, source, licence, lufs, peak }`. `role` is one of: hit, pop, tick, whoosh, rise, land, ui.
- [ ] The owner listens and approves (`node engine/src/cli.mjs approve-sfx <id>`, the same as `approve-cue`). Nothing unapproved plays.
- [ ] Credits: Earshot's learned sounds come from public-domain recordings. `CREDITS` names Earshot (MIT) and the design id of each sound used.

### 2b. Where sounds go

- [ ] A scene can list sounds: `"sfx": [{ "at": "<anchor or seconds>", "id": "thump-door", "gain": -6 }]`. `at` uses the same anchors as `comic.sfx` and `big` (`anchorsOf` in `short/beats.js`, `resolveAnchor` in `timeline.js`).
- [ ] Sounds by default, so most videos need no hand placement:
  - every `big` hit and every `comic.sfx` word gets the channel's `hit`
  - every scene cut gets nothing (music carries cuts; from Earshot's film guide and Huashu's rule that a film is led by its music)
  - `"sfx": false` on a scene turns the defaults off
  - **3D Shorts** have more motion to sound, so their defaults are: a short whoosh or tick on each hard cut in `meta.shots`; a `hit` on each `sparks` burst; a soft `ui` tick when a title line starts lighting up. A 3D scene sends its moments to the mix with `kit.cue(t, role)` from `update()`; the kit records them during the render into `out/cues3d.json`, so they always match the picture.
- [ ] Channel defaults go in `channels/<id>/channel.md` under a new "Sound" heading, and the engine reads them from `scenes.json` `"sfxKit"`, not from markdown.
- [ ] Validation:
  - each `id` exists and is approved
  - a Short has at most one sound per 2.5 s on average; a film has at most 2 to 5 sounds per minute outside Shorts-style scenes (Earshot's measured "few effects" rule)
  - no two sounds within 0.12 s of each other

### 2c. The mix

- [ ] `buildMixArgs` takes `sfx: [{ file, at, gain }]`. Each one is delayed to its time, summed on an effects bus, not ducked, set 8 dB under the voice by default (`gain` changes that), and mixed in before the limiter.
- [ ] Tests in `audio.test.js`: the filter graph with and without effects; a video without `sfx` produces exactly the same arguments as today.
- [ ] `review` (Phase 1d) already catches peaks from stacked hits.

**Done when:** one CodeShinobi Short and one Kathputli scene are remixed with effects, the owner has listened and approved the kit, and the defaults are written in both `channel.md` files.

---

## Phase 3: Music fitted to the cut

Music changes on bar lines, scene changes land on downbeats, and the video ends on the cue's own ending. From Video Director (`fit_music.py`) and Huashu (`om sound`).

### 3a. Beat grid per cue

- [ ] `engine/pipeline/beats.py` (`uv run --with librosa`): for a cue file, find the tempo, beat times, the first downbeat and bar lines (4 beats per bar), plus the loudness per bar. It writes these into the cue's entry in `cues.json`: `bpm`, `firstBar`, `bars` (seconds), `barLufs`, `ending` (the start of the last 2 bars).
- [ ] ACE-Step takes are made at 112 BPM (`music.py`), so check that the measured tempo is 112 ± 2. A take that drifts gets `"grid": "loose"` and falls back to today's mix.
- [ ] Run it on every existing cue once. `music.py` runs it on new takes automatically.

### 3b. Arranging a cue to its segment

- [ ] A new pure function, `arrangeCue(cue, segStart, segEnd, { nextStart, endsVideo })` in `audio.mjs`, returns pieces: `[{ from, to, at }]` in track seconds and film seconds.
  - The segment's music starts at a bar line of the track, and is placed so its first downbeat lands on the scene's first word, or on the `music.hit` anchor if the scene has one.
  - To fill a segment longer than the take, whole bars are repeated from a stable stretch: no repeat across a jump of more than 6 dB in `barLufs` (Huashu's rule).
  - To end a segment, it is cut at the last bar line before the next segment, with a crossfade of one beat (about 0.54 s at 112 BPM), not 0.6 s at any point.
  - The last segment of the video uses the cue's own `ending`, placed so the ending finishes with the video. It no longer fades out.
  - If no layout fits within ±1 bar, fall back to today's trim and print why.
- [ ] `buildMixArgs` takes pieces instead of one looped input per cue: `atrim` + `adelay` per piece. The ducking and loudness steps are unchanged.
- [ ] `scenes.json`: optional `"music": { "mood": "...", "hit": "<anchor>" }`. A plain string keeps its current meaning.
- [ ] Tests: arrangement on a fixed bar grid (exact fill, repeat, ending, fallback), and the argument list for a cue without a grid matching today's.

**Done when:** one film's mix is rebuilt and the owner hears no join mid-bar, and the review's sound sheet (Phase 5) shows the joins on bar lines.

---

## Phase 4: Rhythm in the brief, and a cold reviewer

No new engine code beyond one validator warning. From Huashu (`references/rhythm.md`, `references/verification.md`).

### 4a. Rhythm sheet

- [ ] `engine/templates/` brief gains a "Rhythm" section, filled in before the script is approved:
  - **route:** continuous (one world, few cuts), montage (cuts on the beat) or hybrid (a continuous spine broken by one or two bursts)
  - **energy curve:** 0 to 10 for each scene
  - **hook:** what moves and what is said in the first 3 s (Shorts: in the first 0.5 s, as now)
  - **burst:** where the densest stretch is
  - **silence:** the beat of stillness (no music, no motion) just before the biggest hit
- [ ] `scenes.json` takes an optional `"energy": 0-10` per scene, copied from the brief. `validate` warns when:
  - the curve is flat (standard deviation under 1.5)
  - the highest scene has no lower scene right before it
  - three scenes in a row use the same move or type
- [ ] Add these as checks to `engine/docs/reference/story-loop/Checklist.md`, next to the re-hooks, because they are the same attention problem seen from the picture.

### 4b. Cold reviewer

- [ ] After `review` passes and before the owner sees a render, a subagent reviews it cold. It gets only the brief, `review.jpg`, `cuts.jpg`, the sound sheet, `review.json` and the source list. It does not get the conversation or the reasons behind choices.
- [ ] It must answer, with timestamps:
  - where attention drops, and where it goes flat
  - what is unclear
  - what text it couldn't read
  - which claim on screen has no source
- [ ] Its report goes to `out/cold-review.md` with the SHA of the `video.mp4` it saw, so a stale review is obvious.
- [ ] Add the step to `.claude/skills/make-video/SKILL.md` and to the CodeShinobi Shorts workflow.

**Done when:** the template, checklist and skill are updated, and one cold review has been run on a current video.

---

## Phase 5: Seeing the sound

Claude can't hear the mix. Give it a picture of the sound instead. From Earshot (`sheet`, `timeline`).

### 5a. Sound sheet (ffmpeg only, always on)

- [ ] `review` writes `out/sound.jpg`, one wide image of the whole video, with three rows on the same time axis:
  1. a spectrogram (`showspectrumpic`)
  2. short-term loudness (from `ebur128` frame logs), with -14 LUFS marked
  3. voice-on stretches (from `timings.json`)

  Marked on top: scene cuts, sound-effect times, music joins and bar lines.
- [ ] `review` reads it as numbers too:
  - music louder than -20 LUFS short-term under speech (ducking failed)
  - a loudness jump of more than 6 LU within 0.5 s that is not on a planned hit

### 5b. Earshot listening (optional, owner decides)

- [ ] `earshot[listen]` adds torch and two models: about 1.1 GB to download, 2.2 GB on disk, and 20 to 40 s to load on each CLI call. With 8 GB of RAM it must run alone.
- [ ] If the owner says yes: `review --listen` runs `earshot timeline out/mix.wav --video out/video.mp4 --cues <scene cuts and sfx times>`. It gets back what each sound is, the music's beat grid, and how far each sound sits from its picture cue, and writes them to `review.json`.
- [ ] Not part of `all`. It is a tool for checking new sound kits and the music fit, not a gate.

**Done when:** `out/sound.jpg` is written for every review and the two loudness rules have tests.

---

## Phase 6: Parallel render

From Huashu (several Chrome instances, split by frame range).

- [ ] Measure first: time `render` on the newest Short and the newest film, and note CPU and memory use.
- [ ] If Chrome is under about 60% CPU, `captureFrames` takes `workers` (default 2 on this Mac). It splits `[from, to)` into contiguous ranges, starts one Chrome per range with its own profile directory, and writes frames into the same numbered sequence. Determinism (a Global constraint) makes the result identical.
- [ ] Test: the frames from 1 worker and from 2 workers are byte-identical on `engine/fixtures/_spike`.
- [ ] If memory runs short (swap grows during the measurement), stop and record that in this plan instead.
- [ ] **The 3D kit is measured separately.** It is the slowest renderer (about 45 s per 12 s, so about 4 min for a 60 s Short) and it uses the GPU, so two Chromes may just share the same Metal GPU and gain nothing. Try 2 workers on `_kit3d`, and also: screenshots as raw PNG over CDP vs JPEG, and 3 motion-blur samples instead of 5 (compare stills by eye). Keep whichever is faster with no visible change.

**Done when:** render time is measured before and after, and the result is written here.

---

## Phase 7: Notes on frames

From Huashu (`om studio`: press C, click the frame, type the change) and Video Director (pinned storyboard notes). Today the owner writes notes in chat and Claude has to guess the moment.

- [ ] `node engine/src/cli.mjs studio <slug>` serves a local page (reusing the server in `capture.mjs`) with:
  - `out/video.mp4` and a scrub bar
  - a scene strip (from `sceneSpans`)
  - **C** to pin a note: it records the time, the scene id, the x and y position, and the text
- [ ] Notes are saved to `<video>/notes.json`, and `out/notes/<n>.jpg` holds the frame with the pin drawn on it.
- [ ] `node engine/src/cli.mjs notes <slug>` lists open notes for Claude. Each fix marks its note done with a one-line reply, and the page shows replies.
- [ ] Local only. Nothing is uploaded.

**Done when:** the owner has used it for one round of notes on a real video.

---

## Parked

- **Argo** (Playwright demo recordings): CodeShinobi shows no code on screen, and its proof shots come from `evidence` output, not screen recordings. Revisit if a format needs a real app walkthrough.
- **Huashu's talking-head package:** both channels are faceless.
- **Explainroo `cut`** (editing a recording by its words): for the day the owner records narration.
- **Earshot `critique`:** its scorecard is built from launch films, not our formats. `earshot profile` could build one from our own top videos later.
- **Video Director's style library and direction rounds:** our look studies (`channels/thecodeshinobi/look-v3/`) already do this by hand.

## Risks

- **Whisper on Hindi:** `ggml-small` will mishear some correct words. Mitigation: only a high per-line miss rate is a hard failure, and Phase 0 sets the threshold on real takes. If it is still too noisy, try `ggml-medium` (about 1.5 GB) after asking.
- **3D text in textures:** text painted into Three.js textures can't be read from the DOM. If the `kit.texts(t)` hook turns out to be too much work for a prop, that prop's text is checked by eye on `cuts.jpg` only.
- **Text roles:** tagging every renderer is the largest part of Phase 1b. Untagged text falls back to `label`, so the check works before tagging is finished, only less precisely.
- **ACE-Step tempo:** takes may not hold 112 BPM exactly. The `grid: "loose"` fallback keeps the mix working.
- **Disk:** about 31 GB free. Earshot's base install is about 350 MB. Its listening models (2.2 GB) are optional and need the owner's OK.
