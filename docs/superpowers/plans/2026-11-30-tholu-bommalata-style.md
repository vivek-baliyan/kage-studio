# Tholu Bommalata Style Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A video can set `"style": "tholu"` and render its stage scenes as an Andhra leather shadow-puppet show, with its own music. Videos without `style` render exactly as today.

**Architecture:**
- A style registry chooses the stage renderer, cast, SVG defs, overlay, scene transition and unsupported moves per video.
- Tholu figures are hand-authored SVG files of named parts with pin markers. A build script embeds them into a generated JS module, so the synchronous frame renderer can use them in Node and in the browser.
- A rig module turns the shared pose (from `composePose`) into pinned part rotations: IK arms, pendulum legs, head swaps, depth and facing.

**Tech Stack:** Node ESM, `node --test`, SVG strings, headless-Chrome capture (existing), ACE-Step music (existing). No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-30-tholu-bommalata-style-design.md`

## Global Constraints

- No new npm or Python dependencies. The SVG parser is regex-based and in-repo.
- Rendering stays deterministic: a frame at time `t` is identical whether frames are rendered in order, out of order or alone.
- A video with no `style` (or `"style": "kathputli"`) produces byte-identical frame SVG to the code before this plan.
- All figures are in profile, including tier 1. Tier-1 figures never use `flip`, hops, spins, sitting or falls.
- No strings, bell skirts or arched booth in Tholu scenes. No 3D projection.
- Figure art is drawn by hand from study of references, never traced from photos.
- Ketigadu speaks all narration in the existing single voice; Bangarakka never speaks.
- A Tholu video never uses a `kathputli`-tagged music cue. `evidence` and `outro` cues are tagged `shared`.
- Each figure's approval stills are approved by the owner before the test scene uses it; the test scene is approved before any real video uses the style.

## Review Focus

1. **A figure file re-saved in Inkscape** (layer `<g inkscape:groupmode="layer">` wrapping the parts, `transform="translate(..)"` on groups, `sodipodi:` and `inkscape:` attributes) still loads, with pins in the right place. Test in Task 2.
2. **A still at an arbitrary time** (`cli still`) shows the same leg and forearm swing as the same frame in a full render. Test in Task 3.
3. **A Tholu-only move in a Kathputli video** (`press-in`, `pull-away`, `flip`), or a string move in a Tholu video, is reported by the validator. It doesn't crash or silently draw nothing. Test in Task 5.
4. **An unknown `style` value** fails with a message naming the known styles, both in the validator and in `renderVideoFrame`. Test in Task 1.
5. **A scene asks for an expression or mudra a figure has no part for** (`expr: 'raudra'` with no `head-raudra`). The figure falls back to `head` or `forearm-near` instead of vanishing. Test in Task 3.

---

### Task 1: Style registry and per-video style switch

**Files:**
- Create: `src/styles/index.js`
- Create: `tests/fixtures/kathputli-frame.sha256`
- Modify: `src/frame.js` (stage branch, DEFS, `#spot` overlay, `clothWipe`)
- Modify: `src/validate.js` (cast lookup and move check go through the style)
- Test: `tests/styles.test.js`

**Interfaces:**
- Produces: `STYLES` and `styleOf(data) -> Style`, where `Style = { name, CAST, renderStage(scene, ctx, t) -> { world, cam }, defs: string, overlay(t) -> string, transition(t, cuts) -> string, unsupportedMoves: Set<string> }`.
  - `styleOf` throws `unknown style '<x>' (known: kathputli, tholu)` for an unknown name.
  - The Kathputli entry wraps the existing modules: `CAST` from `src/cast/index.js`, `renderStage` from `src/scene-stage.js`, `DEFS` plus `OPENING_CLIP`, the `#spot` rect, `clothWipe`, and `unsupportedMoves = new Set(['press-in', 'pull-away', 'flip'])`.
  - The `tholu` key is added in Task 5. Until then the known list is just `kathputli`, and the error message is built from `Object.keys(STYLES)`.

