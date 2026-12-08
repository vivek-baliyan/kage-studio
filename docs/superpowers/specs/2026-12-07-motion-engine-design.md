# Motion engine: design

Date: 2026-12-07. Status: approved by the owner in chat.

## Why
The shots engine (`engines/shots/`) decides what is on screen per shot: one real object, one video-shotcraft recipe card and two keyframes a → b. Nothing yet decides when a → b fires, how fast, on what curve, how a held frame stays alive, or how one shot meets the next. Recipe cards come from different authors with their own eases; without one set of rules every shot feels made by someone else.

The engine was first scoped as a camera-direction engine. Once shots moved to one card and two keyframes per shot, the owner judged a separate camera layer obsolete: any camera move a shot needs is inside its card. What is left is timing and feel.

## What it is
`engines/motion/`, a Claude skill (the work is judgment, the code only checks):

- `SKILL.md`: the method below.
- `eases.mjs`: the 12 measured eases as functions, so the render engine and the check use the same curves.
- `check.mjs <motion.json>`: fails on any house rule broken. `node check.mjs` with no file runs its self-test.
- `preview.mjs <video-folder> [shot ...]` (added 2026-12-09, owner chose a moving preview over approving a table): plays motion.json over the approved keyframe stills in headless Chrome and writes `out/motion-preview/NN.mp4` and `preview.mp4`. Each step names its element with `sel`, a CSS selector into the still (the b still is the end state; `from` gives the start; `cls`/`was` switch a class between the a and b states and move the element between the two places). Word times are estimated from the `shots.md` spans until a voice exists. A `sel` that matches nothing stops the render.

`.claude/skills/motion` is a symlink to `engines/motion`, so `/motion <channel> <slug>` runs it.

Input: today the approved `shots.md` table; when the shots engine adds it, its `shots.json` (per shot `id`, `line`, `words`, `card`, `view` on one world canvas, `elements` with stable ids and a suggested `on` word; top-level `locked` layers), approved through `shots.md`; without `shots.json`, the `shots.md` table (`#`, `line(s)`, `recipe: a → b`, `hold`, `leak`). Also `script.md` (the spoken words), `brand.json`. Output in the video folder: `motion.json` and `motion.md`, marked `AWAITING APPROVAL`. Times are spoken words, not seconds; the render engine resolves them once the voice has word timestamps.

Not in scope: rendering, word timestamps, voice, sound, a camera layer.

## Evidence (all 2026-12-07 unless dated)
- Reference reels, camera measured with OpenCV (ECC affine per frame) and frame strips. leadgenman DeAQ1OzNb7d (155x): 0 cuts, 0 camera moves, the data moves. techie007.dev DeJK36fMxuk (11.5x): 0 cuts, 6 moves in 51 s, 0.5-1 s eased, still between. winkguys DePKR3pTpIm (108x): 1 move. winkguys DfJ52pVzp67 (86x): a punch every ~3 s. Prodsin DgWrGUAKHAb (2026-11-30): camera busy only in the 8 s hook; the object reacts on the coloured spoken word. Element changes carry the rhythm: one per 0.3-2.3 s. Notes: the shared side-session notes, `motion-refs-2026-12-07.md`.
- motionmaxxing (github.com/Tejashmakwana/motionmaxxing, Apache-2.0, commit 8c8ec0f, 2026-10-06): 12 eases fitted to 4,288 moves in 53 professional moments; median move 10 f; landing decelerates (58 % ease-out), leaving accelerates; overshoot under 9 % and late; nothing grows from zero; elements arrive by moving (3,392 transform entries vs 584 fades); no crossfades between scenes; text lands 0-2 f before its spoken word. Its own caveat: whole films are calmer than its 3-7 s moments.
- Design systems: entrances ease-out 200-500 ms, exits shorter and accelerating (web.dev "Choosing the right easing"; Atlassian design, "Applying motion"). LottieFiles motion-design-skill: linear only for spinners and progress bars.
- What reads as cheap: constant, uniform motion; slow moves with still moments read as deliberate (nerdbot, 2026-05-13; clipcreator.ai, 2026).
- Channel: `channel.md` §8 (snappy, ease-out, no overshoot on UI, one ~6 % punch on the claim, end held 1-1.5 s).

## Method
1. **Gate.** `shots.md` must exist and not say `AWAITING APPROVAL`.
2. **Read the change, not the card.** For each shot, name what a → b is and take the row's defaults:

