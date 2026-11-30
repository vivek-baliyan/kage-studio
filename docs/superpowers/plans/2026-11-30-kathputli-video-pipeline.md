# Kathputli Video Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn a topic into an 8–12 minute Hindi Kathputli-style scripture explainer MP4. Claude does the research and writes the script, the owner approves it, and the rest (voice, music, render, package) is automatic.

**Architecture:**
- **Pure ES modules return SVG strings.** `renderVideoFrame(data, t)` takes the video's data and an absolute time `t` and returns one frame as SVG. That makes all the drawing, motion, camera and validation logic testable in plain Node.
- **A tiny static server plus headless Chrome over the DevTools Protocol** turns those strings into JPEG frames, and ffmpeg encodes them.
- **Python steps** (Kokoro voice, ACE-Step music) run in `uv` environments.
- **HyperFrames isn't used in v1.** The proven CDP capture is the renderer, and pages keep the `render(t)` contract so HyperFrames can host them later (spec §4).
- **A Claude Code skill** runs the whole thing and holds the owner-approval stop.

**Tech Stack:**
- Node 24 ESM with `node:test` and **no npm dependencies**
- Python 3.12 via `uv` (`kokoro>=0.9`, `soundfile`; ACE-Step 1.5 already in `tools/ACE-Step-1.5`)
- ffmpeg 9.1 and Google Chrome (headless)

**Spec:** `docs/superpowers/specs/2026-11-30-kathputli-video-pipeline-design.md` (read it first). The working reference code is in `spike/`:
- `spike/kathputli.html`: stage set and puppet drawing
- `spike/motion2-part.js`: tiered motion, IK, halo, petals, side cast, camera, captions
- `spike/fact-collage.html`: evidence scene
- `spike/render.mjs`: CDP capture
- `spike/tts_kokoro.py`: voice
- `spike/gen_music.py`: ACE-Step

Port from these. Don't rewrite them from scratch.

## Global Constraints

- **Output:** 1920×1080, 24 fps, H.264 `yuv420p`, AAC 192k. Each video is 8–12 minutes.
- **Language:** Hindi narration (Devanagari) throughout. Sanskrit verses are shown on screen, never spoken.
- **Licences:** Apache-2.0, MIT, CC0, CC-BY or OFL only, each listed in a `CREDITS` file per video. No CC-BY-NC material, and no MusicGen, XTTS or MMS-TTS.
- **No npm dependencies.** This Mac's npm auth token is expired, so use only `node:` built-ins. Python packages go through `uv`.
- **Look:** flat painted Kathputli, never 3D. The stage opening is `OL=360, OR=1560, FLOOR=820`. The booth spans x 260–1660.
- **Motion tiers** (spec §6, owner answers in §11):
  - Tier 1 is Parshuram, Ram, Vishnu, Shiva, Valmiki, Narada, Sita, Lakshman, Hanuman and Bharat. They always face the viewer and never hop, spin, turn their back, sit, fall, squash or move their lips.
  - Tier 2 is Ravan, kings and asuras: no hops or spins.
  - Tier 3 is the side cast: anything goes.
- **Captions:** each caption group stays on screen at least 1.8 s, and never less than its spoken length plus 0.6 s.
- **Loudness:** final mix at −14 LUFS ±1.
- **Close-ups never show black bars.** At camera scale > 1.4 the view must stay inside x 260–1660 and y 60–1076.
- **Citations:**
  - Valmiki Ramayana, Gita Press (Southern recension) numbering `Kanda.Sarga.Shloka`; note the Baroda critical-edition number when it differs.
  - Mahabharata: Gita Press numbering, critical edition noted.
  - Puranas: the Gita Press edition, with the recension named in the citation.
- **The owner approves the script** before any voice or render step runs.

## Review Focus

1. **Hindi words with attached punctuation.** For example `कहानी।`, `अपार,`, `रावण-संहार?`, and words with a nukta or conjuncts. The word lists from `script.md`, `timings.json` and the captions must line up one to one, or a mismatch must be reported clearly. → Task 3 (`splitWords`) and Task 9 test.
2. **The owner edits the script after `scenes.json` exists**, so an action points at a word that no longer exists. Expect a validator error naming the scene, the actor and the missing anchor, never a crash or a silently skipped action. → Task 3 test.
3. **A 12-minute render** (17,280 frames). String physics must step forward incrementally: one frame after a previous frame costs one frame of simulation, not a re-run from zero. Seeking backwards resets and re-simulates. → Task 5 test.
4. **Interrupted or repeated renders.** Leftover frames from a longer earlier run must never end up in the new MP4. → Task 7 test.
5. **A missing tool or model** (Chrome, ffmpeg, Kokoro weights, or no approved music cue for a mood). Expect a one-line error naming what's missing and how to get it. → Task 7, Task 9 and Task 10 tests.

---

## File structure

```
package.json                 {"type":"module","scripts":{"test":"node --test tests/"}}
.gitignore                   spike media, frames/, *.wav, *.mp4, .venv/, tools/ACE-Step-1.5/checkpoints, music-library/**/*.wav
src/kit/ease.js              timing + geometry helpers (pure)
src/kit/draw.js              colours, DEFS, mirror/zig/string/limb/hand/lids/eyes/head/torso/skirt
src/kit/stage-set.js         valance, post, curtain, backdrop, ledge, front cloth, diyas, drop curtain
src/script.js                parseScript(md), splitWords(text)
src/timeline.js              resolveAnchor, resolveActions, sceneSpans
src/moves.js                 MOVES registry (tiers + apply), composePose
src/physics.js               createStringPuppet (tier-3 hanging puppet, incremental)
src/cast/{parshuram,ravan,sutradhar,drummer,attendant}.js, src/cast/index.js
src/effects.js               halo, petals, cloth wipe, arrow-of-light, bow-breaks, halo-flash
src/camera.js                cameraAt, clampView
src/captions.js              captionGroups, renderCaptions
src/scene-stage.js           renderStage(scene, ctx, t)
src/scene-evidence.js        renderEvidence(scene, ctx, t)
src/frame.js                 renderVideoFrame(data, t) — picks the scene, wraps camera, captions
src/validate.js              validateVideo(data, {stage}) -> string[]
src/render/page.html         loads /src/frame.js, fetches the video data, exposes window.render(t)
src/render/capture.mjs       serve + CDP capture -> frames, encodeVideo
src/audio.mjs                buildMixArgs, measureLoudness, pickCues
src/package.mjs              toSrt, buildDescription, writeCredits, contactSheet
src/cli.mjs                  lines|validate|voice|music|render|mix|package|all <slug>
pipeline/voice.py            Kokoro Hindi narration + word timings
pipeline/music.py            ACE-Step cue generation into music-library/
music-library/moods.json, music-library/cues.json
.claude/skills/make-video/SKILL.md
tests/*.test.js, pipeline/test_voice.py
videos/<slug>/               script.md, research.md, scenes.json, lines.json, voice.wav, timings.json, mix.wav, frames/, video.mp4 …
```

