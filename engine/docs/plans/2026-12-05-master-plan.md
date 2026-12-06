# Master Plan: one brand, one pipeline (2026-12-05)

This is the one plan to work from. It replaces the separate plans below and fixes the places where the brand had drifted apart. When a detail here and an older file disagree, this file wins until the older file is updated to match it.

| Older plan | What happened to it |
|---|---|
| `2026-12-05-engine-upgrade.md` | Merged in. Its phases are now Phases 2–5 and 9–11 below. The detailed task lists stay there and are linked, not copied. |
| `2026-12-05-reel-tips.md` | Merged in. Part A is Phase 6, Part B is Phase 8, Part C is Phase 1, Part D is Phase 7. |
| `2026-11-30-kathputli-video-pipeline.md` | Built (engine `cast/`, `kit/`, `/make-video`). Kept as the record of how it was built. Its checkboxes were never ticked. |
| `2026-11-30-tholu-bommalata-style.md` | Built and merged (`engine/src/styles/tholu/`, commit `3b29912`). Kept as a record. |

**Owner decisions** D1–D5 were answered on 2026-12-05 and are collected in one list at the end. Any new question gets a **DECIDE** mark and waits for the owner.

---

## Part 1: The brand system (TheCodeShinobi)

Everything a viewer sees comes from this section. The engine, the 3D kit, the storyboards and the thumbnails all use these values. `channels/thecodeshinobi/channel.md` is the place people read them; Phase 0 adds a `brand.json` that code reads, so the two can't drift.

### 1.1 Palette

Three colours per video. One theme per video, set with `"theme"` in `scenes.json`. No theme means Indigo night.

| Theme | Ground | Ink | Leak | Ink on ground | Leak on ground | Use |
|---|---|---|---|---|---|---|
| **Indigo night** (default) | `#0f1b2d` | `#dce9ee` | `#ed6d3d` | 13.9 | 5.6 | most videos |
| **Graphite** | `#15171b` | `#e4e7eb` | `#ff5a36` | 14.5 | 5.8 | dark alternate |
| **Frost** | `#eef1f4` | `#1a1e24` | `#d92d5b` | 14.8 | 4.1 | light alternate; evidence cards turn white |

Rules that hold in every theme:
- **The leak colour belongs to the leak only:** the thing the video is about going wrong (the key, its copies, the worst run, the boxed line). Nothing else is ever that colour.
- **Every other shade is a mix of ground and ink.** Dim text, grid lines, card fills, shadows, the dot grid: all are computed as a percentage between ground and ink (the `recolor()` idea from `look-v3/build-kit.py`), never typed in as their own hex. That is what lets one scene switch theme without breaking.
- **Pure white `#ffffff` is allowed only** for the evidence card on Frost.
- Retired, do not use: Red earth (No. 190), every per-template Wada plate (295, 303, 325, 340, 268), Mint, Night, the comic palette and Sumi & Signal. Old Shorts that used them still render the same; new work does not touch them.

### 1.2 Type

**Decided (D1, owner, 2026-12-05).** Before this, three sources disagreed:
- `channel.md` says Charter Black, Helvetica Neue Bold, DIN Condensed and JetBrains Mono. Charter, Helvetica Neue and DIN are macOS system fonts and are not embedded, so the engine can't use them.
- The 2D engine (`.v3` in `short.css`) uses JetBrains Mono for everything.
- The 3D kit (`kit3d/page.html`) uses Montserrat 800/900.

Decision: two embedded fonts for every frame, 2D and 3D.
- **Inter** (700–900, already in `assets/fonts/`): headlines, captions, the poster words, thumbnails.
- **JetBrains Mono** (already embedded): labels, counters, the source line, chips, the progress bar, anything that is data.
- Montserrat goes back to being a fallback; Anton stays for the old comic Shorts only.

### 1.3 Text size

One floor, measured on a 1080 × 1920 frame.
- **No text under 28 px.** (`channel.md` says 24 in one place and 28 in another. 28 wins: it is the phone-first rule.) Today the 3D kit's progress-bar flags are 15 px and its series name is 22 px; Phase 3 fixes them.
- On top of that, the review check (Phase 2) uses size by role: caption 3.4 %, card 4.5 %, label 2.4 %, source 1.6 % of frame height (65, 86, 46 and 31 px).
- A line stays readable for at least 1.0 s + 0.045 s per character (0.6 s for one to three words).

### 1.4 Layout

Every Short, 2D or 3D, uses one skeleton:

