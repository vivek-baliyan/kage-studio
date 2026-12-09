# Shots engine: two directions before the board

Date: 2026-12-09. Status: approved by the owner in chat ("yes, go ahead").

## Why
The owner shared "The $99 Claude Motion Guide" (Eslam Elfeky, @therenderatelier, PDF v4, 2026-12-08). Most of it the engines already do, often with stricter, measured numbers (its 13-part prompt formula is our `motion.json` fields; its ease rule is ours). What it does that we don't, in pipeline order: a mood board of two directions before anything is built (its step 04, "the part that kills the slop"), copying a reference's motion (its bonus skill, Reanimate), and a final render (HyperFrames or Remotion). The owner chose to take them one at a time in pipeline order; this spec is the first.

The guide's two directions differ by palette and fonts. Ours are fixed per channel (`brand.json`, owner decisions of 2026-12-05), so ours differ by **staging**: how the key moments are shown.

Not taken from the guide: pop with overshoot (we ban it), talking-head and wall-colour prompts (faceless channel), a palette pulled from footage, liquid logo / shader gradients / liquid glass, ready-made prompts (we have 124 video-shotcraft cards).

## Decisions (owner, 2026-12-09)
1. Directions differ by staging, not colour or font.
2. Only the key moments get two stagings: the hook, the turn and the verdict. Six stills.
3. The owner picks a whole direction; the rest of the board follows its idea. Borrowing one moment from the other direction is allowed and noted as an `EXCEPTION`.
4. The stop happens on every Short unless the brief's intake block sets `Direction:`.

## Changes
- `engines/script/SKILL.md`: intake gets `Direction: ask | <one line>` (default `ask`); `brief.md` carries it.
- `engines/shots/SKILL.md`: new step 1b "Two directions" after chapters; the gate stops while `directions.md` says `AWAITING DIRECTION`.
  - The three moments: the hook (line 1), the turn (the snapback line the script tags, else the line the story turns on), the verdict.
  - Two one-line staging ideas, each held across all three moments, both in the video's theme, both passing the frame check. They differ in what is on screen (for example "the real pages and dates" against "one built object that changes").
  - `assets/directions.py` on `kit.py` draws one still per moment per direction (the end state, the b keyframe) into `out/directions/`; `render.sh out/directions` checks them and makes `board.png`, one row per direction.
  - `directions.md`: the two ideas, why each fits this script, the board, `Status: AWAITING DIRECTION`. Stop.
  - After the pick: the pick (and any borrowed moment as `EXCEPTION`) goes in `directions.md` and the `shots.md` header; the chosen stills become those shots' b keyframes; the rest of the board follows the idea. The owner's reason for the pick is written in `directions.md`; the same reason twice becomes a rule in the shots SKILL.
- `engines/shots/kit.py`: `build(..., cols=None)` so a board can be laid out one row per direction.

Not changed: the motion engine (it reads `shots.md` as before), the sound engine, `brand.json`.

## Check
- `python3 engines/shots/kit.py` prints `ok`.
- Proof on quantum-crack (its shots are already approved, so this only shows the step working): direction 1 is the approved staging (real pages and the timeline), direction 2 a built lock. Both rows pass `render.sh`; the owner sees `out/directions/board.png`. The approved `shots.md` is not changed.
