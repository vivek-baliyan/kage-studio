---
name: render
description: 'Turn an approved Short (shots + motion) into the final video with HyperFrames (Remotion for a 3D shot), check it, verify copied moves against their reels with Reanimate''s method, and stop for the owner before the final render. Usage: /render <channel> <slug>. Stops at AWAITING APPROVAL.'
---
# Render engine

Our engines decide the look; the final video is made in HyperFrames, through its own skill. Spec: `docs/superpowers/specs/2026-12-09-render-engine-design.md`.

Input: `$ARGUMENTS` = a channel id and a slug; the folder is `shorts/<channel>/<slug>/`.

## 0. Gate
- `shots.md` and `motion.md` must exist and have no `AWAITING` status. Else stop.
- `timings.json` (word times from the voice) and `out/voice.*` when they exist. Without them the render is a **DRAFT**: estimated word times, silent. Say so everywhere.
- `out/mix.*` (sound engine) when it exists.

## 1. Load the skills
Load `hyperframes` and read its vertical, motion and format references. For a shot marked `3d` in `shots.md`, load `remotion:remotion-best-practices` and the skills it routes to.

## 2. Scaffold
`node engines/render/scaffold.mjs shorts/<channel>/<slug>` writes `out/render/` (generated, never edited by hand: change the stills or `motion.json` and run it again). One scene per shot: the approved still as it is, played by the motion engine's own runtime (`engines/motion/runtime.js`), so the render moves exactly like the approved preview.
- 3D shot: build it in Remotion with the source in the video's `assets/remotion/`, render to mp4, and mount it in that shot's scene as a `<video>` clip. HyperFrames stays the one timeline.

## 3. Check
In `out/render/`: `node ~/.claude/skills/hyperframes/scripts/plugin-cli.mjs check --json > ../render-check.json`.
- Errors the scaffold caused: fix the scaffold.
- Findings about the picture (`outside_safe_zone`, `contrast_aa_failure`, `line_unread`, `text_below_floor`, `content_overlap`, `text_occluded`): list them for the owner by shot and time. Never change an approved still or plan silently; the owner decides which become fixes in shots or motion, or new rules.
- `gsap_callback_dom_measurement` (one per scene) is expected: the runtime reads base styles once per seek. It renders frame-exact.

## 4. Match check (every shot whose `exception` says `matches <reel> <range>`)
Reanimate's verify loop, with the element tracked by our tools (Reanimate cannot follow one element through a reel):
1. Render (`render -o ../video-check.mp4`, a draft is fine). Find the element's box at rest after the move.
2. `~/.venvs/kage-motion/bin/python -I engines/motion/measure.py out/video-check.mp4 <t0> <t1> <x,y,w,h> out/match/<id>`, then per frame progress = 1 - (offset left / ledger `from`), against the ledger row's `curve` in `measured.json`.
3. **Pass** (Reanimate's motion-faithful bar): start and length within 0.08 s (2 f), progress RMS ≤ 0.05 against the ledger curve, travel within 10 %, nothing moving in one that is still in the other.
4. The picture for the owner: `bun ~/.claude/skills/reanimate/scripts/frames.ts` on the reel range and our range (square crops around the path, `--width 400`), then `sheet.ts compare --offset K`. `compare.ts` timing numbers are advisory on reels: their own camera drift and compression noise move its motion window; on a live-page reference they count.
5. Fail: fix one cause in `motion.json`, scaffold, render, check again; up to 5 rounds. Then report what still differs with its numbers. Never relax a threshold silently.

## 5. Stop
`snapshot --review`, then write `render.md`: draft or final, length, check findings by shot, the match-check block (Reanimate's report table: element, timing error, ease ref → ours, result), the preview command. End with `Status: AWAITING APPROVAL` and stop.

After the owner's yes: `render -o ../video.mp4` (1080x1920, 30 fps). Never upload or publish.