| Zone | Where (1080 × 1920) |
|---|---|
| Safe box | x 72–930, y 220–1500. Nothing readable outside it (YouTube's action rail and title band cover the rest). |
| Rail / HUD top row | y 220 |
| Object zone | y 330–1200 |
| Caption | y 1230–1400 |
| Source line | about y 1450, mono, who + what + date, or `MOCK DATA` / `illustration` |

The 3D kit breaks this today: its progress bar sits at y 1544, below the safe box. Phase 3 moves it.

### 1.5 Mark and HUD

- **Mark:** the faceted four-point shuriken in ink. The 忍 seal is retired.
- **With the HUD on** (`"hud"` in `scenes.json`, `engine/src/short/hud.js`): section chip top-left, live counter top-right, series name and progress bar with `STEP n ?` flags, source tag, and the shuriken as the guide that flies to what matters each beat. The HUD replaces the corner mark.
- **Without the HUD:** shuriken plus THE CODE SHINOBI, top-left at y 230.
- **Last frame:** a large shuriken stamp, held still 1–1.5 s.
- **Decided (D2, 2026-12-05):** the guide is in ink, so the leak rule holds.
- **Decided (D4, 2026-12-05):** the HUD is on by default for every new Short, so every Short looks like part of one series (this is what the many.talks study found makes a channel look "professional").

### 1.6 Templates: which one does which job

| Job in a video | Template | Where it lives |
|---|---|---|
| Thumbnail and the first 3 s | D · Kinetic poster | `poster` scene, `short/v3.js` |
| Backbone: setup, each run, the result | E · Scoreboard rounds | `score`, `rig` scenes |
| Proof: a real log, doc or post, shown flat | B · Screenshot evidence | `shot` scene (text from `cli.mjs evidence`) |
| The ending playbook | E | `playbook` scene |
| A 3D Short, or a 3D hero shot | the 3D kit | `engine/kit3d/`, `scene3d.js` |
| Places and machines (the agent at work) | Workbench, isometric line art | storyboard only (`look-v3/build-iso.py`); not in the engine yet, see Phase 8 |

Technique per item (from `look-v3/README.md`, "Explainer kit"): places as isometric line art; one hero object in plain three.js; evidence as a paper card over the blurred background; lists as a card stack; claims as a kinetic number with one 6 % punch. Only one technique is sharp in each beat. Layers stack: ground and dot grid → blurred background (5 px, 38 %) → technique → labels and caption.

**No code on screen.** The explanation is always a picture. Real terminal output appears only as evidence (template B), with its source.

### 1.7 Motion

`profile('thecodeshinobi')` in `engine/src/kit/motion.js`: ease-out, durations 0.18 / 0.35 / 0.6 s, slide 40 px + scale 0.96 → 1, no overshoot, one 6 % punch on the claim only. Something changes about once a second. Stagger finishes inside 0.5 s.

**Decided (D3, 2026-12-05): glow.** The early look-v3 rules ban glow and particles; the 3D kit is built on bloom, and the later Workbench study asked for "glow and blurred back layers". Decision: glow is allowed on **one** thing per beat, the thing being lit (the beam, the hero object's rim), and never on text or the HUD. That matches what the 3D kit already does.

### 1.7b Camera

The camera follows the same rule as the rest of the frame: it goes where the script points, and it stops when the viewer has to read. Sources: the @many.talks study (one continuous world, the camera dollies between objects, 0–10 hard cuts per reel), look-v3 "Explainer kit" (hero object: slow turn and push-in only), the motion limits in `skill-test-2026-12-03.md`, and the Katha Shankh camera grammar already in `engine/src/camera.js`.

**One vocabulary, 2D and 3D.** The names match `camera.js` (wide, push, follow, close, crash, locked) so both channels and both renderers share one language. 3D adds `travel`, `turn` and `hold`.

| Move | What the camera does | Used for | Timing |
|---|---|---|---|
| `wide` | the whole world, with a slow push | the opening of a world, and the reset after the payoff | push about 10 % over the shot |
| `travel` | dollies along the road from one station to the next | the script names a new thing | 0.6–1.0 s, ease in-out, lands on the word |
| `push` | slow push-in on the thing being said | a mechanism beat: the light on the drawer, the tape printing | 3–6 % per second |
| `turn` | the **object** turns, the camera stays | the hero object (the key, the shuriken) | at most 30°, slow |
| `hold` | stopped: no wobble, no push | a proof beat: evidence card, a number from the study | reading time, 1.0 s + 0.045 s per character |
| `crash` | a fast push that settles | the claim or verdict: the 6 % punch, once per video | 0.18–0.35 s |
| `cut` | a hard cut | only to change world (into proof, into the hero shot) or on a bar line (Phase 6) | Shorts: at most 10 per 60 s |
| `locked` | fixed frame | 2D templates (scoreboard, playbook), which carry their own motion | — |

Rules:
- **The shot list picks the move.** The technique sets the default: mechanism → `travel` or `push`; proof → `hold`; claim → `crash`; hero → `turn` + `push`; opening → `wide`. Any other choice is written in the shot list with a reason.
- **Energy drives speed.** On the rhythm sheet's energy curve, a low beat gets `hold` or a slow `push`, and the burst gets `travel` and `cut` on the beat. The silence before the biggest hit is a full stop: no camera move, no music.
- **Still camera, live frame.** On a `hold` the camera stops, but the ambient layer (dust in the light, the cursor, the guide) keeps moving. That keeps the `review` stillness limit (Shorts never sit still for more than 1.5 s) without shaking text the viewer is reading.
- **Hand-held drift** (`camera.wobble` in the 3D kit) stays small, about 0.05, and is off on `hold` and `crash`.
- **Banned:** spinning orbits, whip pans, Dutch angles, camera shake, and zooming on text while it is being read.
- **One light.** The key light stays top left whatever the camera does, so a move never changes the look.

`validate` checks the counts: cuts per minute, one `crash` per video, a `hold` on every proof beat that is at least the reading time.

### 1.8 Voice and narration

- ElevenLabs, Wyatt (profile `thecodeshinobi` in `assets/voices/voices.json`), on every video, never switched.
- About 220 words a minute, full sentences joined by and / so / because.
- Shorts skeleton (checked by `/story-loop`): hook in 0–3 s with two real results → source by 10 s → "N steps, and step K is the one…" → re-hook before step 2 → steps with one number each → payoff → callback to the hook's number → CTA with a reason.
- Every video ends on a verdict the narrator stands behind.

### 1.9 Sound and music (filled in by Phases 4–5)

- Music: `code-pulse-envision` is the only approved cue. Mood range and the snap default are in `channel.md` section 9 (Phase 1); the tempo is measured in Phase 4.
- Sound effects: none yet. The UI kit (key tap, toggle, success, error, tick, whoosh) comes in Phase 5 after the owner listens.
- Loudness: −14 LUFS, true peak under −1 dBTP.

### 1.10 Katha Shankh

Its brand lives in `channels/katha-shankh/channel.md` and the style specs (`engine/docs/specs/2026-11-30-kathputli-…`, `…-tholu-bommalata-…`), with its motion profile in `motion.js`. Phase 0 gives it the same `brand.json` shape, one per art style, so the checks below work for both channels. Nothing in Part 1 above applies to it.

---

## Part 2: The work, in order

| # | Phase | From | Size | Waits on |
|---|---|---|---|---|
| 0 | Brand lock: one source of truth | new | small | D1–D5 answered 2026-12-05 |
| 1 | Brand file gaps | reel-tips C | small | Phase 0 |
| 2 | `review` v2: speech, text, cuts, audio | engine-upgrade 0 + 1 | large | Phase 0 (text floors) |
| 3 | The 3D kit joins the pipeline and the brand | engine-upgrade 1K | medium | Phase 2 |
| 3b | 3D shots planned from the script and the study | new | medium | Phase 3, Phase 7's brief |
| 4 | Music fitted to the cut, picked before render | engine-upgrade 3 + reel-tips A1 | medium | — |
| 5 | Sound effects | engine-upgrade 2 | medium | Phase 4 (both change `audio.mjs`), owner listens |
| 6 | Moves on the beat | reel-tips A2–A4 | medium | Phase 4 |
| 7 | Brief, rhythm sheet, ranked cold review | engine-upgrade 4 + reel-tips D | small | Phase 2 |
| 8 | Borrowed effects and the Workbench | reel-tips B | medium | owner picks looks |
| 9 | Seeing the sound | engine-upgrade 5 | small | Phase 2 |
| 10 | Parallel render | engine-upgrade 6 | small | measure first |
| 11 | Notes on frames (studio) | engine-upgrade 7 | medium | after 2–9 |

Phase 0 is first because every later check measures against the brand. Phases 1, 4 and 8 can run while Phase 2 is being built.

### Where the five studied repos went

Studied 2026-12-05, all MIT. We take ideas and rewrite them in our engine; we don't install any of them as the pipeline. Details: `2026-12-05-engine-upgrade.md`, "Source".

| Repo | What we take | Phase |
|---|---|---|
| [Explainroo](https://github.com/vincentsch/explainroo) | the speech check (words the voice got wrong), the readable-text rule, black frames, silence, true peak; run once as the baseline | 2 |
| [Video Director](https://github.com/SallyRS/video-director) | reading time per line, text size by role, frames around every cut; music cut on bar lines (`fit_music.py`); pinned notes on the storyboard | 2, 4, 11 |
| [Earshot](https://github.com/Leonxlnx/earshot) | sound effects rendered once from public-domain recordings; the sound sheet; optional listening | 5, 9 |
| [Huashu Motion](https://github.com/alchaincyf/huashu-motion) | the rhythm sheet (energy curve, burst, silence before the biggest hit), which also drives the camera speed in 1.7b; the cold reviewer; single-frame pop check; music repeats only from a stable stretch; parallel Chrome render; click-the-frame notes | 2, 4, 7, 10, 11, and 1.7b |
| [Argo](https://github.com/shreyaskarnik/argo) | nothing yet: it records real app demos, and the channel shows no code on screen. Parked. | — |

The effect libraries from the reel study (pixi-filters, pmndrs/postprocessing, thinking-orbs, Rough.js, @vysmo/effects, p5.brush, Spectral.js, Anime.js, Matter.js) are a separate list, vetted in Phase 8 (`effect-libraries-2026-12-05.md`).

Global constraints (from engine-upgrade, unchanged): no new npm dependencies; M1 with 8 GB RAM, one model at a time, nothing over 2 GB without the owner's OK; frame `t` is the same however it's rendered; a video with none of the new fields renders exactly as before; every sound in a published video is approved and credited; checks fail only on things plainly broken; `npm test` green and one commit per phase.

---

### Phase 0: Brand lock

Goal: the palette, fonts, sizes and layout exist in one file, and every renderer reads them from there.

- [x] Owner answered D1–D5 on 2026-12-05 (end of this file).
- [x] New `channels/thecodeshinobi/brand.json`: `themes` (ground, ink, leak per theme), `defaultTheme`, `fonts` (by role), `textFloor` and role floors, `safe` box, `zones` (rail, object, caption, source), `mark`, `motion` profile name. Same shape for `channels/katha-shankh/brand.json`, one entry per art style. *(2026-12-05: TheCodeShinobi done, with mix -12 for Frost's white card and `--sh` for shadows. Katha Shankh deferred: its palettes still live in the style code; moving them is its own task.)*
- [x] `engine/src/brand.js`: loads it, and computes the mixed shades (`mix(ground, ink, k)`) for each theme.
- [x] `short/v3.js` writes the theme's colours and mixes as CSS variables into the page from `brand.json`. In `short.css`, the `.v3` hex values become variables: the three theme blocks go, and the 28 hard-coded indigo tints after them (`#7f8f9e`, `#2c3a4d`, `#0a1322`, `#16263d` and the rest) become `var(--mix-NN)`. Today those tints stay indigo when a video picks Graphite or Frost.
- [x] `kit3d/src/stage.js` reads `THEMES` from the same file instead of its own copy. `kit3d/page.html` HUD colours (`#fff`, `#6f6f6f`, `#8d8d8d`, `#b5b5b5`) become theme variables.
- [x] `validate` loads the theme names from `brand.json` (replacing the `V3_THEMES` list).
- [x] Test `engine/tests/brand.test.js`: no hex literal in `.v3` CSS, `hud.js`, `rig.js` or `kit3d/page.html` (no allow-list needed: Frost's white card is `--mix-n12`, shadows are `--sh`); every theme passes ink on ground ≥ 7 and leak on ground ≥ 4.
- [x] Render `engine/fixtures/_v3` and `_hud` in all three themes; `out/check-<theme>.jpg` must match today's Indigo frames by eye and show Graphite and Frost with no indigo left in them.
- [x] Update `channel.md` "Look" to match Part 1 (fonts, 28 px, mark rule) and fix the stale first lines of `look-v3/README.md`, which still say Red earth was chosen.
- [x] Embed whatever fonts D1 picks; delete the macOS-only font names from `channel.md`.

**Done when:** one edit to `brand.json` changes the colour in every 2D scene, the HUD and a 3D still; the brand test passes.

### Phase 1: Brand file gaps (reel-tips Part C)

- [x] Add **Music**, **Sound**, **References** and **Effects** sections to both `channel.md` files and to `channels/_template/channel.md`. References point at approved frames: `look-v3/storyboard-kit.jpg`, `engine/fixtures/_v3/out/check-indigo.jpg`, the best `review.jpg` sheets.
- [x] Copy `brand.json` into `channels/_template/` with placeholder values. *(2026-12-05: done. Tempo, snap defaults, sound and effects are placeholders that Phases 4–6 and 8 fill in; the TheCodeShinobi sound rule is a proposal for the owner.)*

### Phase 2: `review` v2

Tasks as written in `2026-12-05-engine-upgrade.md`, Phase 0 (baseline with Explainroo, needs the owner's OK for the ~100 MB download) and Phase 1 (1a speech check, 1b text audit, 1c cut frames, 1d picture and sound basics, 1e wiring). Changes from that plan:
- The text audit reads its floors and the safe box from `brand.json`, not from its own constants, and `safe.js` is replaced by `brand.json` `safe`.
- **New brand check:** sample pixels in each audited frame and warn when a colour more than a small distance from the theme's ground–ink line is not the leak colour. Warn when the leak colour shows on something not tagged `data-leak`. This is what keeps the leak rule true in real renders.
- [x] 1a–1e built 2026-12-05: `engine/src/speech.mjs`, `engine/src/textcheck.js`, `auditText` / `auditLeak` in `render/capture.mjs`, cuts, pops, basics, palette and leak in `review.mjs`, wired into `review` (`out/review.json`, `--strict`), `all` and the `package` gate. Pixel palette is sampled once a second from the mp4 (shades past ground count as on-brand); the rig, `<em>` and stressed caption words are tagged `data-leak` (attribute only, the pixels are unchanged). First run on `is-my-agent-sabotaging-me`: 0 missed words, 0 broken text, true peak −0.9 dBTP (hard fail, the mix limiter is 0.5 dB too loose after AAC), 33 warnings. Fixed since: the limiter ceiling is 0.7 (`audio.mjs` `CEILING`), and the latest review of that video reads −1.9 dBTP.
- [x] Explainroo baseline run 2026-12-06 on the sabotage Short (owner OK, CodeShinobi only): speech 100 %, no black or silence, -1.9 dBTP; its one warning is source-line size, which our `review` already reports. `engine/docs/reference/review-baseline-2026-12-06.md`.
- The 3D kit's own text audit (`--audit`, a `kit.texts(t)` hook) moves to Phase 3.

### Phase 3: The 3D kit joins the pipeline and the brand

Tasks as in engine-upgrade Phase 1K (one entry point through `cli.mjs`, words from `timings.json`, silent render then the normal mix, scenes for the mix, validation, accent check). Added:
- [x] HUD in the skeleton: progress bar inside the safe box (it moves from y 1544 to the caption/source band), bar flags and series name at least 28 px, fonts from D1.
- [x] `--theme` comes from `scenes.json` `"theme"` like every other video; no flag needed.
- [x] The kit's grey props (`props.js` card fills) map through the ground–ink mix, not fixed greys (`tone(k)` in `util.js`).
- [x] Built 2026-12-06: `engine/src/kit3d.mjs` (`is3d`, `spans3d`, `validate3d`, `warmProps`); `cli.mjs` `render`/`still`/`validate`/`mix`/`review`/`package`/`all` take a 3D folder; captions from `timings.json` (`kit3d/src/words.js`); silent render then the normal mix; `render.mjs --audit` feeds the text audit (titles as card, captions as caption, bar as ui); tests in `engine/tests/kit3d.test.js`. `cli.mjs all _kit3d`: −14.5 LUFS, −2.8 dBTP, 10/10 words, 0 hard fails. `proof-3d-opening` stills match HEAD (PSNR 48–53 dB).
- [x] Captions raised from 58 px to 66 px (over the 65 px caption floor) and moved up to y 1268, so the box ends at about y 1358, above the bar flags at y 1384 (2026-12-06; `_kit3d` audit: no caption warning).
- [x] Text drawn into canvas textures is audited: `textProxies` in `kit3d/src/draw.js` places DOM copies (as the evidence card does); the paper uses it. Measured 2026-12-06 on `proof-3d-opening`: the paper's date, authors, ticks and axis label are 16–18 px on screen, so `review` will flag them as small; a paper needs larger print before a Short ships with one.

### Phase 3b: 3D shots planned from the script and the study

Today every prop, camera point and second in a `scene3d.js` is typed by hand, and nothing records why. This phase makes the 3D side as decided as the 2D side.

**Which format gets 3D.** Shorts may be fully 3D: one continuous world, with the camera travelling between stations. Long videos keep the 2D templates as the backbone, with 3D for the opening, the hero object and a few key moments. Evidence is always the real thing shown flat (template B), in both formats.

**Three inputs decide every shot. None of them is enough alone:**

| Input | What it decides |
|---|---|
| The script (approved) | the order the camera visits things, and when: each move starts on a word |
| The study (`research.md`, saved evidence) | what is shown at a proof beat: which source, its exact text or numbers, its date. A proof beat stops the camera and holds for the reading time (1.0 s + 0.045 s per character). |
| The brand (Part 1) | how it looks and moves: props, colours, light, camera presets, motion profile, energy curve from the rhythm sheet |

The route through the world follows the script. It stops wherever the script makes a claim, and the study decides what that stop shows. A beat with no source in the study can show the mechanism (the light on the drawer), never a number or a quote.

- [x] **Shot list in the brief**, approved with the script: one row per beat with *beat · words it starts on · station or object · technique (mechanism / proof / claim) · camera move · source id (proof beats) · energy 0–10*. `validate` fails a proof beat whose source id is not in `research.md` with a date.
- [x] **Word anchors in `scene3d.js`:** `kit.at('leaked')`, `kit.at('leaked', +0.2)` and `kit.span('word', 'word')` resolve through `timings.json` (the same `resolveAnchor` as 2D). A new voice take re-times the whole scene. Hand-typed seconds still work, and `validate` warns on them.
- [x] **Camera presets** for the moves in 1.7b, aimed at named stations instead of coordinates: `kit.cam.wide()`, `travel(a, b)`, `push(station)`, `turn(object, deg)`, `hold(station)`, `crash(station)`, `cut(station)`. Each starts on a word anchor and takes its speed from the motion profile. They compile to today's `meta.shots` keys, so `shots.js` stays as it is. Free coordinates stay possible for the hero shot.
- [x] `validate` runs the camera counts from 1.7b on the shot list and on `scene3d.js`.
- [x] **Channel props in the kit** (`engine/kit3d/src/props-shinobi.js`): the key, the shuriken, and the Workbench (laptop, three-drawer cabinet, printer with log tape, the agent's light beam, the deny wall), each at a fixed station in one world layout. Each prop is built in grey and coloured by the theme, with the same light from the top left.
- [x] **Evidence in 3D:** a proof station puts the saved evidence (`cli.mjs evidence` output) on a flat card facing the camera, readable at the role floors, with its source line. It uses the same data as the 2D `shot` scene, not a redrawn copy.
- [x] **Prop rule:** a video may add one new prop, only for its hero object. A prop used a second time moves into `props-shinobi.js`.
- [ ] **Test the format once:** the next Short is fully 3D on these props. Compare its retention with `is-my-agent-sabotaging-me` (2D + HUD) before 3D becomes the Shorts default.

**Done when:** one Short is built from a shot list, with every move on a word anchor and every proof beat from the study, and a second voice take re-times it with no hand edits.

### Phase 4: Music fitted to the cut, picked before render

Engine-upgrade Phase 3 (beat grid per cue with `beats.py`, `arrangeCue` on bar lines, the cue's own ending) plus reel-tips A1: the `music <slug>` command writes `out/music.json` before render, `mix` reads it, and `all` runs voice → music → render → mix → review → package. Run `beats.py` on `code-pulse/envision.mp3` first; it is not an ACE-Step take, so expect `grid: "loose"` and check by ear.

- [x] Built 2026-12-06: `engine/pipeline/beats.py` writes `bpm`, `beat`, `bars`, `barDb`, `ending`, `stop`, `drift` and `grid` into `cues.json` (a least-squares beat grid; tight when intervals vary ≤ 4 %, p90 drift ≤ 35 ms, ACE-Step takes at 112 ± 2 BPM, ≥ 4 bars). `arrangeCue` in `audio.mjs` lays a tight cue on bar lines from the scene's `music.hit` word, repeats a level-stable loop and ends on the cue's own ending when it ends the video (fades out when the segment is shorter than the ending); a loose cue mixes exactly as before. `cli.mjs music <slug>` writes `out/music.json`; `mix` reruns it when it is older than `scenes.json`, `timings.json` or `cues.json`; `all` runs it after voice. Envision measured tight (99 BPM), not loose; 5 of 10 cues are tight. Check by ear: the downbeat phase and the sabotage remix (−14.5 LUFS, no silence).

### Phase 5: Sound effects

Engine-upgrade Phase 2. CodeShinobi's kit is the Earshot `ui` set plus a short whoosh and a tick for 3D cuts; the owner listens before anything is approved. Defaults written into `channel.md` "Sound" (Phase 1) and `brand.json`.

- [x] Engine built 2026-12-06: `engine/src/sfx.mjs` (placement, checks, gain), `sfx-scan`, `approve-sfx`, `sfx <slug>` writing `out/sfx.json`, `mix --audition`, effects bus in `audio.mjs` (not ducked, 8 dB under the voice by loudness), CREDITS lines, 3D moments from `render.mjs --cues` (`kit.cue`). Checked end to end on `_kit3d` with a test sound (removed after).
- [x] Earshot 1.0.0 installed 2026-12-06 (owner OK); `film` and `ui` sets made into `assets/sfx/` (34 sounds, CC0 recordings, design ids in each `source`), catalogued with `sfx-scan`. Listening page `assets/sfx/listen.html`; in context: `claude-code-99-percent/out/video-sfx-audition.mp4`.
- [x] Owner approved the kit 2026-12-06: `film-hit` (hit), `film-whoosh` (3D cut), `ui-toggle-on` (3D title).
- [ ] Set the kits in both channels' `scenes.json`/`brand.json` defaults; remix one CodeShinobi Short and one Kathputli scene; owner approves.

### Phase 6: Moves on the beat

Reel-tips Part A2–A4: beat and bar snaps within 0.15 s of the word, `bar:N` anchors, `ctx.beatPhase` for the drummer and attendant, optional `"pulse": "beat"` and `"cuts": "beat"`. The pulse strength lives in the motion profile.

- [x] Built 2026-12-06 (CodeShinobi only; the Kathputli drummer and attendant keep their fixed 112 BPM until that channel is taken up): `timeline.js` `gridAt`, `snapTo`, `phaseAt`, `resolveSpec`; an anchor `{ "at": "word", "snap": "beat" | "bar", "offset" }` snaps within 0.15 s, `"bar:N"` is bar N of the scene's music segment (1-based); `ctx.music`, `ctx.grid`, `ctx.beatPhase(t)`, `ctx.barPhase(t)` in Shorts frames (no grid: 112 BPM from 0, snaps skipped, `bar:N` = scene start); `out/music.json` loads into `data.music` in `cli.mjs` and the capture page (not for previews); scene `"pulse": "beat"` scales the v3 stage by `profile.pulse` (0.012) on each beat; top-level `"cuts": "beat"` moves scene starts to the nearest beat (voice unmoved); `validate` errors on an unknown bar and warns on a snap that missed or has no grid; `review` prints "cuts on the beat". Tests in `timeline.test.js`.
- [ ] Not done: re-render one Short with snapped big moves for the owner to watch.

### Phase 7: Brief, rhythm sheet, ranked cold review

- [x] (2026-12-06) `engine/templates/brief.md` gains, in this order: **Verdict** (one sentence), **Shot list** (Phase 3b), **Rhythm** (route, energy per scene, hook, burst, silence; engine-upgrade 4a), **Look** (theme, HUD on/off, references; reel-tips D4), **Rules** (frame from `t`, real data, sources dated).
- [x] (2026-12-06, `src/rhythm.js`: flat spread < 1.5, peak without a 2-point dip, three alike scenes, gap over 3 s; Shorts only) `validate`: energy-curve warnings (4a) and visual density (reel-tips D1).
- [x] (2026-12-06, `src/coldreview.mjs`, `cli.mjs coldreview <slug> [--check]`: packet + PROMPT.md for a fresh subagent, SHA-checked report, P0 blocks; first run on the sabotage Short found 1 P0, the repo frame's labels under the platforms, left for the v6 re-render; the automatic fix rounds are the skill's job, not coded) Cold reviewer after `review` passes (4b), findings ranked P0 / P1 / P2, up to two automatic fix rounds, P0 must be zero (reel-tips D2). The reviewer also gets Part 1 of this file and checks the frames against it.
- [x] (2026-12-06) Add to `/make-video`, the CodeShinobi Shorts workflow and the story-loop checklist.

### Phase 8: Borrowed effects and the Workbench

Reel-tips Part B (vet with the seek test, vendor pinned with licences, wrap in `engine/src/kit/fx/`, prototype, owner picks). Two brand gates are added: an effect is adopted only if it can be drawn in the theme's three colours, and only if it follows D3 (glow on one lit thing per beat). Also prototype the **Workbench** (isometric desk, cabinet, printer tape from `build-iso.py`) as an engine scene, since the brand names it for "places and machines" and the engine has nothing for it yet.

### Phase 9: Seeing the sound

Engine-upgrade Phase 5 (`out/sound.jpg`, ducking and loudness-jump checks; Earshot listening only if the owner says yes).

- [x] Built 2026-12-06: `engine/src/sound.mjs`; `review` writes `out/sound.jpg` (spectrogram, momentary loudness with the -14 LUFS line, voice-on stretches; white = cuts, orange = sfx, grey = bar lines) and warns on `duck` (music and effects under speech above -20 dB RMS, found by taking the voice out of the mix: `mix - g*voice`, the voice offset matched within 60 ms) and `jump` (more than 6 LU in 0.5 s away from a cut, sfx or music join). Tests in `sound.test.js`. Earshot listening (5b) not done: waits for the owner's yes.

### Phase 10: Parallel render

Engine-upgrade Phase 6. Measure first; the 3D kit is measured separately.

- [x] 2D measured and built 2026-12-06: `captureFrames({ workers })`, one Chrome per contiguous frame range, each with its own temporary profile. First 8 s of the sabotage Short (192 frames): 10.5 s with 1 worker, 6.7 s with 2 (1.57x), the frames byte-identical (md5 of all frames equal). `cli.mjs render` uses 2 (`KAGE_WORKERS=1` turns it off); `capture-workers.test.js` checks 2 and 3 workers write the same frames.
- [ ] Not done: the 3D kit (`kit3d/render.mjs`, GPU) is not measured or parallelised yet.

### Phase 11: Notes on frames

Engine-upgrade Phase 7 (`cli.mjs studio` and `notes`).

- [x] Built 2026-12-06: `engine/src/studio.mjs`; `cli.mjs studio <slug>` serves `out/video.mp4` on 127.0.0.1 (range requests, scrub, scene strip); press C, click the frame, type, Enter -> `<video>/notes.json` and `out/notes/<n>.jpg` with the pin drawn; `cli.mjs notes <slug> [all]` lists open notes, `notes <slug> done <n> "reply"` closes one and the page shows the reply. Tests in `studio.test.js`; checked live with a test note (removed).
- [ ] Not done: the owner uses it for one round of notes on a real video.

---

## Part 3: Videos in flight

Content keeps going while the engine work runs. Each video uses whatever has landed when it renders.

| Video | State (from its `brief.md`) | Next |
|---|---|---|
| `shorts/thecodeshinobi/is-my-agent-sabotaging-me` | v6 script **AWAITING APPROVAL**; v5 rendered and packaged | owner approves v6; re-render on Indigo with the HUD after Phase 0 |
| `shorts/thecodeshinobi/claude-code-99-percent` | packaged (old comic look) | owner uploads; stays in the comic look |
| `shorts/thecodeshinobi/proof-3d-opening`, `proof-reverse` | 3D kit tests | first real 3D Short goes through Phase 3 |
| `films/thecodeshinobi/fake-api-key-agent` | researching; waiting on the owner's OK of the run plan | runs, then script, then approval; renders on look v3 after Phase 0 |
| `make-the-tests-pass`, `one-skill-difference` | parked / on hold | — |
| Pilot formats (powers-of-ten zoom, exploded view) | ideas | add to `ideas.md`, run through the growth playbook, owner picks one (reel-tips D3) |

Rule for every video: approve the script before voice or render (`AWAITING APPROVAL` in `brief.md`), every on-screen claim has a dated source, nothing is uploaded by Claude.

---

## Owner decisions

| # | Question | Decision (owner, 2026-12-05) |
|---|---|---|
| D1 | Which fonts? | Inter for headlines and captions, JetBrains Mono for data, in 2D and 3D. Drop Charter, Helvetica Neue and DIN (not embeddable), Montserrat becomes a fallback. |
| D2 | HUD guide colour: ink or leak? | Ink, to keep "leak colour = leak" true. |
| D3 | Glow allowed? | Yes, on one lit thing per beat, never on text or the HUD. |
| D4 | HUD on by default for every new Short? | Yes. |
| D5 | Theme rotation: strict rotation, or pick per video? | Pick per video, Indigo unless there's a reason; Frost for light-themed topics. |

## Risks

The engine-upgrade and reel-tips risk lists still hold (Whisper on Hindi, text in 3D textures, ACE-Step tempo, library seekability, page weight, disk). One more: Phase 0 touches every v3 scene's CSS. The check is the side-by-side render of `_v3` and `_hud` before and after, plus `npm test`; the Shorts already published in the comic look don't use `.v3` and are not affected.
