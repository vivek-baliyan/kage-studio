---
name: render
description: 'Turn an approved Short (shots + motion) into the final video with HyperFrames (Three.js for a 3D shot, Remotion when it needs more), check it, verify copied moves against their reels with Reanimate''s method, and stop for the owner before the final render. Usage: /render <channel> <slug>. Stops at AWAITING APPROVAL.'
---
# Render engine

Our engines decide the look; the final video is made in HyperFrames, through its own skill. Spec: `docs/superpowers/specs/2026-12-09-render-engine-design.md`.

Input: `$ARGUMENTS` = a channel id and a slug; the folder is `shorts/<channel>/<slug>/`.

## 0. Gate
- `shots.md` and `motion.md` must exist and have no `AWAITING` status. Else stop.
- `timings.json` (word times from the voice) and `out/voice.*` when they exist. Without them the render is a **DRAFT**: estimated word times, silent. Say so everywhere.
- `out/mix.*` (sound engine) when it exists.

## 1. Load the skills
Load `hyperframes` and read its vertical, motion and format references. For a shot marked `3d` in `shots.md`, read the 3D shot rules in step 2 (Three.js); load `remotion:remotion-best-practices` only if that shot goes to Remotion.

## 2. Scaffold
`node engines/render/scaffold.mjs shorts/<channel>/<slug>` writes `out/render/` (generated, never edited by hand: change the stills or `motion.json` and run it again). One scene per shot: the approved still as it is, played by the motion engine's own runtime (`engines/motion/runtime.js`), so the render moves exactly like the approved preview.
- 3D shot: Three.js by default. Copy `engines/render/3d/lattice.html` (the starter, tested 2026-12-13) to the video's `assets/3d/<shot>.html`, change the model and the beats, keep its `RULE` lines, then `node engines/render/3d/capture.mjs assets/3d/<shot>.html out/3d/<shot>.mp4 <seconds> [WxH]`. It takes the colours from `brand.json` and fails unless the ground stays exact. The rules:
  - No bloom or post passes: bloom lifted the ground from #0f1b2d to #202937. Glow comes from additive halo sprites, faint on every element and strong only on the one lit thing.
  - Fog in the ground colour carries depth; thousands of lines stack, so keep edges faint (about .05).
  - The element the line is about is drawn last with depth testing off, so nothing nearer can hide it. The leak colour is for it alone.
  - Nothing the viewer reads is cropped by the frame edge, and the caption zone (`brand.json` zones.caption) stays calm behind the words: keep objects out of it, or put the camera so only one flat surface sits there. `frames.mjs` (step 3) checks both on the clip.
  - Compute the truth the picture claims (the starter finds the exact closest lattice point), and set the whole state from `seek(t)` alone, keyed to word times.
  Remotion only when the shot needs what Three.js lacks here (loaded models, physics); its source goes in `assets/remotion/`. Either way, mount the mp4 in that shot's scene as a `<video>` clip. HyperFrames stays the one timeline.

## 3. Check
In `out/render/`: `node ~/.claude/skills/hyperframes/scripts/plugin-cli.mjs check --json > ../render-check.json`.
- Errors the scaffold caused: fix the scaffold.
- Findings about the picture (`outside_safe_zone`, `contrast_aa_failure`, `line_unread`, `text_below_floor`, `content_overlap`, `text_occluded`): list them for the owner by shot and time. Never change an approved still or plan silently; the owner decides which become fixes in shots or motion, or new rules.
- Pixels HyperFrames can't see (a 3D shot is a `<video>` to it): `node engines/render/frames.mjs out/3d/<shot>.mp4` after each capture, and on the draft render. It reports, by time, text or signs cropped at the left or right edge, and a busy caption background (an object's edge or a second surface behind the words). List these for the owner the same way. Its thresholds are knobs at the top of the file, calibrated on idempotency-payouts (2026-12-15); change one only when a flagged frame you looked at is fine, and say so in `render.md`.
- `gsap_callback_dom_measurement` (one per scene) is expected: the runtime reads base styles once per seek. It renders frame-exact.

## 3b. Same-as-approved check (after any change to an engine or a renderer)
Re-render one approved Short whose video exists and compare: `node engines/render/same.mjs <approved.mp4> <new.mp4>`. It passes when the frame counts match, the mean SSIM is ≥ 0.999 and no frame differs in content (more than 1 % of pixels off by more than 48 levels). A mean alone misses a single broken frame: quantum-crack's published video has a half-drawn frame at 4.87 s that only the per-frame test caught (2026-12-13).
- A frame listed as different: look at both. A half-drawn capture (tiled copies, missing parts) means the renderer took the screenshot before the page painted. Wait for paint before every capture (two `requestAnimationFrame`s with `awaitPromise`), or, for a WebGL canvas, read its pixels directly as `3d/capture.mjs` does.

## 4. Match check (every shot whose `exception` says `matches <reel> <range>`)
Reanimate's verify loop, with the element tracked by our tools (Reanimate cannot follow one element through a reel):
1. Render (`render -o ../video-check.mp4`, a draft is fine). Find the element's box at rest after the move.
2. `~/.venvs/kage-motion/bin/python -I engines/motion/measure.py out/video-check.mp4 <t0> <t1> <x,y,w,h> out/match/<id>`, then per frame progress = 1 - (offset left / ledger `from`), against the ledger row's `curve` in `measured.json`.
3. **Pass** (Reanimate's motion-faithful bar): start and length within 0.08 s (2 f), progress RMS ≤ 0.05 against the ledger curve, travel within 10 %, nothing moving in one that is still in the other.
4. The picture for the owner: `bun ~/.claude/skills/reanimate/scripts/frames.ts` on the reel range and our range (square crops around the path, `--width 400`), then `sheet.ts compare --offset K`. `compare.ts` timing numbers are advisory on reels: their own camera drift and compression noise move its motion window; on a live-page reference they count.
5. Fail: fix one cause in `motion.json`, scaffold, render, check again; up to 5 rounds. Then report what still differs with its numbers. Never relax a threshold silently.

## 5. Stop
`snapshot --review`, then write `render.md`: draft or final, length, check findings by shot (HyperFrames and `frames.mjs`), the match-check block (Reanimate's report table: element, timing error, ease ref → ours, result), the preview command. End with `Status: AWAITING APPROVAL` and stop.

After the owner's yes: `render -o ../video.mp4` (1080x1920, 30 fps). Never upload or publish.