**Data formats** (every task uses these names):
- `script.md`: Markdown. Sections are `## [story]`, `## [evidence]`, `## [question]` or `## [verdict]`. Each narration line is one line starting with `> `. In `[story]` sections every line is a rhymed couplet half, and its last word is the rhyme word (shown in gold).
- `lines.json`: `[{ "i": 0, "section": "story", "text": "सुनो सुनो, कथा पुरानी, आज सुनाएँ एक कहानी।" }]`
- `timings.json`: `[{ "text": "सुनो", "line": 0, "start": 2.6, "end": 3.074 }]`. Times are absolute video seconds, and the voice starts at `intro` (default 2.6 s).
- `scenes.json`:
  ```json
  { "slug": "parshuram-ravan", "intro": 2.6, "tail": 1.5,
    "scenes": [
      { "id": "s1", "type": "stage", "lines": [0, 1, 2], "music": "story-calm",
        "cast": [ { "id": "parshuram", "mark": 740 }, { "id": "ravan", "mark": 1250 },
                  { "id": "sutradhar" }, { "id": "drummer" }, { "id": "attendant", "mark": 575 } ],
        "actions": [ { "who": "parshuram", "move": "lower-in", "at": "सुनो#1", "offset": 0.4, "dur": 2.4 },
                     { "who": "parshuram", "move": "mudra", "args": { "name": "abhaya" }, "at": "कहानी।", "dur": 0.7 } ],
        "shots": [ { "at": "start", "shot": "wide" }, { "at": "फरसे", "shot": "push", "on": "parshuram" } ] },
      { "id": "e1", "type": "evidence", "lines": [5], "music": "evidence",
        "evidence": { "verse": "तपःस्वाध्यायनिरतं …", "citation": "वाल्मीकि रामायण (गीता प्रेस) 1.1.1",
                      "translation": "…", "highlight": "नारदं परिपप्रच्छ", "belief": "…", "text": "…" } } ] }
  ```
  An anchor `at` is a word as written in the scene's lines, with `#n` for its nth occurrence (1-based), or `start` / `end` of the scene.
- `research.md` must contain `## Sources`. Each claim cites in the form `[[वाल्मीकि रामायण (गीता प्रेस) 1.1.1]]`, and the validator matches `evidence.citation` against these bracketed strings.

---

### Task 1: Repo bootstrap and timing/geometry helpers

**Files:**
- Create: `package.json`, `.gitignore`, `src/kit/ease.js`
- Test: `tests/ease.test.js`

**Interfaces:**
- Produces:
  - `lerp(a,b,u)`, `clamp(x,a,b)`, `ease(u)` (smoothstep)
  - `win(t,a,b)` → 0..1
  - `bump(t,a,b)` → 0→1→0
  - `back(u)` (overshoot, c=1.7, returns 1 for u≥1)
  - `L2(p,q,u)`
  - `tremor(t,seed,amp=1)` → `[dx,dy]`
  - `step8(t)` → t floored to 1/8 s
  - `ik(sh,tg,side,ua=72,fa=66)` → `{e:[x,y],h:[x,y]}`, with the elbow on the outward side

