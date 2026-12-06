# kit3d: 3D Shorts in the @many.talks.biz style

A small Three.js kit for vertical 3D Shorts with a crisp finish: selective bloom (thin glowing rims, not haze), sub-frame motion blur, light grain, hard camera cuts, letter-by-letter titles, word-pill captions and a progress bar. It stands apart from `engine/src`.

Reference build: `shorts/thecodeshinobi/proof-3d-opening/scene3d.js`. It scores SSIM 0.783 against the reel's first 12 s; see its `DIAGNOSIS.md`. Small generic test: `engine/fixtures/_kit3d/scene3d.js`.

## Make a Short
A folder with `scene3d.js` is a 3D video, and the normal `cli.mjs` steps handle it.

1. Run `engine/bin/new.sh <channel> short <slug> "<title>"`. Write the script and get it approved; the `AWAITING APPROVAL` rule still holds.
2. Add a `## Shot list` to `brief.md` (see "Plan the shots"); it is approved with the script. Then write `scene3d.js` in the video folder. It has two exports:
   - `meta`: the shots, titles and sources. Write it as a function of the voice so a new take re-times everything (see "Plan the shots").
   - `build(kit)`: makes the props and returns `update(t, frameT)`, which poses the world at time `t`.
3. Fill `scenes.json`:
   - `"theme"`
   - `"voice"`
   - `"tail"`
   - one scene per shot, each with `music` and a dated `source`.

   With no scenes, `meta.music` covers the whole video.
4. Run `node engine/src/cli.mjs validate <slug>`.
5. Run `node engine/src/cli.mjs voice <slug>`. Then set `meta.duration` to the voice end plus the tail; `validate --post` checks it. Captions are built from `timings.json` unless `meta.words` is set.
6. Run `node engine/src/cli.mjs render <slug>` (a silent picture), then `review`, `mix` (−14 LUFS) and `package`. Or run `all <slug>` for every step. `still <slug> <t|scene>` writes one frame.

Before the cli takes over, you can work on the kit directly:

```bash
node engine/kit3d/render.mjs <slug> --serve
```

```bash
node engine/kit3d/render.mjs <slug> --still 1.0,4.5,8.2
```

```bash
node engine/kit3d/render.mjs <slug> --theme indigo
```

The theme comes from `scenes.json`, and `--theme` overrides it.

Other flags:
- `--silent` skips `meta.audio`.
- `--audit <step>` writes `out/text-audit.json`: HUD text sampled every `<step>` seconds, for `review`.

The output goes to `<video>/out/video.mp4` (or `video-<theme>.mp4` when you pass `--theme`). Set `meta.audio` or pass `--audio voice.wav` to mux sound. `--ref reel.mp4` also writes a side-by-side `out/compare.mp4`. Rendering takes about 45 s per 12 s on the M1 (5 motion-blur samples per frame; use `--mb 1` for drafts).

## Plan the shots
The script decides the order and the timing, the study decides what a proof beat shows, the brand decides the look. Three pieces carry that into `scene3d.js`.

**Word anchors** (`src/cue.js`). Export `meta` as a function and every time comes from `timings.json`:

```js
export const meta = ({ at, end, span, cam, stations, voiceEnd }) => ({
  duration: at('end', .4),
  accent: 'key',
  moves: [
    cam.wide('desk', 0),
    cam.travel('key', at('kit')),
    cam.crash('key', at('short.')),
    cam.cut('evidence', at('The')),
    cam.hold('evidence', at('The'), at('end', .4), { read: 'NOT REAL DATA' }),
  ],
});
```

`at('word')` is the start of the first match (case and punctuation ignored), `at('word#2', .2)` the second plus 0.2 s, `at('end')` the voice end, `end('word')` the word's end, `span(a, b)` both. Before the voice exists, times are guessed from `lines.json` at 160 words a minute and `validate` says so. A plain-object `meta` with hand-typed seconds still works; `validate` warns once a `timings.json` exists.

**Camera presets** (`src/cam.js`, master plan 1.7b). Moves aim at named stations and compile to `meta.shots`, so `shots.js` is unchanged. Each move lasts until its `to`, the next move, or the end.

