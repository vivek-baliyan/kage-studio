# kit3d: 3D Shorts in the @many.talks.biz style

A small Three.js kit for vertical 3D Shorts with a crisp finish: selective bloom (thin glowing rims, not haze), sub-frame motion blur, light grain, hard camera cuts, letter-by-letter titles, word-pill captions and a progress bar. It stands apart from `engine/src`.

Reference build: `shorts/thecodeshinobi/proof-3d-opening/scene3d.js`. It scores SSIM 0.783 against the reel's first 12 s; see its `DIAGNOSIS.md`. Small generic test: `engine/fixtures/_kit3d/scene3d.js`.

## Make a Short
1. Start the video as usual, and get the script approved (the `AWAITING APPROVAL` rule still holds).
2. Get word timings for the voice track (whisper), as `"start word|start word|…"`.
3. Write `scene3d.js` in the video folder. It has two exports:
   - `meta`: the words and beats.
   - `build(kit)`: makes the props and returns `update(t, frameT)`, which poses the world at time `t`.
4. Preview, then render:

```bash
node engine/kit3d/render.mjs <slug> --serve
```

```bash
node engine/kit3d/render.mjs <slug> --still 1.0,4.5,8.2
```

```bash
node engine/kit3d/render.mjs <slug> --theme indigo
```

The output goes to `<video>/out/video.mp4` (or `video-<theme>.mp4`). Set `meta.audio` or pass `--audio voice.wav` to mux sound. `--ref reel.mp4` also writes a side-by-side `out/compare.mp4`. Rendering takes about 45 s per 12 s on the M1 (5 motion-blur samples per frame; use `--mb 1` for drafts).

## `meta`
| field | what |
|---|---|
| `duration`, `preview` | length in seconds; the time shown when previewing |
| `words` | `"0.08 Here's\|0.28 how\|…"` word start times |
| `groups` | words per caption box, e.g. `[4, 2, 2]` |
| `capsEnd` | when the captions clear |
| `titles` | `[{ from, to, lines: [{text, at}, {text, at}], size: [line 1 alone, line 1 with line 2, line 2] }]` |
| `bar` | `{ total, name, flag: { at, label } }`, or `false` to hide it. `total` is the length the bar pretends the piece has |
| `shots` | `[[ [t, [x,y,z] position, [x,y,z] look-at], … ], …]`. Each shot glides through its keys, and the first key of the next shot is a hard cut |
| `camera` | `{ wobble: [x, y] }` hand-held drift, `[0, 0]` for none |
| `stage` | `{ background, fog: [near, far], fov, exposure, bloom: {strength, radius}, grain, vignette }` |
| `audio` | a sound file, relative to the video folder |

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
  - `mascot({ rows, color })`: `.pose(t, { p, tg, ride, dive })`, `.headlight`, `.trail`
  - `track({ y })`: a figure-eight road. `.reveal(k)` draws it in, `.at(u)` gives `{ p, tg }` at u laps
  - `grid({ y, z })`: `.fade(k)`
  - `paper({ journal, date, title, authors, xLabel, yLabel, curve, tag, tagAt })`: `.draw(k, showTag)`. **Every claim on a paper needs a dated source** in the video's research.md.

## Look rules
- Build in grey. `--theme` maps grey onto the channel's ground→ink, and warm colours onto its accent. The mascot is orange, so it becomes the accent. For thecodeshinobi the accent belongs to "the leak" only, so a mascot that isn't the leak should be recoloured grey.
- Only what should glow uses `glowMat`. Paper, cards, brain faces and the HUD stay out of the bloom.
- Keep `t` deterministic: no `Math.random`, no clock. The same `t` always draws the same frame.

## Files
`page.html` (the HUD markup and CSS), `src/main.js` (boot), `src/stage.js` (renderer, bloom, grade, grain, motion blur), `src/shots.js`, `src/hud.js`, `src/props.js`, `src/draw.js`, `src/util.js`, `render.mjs`, and `vendor/three` (r170). Fonts come from `assets/fonts`.