- [ ] **Step 1: Record the golden frame hash before touching anything.** Render `renderVideoFrame(data, 4)` with the data of the existing test "a whole frame renders to one svg…" in `tests/stage.test.js`. Write its sha256 hex to `tests/fixtures/kathputli-frame.sha256`, using a one-off `node -e` with `node:crypto`.
- [ ] **Step 2: Write failing tests** in `tests/styles.test.js`:
  - `kathputli output is byte-identical`: the same data with no `style`, and again with `style: 'kathputli'`, both hash to the fixture value.
  - `unknown style is refused`: `assert.throws(() => renderVideoFrame({ ...data, style: 'nope' }, 4), /unknown style 'nope' \(known: kathputli/)`.
  - `validator names unknown style`: `validateVideo({ style: 'nope', scenes: [] })` contains a line matching `/unknown style 'nope'/`.
- [ ] **Step 3: Run** `node --test tests/styles.test.js`. Expected: the two style tests FAIL; the identical-output test passes.
- [ ] **Step 4: Implement `src/styles/index.js` and route `frame.js` and `validate.js` through `styleOf(data)`.**
  - In `validate.js`, call `styleOf` inside a try block, push its message as an error and return early.
  - Then use `style.CAST`, and add `${sc.id}: move '${a.move}' is not available in the ${style.name} style` when `style.unsupportedMoves.has(a.move)`.
- [ ] **Step 5: Run** `npm test`. Expected: all tests PASS, including every existing one.
- [ ] **Step 6: Commit** with `feat: per-video style registry (kathputli default, output unchanged)`.

### Task 2: Figure files, parser and embed script

**Files:**
- Create: `src/styles/tholu/rig.js`
- Create: `src/styles/tholu/build-figures.mjs`
- Create: `src/styles/tholu/figures.gen.js` (generated, committed)
- Create: `src/styles/tholu/figures/` (empty until Task 6, except the test fixture below)
- Test: `tests/tholu-rig.test.js`
- Test fixture: `tests/fixtures/tholu-inkscape.svg`, a tiny figure saved the way Inkscape writes it: a layer group, translated groups, sodipodi and inkscape attributes.

**Interfaces:**
- Produces: `parseFigure(svgText: string, id: string) -> Figure`, where:
  - `Figure = { id, parts: Record<partId, { svg: string, pin: [x, y] | null, parent: partId | null }>, len: { upperArm, forearm, thigh, shin }, rest: Record<partId, number> }`.
  - `svg` is the part group's inner markup, with the group's own `transform` folded into a wrapping `<g transform>`.
  - `pin` is the centre of `#pin-<partId>`, in file coordinates after applying every ancestor `translate`.
  - `parent` comes from the name: `head`, `jaw`, `head-*`, `upper-arm-*` and `thigh-*` → `torso`; `forearm-*` (and `forearm-*-<mudra>`) → `upper-arm-*`; `shin-*` → `thigh-*`; `jaw` → `head`.
  - `len` is the distance from shoulder pin to elbow pin to the wrist marker `#pin-hand-near`, and likewise hip to knee to the ankle marker `#pin-foot-near`.
  - `rest` holds each limb segment's angle at rest, in radians.
  - The parser throws `figure '<id>': missing part '<p>'` or `figure '<id>': missing pin 'pin-<p>'` for anything required. Required: `torso`, `head`, both arms' upper arm and forearm, all four leg segments and their pins. A scenery figure (only a `torso` part, and `data-kind="set"` on the root `<svg>`) requires only `torso`.
  - Inkscape support covers `translate(...)` and `matrix(a,b,c,d,e,f)` only; any other transform on a part group throws `figure '<id>': unsupported transform`.
- Produces: `FIGURES: Record<id, Figure>` from `figures.gen.js`. `build-figures.mjs` reads every `figures/*.svg`, parses it, and writes `export const FIGURES = {...}` as JSON. The file starts with the line `// generated by build-figures.mjs, do not edit`.

- [ ] **Step 1: Write failing tests:**
  - `parses an Inkscape-saved figure`: the pins of `head` and `forearm-near` equal the hand-computed values from the fixture, to within 1e-6.
  - `parent tree`: `parts['forearm-near'].parent === 'upper-arm-near'`.
  - `missing pin is named`: delete `#pin-head` from the fixture text, then `assert.throws(..., /missing pin 'pin-head'/)`.
  - `scenery needs only a torso`.
  - `pin markers are not drawn`: no part `svg` contains `id="pin-`.
  - `figures.gen.js is in sync`: run the build in memory and deep-equal it with the imported `FIGURES`.