| move | what | limit `validate` warns past |
|---|---|---|
| `wide(st, from, to?, {push=.10})` | the whole world, slow push | |
| `travel(st, from, {dur=.8})` | glide to st's frame, ease in-out | 0.6–1.0 s |
| `push(st, from, to?, {rate=.045})` | slow push-in on what is said | 3–6 % a second |
| `turn(st, from, to?, {deg=20, object})` | the object turns, the camera stays; read it with `kit.turn(object, t)` | 30° |
| `hold(st, from, to?, {read})` | stopped, no drift: a proof beat | 1.0 s + 0.045 s per character of `read` |
| `crash(st, from, {dur=.25, punch=.06})` | the one fast push that settles: the claim | once per video, 0.18–0.35 s |
| `cut(st, from)` | hard cut to another station | 10 per Short |

`wide`, `push`, `turn`, `hold` and `crash` act where the camera already is; `travel` or `cut` moves it. `hold`, `turn` and `crash` switch the hand-held drift off (`meta.camera.still`). Free coordinates stay possible: `meta.shots` with no `moves` is used as it is.

**Stations** (`src/world-shinobi.js`). CodeShinobi's one world: `PLACES` (where each prop stands) and `STATIONS` (`{look, from}` frames): `desk`, `laptop`, `cabinet`, `tests`, `app`, `secrets` (the drawers), `printer`, `wall`, `key`, `shuriken`, `ring`, `evidence`. They reach `meta` as `stations`; `meta.stations` adds or overrides frames.

**Shot list** in `brief.md`, one row per beat:

```
## Shot list
| beat | words | station | technique | move | source | energy | why |
|---|---|---|---|---|---|---|---|
| hook | One kit, | desk | opening | wide | — | 3 | |
| proof | The rest is done for you. | evidence | proof | cut+hold | Kage Studio kit test | 4 | |
```

Techniques and their default moves: opening → wide, mechanism → travel or push, proof → hold, claim → crash, hero → turn or push. `validate` fails an unknown technique or move, and a proof row whose source is not in `research.md` with a date. It warns on a non-default move with no `why`, energy outside 0–10, a row with no matching move within 0.15 s of its words, and a proof with no hold. With `meta.moves` and no shot list, it warns.

**Camera counts.** `validate` runs them on the compiled plan: the limits in the table above.

## `meta`
| field | what |
|---|---|
| `duration`, `preview` | length in seconds; the time shown when previewing |
| `words` | `"0.08 Here's\|0.28 how\|…"` word start times. Leave it out to build captions from `timings.json` |
| `groups` | words per caption box, e.g. `[4, 2, 2]` |
| `capsEnd` | when the captions clear |
| `titles` | `[{ from, to, lines: [{text, at}, {text, at}], size: [line 1 alone, line 1 with line 2, line 2] }]` |
| `bar` | `{ total, name, flag: { at, label } }`, or `false` to hide it. `total` is the length the bar pretends the piece has |
| `shots` | `[[ [t, [x,y,z] position, [x,y,z] look-at], … ], …]`. Each shot glides through its keys, and the first key of the next shot is a hard cut |
| `camera` | `{ wobble: [x, y], still: [[from, to], …] }` hand-held drift (`[0, 0]` for none) and windows with no drift (filled by hold, turn and crash) |
| `stage` | `{ background, fog: [near, far], fov, exposure, bloom: {strength, radius}, grain, vignette }` |
| `audio` | a sound file, relative to the video folder (the cli renders silent and mixes instead) |
| `music` | the music mood when `scenes.json` has no scenes |
| `sources` | `[{ at, text, source, date }]`: every on-screen claim. The source must appear in research.md, and the date is YYYY-MM-DD. `validate` checks papers and titles with numbers against it |
| `moves`, `stations` | camera presets and extra station frames (see "Plan the shots"); compiled into `shots`, `plan` and `camera.still` |
| `evidence` | ids of saved evidence (`cli.mjs evidence`) the scene reads as `kit.saved[id]` |
| `accent` | the one prop allowed to be warm (leak colour); `validate` warns on any other warm prop |

