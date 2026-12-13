---
name: motion
description: 'Decide when and how each shot of an approved shot list moves - trigger word, ease, frames, hold, and the join to the next shot - under the channel''s house rules. Usage: /motion <channel> <slug>. Stops at AWAITING APPROVAL.'
---
# Motion engine

Times and shapes the change in every shot. The shots engine already chose what is on screen, the video-shotcraft card and keyframes a → b; motion decides when a → b fires, on what curve, for how long, how the hold stays alive and how the shot meets the next. No camera layer: a camera move lives inside its card. Spec: `docs/superpowers/specs/2026-12-07-motion-engine-design.md`.

Input: `$ARGUMENTS` = a channel id and a slug; the folder is `shorts/<channel>/<slug>/`.

## 0. Gate
- `shots.md` must exist and not say `AWAITING APPROVAL`. If it does, stop: the shots are not approved.
- Read `shots.json` if the shots engine wrote one (planned hand-off): per shot `id`, `line`, `words` (the spoken words it covers), `card`, `view` (what the camera frames at rest, world coords), `elements` (stable `id`, box, `role`, and `on`, a suggested word: the final timing is yours); top level `locked` (layers that never move: caption, source). Ignore fields you don't need. Without `shots.json`, read the `shots.md` table (`#`, `line(s)`, `recipe: a → b`, `hold`, `leak`); if a needed field is missing, stop and say which.
- Also read `script.md`, `channels/<id>/channel.md` §8 and `brand.json`.
- For each recipe, read its card `~/.claude/skills/video-shotcraft/references/shots/<category>/<name>.md` for its signature timing only.

## 1. Read the change, not the card
Name what a → b is and take the row's default. A new kind of change gets a new row here, not code.

| Change a → b | Ease, frames @30 |
|---|---|
| arrives | `softLand` 12 (hero: `snapSettle` 11); moves in, or comes down from 104-130 %; opacity only as a 4-6 f helper; nothing grows from zero |
| leaves | `accelExit` 13; `crashOut` 17 into a cut |
| moves (parks, re-places, shrinks to a label) | `glide` 18, with `from`, `to`, or `cls` when the a and b stills differ by a class |
| drawn (stroke, box, underline, crack) | `softLand` 8 |
| number, bar, counter | `cruise` (linear), stepped |
| text replaced | `step`, 1 f |
| list or grid fills | each item `glide` 10, onsets 1-3 f apart, uneven (3,2,2,1,2) |
| view moves inside the card (push, pull, pan) | the card's move, house ease: push `glide`, pull `accelExit` |
| state flips (colour, on/off, dim) | `step` 1 f, or `softInOut` 9 |

Eases are the 12 in `eases.mjs` plus `step`, and `ref:<id>` for a move copied from a reference (2b). `popOver`, `crashIn`, `bounceHard` overshoot: only with an exception.

## 2. How each element travels
Every step says how its element moves, not only when. Distances are fractions of the frame (`x` of width, `y` of height, `scale` of final size); a card's own path sets the direction, these set the size.

| Field | Says | House default |
|---|---|---|
| `from` (every arrival) | where it starts | rises from `y` 0.06-0.08 below, or slides `x` 0.05 from the side the eye comes from; a hero comes down from `scale` 1.04-1.3. Never from `scale` under 0.8, never more than 0.25 of the frame. |
| `to` (every exit) | where it goes | onward along its heading, accelerating, about 10 % further than it came in |
| `fade` | opacity helper, frames | 0.3 → 1 over 4-6 f with the move; never a fade on its own |
| `children` | parts of one element (pills, letters, dots, rows) | `{ "n": 3, "gaps": [2, 1, 3] }`: onsets 1-3 f apart, uneven, each overlapping the last one's tail |
| `alive` (per shot) | the one thing that moves on the hold | background or parked element drifts 1 px/f, a counter ticks, a scan light passes; text the viewer must read stays still; `"none: <reason>"` if nothing should |
| `depth` (layered shots) | `{ "bg": 0.5 }` | layers behind move at 0.3-0.7 of the foreground speed, so it reads as depth, not a slide |
| `react` (per shot) | `{ "dim": 0.55 }` | when the hero moves, the rest dims to 0.3-0.8 and stays put |

**Name the element in the still.** Every step has `sel`, a CSS selector into the shot's keyframe still `out/stills/NN{b}.html` (`"still": "a"` on the shot when only the a still has the element). The still is the end state; `from` says where it starts. Where a and b differ by a class, give `cls` (the b class) and `was` (the a class): the preview switches them on the word and moves the element between the two places. Also: `"split": true` splits text into letters for `children`; `"blur": 1.6` blurs a fast view move at its peak; `"from": { "ry": -90 }` turns on Y; `"alive_move": { "sel": ".star", "y": 0, "rot": 0.2 }` per shot moves one element per frame on the hold.