- [ ] **Step 2: Run** `node --test tests/tholu-rig.test.js`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement `parseFigure` and `build-figures.mjs`.** Use a regex tokenizer over `<g …>`, `</g>` and self-closing tags, with a stack of accumulated transforms. Top-level part groups are `<g id>` elements whose id is in the known part set, at any depth under layers.
- [ ] **Step 4: Run** `node src/styles/tholu/build-figures.mjs`, then `node --test tests/tholu-rig.test.js`. Expected: PASS.
- [ ] **Step 5: Commit** with `feat(tholu): figure SVG parser and embed script`.

### Task 3: Puppet rig: pose to pinned parts

**Files:**
- Create: `src/styles/tholu/puppet.js`
- Create: `src/styles/tholu/swing.js`
- Test: `tests/tholu-puppet.test.js`

**Interfaces:**
- Consumes: `Figure` (Task 2), `ik(sh, tg, side, ua, fa)` from `src/kit/ease.js`, and the pose shape that `composePose` produces.
- Produces: `makeTholuFigure({ id, tier, name, figure, layer = 'booth', mark = 960, floor = 860, face = 'right', speaker = false }) -> Character`, matching Kathputli's character contract `{ id, tier, name, layer, base(mark, face), draw(pose, t, ctx) }`.
  - `base` returns the Kathputli pose fields plus `depth: 0`, `flipT: 0` and `face`.
  - `draw` returns an SVG string wrapped in `<g data-figure="<id>">`.
- Produces: `createSwing({ k = 0.9, damp = 0.985 }) -> { at(t, drive: (t) => { x, y }) -> { thigh, shin, fore } }`, giving angles in radians. It uses fixed 1/240 s steps; seeking forward steps only the gap, and seeking back resets to t = 0 (the same contract as `createStringPuppet` in `src/physics.js`).

Drawing rules (from spec §7.2–7.3):
- `face: 'left'` wraps everything in `scale(-1,1)` about the figure's x.
- `flipT` in [0,1] scales x by `cos(π·flipT)` and mirrors after 0.5.
- `R` drives the near arm and `L` the far arm. Hand targets are in Kathputli's frontal space and are mapped by `toProfile([x, y]) = [Math.abs(x) * 0.9 + 20, y]`, with the far arm's target shifted −24 px in x. The constants are tuned against stills.
- Head part: `head-<expr>` if present, else `head`. `lid >= 1` uses `head-dhyana` if present. `tilt` rotates about `pin-head`.
- Mudra shapes: `forearm-near-<R.kind>` if present, else `forearm-near`.
- `jaw` (if present and `speaker`) rotates 12° about its pin while `ctx.speakingAt(t)` is true and `Math.floor(t * 8) % 2 === 0`.
- Sticks: a 7 px dark line (`#2a1a10`, opacity .85) from the torso pin down to y = 1200, and 4 px lines from each hand to y = 1200.
- Tier 1: the swing amplitude is clamped to ±4°, and forearms never swing freely.
- `depth` > 0: wrap in `scale(1 + 0.25·depth)` about the torso pin, apply `filter="url(#tdepth<n>)"` with n = round(depth·4) in 1–4, and lower opacity to `1 − 0.35·depth`.

- [ ] **Step 1: Write failing tests**, using a small figure built inline with `parseFigure`:
  - `missing expression head falls back`: draw with `expr: 'raudra'` on a figure without `head-raudra`; the output contains the `head` part's markup.
  - `missing mudra forearm falls back` (the same for `R.kind: 'abhaya'`).
  - `swing is seek-independent`: `createSwing().at(5, drive)` in a fresh instance equals the value from stepping 0 → 2 → 5 in another, to 1e-9.
  - `facing left mirrors`: the output contains `scale(-1,1)`.
  - `tier 1 swing is clamped`: with a strong drive, |thigh| ≤ 4° for tier 1.
  - `hand reaches target`: the forearm-end position computed by the rig is within 2 px of `toProfile(R.at)` for a reachable target.
