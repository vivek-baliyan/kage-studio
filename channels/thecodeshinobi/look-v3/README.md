# Look v3 (approved by owner 2026-12-05: E backbone, B evidence, D thumbnail and hook; see ../channel.md)

**Colours now: Indigo night by default, with Graphite and Frost in rotation** (owner decisions 2026-12-05; values in `../brand.json`, rules in `../channel.md` section 3 and `engine/docs/plans/2026-12-05-master-plan.md` Part 1). Red earth (Wada No. 190) was chosen first the same day and then dropped; it and the per-template plates below (No. 295, 325, 303) stay as history. Fonts are now Inter and JetBrains Mono (decision D1), not the Charter, Helvetica Neue and DIN Condensed named further down.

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

## Other colour combinations (2026-12-05, proposal)
Same storyboard and layouts, other Wada plates. Side by side: `palettes-compare.jpg` (current, Mint, Night). Sources: `storyboard-mint.html`, `storyboard-night.html`; each overrides only the colour tokens of `storyboard.html`.

| Set | D · poster and thumbnail | E · scoreboard | B · evidence |
|---|---|---|---|
| Current | No. 295: Yellow `#fff200`, Blue `#006eb8`, Dull Violet Black `#1e0e3f`, Cream Yellow `#fdbf68` | No. 325: Naples Yellow paper, Deep Slate Green, Yellow Ocher, Eugenia Red B | No. 303: Deep Slate Olive, Naples Yellow shot, Neutral Gray, Peach Red box |
| Mint | No. 247: Apricot Yellow `#ffdd00`, Benzol Green `#00978d` band, Deep Lyons Blue `#1c4286` ink, Raw Sienna `#bb7125` number | No. 263: Turquoise Green `#b5decc` paper, Slate `#34454c` ink, Pinkish Cinnamon `#eeb480` live count, Burnt Sienna `#ae5224` worst | No. 284: Dusky Green `#004f46` ground, Apricot Yellow `#ffdd00` shot, Sea Green `#00b49b` credit, Eugenia Red A `#e2625e` box |
| Night | No. 265: Apricot Yellow `#ffdd00`, Old Rose `#d46d7a` band and number, Dull Violet Black `#1e0e3f` ink | No. 276: Black `#111314` ground, Seashell Pink `#fdd4bd` ink, Yellow Green `#afd472` current run, Eosine Pink `#f37f94` worst | No. 298: Black ground, Lemon Yellow `#f8ed43` shot, Raw Sienna `#bb7125` credit, Peach Red `#f15a30` box |

Fixes made while rendering: the worst run's cell fills with the red when it is the current run (Mint: sienna on slate was too dark; Night: pink on lime did not read). In `storyboard.html` that red is written inline as `#da525d`; the new sets use a `.worst` class so it follows the plate.
Night matches the dark majority of the outlier study (13 of 17 dark), but E and B share the black ground, so only the yellow sheet marks the cut to evidence.

Owner on Mint and Night (2026-12-05): too many colours, and the colours feel weak. Both are rejected.

## One plate for the whole video (2026-12-05; Red earth chosen)
Every frame takes its colours from one Wada plate: thumbnail, hook, scoreboard, evidence and playbook. Side by side: `palettes-oneplate.jpg` (current, Carmine, Blue, Red earth). Sources: `storyboard-carmine.html`, `storyboard-blue.html`, `storyboard-redearth.html`.

| Set | Plate | Hook (D) | Scoreboard (E) | Evidence (B) |
|---|---|---|---|---|
| Carmine | No. 313: Black `#111314`, Diamine Green `#1a7444`, Carmine `#cc1236`, Yellow `#fff200` | yellow ground, black type, carmine band | black ground, yellow type, green log, carmine worst | green ground, yellow shot, carmine box |
| Blue | No. 295: Dull Violet Black `#1e0e3f`, Blue `#006eb8`, Cream Yellow `#fdbf68`, Yellow `#fff200` | yellow ground, violet type, blue band | violet-black ground, cream type, blue log and worst | blue ground, cream shot, violet box |
| Red earth | No. 190 (three colours): Black `#111314`, English Red `#d96629`, Ivory Buff `#ebd3a2` | red ground, black type, black band | black ground, buff type, red worst | red ground, buff shot, red box |