## 2b. Match a reference (when the owner names a reel, a range and a shot)
The reference wins for that shot. Spec: `docs/superpowers/specs/2026-12-09-motion-match-reference-design.md`. OpenCV setup, once: `python3 -m venv ~/.venvs/kage-motion && ~/.venvs/kage-motion/bin/pip install opencv-python-headless numpy`.
1. `engines/script/ref.sh <url> shorts/<channel>/<slug>/out/refs` (links from the owner only; `out/` is not committed). A frame strip of the range (`ffmpeg -ss <t0> -t <len> -i <clip> -vf "scale=216:-1,tile=9x4" -frames:v 1 s.png`) finds the move and the element's box at rest on its last frame, in the clip's pixels.
2. `~/.venvs/kage-motion/bin/python -I engines/motion/measure.py <clip> <t0> <t1> <x,y,w,h> out/refs/<id>`. Look at `strip.png`: every frame of the move green and on the element, or move the box or range and measure again. A slipped track never enters the ledger.
3. `node engines/motion/fit.mjs out/refs/<id>/track.json --add <id> --reel "<creator reelid (date)>" --what "<what moves>"`. It prints the step's ease (the best of the 12 if it fits within 0.04, else `ref:<id>`), `frames` and `from`. Put those in the step as measured, and on the shot `exception: "matches <reel> <range>"`. Rotation and opacity are not measured: say in `what` if the reference also turns or fades.
4. Run the check and the preview, then show the owner the reference and our shot side by side at half speed (`ffmpeg ... hstack, setpts=2*PTS`) and as two frame strips.

A reference that is a live web page (not a reel): use the `reanimate` skill's `capture.ts --url <page> --out out/refs/<id> --selector <section> --trigger load|scroll|hover --track "<el>"`, which reads the page's declared animations and tracks the element; take its timing, ease and travel into the step and the ledger row the same way (`--add` needs a `track.json`; write the row by hand from its spec if the format differs).

The render engine checks the copied move again on the final render (its step 4).

`engines/motion/measured.json` is the ledger of every measured move. `node engines/motion/fit.mjs --report` proposes a new ease when 3 or more moves fit none of the 12 and share a shape, and, from 30 moves, flags eases none of them used. Show its proposals to the owner; change `eases.mjs` only on their yes, with the ledger ids as its source.

## 3. Rules
- **Trigger on the word.** Every step names its element (`sel` in the still; `el`: an element id, or `view` for the camera inside a shot) and fires on a word spoken in that shot's `words` (else its line), the word the change is about. Text lands 2 f before it (`lead: 2`). Several steps in a shot: each on its own word.
- **Hold** at least 1.0 s after the last step, with one living thing on it (1 px/f drift). The last shot holds 1.0-1.4 s.
- **Join** the next shot by `cut` on motion (the next shot opens mid-move), `carry:<element id>` (one object rides across; the shots engine reuses ids for the same object), `cover` (the next shot slides over the old) or `travel` (the camera moves from this `view` to the next on the one world canvas: two pushes, `glide` then settle, 0.6-1 s, at a story turn only, about 4-6 per Short). Never a crossfade.
- **Caption** words appear on their spoken word (`step`, 1 f); `**key**` words get no extra motion.
- **One punch** (~6 % scale, `snapSettle`) per Short, on the verdict.
- **Calm body.** Busy motion only in the opening 3 s. One change per spoken key word, about one every 1.6-2.3 s; constant motion reads as cheap.
- **The card's signature wins** where its timing is the point (a 6 f crash zoom): keep its frames, swap the curve family to the house eases. Anything that breaks a rule: `exception: "<reason>"` on that shot.
- **Never move** the caption, the source line, the `NN / NN` chapter label (if the shots have one), any `locked` layer, or the corner mark. Only the mark's end stamp in the last shot moves: `snapSettle` from 350 %, ~18 f.
- Colours are roles from `brand.json`; motion never names a colour.

## 4. Output (in the video folder)
`motion.json`:
```json
{ "slug": "<slug>", "fps": 30, "shots": [
  { "shot": "s01", "line": 1, "recipe": "<card>",
    "steps": [{ "el": "sciam-card", "sel": ".hero", "on": "crack", "what": "card lifts toward camera", "change": "arrives",
                "ease": "snapSettle", "frames": 11, "from": { "scale": 1.12 }, "fade": 5 }],
    "alive": "dim page drifts 1 px/f", "depth": { "bg": 0.5 }, "react": { "dim": 0.55 },
    "lead": 2, "hold": 1.2, "join": "cut", "punch": false } ] }
```
`shot` is the shots.json `id`; `line` is a number or a list. `motion.md`: the same as a table `# | line | recipe | on word → element: from → (ease, frames) | alive on hold | hold | join`, then exceptions, then `Status: AWAITING APPROVAL`.

Run `node engines/motion/check.mjs shorts/<channel>/<slug>/motion.json` and fix every `FAIL`.

Then render it moving: `node engines/motion/preview.mjs shorts/<channel>/<slug> [shot ...]` writes `out/motion-preview/NN.mp4` and `preview.mp4`, from motion.json over the stills (word times estimated from the `shots.md` spans until there is a voice; no sound). Look at a frame sheet of every shot (`ffmpeg -i NN.mp4 -vf "select='not(mod(n\,9))',scale=240:-1,tile=5x2" -frames:v 1 sheet.png`) and fix what is wrong before the owner sees it. Then show the owner `preview.mp4` and `motion.md`, and stop.

## 5. Learning
When the owner changes a motion at approval, write down why in `motion.md`. The same correction twice becomes a row or a rule here.
