# Look v3 (approved by owner 2026-12-05: E backbone, B evidence, D thumbnail and hook; see ../channel.md)

Test frames: `frames.jpg` (source `frames.html`, mock data). Render: Chrome headless, `--window-size=5600,1920 --screenshot`.

## Palette: Sanzo Wada, combination No. 325
From *A Dictionary of Color Combinations* (Seigensha; 348 combinations from Wada's 1930s *Haishoku Soukan*). Hex values from the open dataset github.com/mattdesl/dictionary-of-colour-combinations (CMYK converted to RGB, so check against the printed page).

| Colour | Hex | Job |
|---|---|---|
| Naples Yellow | `#fbe6a0` | paper of the story world; lit text at night |
| Deep Slate Green | `#112f2c` | ink on paper; the night of the evidence world |
| Yellow Ocher | `#e2b540` | the reading light: what was read, the one thing found |
| Eugenia Red B | `#da525d` | the claim, and the seal. Nothing else. |

Alternatives from the same book: No. 190 (black, English red, ivory buff), No. 141 (Dark Tyrian blue, orange, yellow green), No. 166 (slate green, grenadine pink, Naples yellow).

## What we took from each tool team's own work
- **HyperFrames (HeyGen), `hyperframes-launches/hyperframes-launch/STORYBOARD.md`:** a light, warm home base with dark only as departures; each world has its own type voice; "muted is fine, flat is not"; motion carries emphasis; hard cuts between proof moments. Here: Naples paper for story, slate night for evidence, Charter for story and JetBrains Mono for evidence.
- **three.js, `examples/webgl_lights_spotlight.html`:** one spot light (penumbra 1, decay 2) reveals the object in the dark, with a 0.25 hemisphere fill, NeutralToneMapping, PCF shadows and no post-processing. It's the reading light. In motion, the light moves across real text, and the 3D key is revealed by it.
- **LottieFiles motion-design-skill:** entrances ease out and exits ease in; scale is the main tool for emphasis; total stagger stays under 500 ms; three motion layers. This matches `profile('thecodeshinobi')`.
- **anidoodle:** one style per brand, and marks are drawn in the order a hand would draw them. The key is a single heavy printed contour, drawn stroke by stroke in motion.

## Rules
- Emphasis is light (at night) or the claim colour (on paper). No highlighter boxes.
- Out: Anton, Inter 900, the amber box, cream washi, rounded cards, window dots, glow, particles.
- Charter is a macOS system font. Embed it in `assets/fonts/` before using it in production.

## Template study (2026-12-04)
`templates.jpg` (source `templates.html`, mock data, Chrome window 5640x4300). Five templates, each shown on the same two beats: the evidence and the scorecard. Each template takes all its colours from one Wada plate and uses nothing outside it.

| Template | Borrowed from | Wada plate | Colour jobs |
|---|---|---|---|
| A · Slide explainer | the victorgu "Going viral ≠ Luck" study (`engine/docs/reference/outlier-video-study-2026-12-03.md`) | No. 268 | Nile Blue `#bce4e5` ground, Deep Slate Olive `#253122` ink, Light Brown Drab `#b59392` for the rest, Raw Sienna `#bb7125` for the hit |
| B · Screenshot evidence (rebuilt) | outlier styles study: 6 of 17 winners | No. 303 | Deep Slate Olive `#253122` ground, Naples Yellow `#fbe6a0` the shot, Neutral Gray `#b6bfc1` credit line, Peach Red `#f15a30` the one box |
| C · Colour-coded variables | 3Blue1Brown | No. 340 | Black `#111314` ground, Neutral Gray `#b6bfc1` text, Peach Red `#f15a30` always the key, Sea Green `#00b49b` always the agent |
| D · Kinetic poster (thumbnail and hook only) | outlier thumbnails: 2–4 huge words | No. 295 | Yellow `#fff200` / Blue `#006eb8` grounds that flip on the cut, Dull Violet Black `#1e0e3f` ink, Cream Yellow `#fdbf68` small text |
| E · Scoreboard rounds (new) | outlier styles study: 4 of 17 winners | No. 325 | Naples paper, slate ink and the current run, ocher for the live count, Eugenia red for the worst |

Checked against real outliers on 2026-12-04: `engine/docs/reference/outlier-styles-2026-12-04.md`. That study replaced the taped evidence board (no winner used it) and added the scoreboard. The 3Blue1Brown and Swiss-poster references for C and D are still from memory; the study matched C to Kai and limited D to thumbnails.

What we kept from the victorgu study, in all four templates:
- One plain thesis per beat.
- The hit gets the accent colour, everything else stays quiet.
- Diagrams carry axis labels and an "illustrative" or MOCK mark.
- The end holds a short playbook.

The presenter cam is left out because the channel has no face. The 忍 seal sits in that slot.

Fonts: Helvetica Neue (A), American Typewriter, Courier New and Avenir Next Condensed (B), New York (C), DIN Condensed (D). All are macOS system fonts, so embed them or pick free equivalents before production.

## Storyboard (2026-12-04)
`storyboard.jpg` (source `storyboard.html`, mock data, Chrome window 4500x4720). One whole video in the recommended mix: D for the thumbnail and the first 3 s, E as the backbone (the scoreboard stays in one place through runs A, B and C), B for the proof shot. Eight beats, 0:00 to 5:00.

## In the engine (2026-12-05)
Shorts scenes in `engine/src/short/v3.js`, one per template. Example of each in `engine/fixtures/_v3/scenes.json` (mock data); render it with `node engine/src/cli.mjs render _v3 --preview`.

| Type | Template | Key fields |
|---|---|---|
| `poster` | D | `big` (lines split on `\n`), `band`, `small` (replaces the caption) |
| `score` | E | `runs [{id, value, worst?, best?, note?, chip?}]`, `now` (run id, null, or `"result"` for the columns), `revealAt`, `head`, `sub`, `rows`, `log`, `hl`, `hlRed`, `hlAt` |
| `shot` | B | `path`, `text` or `cmd` (saved by `cli.mjs evidence`), `box`, `boxAt`, `credit` (required) |
| `playbook` | E | `head`, `steps [{text, note?}]`, `stampAt` (the 忍 stamp, the one punch) |

Set `"mock": "MOCK DATA · not a real result"` in scenes.json on any test render.