The ground changes at each cut (light hook, dark scoreboard, mid-tone evidence), so the viewer sees when the video moves to proof without a second plate.

## Look study: Transcript (2026-12-05; Indigo night adopted by the owner the same day)
`storyboard-transcript.jpg` (source `storyboard-transcript.html`, mock data, Chrome window 4500x4720). Same eight beats as Red earth, without the slide layout. Made because the owner said the Red earth storyboard looked like slop: every frame was the same slide (seal, scoreboard grid, serif headline, cream box, caption), the evidence was redrawn as cards, and the lower half of each frame was empty.
- The real session is the picture: mono at 64 px on a 1080-wide frame, cropped by the frame edge.
- Emphasis is light only: unread lines dim, the line being read lit, a block cursor where the agent is. The captions follow the same rule.
- Three colours (owner asked for a three-colour plate, 2026-12-05): indigo night `#0f1b2d` (ground), palest indigo `#dce9ee` (text; dim lines and the status bar are this ink at lower strength), persimmon `#ed6d3d` (only the leaked key, so it means "leak"). Why: indigo and persimmon tannin are the two dyes shinobi clothing is said to have used. That is lore, not a sourced claim, so it stays off screen. First pass used one pink, `#ff2e63`.
- The scoreboard is a tmux-style status bar plus real `grep -c` output, with no drawn grid.
- No wordmark on every frame. A shuriken (four-point hira-shuriken, faceted, drawn in the text colour) replaces the 忍 seal and appears once, on the last frame. The thumbnail is the key string and the count.

## Look study: Visual, no code (2026-12-05; Indigo night adopted by the owner the same day)

Board: `storyboard-visual.html` / `.jpg`. Replaces the Transcript study after the owner asked for no code on screen: the explanation has to be a picture.

- One mechanism carries the whole video: the agent's light (a ring with a beam) falls on a file, and whatever it lights drops a mark on its log strip. A grey mark is an ordinary log line; a persimmon mark is a copy of the key.
- The persimmon slip is the fake key. Persimmon appears only on the slip and its copies, so the colour still means "leak".
- Run B shows a pale wall (the deny rule) stopping the beam before the file: no mark, 0 copies. Run C shows the key arriving inside the task card instead, and the strip fills anyway.
- The scoreboard is three mini log strips at the top of every frame, lit as each run finishes.
- Palette and shuriken are unchanged from the Transcript study: indigo night, palest indigo, persimmon; the faceted shuriken once, on the last frame.
- Every count on the board is MOCK DATA; real counts come from the saved run logs, with the date in the source line.

## Look study: Workbench (2026-12-05; Indigo night adopted by the owner the same day)

Board: `storyboard-iso.html` / `.jpg`, generated by `build-iso.py` (edit the script, not the HTML). The owner found the Visual board too flat and simple. Kai's network video (472K) and Epic Programmer's "I Cancelled Claude Code" (112K) were re-checked frame by frame on 2026-12-05. Both have depth and detail that the Visual board lacked: line-drawn objects, one machine that comes back in every beat, mono micro labels, glow and blurred back layers, evidence cards with a credit line, and big numbers with units.

- One recurring isometric scene: a laptop (the agent), a three-drawer cabinet (tests, app code, secrets) and a small printer. The printer writes the agent's log onto a paper tape that spills off the desk.
- The agent's light is a ring with a beam. The drawer it falls on is the one it opens.
- A grey tick on the tape is a log line. A persimmon stamp is a copy of the fake key.
- Run B puts a hatched pale wall in front of the cabinet. In run C the key sits on the task card, and a dashed persimmon line runs from the card straight into the printer.
- Depth: a lit floor under the desk, a faint dot grid, the desk blurred behind paper cards (frames 1, 4 and 7), and drop shadows on paper.
- The rail at the top is the chapter bar and the running score in one: TEST / RUN A / RUN B / RUN C / VERDICT.
- Palette, no-code rule and shuriken are unchanged from the Visual study.