- [ ] **Step 1:** `git init` in `/Users/user/Henry/kage`. Write `.gitignore` (list above) and `package.json` (`"type":"module"`, test script `node --test tests/`).
- [ ] **Step 2: Write the failing test** `tests/ease.test.js`:
```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { win, bump, back, ik, step8 } from '../src/kit/ease.js';
test('win clamps', () => { assert.equal(win(0,1,2),0); assert.equal(win(3,1,2),1); assert.equal(win(1.5,1,2),0.5); });
test('bump peaks mid-window', () => { assert.equal(bump(1.5,1,2),1); assert.equal(bump(2,1,2) < 1e-9, true); });
test('back overshoots then lands on 1', () => { assert.ok(Math.max(...[.6,.7,.8,.9].map(back)) > 1); assert.equal(back(1),1); });
test('ik reaches a reachable target, elbow outward', () => {
  const { e, h } = ik([0,0],[100,0],1); assert.ok(Math.hypot(h[0]-100,h[1]) < 1e-6);
  assert.ok(Math.abs(Math.hypot(e[0],e[1]) - 72) < 1e-6); });
test('ik clamps an unreachable target to arm length', () => { const { h } = ik([0,0],[1000,0],-1); assert.ok(Math.abs(Math.hypot(...h) - 137) < 1e-6); });
test('step8 quantises to 1/8 s', () => assert.equal(step8(1.37), 1.25));
```
- [ ] **Step 2b:** Run `npm test`. Expect FAIL (module not found). (`npm test` runs offline, so the npm auth problem doesn't matter.)
- [ ] **Step 3:** Implement `src/kit/ease.js`, porting `lerp…ik` from `spike/motion2-part.js`. Change `ik` to clamp the reach to `ua+fa-1` (137).
- [ ] **Step 4:** Run `npm test`. Expect PASS.
- [ ] **Step 5:** Commit: `git add -A && git commit -m "chore: bootstrap repo; feat: timing and IK helpers"`. Commit `docs/` and `spike/*.html|js|py|mjs` as reference; the media files are ignored.

### Task 2: Drawing kit and stage set

**Files:**
- Create: `src/kit/draw.js`, `src/kit/stage-set.js`
- Test: `tests/draw.test.js`

**Interfaces:**
- Produces (all return SVG strings):
  - from `draw.js`:
    - constants `W=1920,H=1080,OL=360,OR=1560,OT=330,FLOOR=820,RED,GOLD,SAFF,INK`
    - `DEFS` (the `<defs>` block with ids `mir`, `woodshade`, `spot`, `beam`, `bandhani`, `frontcloth`, `wood`, `cloth`, `glow`, `bl2`, `bl3`, `bl4`)
    - `mirror(x,y,r?)`, `zig(x0,x1,y,h?,step?,col?,w?)`, `string(x1,y1,x2,y2)`, `limb(sh,e,h,cloth)`
    - `hand(x,y,kind,skin,dir)` with `kind ∈ open|fist|abhaya|varada|tarjani|namaskar|dhyana|ashirvad`
    - `lids(cx,cy,lid,skin,idPrefix)`
    - `head(cx,cy,skin,{fierce,beard,crown,s})`, `torso(cx,top,base,trim)`, `skirt(id,w0,w1,h,base,band,phase,lag)`
  - from `stage-set.js`: `backdrop()`, `valance()`, `post(x)`, `curtain(side)`, `ledgeAndFront()`, `diyas()`, `dropCurtain(progress)` (0 = down, 1 = fully raised)

- [ ] **Step 1: Write the failing test** `tests/draw.test.js`:
```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { DEFS, hand, lids, head } from '../src/kit/draw.js';
import { dropCurtain } from '../src/kit/stage-set.js';
test('DEFS declares every pattern and filter the scenes use', () => {
  for (const id of ['mir','bandhani','frontcloth','cloth','wood','glow','bl2','bl3','bl4','spot','beam'])
    assert.match(DEFS, new RegExp(`id="${id}"`)); });
test('each mudra draws differently', () => {
  const k = ['open','fist','abhaya','varada','tarjani','namaskar','dhyana','ashirvad'].map(m => hand(0,0,m,'#e7a46a',1));
  assert.equal(new Set(k).size, k.length); assert.match(hand(0,0,'abhaya','#e7a46a',1), /#c4161c/); }); // kumkum dot
test('lids: 0 draws nothing, 1 draws a closed lash line', () => { assert.equal(lids(0,0,0,'#fff','p'), ''); assert.match(lids(0,0,1,'#fff','p'), /Q-20,1/); });
test('lid clip ids are unique per prefix', () => assert.notEqual(lids(0,0,.5,'#fff','a'), lids(0,0,.5,'#fff','b')));
test('raised drop curtain is fully above the opening', () => assert.match(dropCurtain(1), /translate\(0,-720\)/));
```
- [ ] **Step 2:** Run `npm test`. Expect FAIL.
- [ ] **Step 3:** Port the functions from `spike/kathputli.html` (lines 8–107 and the `DEFS` block) and `spike/motion2-part.js` (`skirt2` → `skirt`, `hand`, `lids`, `limb`). Add the missing mudras:
  - `varada`: open palm facing down, fingers down
  - `namaskar`: two palms joined
  - `ashirvad`: raised palm, slightly tilted
  - `fist`: a circle with a knuckle line

  Make `lids` take an `idPrefix`.
- [ ] **Step 4:** Run `npm test`. Expect PASS. Then visual check: `node -e "import('./src/kit/draw.js').then(m=>console.log(m.hand(50,50,'varada','#e7a46a',1)))"` and paste the output into an SVG viewer to eyeball the new mudras.
- [ ] **Step 5:** Commit: `feat: Kathputli drawing kit and stage set`.

### Task 3: Script parsing, anchors and scene timing

**Files:**
- Create: `src/script.js`, `src/timeline.js`
- Test: `tests/timeline.test.js`

**Interfaces:**
- Produces:
  - `parseScript(md) → [{i, section, text}]`
  - `splitWords(text) → string[]`: splits on whitespace only, so punctuation stays attached to its word
  - `resolveAnchor(at, scene, timings) → seconds`, which throws `Error("scene <id>: anchor '<at>' not found in its lines")`
  - `resolveActions(scene, timings) → [{who, move, args, t0, dur}]`, sorted by `t0`, where `t0 = anchor + (offset||0)` and `dur` defaults to 0.6
  - `sceneSpans(data, timings) → [{id, start, end}]`. Scene 0 starts at 0. Scene k starts 0.4 s before its first word. Each scene ends where the next begins, and the last ends `tail` after its final word.

- [ ] **Step 1: Write the failing test** `tests/timeline.test.js`:
```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { parseScript, splitWords } from '../src/script.js';
import { resolveAnchor, resolveActions, sceneSpans } from '../src/timeline.js';
const md = '# T\n## [story]\n> सुनो सुनो, कथा पुरानी, आज सुनाएँ एक कहानी।\n## [evidence]\n> न हुआ रावण-संहार?\n';
const T = [['सुनो',0,2.6],['सुनो,',0,3.07],['कथा',0,3.8],['पुरानी,',0,4.2],['आज',0,5.2],['सुनाएँ',0,5.4],['एक',0,6.0],['कहानी।',0,6.3],['न',1,8.0],['हुआ',1,8.2],['रावण-संहार?',1,8.5]]
  .map(([text,line,start]) => ({ text, line, start, end: start + 0.3 }));
test('parseScript keeps order and sections', () => assert.deepEqual(parseScript(md).map(l => l.section), ['story','evidence']));
test('splitWords keeps punctuation attached', () => assert.deepEqual(splitWords('न हुआ रावण-संहार?'), ['न','हुआ','रावण-संहार?']));
test('anchor #n picks nth occurrence', () => assert.equal(resolveAnchor('सुनो#1', { id:'s1', lines:[0] }, T), 2.6));
test('anchor matches the word as written, punctuation included', () => assert.equal(resolveAnchor('कहानी।', { id:'s1', lines:[0] }, T), 6.3));
test('missing anchor names scene and word', () =>
  assert.throws(() => resolveAnchor('परशुराम', { id:'s1', lines:[0] }, T), /scene s1: anchor 'परशुराम' not found/));
test('actions resolve with offset and default dur', () => assert.deepEqual(
  resolveActions({ id:'s1', lines:[0], actions:[{ who:'p', move:'blink', at:'कथा', offset:-0.2 }] }, T),
  [{ who:'p', move:'blink', args:{}, t0:3.6, dur:0.6 }]));
test('scene spans tile the timeline', () => assert.deepEqual(
  sceneSpans({ tail:1.5, scenes:[{ id:'a', lines:[0] },{ id:'b', lines:[1] }] }, T),
  [{ id:'a', start:0, end:7.6 },{ id:'b', start:7.6, end:10.3 }]));
```
- [ ] **Step 2:** Run `npm test`. Expect FAIL.
- [ ] **Step 3:** Implement both files. Note that `resolveAnchor` handles `start` and `end` against `sceneSpans`, so it receives the spans through an optional 4th argument `spans`.
- [ ] **Step 4:** Run `npm test`. Expect PASS.
- [ ] **Step 5:** Commit: `feat: script parsing, word anchors, scene spans`.

### Task 4: Move registry with tier rules

**Files:**
- Create: `src/moves.js`
- Test: `tests/moves.test.js`

**Interfaces:**
- **Pose** (shared with Tasks 6–8):
  ```
  {x, y, sway, tilt, expr:'calm'|'raudra'|'dhyana'|'smile'|'sorrow', lid,
   R:{at:[lx,ly], kind}, L:{at:[lx,ly], kind}, prop:{kind:'axe'|'sword'|'bow'|null, angle},
   halo, fire, calmGlow, shake, visible, effects:[{kind, t0}]}
  ```
  `at` is local to the waist.
- `MOVES[name] = { tiers:number[], apply(pose, t, a) → pose }`, where `a = {t0, dur, args}`.
- `composePose(base, actions, t) → pose`. It applies the actions in `t0` order, each move only once `t ≥ t0`, and blends with `ease` across `[t0, t0+dur]`.
- Moves, with tiers:
  - `[1,2,3]`: `blink`, `close-eyes` (three 8-fps steps), `tilt` (args.deg, clamped to ±10 for tier 1), `expression` (args.name; a swap, not a blend), `mudra` (args.name, args.hand R|L), `raise-prop`, `set-down-prop`, `lower-in`, `glide-slow` (args.to, a speed of at most 120 px/s), `draw-bow`, `release-arrow`, `effect` (args.kind arrow-of-light | bow-breaks | halo-flash | petals), `halo-lit`, `aura-fire`, `calm-glow`, `nod`
  - `[2,3]`: `glide`, `advance`, `brandish`, `laugh`
  - `[3]`: `hop-in`, `hop`, `twirl`, `dance-phrase`, `drum`, `roll`, `big-hit`, `whisk`, `speak`, `gasp`, `cower`, `cheer`, `namaskar-bow`, `turn-back`, `sit`

- [ ] **Step 1: Write the failing test** `tests/moves.test.js`:
```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { MOVES, composePose } from '../src/moves.js';
const base = { x:740, y:590, sway:0, tilt:0, expr:'calm', lid:0, R:{at:[70,-20],kind:'open'}, L:{at:[-85,-25],kind:'open'}, prop:{kind:'axe',angle:-80}, halo:0, fire:0, calmGlow:0, shake:0, visible:true, effects:[] };
test('tier-3-only moves', () => { for (const m of ['hop','twirl','turn-back','sit','speak']) assert.deepEqual(MOVES[m].tiers, [3]); });
test('every move is registered with a tier list', () => { for (const [n, m] of Object.entries(MOVES)) assert.ok(m.tiers.length && typeof m.apply === 'function', n); });
test('mudra lands after its duration and not before', () => {
  const acts = [{ who:'p', move:'mudra', args:{ name:'abhaya' }, t0:6, dur:0.7 }];
  assert.equal(composePose(base, acts, 5.9).R.kind, 'open'); assert.equal(composePose(base, acts, 7).R.kind, 'abhaya'); });
test('lower-in starts above the opening', () => assert.ok(composePose(base, [{ move:'lower-in', args:{}, t0:3, dur:2.4 }], 2.9).y < 0));
test('glide-slow never exceeds 120 px/s', () => {
  const a = [{ move:'glide-slow', args:{ to:1240 }, t0:0, dur:1 }];
  assert.ok(composePose(base, a, 1).x - base.x <= 120 + 1e-6); });
test('tier-1 tilt is clamped to 10°', () => assert.equal(composePose(base, [{ move:'tilt', args:{ deg:25 }, t0:0, dur:0.1 }], 1).tilt, 10));
test('close-eyes reaches lid 1 in three steps', () => {
  const a = [{ move:'close-eyes', args:{}, t0:0, dur:0.375 }];
  assert.deepEqual([0.01,0.13,0.26,0.4].map(t => composePose(base, a, t).lid), [1/3, 2/3, 1, 1]); });
```
- [ ] **Step 2:** Run `npm test`. Expect FAIL.
- [ ] **Step 3:** Implement `src/moves.js`. Take the behaviour of the tier-1 and tier-2 moves from `poseP`/`poseR` in `spike/motion2-part.js` (abhaya target `[100,-170]`, tarjani `[150,-120]`, dhyana `[18,-8]`, axe raise `[-115,-215]` with `back()`). `glide-slow` uses `to` but caps the distance at `120*dur`. `tilt` clamps to ±10 when `args.tier===1`; `composePose` passes the actor's tier in `args.tier`.
- [ ] **Step 4:** Run `npm test`. Expect PASS.
- [ ] **Step 5:** Commit: `feat: tiered move registry and pose composition`.

### Task 5: Incremental string physics for tier-3 puppets

**Files:**
- Create: `src/physics.js`
- Test: `tests/physics.test.js`

**Interfaces:**
- Produces `createStringPuppet({stand, barY, ua=72, fa=66}) → { at(t, controlFn) → state }`.
  - `controlFn(t) → {x, y, aL:[dx,dy], aR:[dx,dy]}`.
  - `state = {R:{x,y}, rot, squash, arms:[{s, e:{x,y}, h:{x,y}}]}`.
  - Fixed step `1/240`. Seeking forward steps only the gap; seeking backward resets to t=0.

- [ ] **Step 1: Write the failing test** `tests/physics.test.js`:
```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { createStringPuppet } from '../src/physics.js';
const ctl = t => ({ x:150, y:320 - 70*Math.max(0, Math.sin(t*3)), aL:[-110,320], aR:[110,320] });
test('deterministic: same t gives same state, forward or after rewind', () => {
  const p = createStringPuppet({ stand:790, barY:320 }); const a = JSON.stringify(p.at(5, ctl)); p.at(9, ctl);
  assert.equal(JSON.stringify(p.at(5, ctl)), a); });
test('incremental: one frame after t=599.96 is fast', () => {
  const p = createStringPuppet({ stand:790, barY:320 }); p.at(599.96, ctl);
  const t0 = performance.now(); p.at(600, ctl); assert.ok(performance.now() - t0 < 5); });
test('puppet never sinks below its floor', () => {
  const p = createStringPuppet({ stand:790, barY:320 }); for (let t = 0; t < 4; t += 1/24) assert.ok(p.at(t, ctl).R.y <= 790 + 1e-9); });
```
- [ ] **Step 2:** Run `npm test`. Expect FAIL.
- [ ] **Step 3:** Port `newS`, `stick`, `integ`, `shS`, `stepS` and `simulate` from `spike/motion2-part.js` into a closure. Keep its constants: gravity 2400, damping 0.99/0.985, 8 constraint iterations, squash spring 220/9.
- [ ] **Step 4:** Run `npm test`. Expect PASS.
- [ ] **Step 5:** Commit: `feat: incremental string physics for side cast`.

### Task 6: Cast modules

**Files:**
- Create: `src/cast/parshuram.js`, `src/cast/ravan.js`, `src/cast/sutradhar.js`, `src/cast/drummer.js`, `src/cast/attendant.js`, `src/cast/index.js`
- Test: `tests/cast.test.js`

**Interfaces:**
- Each cast module exports a default `{ id, tier, name, base(mark) → Pose, draw(pose, t, ctx) → svg }`.
  - `ctx = {speaking:boolean, beatT:number, events:{wrath:boolean, accent:number|null}}`
  - Tier-3 modules also export `control(t, ctx) → controlFn output` and hold a `createStringPuppet` instance.
- `src/cast/index.js` exports `CAST` (id → module) and `tierOf(id)`.
- Tiers: parshuram 1, ravan 2, sutradhar 3, drummer 3, attendant 3.

- [ ] **Step 1: Write the failing test** `tests/cast.test.js`:
```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { CAST, tierOf } from '../src/cast/index.js';
test('tiers', () => assert.deepEqual(['parshuram','ravan','sutradhar','drummer','attendant'].map(tierOf), [1,2,3,3,3]));
test('tier-1 draw never contains a back view or open mouth', () => {
  const p = CAST.parshuram; const svg = p.draw(p.base(740), 10, { speaking:true, beatT:0, events:{} });
  assert.doesNotMatch(svg, /data-part="back-head"|data-part="mouth-open"/); });
test('sutradhar opens his mouth only while speaking, on 8 fps', () => {
  const s = CAST.sutradhar, pose = s.base(150);
  assert.match(s.draw(pose, 3.0, { speaking:true, beatT:0, events:{} }), /data-part="mouth-open"/);
  assert.doesNotMatch(s.draw(pose, 3.0, { speaking:false, beatT:0, events:{} }), /data-part="mouth-open"/); });
test('every cast drawing is a non-empty svg fragment', () => {
  for (const c of Object.values(CAST)) assert.ok(c.draw(c.base(800), 5, { speaking:false, beatT:0, events:{} }).length > 200, c.id); });
```
- [ ] **Step 2:** Run `npm test`. Expect FAIL.
- [ ] **Step 3:** Port `drawP`, `drawR`, `sutradhar`, `drummer` and `attendant` from `spike/motion2-part.js`.
  - Each one draws from the `Pose` it's given; hard-coded times are gone.
  - Tag parts with `data-part` (`mouth-open`, `back-head`, `halo`).
  - The drummer reads `ctx.events.wrath` for its roll and `ctx.events.accent` for its big hit. The attendant flinches on `wrath`.
- [ ] **Step 4:** Run `npm test`. Expect PASS.
- [ ] **Step 5:** Commit: `feat: first cast (Parshuram, Ravan, sutradhar, drummer, attendant)`.

### Task 7: Effects, camera, captions, stage scene, and frame capture

**Files:**
- Create: `src/effects.js`, `src/camera.js`, `src/captions.js`, `src/scene-stage.js`, `src/frame.js`, `src/render/page.html`, `src/render/capture.mjs`
- Test: `tests/stage.test.js`, `tests/capture.test.js`

**Interfaces:**
- Consumes: `composePose` (Task 4), `resolveActions` and `sceneSpans` (Task 3), `CAST` (Task 6), the kit (Task 2).
- Produces:
  - `halo(cx,cy,t,pose)`, `petals(t,t0,t1,cx)`, `clothWipe(t,cuts)`, `effectSvg(kind,t,t0,from,to)`
  - `cameraAt(shots, subjects, t) → {s,fx,fy,blur}`. `shots` are resolved as `[{t, shot, on?, tier?}]`, `subjects` is `{id:[x,y]}`, and shot kinds are `wide`, `push`, `follow`, `close`, `crash`, `locked`. `crash` is refused (falls back to `push`) when `on` names a tier-1 actor. `push` and `close` use scale ≥ 1.7, so the subject fills at least a third of the frame height.
  - `clampView(cam)`
  - `captionGroups(lines, timings) → [{show, hide, lines:[[{text,start,end,rhyme}]]}]`, where `hide = max(show+1.8, lastWordEnd+0.6)` and is never later than the next group's `show`. A story section makes two-line groups; the others make one line each. `rhyme` is true on the last word of a story line.
  - `renderCaptions(groups, t)`
  - `renderStage(scene, ctx, t)`
  - `renderVideoFrame(data, t)`, where `data = {scenes, lines, timings, spans}` → full `<svg>` string
  - `captureFrames({root, slug, fps, from, to, outDir}) → count`
  - `encodeVideo({framesDir, fps, audio?, out})`

- [ ] **Step 1: Write the failing tests** `tests/stage.test.js`:
```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { cameraAt, clampView } from '../src/camera.js';
import { captionGroups } from '../src/captions.js';
test('close-ups never show outside the booth', () => {
  for (const fx of [0, 300, 960, 1700]) { const c = clampView({ s:2, fx, fy:100, blur:3 });
    assert.ok(c.fx - 960/c.s >= 260 - 1e-6 && c.fx + 960/c.s <= 1660 + 1e-6 && c.fy - 540/c.s >= 60 - 1e-6); } });
test('crash zoom is refused on a tier-1 subject', () =>
  assert.equal(cameraAt([{ t:0, shot:'crash', on:'parshuram', tier:1 }], { parshuram:[740,590] }, 0.1).s < 2.2, true));
test('close shots fill a third of the frame', () => assert.ok(cameraAt([{ t:0, shot:'close', on:'ravan', tier:2 }], { ravan:[1250,590] }, 0.5).s >= 1.7));
test('caption groups hold at least 1.8 s', () => {
  const lines = [{ i:0, section:'evidence', text:'न' }], timings = [{ text:'न', line:0, start:5, end:5.2 }];
  const g = captionGroups(lines, timings); assert.ok(g[0].hide - g[0].show >= 1.8); });
test('rhyme flag only on story line endings', () => {
  const lines = [{ i:0, section:'story', text:'कथा पुरानी,' }], timings = [{ text:'कथा', line:0, start:1, end:1.2 }, { text:'पुरानी,', line:0, start:1.2, end:1.6 }];
  assert.deepEqual(captionGroups(lines, timings)[0].lines[0].map(w => w.rhyme), [false, true]); });
```
  And `tests/capture.test.js`, which needs Chrome and is skipped when it's absent:
```js
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { captureFrames } from '../src/render/capture.mjs';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
test('capture writes exactly the requested frames and clears stale ones', { skip: !existsSync(CHROME) }, async () => {
  const out = 'videos/_test/frames'; mkdirSync(out, { recursive:true }); writeFileSync(`${out}/9999.jpg`, 'stale');
  const n = await captureFrames({ root: process.cwd(), slug:'_test', fps:24, from:0, to:0.125, outDir: out, test:true });
  assert.equal(n, 3); assert.deepEqual(readdirSync(out).sort(), ['0000.jpg','0001.jpg','0002.jpg']); });
test('missing Chrome gives a one-line actionable error', async () =>
  assert.rejects(captureFrames({ chrome:'/nope', root:'.', slug:'_test', fps:24, from:0, to:0.1, outDir:'videos/_test/f2' }), /Chrome not found at \/nope/));
```
- [ ] **Step 2:** Run `npm test`. Expect FAIL.
- [ ] **Step 3:** Implement the files.
  - **Port:** `halo`, `petals`, `clothWipe` and `camera`/`clamp` from `spike/motion2-part.js`, and the capture loop from `spike/render.mjs`.
  - **Capture changes:**
    - serve `root` with `node:http`, so ES modules load
    - open `src/render/page.html?slug=…` (`?test=1` draws a plain frame whose colour changes with `t`)
    - empty `outDir` first, number frames from `0000`
    - check that `chrome` exists, or throw `Chrome not found at <path>`
  - **Stage composition:** `renderStage` composes, back to front:
    1. backdrop, with blur from the camera
    2. beam
    3. actors (clipped to `#opening`), each `draw(composePose(base(mark), myActions, t))`, with tier-3 actors drawn through their puppet
    4. effects
    5. drop curtain (only in the first scene, rising 0.6–2.4 s)
    6. curtains, drummer, valance, posts, ledge, diyas, sutradhar
  - **Events:** `ctx.events.wrath` is true while any tier-1 actor has `expr==='raudra'`. `accent` is the `t0` of the last `effect`, `big-hit` or `aura-fire` action.
  - **Frame:** `renderVideoFrame` picks the scene from `spans`, wraps it in the camera transform, and adds the cloth wipe at scene boundaries and the captions.
- [ ] **Step 4:** Run `npm test`. Expect PASS.
- [ ] **Step 5: Acceptance, reproducing the spike.** Write `videos/_spike/` with `script.md` holding the three test lines, a `lines.json`, a `timings.json` converted from `spike/timings.json` (add `text` and `line`), and a `scenes.json` that recreates `spike/kathputli-dignified.mp4`. Then:
  - `node -e "import('./src/render/capture.mjs').then(async m=>{await m.captureFrames({root:process.cwd(),slug:'_spike',fps:24,from:0,to:17.5,outDir:'videos/_spike/frames'});await m.encodeVideo({framesDir:'videos/_spike/frames',fps:24,out:'videos/_spike/video.mp4'})})"
  - `ffmpeg -i videos/_spike/video.mp4 -vf "fps=2,scale=320:-1,tile=7x5" -frames:v 1 videos/_spike/contact.jpg`
  - Look at it next to `spike/k2_full_sheet.jpg`. Expect the same beats.
- [ ] **Step 6:** Commit: `feat: stage scene, camera, captions, effects, frame capture`.

### Task 8: Evidence scene

**Files:**
- Create: `src/scene-evidence.js`
- Modify: `src/frame.js` (route `type:'evidence'`)
- Test: `tests/evidence.test.js`

**Interfaces:**
- Produces `renderEvidence(scene, ctx, t)` with `ctx = {start, end}`.
- Timeline relative to the scene start:
  - palm leaf slides in by 0.6 s
  - highlighter sweeps over `highlight` from 1.0–1.8 s
  - citation tag drops at 1.2 s
  - translation card at 2.0 s
  - belief card at 3.0 s, struck through at 3.6 s
  - text card at 4.4 s
  - vermilion circle draws on from 5.0–5.8 s
- Port the layout from `spike/fact-collage.html`, with colours from `src/kit/draw.js` and the font `Kohinoor Devanagari`.

- [ ] **Step 1: Write the failing test** `tests/evidence.test.js`:
```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { renderEvidence } from '../src/scene-evidence.js';
const sc = { id:'e1', type:'evidence', evidence:{ verse:'नारदं परिपप्रच्छ वाल्मीकिर्मुनिपुङ्गवम्', citation:'वाल्मीकि रामायण (गीता प्रेस) 1.1.1', translation:'…', highlight:'नारदं परिपप्रच्छ', belief:'क', text:'ख' } };
test('citation text is printed verbatim', () => assert.ok(renderEvidence(sc, { start:0, end:9 }, 8).includes('वाल्मीकि रामायण (गीता प्रेस) 1.1.1')));
test('belief card is not struck before 3.6 s, struck after', () => {
  assert.doesNotMatch(renderEvidence(sc, { start:0, end:9 }, 3.5), /data-part="strike"/);
  assert.match(renderEvidence(sc, { start:0, end:9 }, 3.7), /data-part="strike"/); });
test('highlight text must be inside the verse', () => assert.throws(() => renderEvidence({ ...sc, evidence:{ ...sc.evidence, highlight:'नहीं' } }, { start:0, end:9 }, 1), /highlight 'नहीं' is not in the verse/));
```
- [ ] **Step 2:** Run `npm test`. Expect FAIL.
- [ ] **Step 3:** Implement `renderEvidence` as SVG: use `<text>`/`<tspan>` and draw the highlight as a rect behind the tspan. Since `foreignObject` isn't used, the highlight is a separate `<text>` run measured by character count.
- [ ] **Step 4:** Run `npm test`. Expect PASS. Then capture one frame at `t=start+6` with the `_spike` data plus an evidence scene, and eyeball it against `spike/fact.png`.
- [ ] **Step 5:** Commit: `feat: evidence collage scene`.

### Task 9: Voice (Kokoro Hindi) with word timings

**Files:**
- Create: `pipeline/voice.py`, `pipeline/test_voice.py`, `pipeline/lexicon.json` (start: `{"परशुराम": "परशुराम", "शिव धनुष": "शिव-धनुष"}`)
- Test: `pipeline/test_voice.py` (stdlib `unittest`)

**Interfaces:**
- Consumes `videos/<slug>/lines.json`.
- Produces `videos/<slug>/voice.wav` (24 kHz mono) and `timings.json` with absolute times (`intro` from `scenes.json`, default 2.6).
- Python functions:
  - `spread_words(text, start, dur) → [{"text","start","end"}]`, weighted by character length
  - `apply_lexicon(text, lex) → str`, which changes only the spoken form; timings keep the written word
  - `phrases(line) → [str]`, split after commas
  - `main(slug, voice="hm_omega", speed=0.92)`
- Pauses: 0.16 s after a comma, 0.45 s after a line, 0.8 s at a section change.

- [ ] **Step 1: Write the failing test** `pipeline/test_voice.py`:
```python
import unittest
from voice import spread_words, apply_lexicon, phrases
class T(unittest.TestCase):
    def test_spread_covers_duration_in_order(self):
        w = spread_words("न हुआ रावण-संहार?", 10.0, 2.0)
        self.assertEqual([x["text"] for x in w], ["न", "हुआ", "रावण-संहार?"])
        self.assertAlmostEqual(w[0]["start"], 10.0); self.assertAlmostEqual(w[-1]["end"], 12.0)
        self.assertTrue(all(a["end"] <= b["start"] + 1e-9 for a, b in zip(w, w[1:])))
    def test_lexicon_changes_spoken_text_only(self):
        self.assertEqual(apply_lexicon("शिव धनुष टूटा", {"शिव धनुष": "शिव-धनुष"}), "शिव-धनुष टूटा")
    def test_phrases_split_after_commas(self):
        self.assertEqual(phrases("सुनो सुनो, कथा पुरानी, आज सुनाएँ"), ["सुनो सुनो,", "कथा पुरानी,", "आज सुनाएँ"])
if __name__ == "__main__": unittest.main()
```
- [ ] **Step 2:** Run `cd pipeline && uv run --python 3.12 python -m unittest test_voice -v`. Expect FAIL.
- [ ] **Step 3:** Implement `pipeline/voice.py`, porting from `spike/tts_kokoro.py`.
  - Run it with `uv run --python 3.12 --with "kokoro>=0.9" --with soundfile python pipeline/voice.py <slug>`.
  - Import `kokoro` only inside `main`, so the unit tests run without it.
  - If `espeak-ng` is missing, exit with `espeak-ng missing: brew install espeak-ng`.
  - Check that the number of words in `timings.json` equals the total `splitWords` count over `lines.json`, or exit with the line number where they differ.
- [ ] **Step 4:** Run the tests. Expect PASS. Then run it on `_spike`, check that the `timings.json` word count is 23, and listen to `voice.wav` (owner).
- [ ] **Step 5:** Commit: `feat: Kokoro Hindi voice with word timings`.

### Task 10: Music library and mix

**Files:**
- Create: `pipeline/music.py`, `music-library/moods.json`, `music-library/cues.json` (`[]`), `src/audio.mjs`
- Test: `tests/audio.test.js`

**Interfaces:**
- `moods.json` maps each mood to an ACE-Step caption. Moods: `story-calm`, `story-tension`, `wrath`, `evidence`, `reveal`, `outro`. Take the captions from `spike/gen_music.py`; `evidence` is a quiet tanpura and harmonium bed.
- `pipeline/music.py --mood <m> --takes 3 --duration 120` writes `music-library/<m>/<n>.wav` and appends `{id, mood, file, approved:false}` to `cues.json`. Run it with `uv run --project tools/ACE-Step-1.5 python pipeline/music.py …`.
- `pickCues(scenes, spans, cues, prevVideoCueIds=[]) → [{file, start, end}]`. Each scene gets an approved cue of its mood. It never uses the same cue in two scenes in a row, and prefers cues not used in the previous video. Neighbouring scenes with the same mood continue one cue.
- `buildMixArgs({voice, cues, duration, out}) → string[]`, using the ffmpeg filter graph from the spike: voice gain ×1.6, sidechain threshold 0.04 ratio 6, music gain ×0.8, 0.6 s fades, a 0.4 s crossfade between cues, and the limiter at 0.95, then `loudnorm=I=-14:TP=-1.5:LRA=11`.
- `measureLoudness(file) → number` (integrated LUFS).

- [ ] **Step 1: Write the failing test** `tests/audio.test.js`:
```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { pickCues, buildMixArgs, parseLoudness } from '../src/audio.mjs';
const cues = [{ id:'a', mood:'story-calm', file:'a.wav', approved:true }, { id:'b', mood:'story-calm', file:'b.wav', approved:true }, { id:'c', mood:'evidence', file:'c.wav', approved:false }];
test('no approved cue for a mood is a clear error', () =>
  assert.throws(() => pickCues([{ id:'e1', music:'evidence' }], [{ id:'e1', start:0, end:5 }], cues), /no approved music cue for mood 'evidence'.*pipeline\/music\.py --mood evidence/));
test('same mood in adjacent scenes continues one cue', () => {
  const r = pickCues([{ id:'s1', music:'story-calm' }, { id:'s2', music:'story-calm' }], [{ id:'s1', start:0, end:5 }, { id:'s2', start:5, end:9 }], cues);
  assert.equal(r.length, 1); assert.deepEqual([r[0].start, r[0].end], [0, 9]); });
test('prefers cues not used last video', () =>
  assert.equal(pickCues([{ id:'s1', music:'story-calm' }], [{ id:'s1', start:0, end:5 }], cues, ['a'])[0].file, 'b.wav'));
test('mix ends with loudnorm to -14', () => assert.match(buildMixArgs({ voice:'v.wav', cues:[{ file:'a.wav', start:0, end:5 }], duration:5, out:'m.wav' }).join(' '), /loudnorm=I=-14/));
test('parses ffmpeg ebur128 summary', () => assert.equal(parseLoudness('  Integrated loudness:\n    I:         -14.3 LUFS\n'), -14.3));
```
- [ ] **Step 2:** Run `npm test`. Expect FAIL.
- [ ] **Step 3:** Implement `src/audio.mjs` and `pipeline/music.py` (port `spike/gen_music.py`; its `--duration` maps to ACE-Step's `duration`).
- [ ] **Step 4:** Run `npm test`. Expect PASS. Then generate three takes for `story-calm` and `evidence`, copy `spike/music_takes/puppetshow/*.wav` in as the first `story-calm` cue, and ask the owner to listen and approve. The CLI flips `approved` with `node src/cli.mjs approve-cue <id>`.
- [ ] **Step 5:** Commit: `feat: music cue library and loudness-normalised mix` (wav files stay git-ignored).

### Task 11: Validator, packaging and CLI

**Files:**
- Create: `src/validate.js`, `src/package.mjs`, `src/cli.mjs`
- Test: `tests/validate.test.js`, `tests/package.test.js`

**Interfaces:**
- `validateVideo(data, {stage:'pre-voice'|'post-voice', research, previousOpening}) → string[]`. Each error is one human-readable line. It checks:
  1. every `cast[].id` is in `CAST`
  2. every action's `who` is in that scene's cast and its `move` exists
  3. `move.tiers` includes the actor's tier, giving `"<scene>: <who> (tier N) cannot use move '<move>'"`
  4. every `evidence.citation` appears as `[[…]]` in `research.md`
  5. *post-voice only:* every anchor resolves, and every caption group holds for at least max(1.8, spoken + 0.6) s
  6. the first scene's first action differs from `previousOpening` (the newest other video's)
  7. there are at least 4 distinct shot kinds in the video
  8. *post-voice only:* the total length is 8–12 min, reported as a warning line prefixed `warn:`
- `toSrt(groups) → string` (`HH:MM:SS,mmm`, taking the `captionGroups` output), `buildDescription(researchMd, title) → string` (summary plus the `## Sources` section verbatim), `writeCredits(slug)`, `contactSheet(slug)`.
- `cli.mjs` commands:
  - `lines <slug>`: `script.md` → `lines.json`
  - `validate <slug> [--post]`
  - `voice <slug>`
  - `render <slug>`: capture → `video-silent.mp4`
  - `mix <slug>`
  - `package <slug>`: mux, srt, description, credits, contact sheet, loudness check at −14 ±1 or exit 1
  - `all <slug>`: voice → validate --post → render → mix → package
  - `approve-cue <id>`

  Exit code is 1 on any validation error.

- [ ] **Step 1: Write the failing tests** `tests/validate.test.js`:
```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { validateVideo } from '../src/validate.js';
const mk = (actions, extra = {}) => ({ data:{ scenes:[{ id:'s1', type:'stage', lines:[0], cast:[{ id:'parshuram' }, { id:'drummer' }], actions, shots:[{ at:'start', shot:'wide' }, { at:'start', shot:'push' }, { at:'start', shot:'follow' }, { at:'start', shot:'close' }] }], ...extra }, research:'' });
test('tier-1 actor cannot hop', () => { const { data, research } = mk([{ who:'parshuram', move:'hop', at:'start' }]);
  assert.ok(validateVideo(data, { stage:'pre-voice', research }).includes("s1: parshuram (tier 1) cannot use move 'hop'")); });
test('tier-3 actor can hop', () => { const { data, research } = mk([{ who:'drummer', move:'hop', at:'start' }]);
  assert.deepEqual(validateVideo(data, { stage:'pre-voice', research }).filter(e => !e.startsWith('warn:')), []); });
test('citation must exist in research.md', () => {
  const data = { scenes:[{ id:'e1', type:'evidence', lines:[0], evidence:{ citation:'वाल्मीकि रामायण (गीता प्रेस) 1.1.1', verse:'x', highlight:'x' } }] };
  assert.ok(validateVideo(data, { stage:'pre-voice', research:'## Sources\n' }).some(e => /e1: citation .*1\.1\.1.* not found in research\.md/.test(e))); });
test('fewer than 4 shot kinds is an error', () => { const { data, research } = mk([]); data.scenes[0].shots = [{ at:'start', shot:'wide' }];
  assert.ok(validateVideo(data, { stage:'pre-voice', research }).some(e => /at least 4 camera shot kinds/.test(e))); });
```
  And `tests/package.test.js`:
```js
import test from 'node:test'; import assert from 'node:assert/strict';
import { toSrt, buildDescription } from '../src/package.mjs';
test('srt timestamps and numbering', () => assert.equal(
  toSrt([{ show:2.6, hide:4.4, lines:[[{ text:'सुनो' }, { text:'सुनो,' }]] }]),
  '1\n00:00:02,600 --> 00:00:04,400\nसुनो सुनो,\n'));
test('description carries the sources section verbatim', () =>
  assert.match(buildDescription('# x\n## Sources\n- [[वाल्मीकि रामायण (गीता प्रेस) 1.1.1]]\n', 'T'), /## Sources\n- \[\[वाल्मीकि रामायण \(गीता प्रेस\) 1\.1\.1\]\]/));
```
- [ ] **Step 2:** Run `npm test`. Expect FAIL.
- [ ] **Step 3:** Implement `validate.js`, `package.mjs` and `cli.mjs`.
  - `CREDITS` lists: Kokoro-82M (Apache-2.0), ACE-Step 1.5 (MIT), Kohinoor Devanagari (system font, used for on-screen text), plus any `music-library` CC0 or CC-BY entries named in `cues.json`, and "Motion and camera rules adapted from lemo-opuscar (MIT)".
- [ ] **Step 4:** Run `npm test`. Expect PASS. Then `node src/cli.mjs all _spike`: expect `videos/_spike/video.mp4`, `captions.srt`, `description.md`, `CREDITS` and `contact.jpg`, with loudness reported within −14 ±1.
- [ ] **Step 5:** Commit: `feat: validator, packaging, CLI`.

### Task 12: The make-video skill (research → script → approval → run)

**Files:**
- Create: `.claude/skills/make-video/SKILL.md`
- Test: a dry run of the skill on a small topic (Step 4)

**Interfaces:**
- Consumes everything above through `node src/cli.mjs …`.
- The skill text must fix the following.

  **Research (`research.md`):**
  - Fetch the actual texts with WebFetch from Sanskrit and public-domain sources, and save each excerpt you quote under `videos/<slug>/sources/`.
  - Every claim gets `[[<text> (गीता प्रेस) K.S.Sh]]`, with the critical-edition number in parentheses when it differs.
  - Mark each claim **textual** or **interpretive/popular**.
  - **Never quote a verse that isn't in a saved source file.**

  **Script (`script.md`):**
  - 8–12 minutes of narration, about 1,150–1,700 Hindi words at Kokoro speed 0.92.
  - Section order: `[question]`, `[story]` (couplets), `[evidence]` (prose, one evidence scene per cited verse), `[verdict]`, `[story]` (closing couplet).

  **Scenes (`scenes.json`):**
  - Follow the format in this plan and the tier rules.
  - At least one `lower-in` or curtain reveal for each tier-1 entrance.
  - Battles follow the gesture-plus-effects rule: tier-1 `draw-bow`/`release-arrow` plus `effect`, while opponents do `cower`/`gasp`/`brandish`.

  **Steps:**
  1. Run `node src/cli.mjs lines <slug>` and `node src/cli.mjs validate <slug>`, and fix until clean.
  2. **Stop.** Show the owner `script.md` and the claim list from `research.md`, and wait. If the owner edits `script.md`, rerun `lines` and rebuild `scenes.json` anchors, then validate.
  3. On approval, run `node src/cli.mjs all <slug>`, then show `contact.jpg` and the video path.
  4. **New characters:** if the script needs a character not in `CAST`, first render one approval frame (`node src/cli.mjs still <slug> <scene> <t>`) and ask the owner before using it.

- [ ] **Step 1:** Write `SKILL.md` with the content above. Use frontmatter `name: make-video` and a description that says when it triggers ("make a video about …").
- [ ] **Step 2:** Add `still <slug> <sceneId> <t>` to `cli.mjs` (capture one frame to `videos/<slug>/still.png`), and a test that the command exits 1 with `unknown scene` for a bad id.
- [ ] **Step 3:** Run `npm test`. Expect PASS.
- [ ] **Step 4: Dry run** on the topic "Who first told Valmiki the story of Ram?" (Bala Kanda 1.1). Expect the skill to stop at approval with a cited script and a clean `validate`. Don't render; the owner judges the script quality.
- [ ] **Step 5:** Commit: `feat: make-video skill with approval stop`.

### Task 13: First real video: "Why didn't Parshuram kill Ravan?"

**Files:**
- Create: `videos/parshuram-ravan/*`, plus new cast modules the script needs, each in `src/cast/` with a test line added to `tests/cast.test.js`. Likely candidates: `ram` (tier 1), `kartavirya` (tier 2), `vishnu` (tier 1).

- [ ] **Step 1:** Run the make-video skill on the topic. Each new character gets an approval still before it's used.
- [ ] **Step 2:** Owner approval of the script. This is a hard stop.
- [ ] **Step 3:** `node src/cli.mjs all parshuram-ravan`. Expect all quality gates to pass: validator clean, length 8–12 min, loudness −14 ±1, no black bars (by construction plus the contact-sheet look).
- [ ] **Step 4:** Owner watches the full video. Note any fixes as follow-up tasks; don't patch them silently.
- [ ] **Step 5:** Commit the code and cast changes (media stays ignored): `feat: first video — parshuram-ravan`.