- [ ] **Step 2: Run** `node --test tests/tholu-puppet.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement `swing.js`, then `puppet.js`.** The part transform chain is `translate(pin) rotate(θ − rest) translate(−pin)`, nested by parent.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit** with `feat(tholu): pinned-part puppet rig with stick drive and free swing`.

### Task 4: Lamp-lit screen, leather look and transition

**Files:**
- Create: `src/styles/tholu/screen.js`
- Test: `tests/tholu-screen.test.js`

**Interfaces:**
- Produces:
  - `THOLU_DEFS: string`, containing these filter and pattern ids:
    - `#tweave`: low-contrast weave pattern.
    - `#thot`: radial lamp hotspot centred at (960, 470).
    - `#tglow`: soft colour bleed.
    - `#tleather`: grain pattern used as a fill overlay.
    - `#tdepth1`–`#tdepth4`: blur 2, 5, 9 and 14 px with desaturation.
  - `screen(t) -> string`: the cloth rect from −500,−500 to 2920×2080, plus weave, hotspot and edge darkening.
  - `flicker(t) -> number` in [0, 0.06], deterministic: the sum of three sines at 2.3, 5.1 and 9.7 Hz with fixed phases.
  - `overlay(t) -> string`: a dark rect with `opacity = flicker(t)`.
  - `lampDip(t, cuts) -> string`: a black rect whose opacity rises to 0.92 over 0.2 s before each cut and falls over 0.2 s after.
- Leather rule for figure art, also used by Task 6: fills inside a figure group get `style="mix-blend-mode:multiply"` and `opacity: .88`; `.hole` shapes fill `#fff4d6`; outlines are opaque `#120a06`. These are applied by CSS in `THOLU_DEFS` (`<style>` scoped to `[data-figure] .fill`, `.hole` and `.ink`), so the art only needs the classes `fill`, `hole` and `ink`.
- Render cost (spec §7.4): ship live SVG first. Task 7 measures it, and only if a Tholu frame captures more than 1.5× slower than a Kathputli frame are `screen()`'s weave and hotspot baked into `src/styles/tholu/assets/screen.jpg` (captured once with `cli still` on a screen-only scene) and referenced by `<image>`.

- [ ] **Step 1: Write failing tests:**
  - `flicker stays in range`: 0 ≤ flicker ≤ 0.06 over t = 0…60 in 0.01 s steps.
  - `flicker is deterministic`: same value for the same t.
  - `lamp dip is dark at the cut and clear 0.3 s away`.
  - `defs define every referenced id`: every `url(#…)` used by `screen()` and `overlay()` is defined in `THOLU_DEFS`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement `screen.js`.** Colours: cloth `#f3e6c8`, edge `#3a2412`, hotspot core `#fff8e2`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** with `feat(tholu): lamp-lit screen, flicker and lamp-dip transition`.

### Task 5: Tholu moves, scene renderer and registry entry

**Files:**
- Modify: `src/moves.js` (add three moves)
- Create: `src/styles/tholu/scene.js`
- Create: `src/styles/tholu/cast.js` (empty `CAST` until Task 6)
- Modify: `src/styles/index.js` (add `tholu`)
- Test: `tests/tholu-scene.test.js`, plus new cases in `tests/validate.test.js`

**Interfaces:**
- Consumes: `makeTholuFigure` (Task 3); `THOLU_DEFS`, `screen`, `overlay` and `lampDip` (Task 4); `resolveActions`, `resolveAnchor` and `cameraAt` (existing); `effectSvg` (existing).
- Produces, in `MOVES`:
  - `press-in`: `{ tiers: [1, 2, 3], pre: true }`. Depth goes 1 → 0 over `dur` with `ease`, and depth is 1 before `t0`.
  - `pull-away`: `{ tiers: [1, 2, 3] }`. Depth goes 0 → 1.
  - `flip`: `{ tiers: [2, 3] }`. `flipT` goes 0 → 1 and `face` toggles once complete.
- Produces: `renderTholuStage(scene, ctx, t) -> { world, cam }`. Layers, back to front:
  1. `screen(t)`;
  2. scene `set` entries `[{ id, x, y?, face? }]`, drawn from `CAST`;
  3. `booth` actors;
  4. effects;
  5. `front` actors (the jesters).
  - The screen covers the whole world, so the existing `clampView` booth bounds still show only cloth. `camera.js` is unchanged.
  - Continuity of earlier scenes works as in `scene-stage.js` (copy its `prepare`, using the Tholu `CAST`).
  - Facing comes from the cast entry's `face`; the default is `'right'` if `mark < 960`, else `'left'`.
