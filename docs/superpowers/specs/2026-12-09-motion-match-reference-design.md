# Motion engine: match a reference

Date: 2026-12-09. Status: approved by the owner in chat ("Yes, build it", after a side-by-side example).

## Why
Second idea taken from "The $99 Claude Motion Guide" (Eslam Elfeky, PDF v4, 2026-12-08; see `2026-12-09-shots-two-directions-design.md`): its bonus skill Reanimate (github.com/NiazMorshed2007/reanimate, MIT, last commit 2026-10-31) copies how a reference moves into a project and checks the copy frame by frame. Reanimate tracks elements only on live web pages; from a video file it compares whole frames. Our references are reels, so we take its ideas (one spec row per move, fit to named eases, side-by-side check) and measure from video ourselves.

## Decisions (owner, 2026-12-09)
1. Input: a reel or clip plus a time range, for one shot.
2. The reference wins: the shot takes the measured frames, distance and curve, with `exception: "matches <reel> <range>"`.
3. Grow, then prune: every measured move goes into a ledger; the 12 eases change only from ledger evidence and with the owner's approval.
4. Track, then check: a tracker measures the move, and a frame strip with the found box is looked at before the move enters the ledger.

## What it is (in `engines/motion/`)
- `measure.py <clip> <t0> <t1> <x,y,w,h> <outdir>`: the box is the element at rest on the last frame. Multi-scale template matching finds it in every frame (position and size; not rotation). Writes `track.json` (per frame `cx`, `cy` as fractions of the frame, `scale`, match `score`, `edge` when the box touches the frame edge) and `strip.png` (every frame, box green when found, red when not). Needs OpenCV in a venv outside the repo.
- `fit.mjs <track.json> [--add <id> --reel <reel> --what <text>]`: uses frames with score ≥ 0.5; the move runs from the first found frame to where it holds 98 % of its travel. Prints start, frames, `from` (x, y in frame fractions, scale), overshoot, the normalised curve and the RMS error of each of the 12 eases. `--add` appends the row to `measured.json`. A move first found at the frame edge is marked `from_edge` (its travel is a lower bound).
- `fit.mjs --report`: moves whose best ease misses by more than 0.04 are poor fits; 3 or more poor fits with the same shape (pairwise RMS ≤ 0.05) are proposed as a new ease (mean curve, median frames). With 30 or more moves, any of the 12 that no well-fitted move used is flagged. It proposes; it never edits `eases.mjs`.
- `measured.json`: the ledger. One row per measured move: `id`, `reel`, `t`, `what`, `frames`, `from`, `overshoot`, `best`, `err`, `curve`, `date`.
- `eases.mjs`: `sampled(curve)` and `refEases(ledger)` turn ledger rows into `ref:<id>` eases.
- `check.mjs` and `preview.mjs` accept `ease: "ref:<id>"` from the ledger. `check.mjs` fails on a `ref:` id missing from the ledger and on a shot that copies a reference without `exception`.

## Method (motion SKILL, "Match a reference")
1. `engines/script/ref.sh <url> shorts/<channel>/<slug>/out/refs` (links from the owner only; `out/` is not committed, so reels stay out of git).
2. A frame strip of the range to find the move and the element's box on its last frame.
3. `measure.py`, then look at `strip.png`: every frame of the move green and on the element, or the track is thrown out.
4. `fit.mjs --add`. The step takes the measured `frames` and `from`; its ease is the best of the 12 when its error is ≤ 0.04, else `ref:<id>`. The shot gets `exception: "matches <reel> <range>"`.
5. `preview.mjs`, then the reference and our shot side by side (half speed) and as frame strips for the owner.

## Proof (2026-12-09)
Prodsin DgWrGUAKHAb, 0:03.87, the tablet card landing: found in frames 9-27, 9 frames, rises 0.229 of the height from scale 1.1, no overshoot; best fit `softLand` (prototype: 0.024 over 9 f; built tool, fitting length and ease together: 0.013 over 8 f). Copied onto quantum-crack shot 5 (the FIPS 203 card) in a copy of the Short; the approved motion plan is unchanged. First ledger row.

## Limits
Rotation is not measured. Opacity is not measured. A move that starts off frame is measured from its first visible frame. Camera moves are measured by the 2026-12-07 method (`motion-refs-2026-12-07.md`), not this tool.