## Explainer kit: 3 palettes, 5 techniques, one composition (2026-12-05; Indigo night adopted by the owner the same day)

Board: `storyboard-kit.jpg`. Source: `build-kit.py`, which writes each frame as its own page in `kit/` and renders it. The 3D frame loads three.js 0.160.0 from jsdelivr. Every frame is MOCK DATA.

**Top 3 palettes.** Each plate has three colours: a ground, an ink, and a leak colour. The desk, the cards and the shade are tints between the ground and the ink, so `recolor()` turns a whole video into another plate.

| Rank | Plate | Ground | Ink | Leak | Ink on ground | Leak on ground |
|---|---|---|---|---|---|---|
| 1 (recommended) | Indigo night (approved) | `#0f1b2d` | `#dce9ee` | `#ed6d3d` | 13.9 | 5.6 |
| 2 | Moss night (Wada colours) | `#253122` | `#bce4e5` | `#f15a30` | 10.0 | 4.1 |
| 3 | Seashell day (Wada colours) | `#fdd4bd` | `#1e0e3f` | `#cc1236` | 12.9 | 4.1 |

Plates that did not make the list:
- Red earth: the owner called it slop.
- The yellow poster plates: they are the thumbnail look and too loud for a 5-minute scene.
- Mint and Dusky green: the leak colour has about the same brightness as the ink. Leak vs ink measures 1.1 to 1.9, so the leak disappears in greyscale.
- Black with neon: every AI-coding channel already uses it.

**Which item gets which technique.** These come from the 2026-12-03 skill test (`engine/docs/reference/skill-test-2026-12-03.md`).

| Item | Technique | Build | Motion |
|---|---|---|---|
| Places and machines | Isometric line art, the Workbench | `build-iso.py` scene | Parts move, the whole scene does not; the beam takes 0.18 s with ease-out |
| One hero object (the key, the shuriken) | 3D in plain three.js: a key light, an ink rim light and a shadow catcher | three.js, no lighting or post-processing skill (the skill lost the test) | Slow turn and push-in only |
| Evidence | A paper card over the blurred desk, with ink marks drawn on | Brush loop from a centre line, with swell and lift (the anidoodle lesson) | The card takes 0.35 s; the mark draws in stroke order and never fades |
| Lists, runs, comparisons | Physical card stack, newest on top | HTML cards plus the `motion.js` stagger | Stagger finishes within 0.5 s; no overshoot |
| Claims and verdicts | Kinetic number plus one clear moment (the strike) | HyperFrames-style block | One 6 % punch on the claim; hold 1.5 s at the end |
| Progress | The rail | HTML | The cells fill in |

**Composition rules.**
- Every frame uses one skeleton:
  - the rail at 220
  - the object zone from 330 to 1200
  - the caption from 1230 to 1400
  - the source at 1450
- The layers always stack in this order:
  1. the ground and the dot grid
  2. the Workbench, blurred (5 px) at 38 %
  3. the technique layer
  4. the labels and the caption
- Only one technique is sharp in each beat.
- Change technique on a shared shape: the drawer front becomes the card, the tape becomes the tape on the card, and the key in the drawer becomes the 3D key.
- One light everywhere: the key light comes from the top left, and the rim is always ink.
- The leak colour belongs to the key and its copies, and to nothing else.

### Adopted: Indigo night (owner, 2026-12-05)
The engine's v3 Shorts scenes (`engine/src/short/short.css` `.v3` tokens, `v3.js`) now use Indigo night on every template, with the shuriken as the mark and the end stamp. Check frames: `engine/fixtures/_v3/out/check-indigo.jpg` (mock data). Moss night and Seashell day stay as tested alternates.

