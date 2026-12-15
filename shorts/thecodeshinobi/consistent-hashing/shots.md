# Shots: consistent-hashing (2026-12-13)

Direction: hybrid of 1 and 2 (owner, 2026-12-13). The built object (four servers and their keys, a row that bends into a ring) carries the mechanism; our real `measure.py` run carries every number. See `directions.md`.
Theme: indigo (default). Times are estimates from the word count at 214 wpm; they move to `timings.json` once the voice exists.
Stills: `out/stills/board.png` (24 keyframes from `assets/shots.py`, all pass the frame check).

## Chapters
- 01 / 03 The problem: lines 1-4
- 02 / 03 The ring: lines 5-8
- 03 / 03 The verdict: lines 9-10

## Shot list
| # | line(s) | time | chapter | on screen (the real thing) | source and date | recipe: a → b | hold | leak |
|---|---|---|---|---|---|---|---|---|
| 01 | 1 (to "load") | 0.0-3.6 | 01 | four server boxes S1-S4 under 20 key chips | (setup, no claim) | assemble-then-type-flyin: four servers and dim keys → S5 slides in, dashed, on "fifth" | 1.0 s | none |
| 02 | 1 ("Now four out of five…") | 3.6-7.0 | 01 | 16 of 20 chips light as moved; chip "79.94% MOVED" | our run, measure.py, 2026-12-13 | unit-dot-swarm-regroup: chips dim → 16 light on "four out of five", the number lands on "wrong" | 1.2 s | the 79.94% chip |
| 03 | 2 | 7.0-12.3 | 01 | one real key hashed: `md5("user:42") % 4 = 0 → S1`, then `% 5 = 3 → S4` | measure.py MD5, 2026-12-13 | document-typewriter-reveal: `md5("user:42") % 4` types → both results written, the % 5 line on "remainder" | 1.5 s | none |
| 04 | 3 | 12.3-16.8 | 01 | the real terminal output of `measure.py`, the mod line boxed | our run, 2026-12-13 | draw-svg-trace: output dim → box drawn round `hash % N moved 79,942 = 79.94%` on "eighty percent" | 1.5 s | the box |
| 05 | 4 | 16.8-19.1 | 01 | the lit chips sink grey; keyword USELESS | Karger et al., STOC '97, 1997-05 | element-body-moves: lit chips → lose lift and grey out on "useless" | 1.0 s | none |
| 06 | 5 | 19.1-23.3 | 02 | the server row bends into a ring, keys on it; CONSISTENT HASHING in the centre | term: Karger 1997; ring: Dynamo, SOSP '07, 2007-10 | line-carry-transition: straight row → ring, on "ring" | 1.2 s | none |
| 07 | 6 | 23.3-26.6 | 02 | one key dot walks clockwise to S3; CLOCKWISE | Dynamo, SOSP '07, 2007-10 | glow-flyline-moves (flyline-arc): dot at its hash → path traced to S3 on "first server" | 1.0 s | none |
| 08 | 7 (to "behind it") | 26.6-30.0 | 02 | S5 drops between S3 and S4; only the arc just behind it lights | Dynamo, SOSP '07, 2007-10 | fui-hud-moves (reticle-lock-on): ring of four → S5 locks on, arc S3→S5 lights on "behind" | 1.0 s | the arc |
| 09 | 7 ("Nineteen percent…") | 30.0-33.4 | 02 | the real terminal: ring line boxed, plus the real "checks passed" line | our run, 2026-12-13 | draw-svg-trace (through-line, see notes): output dim → box round `ring, 100 points/server 19.41%` on "nineteen" | 1.2 s | the box |
| 10 | 8 | 33.4-37.6 | 02 | each server clones into 4 spots; load bars from our run level out (1 spot: 3,920-34,408 keys → 100 spots: 16,828-23,341) | Dynamo 2007-10 · our run 2026-12-13 | cloner-depth-echo: one spot per server, uneven bars → spots spread round the ring, bars level on "even" | 1.0 s | none |
| 11 | 9 | 37.6-41.2 | 03 | the five-server ring; our real `h(k) % n` struck in its centre | measure.py, 2026-12-13 | outline-word-fill: lit arc from 08 → arc fades, `h(k) % n` struck on "problem"; verdict held still | 1.5 s | none |
| 12 | 10 | 41.2-43.5 | 03 | channel end stamp: large shuriken, "Follow" | (CTA) | channel end stamp: shuriken lands → "Follow" under it, held 1.5 s | 1.5 s | none |

12 shots, 43.5 s, one change about every 1.8 s inside shots (each shot's a → b change plus the cut).

## Notes
- EXCEPTION (shots 04 and 09): draw-svg-trace leads twice. The boxed terminal line is the through-line of the hybrid direction: every number is our real output, boxed the same way, so the viewer learns "a box = our run".
- Shot 03 is a real computation: MD5 of `user:42` (first 8 bytes) is 6258559928114592308; `% 4 = 0`, `% 5 = 3`. Same hash as `measure.py`.
- Shot 05's source line is Karger 1997 ("Suddenly, all cached data is useless"); the screen shows only USELESS, and the caption says "most", which matches our 79.94%.
- Shot 10's bars are the real per-server counts from `measure-output.txt` (1 spot vs 100 spots, after adding the 5th); the drawing shows 4 spots per server so they are visible, not 100. The source line names our run.
- Shot 11 uses `h(k) % n` from `measure.py` (`return lambda k: h(k) % n`), shortened from the full line to fit.
- The ring frames are smaller than the stage allows because 3-4 line captions take body room; if captions are cut to the keyword only, the ring can grow.
- Not done: no motion, voice, sound or render.

Status: APPROVED by the owner, 2026-12-13
