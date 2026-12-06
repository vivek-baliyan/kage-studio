# Skill test, 2026-12-03: what we keep

Five Claude Code animation skills, each run with and without the skill on the same prompt and the same round-2 feedback (`shorts/thecodeshinobi/one-skill-difference/`, rules in its `brief.md`). Owner's verdict on the round-2 videos, 2026-12-03:

| Skill | Winner | What made the difference |
|---|---|---|
| HyperFrames | skill | One clear moment (stale branches struck out), safe-area layout, a snapshot check before finishing |
| Three.js (lighting + post-processing) | **no skill** | The run without the skill made a richer cup; the skill's post-processing flattened it |
| Motion Design (LottieFiles) | skill | Entrances decelerate, exits accelerate, a tight stagger, one easing used everywhere |
| anidoodle | skill | Strokes drawn in a painter's order with swell and lift, instead of shapes fading in |
| Kinetic typography | tie | |

Raw videos: `shorts/thecodeshinobi/one-skill-difference/assets/runs/<tool>/compare-round-{1,2}.mp4`. Cost: about $46 for both rounds.

## Lessons for every channel

1. **The feedback note mattered more than the skill.** Round 2 improved every run, with or without a skill. The lines that did the work are now engine rules (below) and a review command.
2. **A skill isn't automatically better.** Three.js got worse with its skill. Before a skill joins our pipeline, run one before/after on a real scene from our videos.
3. **Measure the end hold; don't eyeball it.** Three round-2 notes asked for a final frame held still for 1.5 s (HyperFrames, anidoodle, kinetic type). Measured with `review` (corrected 2026-12-03), every round-2 run held: HyperFrames 1.6 s and 2.0 s, anidoodle 1.8 s and 2.2 s, kinetic type 2.1 s without the skill and 1.5 s with it. *Correction:* the first version of this note said anidoodle held 0.1 s or less and kinetic type flickered. That came from a bug in `review`: it read tiny changes printed as exponents (`3.9e-05`) as `3.9`, so grain and paper textures counted as motion. Fixed in `parseDiffs` (`engine/src/review.mjs`), with a test.
4. **Motion grammar** (from the motion-design skill), now in `engine/src/kit/motion.js`:
   - Arrivals decelerate (`easeOut`), exits accelerate (`easeIn`), moves on screen use `easeInOut`. Never linear for spatial movement.
   - Never opacity alone for an important change: move it, scale it or draw it.
   - Three layers in every scene: the primary action, a secondary reaction, and slow ambient motion so no frame is dead.
   - A group enters as one stagger that finishes within 0.5 s (`stagger`).
   - One motion personality per channel: a signature easing, three durations, one entrance (`PROFILES`). New scenes take their numbers from the profile, not fresh guesses.
   - Material sets the overshoot (`settle`): paper and puppets 3–5 %, rigid UI none.
5. **Draw, don't fade** (from anidoodle). A style is a way of making marks: medium, edge, stroke order. When something drawn appears, it's drawn on in the order a real artist would draw it.
6. **Phone-first** (the round-2 feedback, all from HyperFrames' layout rules):
   - The main element fills most of the frame; no small window floating in empty space.
   - No text under 28 px at 1080 wide. Keep text inside the 80 % title-safe box.
   - Something moves in the first half-second.
   - One clear moment per beat, not a list scrolling past.
   - The name or the payoff is the biggest thing at the end, and the last frame holds still for 1–1.5 s.
7. **Look at the frames before anyone else does.** `node engine/src/cli.mjs review <slug>` (and the last step of `all`) measures the opening, dead air and the end hold, and writes `out/review.jpg`: 8 frames, the last one 0.1 s from the end. Read the sheet for framing; the numbers can't judge that. Since review v2 (2026-12-05) it also writes `out/cuts.jpg` (2 frames either side of every scene cut) and `out/review.json`: one-frame pops, black frames, silence, true peak, brand palette and leak colour, text size by role, clipped and overlapping text, the safe box, reading time, and words the voice did not say.

`review` limits (`engine/src/review.mjs`): Shorts must move by 0.5 s, never sit still for more than 1.5 s, and hold the last frame for 1 s; films get 3 s, 4 s and no hold rule. "Still" means a mean frame change under 0.1 (0–255 grey, measured at 270 px wide); a slow camera drift measures 0.2–0.5 and counts as motion.

## TheCodeShinobi

- **Personality:** snappy and decisive. `easeOut`, durations 0.18 / 0.35 / 0.6 s, slide-and-scale entrances, no overshoot on UI, one punch (about 6 % scale) on the claim only.
- **Terminal scenes:** zoom in so the line that matters fills the frame. On our "99 % cheaper" Short, frames 6 and 7 of the review sheet show the whole console session, with its text far too small to read on a phone. One line, big, beats the whole session small.
- **End card:** the claim's verdict, biggest on screen, held still for 1–1.5 s. The "99 %" Short ends with 0 s of hold (measured 2026-12-03).
- **Before/after is our hook.** This test is the format: same input, two real outputs, side by side, with the cost and the date on screen.
- **3D:** don't reach for a 3D skill by default. Plain three.js with its standard lighting looked better here.

## Katha Shankh

- **Personality:** calm and weighted. `sine` easing, durations 0.4 / 0.8 / 1.4 s, 4 % settle on puppets and paper, no pops or punches.
- **Draw, don't fade.** Kolam, rangoli, Madhubani borders and Pattachitra outlines are drawn on in stroke order; puppets are lowered in on strings or step in from the wings, never faded up.
- **Each folk style has its own mark-making.** Write it in the style's spec next to the palette: the medium (lampblack, natural pigment, leather dye), the edge (double outline, dotted fill, perforations), and the order an artist draws in. A palette swap on the same shapes isn't a new style.
- **Ambient layer always on:** a puppet's sway, the lamp's flicker behind a Tholu screen, dust in the light, a slow camera push. Films may sit for up to 4 s, but ambient motion keeps those seconds alive.
- **Films still open fast.** Something moves within 3 s; the conch note and the first stroke land together.