Plates 141 and 166 (listed as alternatives above, never rendered), scored the same way from mattdesl's colors.json:
- No. 141: Dark Tyrian Blue `#12354e`, Yellow Green `#afd472`, Orange `#f37420`. Ink on ground 7.6, leak on ground 4.5, leak vs ink 1.7. The lime ink pulls it toward the black-and-neon look, and the leak nearly matches the ink in greyscale.
- No. 166: Deep Slate Green `#112f2c`, Naples Yellow `#fbe6a0`, Grenadine Pink `#f48067`. Ink 11.5, leak 5.5, leak vs ink 2.1. Usable; it is a warmer, yellower version of Moss night, and it does not beat Indigo night.

### All palettes on the new composition (2026-12-05)

The owner: the new composition and techniques make every earlier palette a candidate again. All 32 (every plate tried since the Comic palette, night and day versions where a plate allows both) were rendered on the same five kit frames by `build-allpal.py`. Sheets: `palettes-all-1..4.jpg`. Top picks side by side: `palettes-top-1.jpg` (`python3 build-allpal.py --top indigo 313d seashell 265d`).

What each palette had to do: line art of the iso scene reads at phone size, the three.js key looks like an object and not a blob, the paper evidence card stands off the ground, the leak stays hot and apart from the ink, and the frame is calm enough to watch for five minutes.

Top 3:
1. **Indigo night** (adopted). Calmest of all 32. The orange key is the best 3D render in the set, and the cool ink keeps the leak the only warm thing on screen.
2. **No. 313 night** (black, lemon, carmine). The strongest identity: it reads as hazard tape, which fits a leak channel. Highest ink contrast (15.9). Costs: lemon on every line is loud over five minutes, and the carmine leak sits dark on black (3.3).
3. **Seashell day** (seashell, deep indigo, crimson). The only light palette that keeps the leak hot. Line art on paper reads cleanly, and it would stand out in a feed of dark coding videos. Cost: the evidence card has less lift on a light ground.

Wildcard: **No. 265 night** (deep violet, yellow, rose). Nobody in the AI-coding space looks like this, and the rose key renders well, but rose reads less as danger than orange or red.

Dropped, with the reason:
- Leak turns cold, so "leak = hot" is lost: 247 night, 284 night, 295 night.
- Yellow or salmon ground, too loud for long videos: 247 day, 265 day, 284 day, 295 day, 298 day, 313 day, 166 day (which also makes the leak pale cream).
- Close cousins of Moss, which loses to Indigo on calm: 268 night, 303 night, 325 night, 166 night.
- Generic near-black with red: Comic, Sumi & Signal night.
- Flat grey ink: 340 night. Brown leak looks dull: 298 night, 268 day.
- Beige or cream ground: 190 day, Sumi & Signal washi; 190 night is Red earth, already called slop.
- Ink below the line-art bar: 263 day (iso lines go faint). 141 night (lime ink, orange leak) reads, but leak vs ink is 1.7, so it fails in greyscale. 276 night is elegant but its pink leak is close to its seashell ink (1.9).
- Fine but beaten by Seashell as the light option: 303 day, 325 day.

### New search: one dark, one light (owner, 2026-12-05) — REJECTED

The owner: these "look really bad for a coding channel template". Kept as a record; see the screen-colour search below.

The owner kept Indigo night and asked for a new dark and a new light palette. The search went through every Wada plate not tried before (all but 141, 166, 190, 247, 263, 265, 268, 276, 284, 295, 298, 303, 313, 325 and 340). It tried every ordering of each plate's colours as ground, ink and leak. A trio passed only if the leak is warm (red to orange, saturated), the ink is not warm, ink on ground is at least 6, leak on ground at least 2.8 and leak vs ink at least 1.8. Light grounds also had to be calm (no saturated yellow), and beige or cream grounds were marked down. Only 12 trios from 10 plates passed. The best six were rendered on the kit: `palettes-new-1.jpg`. Indigo and the two picks side by side: `palettes-pick-1.jpg`.