- Produces: `STYLES.tholu = { name: 'tholu', CAST, renderStage: renderTholuStage, defs: THOLU_DEFS, overlay, transition: lampDip, unsupportedMoves: new Set(['lower-in', 'twirl', 'turn-back', 'sit']) }`.
  - Because the overlay depends on `t`, the registry's `overlay` becomes `overlay(t) -> string` for both styles; Kathputli returns its constant `#spot` rect. Update Task 1's `frame.js` call accordingly.

- [ ] **Step 1: Write failing tests:**
  - `press-in starts hidden-deep`: pose depth is 1 at `t0 − 1` and 0 at `t0 + dur`.
  - `tier 1 cannot flip`: `MOVES.flip.tiers` excludes 1.
  - `validator`: a Kathputli video using `press-in` reports `move 'press-in' is not available in the kathputli style`; a Tholu video using `lower-in` reports the same for `tholu`.
  - `a tholu frame renders` (with a test figure registered into `CAST` inside the test): the output contains `data-figure="test"`, `url(#thot)`, and no `clip-path="url(#opening)"` and no `#bandhani`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement the moves, `scene.js` and the registry entry.**
- [ ] **Step 4: Run** `npm test`. Expected: all PASS, including the Kathputli golden-hash test.
- [ ] **Step 5: Commit** with `feat(tholu): press-in, pull-away, flip moves and the Tholu stage renderer`.

### Task 6: Starter figures, references and approval stills

Art task. One commit per figure group. Owner approval is a gate between groups.

**Files:**
- Create: `docs/reference/tholu-bommalata.md`, with reference links (sources from the spec §12, plus museum and photo links found while drawing) and a list of observed conventions: profile, eye, crown shapes, ornament perforation, colour palette. No images are copied into the repo.
- Create: `src/styles/tholu/figures/ketigadu.svg`, `bangarakka.svg`, `ram.svg`, `ravan.svg`, `tree.svg`, `palace.svg`.
- Modify: `src/styles/tholu/cast.js`, registering:
  - `ketigadu`: tier 3, `layer: 'front'`, `speaker: true`, mark 230;
  - `bangarakka`: tier 3, `layer: 'front'`, mark 1690;
  - `ram`: tier 1, with a bow forearm variant;
  - `ravan`: tier 2, ten heads in one `head` part, `head-raudra` variant;
  - `tree` and `palace`: scenery.
- Create: `videos/_tholu-cast/scenes.json`, `lines.json` and `timings.json`, a still-only scene modelled on `videos/_cast/`.
- Regenerate: `src/styles/tholu/figures.gen.js`.

Art rules for every figure:
- Profile head with one large frontal-style eye.
- Parts are classed `fill`, `ink` and `hole`.
- Outline paths are drawn with irregular, knife-cut wobble, never geometric primitives for silhouettes.
- Vibrant flat colours (reds, greens, yellows, black, indigo) with perforated ornament rows on crowns, jewellery and garment borders.
- Pins are placed at joints. Figure height is about 620 px at scale 1, so a figure fills about 60% of the frame height.
- Ketigadu and Bangarakka are grotesque comic figures (pot belly, exaggerated features); Ketigadu has a `jaw` part, if references confirm a jointed jaw, else no jaw.

- [ ] **Step 1:** Write `docs/reference/tholu-bommalata.md` from the spec sources and further references. Confirm or refute the jointed jaw, and record the finding.
- [ ] **Step 2:** Draw `ketigadu.svg` and `bangarakka.svg`, run `node src/styles/tholu/build-figures.mjs` and `npm test`, then `node src/cli.mjs still _tholu-cast s-jesters 1.0`. Expected: `still.jpg` written; the tests pass.
- [ ] **Step 3: Owner gate.** Show the still and wait for approval. Revise until approved.
- [ ] **Step 4: Commit** with `art(tholu): Ketigadu and Bangarakka`.
- [ ] **Step 5:** Repeat Steps 2–4 for `ram.svg` and `ravan.svg` (stills at rest and in a key pose: Ram with bow drawn, Ravan in raudra), committing with `art(tholu): Ram and Ravan`.
- [ ] **Step 6:** Repeat for `tree.svg` and `palace.svg`, committing with `art(tholu): tree and palace scenery`.

### Task 7: Style-tagged music cues