| Change a → b | Ease, frames @30 |
|---|---|
| arrives | `softLand` 12 (hero: `snapSettle` 11), moves in or comes down from 104-130 %; opacity only as a 4-6 f helper |
| leaves | `accelExit` 13, or `crashOut` 17 into a cut |
| moves (parks, re-places, shrinks to a label) | `glide` 18, with `to` |
| drawn (stroke, box, underline) | `softLand` 8 |
| number, bar, counter | `cruise` (linear), stepped |
| text replaced | hard step, 1 f |
| list or grid fills | each item `glide` 10, onsets 1-3 f apart, uneven |
| view moves inside the card | the card's own move, house ease (`glide` push, `accelExit` pull) |
| state flips (colour, on/off) | hard step, or `softInOut` 9 |

   A new kind of change is a new row here, not code.
3. **Trigger.** Each step fires on a word spoken in that shot's line; text lands 2 f before it (`lead`).
4. **Hold.** At least 1.0 s after the last step. A hold keeps one living thing: 1 px/f drift.
4b. **How each element travels** (added 2026-12-08, owner asked what the elements themselves do). Every arrival has `from` (rise 0.06-0.08 of the height, slide 0.05 of the width, or come down from scale 1.04-1.3; never under scale 0.8 or over 0.25 of the frame), every exit `to` (onward, accelerating). Opacity is a 4-6 f `fade` helper only. Parts of one element (`children`) start 1-3 f apart, uneven. Each shot names its `alive` thing on the hold, `depth` (layers behind at 0.3-0.7 of the foreground speed) where layered, and `react` (the rest dims to 0.3-0.8 when the hero moves). Sizes from motionmaxxing's measured travel (median entry 8.5 % of height) and its rules R1.6, R1.8, R1.12, R6.5.
5. **Join.** `cut` on motion (the next shot opens mid-move), `carry:<element id>` (one object rides across), `cover` (the next shot slides over), or `travel` (the camera moves between two `view`s on the world canvas, 0.6-1 s, at story turns only, about 4-6 per Short: the techie007 rule). Never a crossfade.
6. **Punch.** One ~6 % punch in the whole Short, on the verdict.
7. **End.** The last shot holds 1.0-1.4 s.
8. **The card's signature wins.** Where a card's own timing is its point (a 6 f crash zoom), keep it; swap only the curve family (no springs, no overshoot). Breaking a house rule needs `EXCEPTION: <reason>` in that shot.
9. **Never move** the caption, the source line, the `NN / NN` chapter label if the shots keep it, any `locked` layer, or the corner mark. The mark's end stamp in the last shot may be landed. Caption words step on as spoken. (Whether Shorts keep the chapter label is the owner's call through the shots engine, open on 2026-12-07.)
10. **Output and stop.** `motion.json`, `motion.md`, `check.mjs` passes, `Status: AWAITING APPROVAL`.

## motion.json
```json
{
  "slug": "quantum-crack",
  "fps": 30,
  "shots": [
    {
      "shot": "s01", "line": 1, "recipe": "stroke-segment-build",
      "steps": [{ "el": "lock.crack", "on": "crack", "what": "crack draws across the lock", "change": "drawn", "ease": "softLand", "frames": 8 }],
      "lead": 2, "hold": 1.2, "join": "cut", "punch": false
    }
  ]
}
```
`what` names keyframe elements in plain words. `exception` (string) is optional per shot.

## Check
`check.mjs` fails on: a shot with no steps; a step word not in that shot's `words` (or line of `script.md`); a step `el` that is not an element of `shots.json` or `view`; an ease not among the 12; an overshoot ease (`popOver`, `crashIn`, `bounceHard`) outside an exception; `frames` outside 1-60; a hold under 1.0 s (last shot: outside 1.0-1.4 s); more than one punch; a join other than `cut`, `carry:<x>`, `cover`, `travel`; a step moving a `locked` layer, chapter label, source line or caption; an arrival without `from` or an exit without `to`; `from`/`to` scale under 0.8 or travel over 0.25 of the frame (without an exception); a fade outside 2-8 f; children gaps outside 1-3 f; a shot without `alive`; `react.dim` outside 0.3-0.8; `depth.bg` outside 0.3-0.7. Self-test: every ease has f(0)=0, f(1)=1 and lies within 0.06 of motionmaxxing's measured shape at t = 0.1/0.25/0.5/0.75; a good sample passes and each broken rule fails.

Flexibility test: run on the encryption Short and on the second, unlike script the shots engine tests with. If either needs a code change rather than a new row, fix the design before the commit.

## Rules carried from CLAUDE.md
The owner approves the motion plan after watching its preview. The preview is the only render this engine makes (silent, estimated times); nothing is uploaded.
