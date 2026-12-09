---
name: shots
description: Decide what is on screen for every line of an approved Short script, with what motion and for how long; draw two keyframes per shot. Usage: /shots <channel> <slug>. Stops at AWAITING APPROVAL.
---
# Shots engine

Turns an approved `script.md` into a shot list and stills. The script's visual hints are where you start, not what you ship. Motion is a separate engine: name the recipe and the two keyframes, nothing more. Spec: `docs/superpowers/specs/2026-12-07-shots-engine-design.md`.

Input: `$ARGUMENTS` = a channel id and a slug; the folder is `shorts/<channel>/<slug>/`.

## 0. Gate
- `brief.md` must not say `AWAITING APPROVAL`. If it does, stop: the script is not approved.
- If `directions.md` says `AWAITING DIRECTION`, stop: the owner has not picked a direction.
- Read `script.md`, `research.md`, `channels/<id>/channel.md` and `channels/<id>/brand.json`. The video's theme is `"theme"` in `scenes.json` if set, else `defaultTheme`.

## 1. Chapters
Group the lines into chapters at the script's own topic changes (usually 3–5). Each gets a short topic name: the `NN / NN` label on screen. The ground alternates by chapter (the kit does it).

## 1b. Two directions
Skip if the brief's `Direction:` names one (anything but `ask`), or `directions.md` already records a pick: write it at the top of `shots.md` and go on. Spec: `docs/superpowers/specs/2026-12-09-shots-two-directions-design.md`.

1. Take the three key moments: the hook (line 1), the turn (the snapback line `script.md` tags, else the line the story turns on), the verdict.
2. Write two directions. Each is one staging idea held across all three moments, for example "the real pages and dates" against "one built object that changes". Same theme, colours and fonts in both (the brand is fixed): they differ in what is on screen.
3. Draw one still per moment per direction, the end state (b keyframe), with the rules below: `assets/directions.py` on `kit.py`, `build(b, out/directions, frames, cols=3)`, names `1-hook`, `1-turn`, `1-verdict`, `2-hook` ...; then `engines/shots/render.sh shorts/<channel>/<slug>/out/directions` and fix every `FAIL`.
4. Write `directions.md`: per direction the idea in one line and why it fits this script, then the board path, then `Status: AWAITING DIRECTION`. Show the owner `out/directions/board.png` and stop.

After the pick: write `Picked: <n> · <idea>` and the owner's reason in `directions.md` (a moment borrowed from the other direction is an `EXCEPTION:` there), and the direction at the top of `shots.md`. Every shot follows that idea; the three picked stills become those shots' b keyframes. The same reason for a pick twice becomes a rule here.

## 2. What each line is
| The line is | On screen |
|---|---|
| a sourced claim | the real dated text in an evidence card, the claimed line marked |
| a how-to or code step | the real terminal, editor or UI doing it (capture, or rebuilt UI) |
| a mechanism or idea with no artefact | a built diagram or object; claims in it still carry a dated source |
| a number | a kinetic number or chart, with its source |
| a story beat or opinion | one object or scene; no source line if nothing on screen is a claim |

A line that fits no row: shoot it anyway and write `EXCEPTION: <reason>` in its row. The same exception twice, or the same owner correction twice: add a row or a rule here.

Real things: a page that exists is shown as itself (its exact words). If a site blocks capture or is full of ads and logos, set its exact text in our own evidence card with the URL and date on the card. No logos, no real-person likenesses; names as plain text.

## 3. Pick the recipe
For each shot pick one card from `~/.claude/skills/video-shotcraft/gallery/api/library.json` (read the card in `references/shots/<category>/<name>.md`) by what the line needs, not by habit. Say what changes from keyframe a to b. Rules from `references/aesthetic-rules.md`: hold ≥1 s after key info, an opening arc ≥3 s with one hero, text-dense shots face the camera, a technique leads once per Short. Exception: a through-line (an idea the script returns to 3+ times, like a timeline) may lead each time; say so.

## 4. On screen
- One real object changes on the spoken word; about one change every 1.6–2.3 s. Hard cuts are rare.
- Only the keyword on screen; the caption carries the sentence.
- Everything readable inside `brand.json` `safe` (x 120-888, y 288-1248: what Shorts, Reels and TikTok all leave clear, the HyperFrames check's zone, 2026-12-09). The bottom 672 px are the platform's buttons. The shot body gets 768 x 550 px (`zones.object`); captions grow upward from y 1190, so a third caption line takes body room.
- Leak colour (class `leak`) on the one most important thing, at most once per frame, often not at all. Colours only as roles (`var(--ink)`, `var(--leak)`, `var(--m35)` ...), never hex.
- Every frame with a claim has its dated source line.
- Dim or push back with `opacity` and blur, never `filter: brightness()`: brightness turns things black on a light theme.
- Keep the source line to one line (about 45 characters); the quote itself goes on the stage.

## 5. Draw
Write `assets/shots.py` on top of `engines/shots/kit.py` (read its docstring): one `frame()` per keyframe, the shot body as HTML/CSS written for this Short. Mark decorative, off-safe-box things `data-bg`. Then:

```
python3 shorts/<channel>/<slug>/assets/shots.py
engines/shots/render.sh shorts/<channel>/<slug>/out/stills
```
Fix every `FAIL` line. Look at `board.png` and crops of each frame yourself before showing anyone.

## 6. Output
`shots.md` in the video folder: the chapters, then the table
`# | line(s) | time | chapter | on screen (the real thing) | source and date | recipe: a → b | hold | leak`,
then any `EXCEPTION:` notes and open questions, then `Status: AWAITING APPROVAL`. Show the owner `board.png` and stop. Nothing is voiced, rendered or uploaded.
