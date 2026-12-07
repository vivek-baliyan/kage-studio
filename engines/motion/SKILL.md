---
name: motion
description: Decide when and how each shot of an approved shot list moves - trigger word, ease, frames, hold, and the join to the next shot - under the channel's house rules. Usage: /motion <channel> <slug>. Stops at AWAITING APPROVAL.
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
| drawn (stroke, box, underline, crack) | `softLand` 8 |
| number, bar, counter | `cruise` (linear), stepped |
| text replaced | `step`, 1 f |
| list or grid fills | each item `glide` 10, onsets 1-3 f apart, uneven (3,2,2,1,2) |
| view moves inside the card (push, pull, pan) | the card's move, house ease: push `glide`, pull `accelExit` |
| state flips (colour, on/off, dim) | `step` 1 f, or `softInOut` 9 |

Eases are the 12 in `eases.mjs` plus `step`. `popOver`, `crashIn`, `bounceHard` overshoot: only with an exception.

## 2. Rules
- **Trigger on the word.** Every step names its element (`el`: an element id, or `view` for the camera inside a shot) and fires on a word spoken in that shot's `words` (else its line), the word the change is about. Text lands 2 f before it (`lead: 2`). Several steps in a shot: each on its own word.
- **Hold** at least 1.0 s after the last step, with one living thing on it (1 px/f drift). The last shot holds 1.0-1.4 s.
- **Join** the next shot by `cut` on motion (the next shot opens mid-move), `carry:<element id>` (one object rides across; the shots engine reuses ids for the same object), `cover` (the next shot slides over the old) or `travel` (the camera moves from this `view` to the next on the one world canvas: two pushes, `glide` then settle, 0.6-1 s, at a story turn only, about 4-6 per Short). Never a crossfade.
- **Caption** words appear on their spoken word (`step`, 1 f); `**key**` words get no extra motion.
- **One punch** (~6 % scale, `snapSettle`) per Short, on the verdict.
- **Calm body.** Busy motion only in the opening 3 s. One change per spoken key word, about one every 1.6-2.3 s; constant motion reads as cheap.
- **The card's signature wins** where its timing is the point (a 6 f crash zoom): keep its frames, swap the curve family to the house eases. Anything that breaks a rule: `exception: "<reason>"` on that shot.
- **Never move** the caption, the source line, the `NN / NN` chapter label (if the shots have one), any `locked` layer, or the corner mark. Only the mark's end stamp in the last shot moves: `snapSettle` from 350 %, ~18 f.
- Colours are roles from `brand.json`; motion never names a colour.

## 3. Output (in the video folder)
`motion.json`:
```json
{ "slug": "<slug>", "fps": 30, "shots": [
  { "shot": "s01", "line": 1, "recipe": "<card>",
    "steps": [{ "el": "lock.crack", "on": "crack", "what": "crack draws across the lock", "change": "drawn", "ease": "softLand", "frames": 8 }],
    "lead": 2, "hold": 1.2, "join": "cut", "punch": false } ] }
```
`shot` is the shots.json `id`; `line` is a number or a list. `motion.md`: the same as a table `# | line | recipe | on word → what (ease, frames) | hold | join`, then exceptions, then `Status: AWAITING APPROVAL`.

Run `node engines/motion/check.mjs shorts/<channel>/<slug>/motion.json` and fix every `FAIL`. Then show the owner `motion.md` and stop. Nothing is rendered.

## 4. Learning
When the owner changes a motion at approval, write down why in `motion.md`. The same correction twice becomes a row or a rule here.