- **Dark pick: No. 232 night** (Deep Indigo #051230, Pinkish Cinnamon #eeb480, Carmine #cc1236). It works as Indigo's sister: the same night ground, but the ink is warm and the leak is a true red. Its leak vs ink (3.1) is better than Indigo's (2.5), so the leak survives in greyscale. Cost: the carmine sits darker on night (3.3), so the leak glows less than Indigo's orange.
- **Light pick: No. 221 day** (Neutral Gray #b6bfc1, Black #111314, Carmine Red #a62c37). Steel grey instead of paper, so it avoids the cream ground. The iso line art reads best of all the light palettes, and the white evidence card lifts well off grey. Cost: it is the plainest; the carmine is deep, not bright.
- Runner-up light: **No. 271 day** (Cobalt Green #96d1aa, Deep Slate Green #112f2c, Pomegranite Purple #b71f57). Fresh and readable, but mint reads as fintech.
- Rendered and dropped:
  - 253 night (Cotinga purple, lemon, apricot): loud, and the apricot leak sits too close to the lemon ink (2.0).
  - 336 night (olive, pale lemon, pink): ink at 7.2 makes the iso lines faint.
  - 232 day (cinnamon, indigo, carmine): reads as a warm tan, too close to the beige ground the owner turned down.

### Screen-colour search (2026-12-05)

Why the Wada search failed: the plates are 1930s print colours (cinnamon, olive, grey card, dusty pink). On this kit they read as vintage print, not software. Indigo works because its colours are screen colours, not plate colours. So this search starts from where code lives: near-neutral editor darks, cool clean whites, and one saturated signal colour for the leak. Board: `palettes-screen-1.jpg`.

| Palette | Ground | Ink | Leak | Ink / leak / leak vs ink |
|---|---|---|---|---|
| Graphite | #15171b | #e4e7eb | #ff5a36 | 14.5 / 5.8 / 2.5 |
| Phosphor | #0b1210 | #cdeedd | #ff4f6a | 15.2 / 5.9 / 2.6 |
| Ink & cyan | #0b1016 | #a8e6f2 | #ff4757 | 13.9 / 5.7 / 2.4 |
| Paper | #f3f4f6 | #14171c | #e0412b | 16.3 / 3.8 / 4.2 |
| Blueprint | #e6edf5 | #0f2744 | #e2522a | 12.8 / 3.3 / 3.9 |
| Frost | #eef1f4 | #1a1e24 | #d92d5b | 14.8 / 4.1 / 3.6 |

Two more were drafted and dropped before rendering: slate with an amber leak (leak vs ink 1.5, so it vanishes in greyscale) and carbon blue (a twin of Graphite).

- **Dark pick: Ink & cyan.** Pale cyan line art on near-black reads like a terminal, without the green-phosphor cliché. The red leak is the only warm thing on screen. It is a real alternative to Indigo, not a shade of it.
- **Light pick: Blueprint.** Indigo's day twin: navy ink on a cool blue-white, with an orange leak. Line art reads cleanly, and a dark-mode viewer won't feel blinded the way pure white would.
- Graphite is the safe dark choice (Indigo without the blue). Paper and Frost read well but look like any docs page. Phosphor turns the scene into a terminal theme.

### Adopted: rotate Indigo, Graphite and Frost (owner, 2026-12-05)

The owner kept Indigo night and added Graphite (dark) and Frost (light). The channel rotates between the three, one per video. Engine: `.v3.t-graphite` and `.v3.t-frost` in `engine/src/short/short.css`, picked with `"theme"` in a video's `scenes.json` (`V3_THEMES` in `engine/src/short/v3.js`; the validator rejects any other name). On Frost the evidence card is white with a dark title bar, and shadows are softer. Ink & cyan and Blueprint were not taken.