**Files:**
- Modify: `music-library/cues.json` (add `style` to every cue)
- Modify: `music-library/moods.json` (key by style)
- Modify: `src/audio.mjs` (`pickCues`)
- Modify: `src/cli.mjs` (pass the style to `pickCues`; `approve-cue` unchanged)
- Modify: `pipeline/music.py` (`--style`, default `kathputli`)
- Test: `tests/audio.test.js`

**Interfaces:**
- Produces: `pickCues(scenes, spans, cues, prevVideoCueIds = [], style = 'kathputli')`, which keeps cues with `c.style === style || c.style === 'shared'`. The no-cue error message adds `--style <style>` to the suggested `music.py` command.
- `moods.json` becomes `{ "kathputli": {…current entries minus evidence and outro…}, "shared": { "evidence": …, "outro": … }, "tholu": { … } }`. The `tholu` captions use the spec §9 instruments:
  - `story-calm`: "Telugu folk shadow-puppet theatre music from Andhra Pradesh, gentle storytelling, harmonium melody, soft mridangam, light talam cymbals, tanpura drone, acoustic, no vocals"
  - `story-tension`: the same instruments, "rising tension, steady mridangam, low drone, sparse talam accents"
  - `wrath`: "fast mridangam rolls, clashing talam, urgent harmonium phrases"
  - `reveal`: "slow harmonium swell over drone, single talam strikes, awe"
- `music.py --style S --mood M` reads `moods[S][M]`, falling back to `moods["shared"][M]`, and writes the cue with `"style": S`, or `"shared"` when the mood came from `shared`.

- [ ] **Step 1: Write failing tests** in `tests/audio.test.js`:
  - `tholu never picks a kathputli cue`: with cues `[{ mood: 'wrath', style: 'kathputli', approved: true }]`, picking for style `tholu` throws `/--style tholu/`.
  - `shared evidence cue serves both styles`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Migrate the JSON files with a one-off `node -e`: existing `evidence` and `outro` cues get `"shared"`, the rest `"kathputli"`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Generate takes.** For each Tholu mood, run `uv run --project tools/ACE-Step-1.5 python pipeline/music.py --style tholu --mood <m> --takes 3` in the background. Then ask the owner to listen and approve by ear (`node src/cli.mjs approve-cue <id>`).
- [ ] **Step 6: Commit** with `feat(music): style-tagged cues; Tholu mood captions`.

### Task 8: Tholu test scene, render-cost check and final approval

**Files:**
- Create: `videos/_tholu/script.md`, `lines.json`, `scenes.json` (`"style": "tholu"`) and `timings.json`.
- Create (only if the cost gate trips): `src/styles/tholu/assets/screen.jpg`, plus a `screen()` change to `<image>`.

**Interfaces:**
- Consumes everything above.

The scene, about 40 s and Hindi, follows the existing `videos/_spike` pattern:
1. Ketigadu `hop-in`s and greets, speaking the narration, while Bangarakka reacts (`cheer`).
2. The tree and palace stand behind.
3. Ram enters with `press-in` and makes an `abhaya` mudra.
4. Ravan `advance`s and `flip`s to face Ram, then `laugh`s.
5. Ram draws the bow (`draw-bow`, `release-arrow`).
6. A lamp-dip cut, then a `close` shot on Ram.
- At least 4 camera shot kinds.

- [ ] **Step 1:** Write the scene files, and run `node src/cli.mjs` voice and validate for `_tholu`, following `.claude/skills/make-video/SKILL.md`'s order (validate pre-voice, voice, validate post-voice). Expected: no errors (the warning for an 8–12 minute length is fine).
- [ ] **Step 2: Cost gate.** Time `render` for `_tholu` and for `_spike`, then compare seconds per frame. If Tholu is more than 1.5× slower, bake the screen as described in Task 4, re-time, and commit with `perf(tholu): bake static screen`.
- [ ] **Step 3:** Run `mix` and `package` for `_tholu`. Expected: an MP4 with Tholu music.
- [ ] **Step 4: Owner gate.** Show the MP4 and revise until it's approved.
- [ ] **Step 5: Commit** with `content: Tholu Bommalata test scene (owner approved)`.
- [ ] **Step 6:** Add Tholu to `.claude/skills/make-video/SKILL.md`: a short section on choosing the style per video, which moves are unsupported, and that new characters need approved stills. Commit with `docs: make-video knows about styles`.
