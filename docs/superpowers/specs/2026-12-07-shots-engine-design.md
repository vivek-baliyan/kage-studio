# Shots engine: design

Date: 2026-12-07. Status: approved by the owner in chat ("create the engine").

## Why
The script engine gives each line a one-phrase visual hint. The owner said the old shots "need to be better" and, when shown hint-led boards, "too abstract" and "they still show better graphics" (about the reference reels). The shots engine decides what is on screen for each line, with what motion, for how long. It was worked out by hand on the approved encryption Short over five board rounds (2026-12-07); this spec writes down what held.

## What it is
`engines/shots/`, a Claude skill plus two small scripts. `.claude/skills/shots` is a symlink to it, so `/shots <channel> <slug>` runs it.

- `SKILL.md`: the method below.
- `kit.py`: draws the parts every frame shares, from `channels/<id>/brand.json`: the ground, the mark, the chapter label, the karaoke caption, the dated source line, and a frame check. It has no shot templates. `python3 kit.py` runs its self-check.
- `render.sh <stills-dir>`: headless Chrome renders each keyframe to PNG, runs the frame check, and renders `board.png`.

Output, in `shorts/<channel>/<slug>/`:
- `shots.md`: one row per shot (see Output below), then `Status: AWAITING APPROVAL`.
- `assets/shots.py`: the shot bodies for this Short, written fresh, on top of `kit.py`.
- `out/stills/`: two keyframes per shot (a, b) at 1080x1920 and `board.png`.

Motion is the motion engine's job (sibling session, `motion-refs-2026-12-07.md`). It reads the recipe and keyframes a → b from `shots.md` and builds the move from the recipe's demo source, re-laid out for 1080x1920.

## Evidence it rests on
- Mayer, multimedia learning: temporal contiguity (words and picture together, 8/8 tests, d=1.31), signalling (cue the key thing, 26/28), coherence (cut decoration, 18/19).
- Reference reels the owner named (notes in `shots-refs-2026-12-07.md`): the best performers had 0 hard cuts; one real object changes on the spoken word, about every 1.6–2.3 s; real UI and real pages, tilted in depth; a `01 / 05` topic label; a small word-by-word caption.
- video-shotcraft (`~/.claude/skills/video-shotcraft`, 124 recipe cards, `gallery/api/library.json`) and its `references/aesthetic-rules.md`: hold ≥1 s after key info (R1), an opening arc ≥3 s (R3), real screenshots for pages that exist (Q1), one hero in the opening (Q5), text-dense shots face the camera (Q6), one technique leads once.

## Fixed rules (every Short, every channel)
1. The script is approved first (`brief.md` no longer says `AWAITING APPROVAL`).
2. Brand on every frame: mark, chapter label `NN / NN`, ground. The ground alternates by chapter (odd: asanoha, even: kage), so a chapter break shows in the picture. Owner decisions 2026-12-07: the square grid was "too common"; "we can alternate between A & B".
3. Colours are roles from the theme (`ground`, `ink`, `leak`, and ground→ink mixes), never named colours. The leak colour marks the one most important thing in a shot; at most one leak item per frame, and many shots have none. Grounds are drawn from the chosen theme, so a light theme gets a darker shadow, not a lighter one.
4. Text at least `textFloor` (28 px) and inside the safe box; caption and source sizes from `roleFloors`. `render.sh` fails a frame that breaks this or shows two leak items. Background elements marked `data-bg` are exempt.
5. The change lands on the spoken word. Only the keyword goes on screen, never the full sentence (the caption carries the words).
6. Hold ≥1 s after the key info lands. The opening has one hero.
7. Every claim on screen has a dated source on that frame. No logos, no real-person likenesses; names as plain text.

## Chosen per script (the flexible part)
The engine never asks what kind of Short it is. It asks what each line is, and picks the shot from that:

| The line is | On screen |
|---|---|
| a sourced claim | the real dated text in an evidence card, the claimed line marked |
| a how-to or code step | the real terminal, editor or UI doing it (capture, or rebuilt UI) |
| a mechanism or idea with no artefact | a built diagram or object; claims in it still carry a dated source |
| a number | a kinetic number or chart, with its source |
| a story beat or opinion | one object or scene; no source line if nothing on screen is a claim |

Each shot then names one video-shotcraft recipe (card name + what changes from a to b). Also chosen from the script: number of chapters (its topic changes), whether there is a through-line (only if an idea returns 3+ times; it may then lead more than once, and `shots.md` says so), and which word, if any, takes the leak colour.

A line that fits no row is still shot, with `EXCEPTION: <reason>` in its row. When the same exception or owner correction shows up twice, it becomes a row or a rule in `SKILL.md`: the engine grows by text, not code.

## Output: a `shots.md` row
`# | line(s) | time | chapter | on screen (the real thing) | source and date | recipe: a → b | hold | leak`

## Open in the test Short
Line 9 ("The deadline moved") is not what the source says: the dates were set earlier, and the NSA call only "appears to hasten older timelines" (Breaking Defense, 2026-12-02). The test board uses "Nothing broke this week. The clock sped up." until the owner picks the wording.

The motionmaxxing gate (noted by the motion session) calls corner labels and counters a slop tell. The owner's own reference (Prodsin) uses a `01 / 05` label and the owner asked for the brand on every frame, so the label stays; the ground change carries the chapter break as well.

## Later (owner, 2026-12-07: "add it for later")
- **Progress bar.** One bar for the whole Short: empty at 0:00, full at the last second, linear, never resetting between shots. It is a video-level layer the motion engine animates, not part of any shot; stills would only preview it at their time (fill = t / length). Not needed to finalize the engine.
- **`shots.json`.** The motion engine reads it if present (per shot `id`, `line`, `words`, `card`, `view`, `elements` with stable ids; top-level `locked`) and falls back to the `shots.md` table, which is what this engine writes today. Add it when motion needs element-level ids.
- **Second script.** Prove the line-type table on a how-to or code Short.

## Check
- `python3 engines/shots/kit.py` prints `ok`.
- `render.sh` on the encryption Short passes every frame and makes `board.png`; the same Short re-rendered in the `frost` theme also passes.
- The owner approves the encryption shot list. The design is proved on a second, different script (a how-to or code Short) before the line-type table is called done.