## `kit` (what `build` gets)
- **Stage:** `THREE`, `scene`, `camera`, and `glowMat(k, glow = true)`, a flat colour that blooms when k > 1. `setGlow(mat, k)` changes it.
- **Effects:** `fx.brightness` dims the stage; `fx.hudBlur` blurs the HUD. Set them from `frameT`.
- **Helpers:**
  - easing: `E.inOut/out/in/back`, `prog(t, a, b)`, `lerp`, `clamp`
  - randomness: `rng(seed)` (always seeded, so renders repeat)
  - drawing: `canvasTex`, `outline` (a glowing rounded-rect tube), `texPlane`
- **Props.** Each one adds itself to the scene and returns its parts:
  - `scenery({ floorY, dust, spot, wall })`: lights, floor, back wall and dust. `.room(visible)`, `.update(t)`
  - `feed({ columns, stride, … })`: scrolling columns of cards. `.update(scroll, visibility)`
  - `phone({ pill: 'SKIP' })`: `.group`, `.body`, `.edge/.edgeMat`, `.brackets/.bracketMat`, `.pill`, `.slash`, `.light`
  - `sparks(n, seed, parent)`: returns `burst(t, t0, x, y)`
  - `brain({ seed, lit })`: two faceted lobes with crisp edges, no glow
  - `mascot({ rows, color, leak })`: `.pose(t, { p, tg, ride, dive })`, `.headlight`, `.trail`
  - `track({ y })`: a figure-eight road. `.reveal(k)` draws it in, `.at(u)` gives `{ p, tg }` at u laps
  - `grid({ y, z })`: `.fade(k)`
  - `paper({ journal, date, title, authors, xLabel, yLabel, curve, tag, tagAt })`: `.draw(k, showTag)`. **Every claim on a paper needs a dated source** in the video's research.md.

- **CodeShinobi props** (`src/props-shinobi.js`), each at its place in `PLACES`, built in grey:
  - `key({ at, scale, tag: '.env', lit })`: `.group/.bow/.shaft/.teeth/.tag/.halo`, `.leak(k)` warms the halo (the leak colour; set `meta.accent: 'key'`)
  - `shuriken({ at, size, depth })`: `.mesh`, `.spin(t, rate)`
  - `workbench({ desk, drawers })`: laptop, cabinet (`.open(name, k)`), printer (`.stamp(k)`), the agent's light (`.aim(target, k)`, `.light(k)`), the deny wall (`.raise(k)`)
  - `evidence({ id | lines, cmd, source, at, maxLines: 6, cols: 24 })`: the saved evidence on a flat card facing the camera, with its source line. Same data as the 2D `shot` scene. Text measures at the role floors (lines 49 px, source 34 px at the `evidence` station), and transparent DOM copies let `review` audit it. `.show(k)`
  - `kit.at/end/span` and `kit.turn(object, t)` come from the meta.
- **Sound moments:** the page records camera cuts (`cut`), title lines (`title`), crash moves and sparks bursts (`hit`) by itself; `kit.cue(t, kind)` or `kit.cue(t, { id, gain })` adds one. `render.mjs <slug> --cues` plays the video at 10 fps without screenshots and writes `out/cues3d.json`; `cli.mjs sfx` runs it when the video has an `sfxKit` or calls `kit.cue`, and the scene's `sfxKit` picks the files.
- **Prop rule.** A video may add one new prop, only for its hero object, in its own `scene3d.js`. A prop used a second time moves into `props-shinobi.js`.

## Look rules
- Build in grey. `--theme` maps grey onto the channel's ground→ink, and warm colours onto its accent. The mascot is grey by default; `mascot({ leak: true })` paints it warm, so it becomes the accent. For thecodeshinobi the accent belongs to "the leak" only, so use `leak: true` only when the mascot is the leak, and set `meta.accent: 'mascot'`.
- Only what should glow uses `glowMat`. Paper, cards, brain faces and the HUD stay out of the bloom.
- Keep `t` deterministic: no `Math.random`, no clock. The same `t` always draws the same frame.

## Files
`page.html` (the HUD markup and CSS), `src/main.js` (boot), `src/stage.js` (renderer, bloom, grade, grain, motion blur), `src/shots.js`, `src/cue.js` (word anchors), `src/cam.js` (camera presets), `src/hud.js`, `src/props.js`, `src/props-shinobi.js` and `src/world-shinobi.js` (CodeShinobi's props and world), `src/draw.js`, `src/util.js`, `render.mjs`, and `vendor/three` (r170). Fonts come from `assets/fonts`.
