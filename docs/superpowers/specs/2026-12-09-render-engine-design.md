# Render engine: design

Date: 2026-12-09. Status: approved by the owner in chat ("yes, go ahead").

## Why
Third idea taken from "The $99 Claude Motion Guide" (PDF v4, 2026-12-08), after two directions (shots) and match-a-reference (motion). Nothing turned an approved Short into a finished video: `engines/motion/preview.mjs` renders a silent 720 px preview on estimated times. The owner: our engines decide the look; the final video is made in a real tool, through that tool's own Claude skill.

Trial (2026-12-09, quantum-crack shots 1 and 5, four ways: our preview, HyperFrames, Remotion, both; `out/render-trial/`): the four looked the same, because the look comes from the approved plan. HyperFrames ported shortest (the stills are HTML), rendered 7 s in 8-10 s (Remotion 68 s) and its check found real faults in the approved shots our check misses: captions and source below 1248 px (YouTube's bottom UI), text under 28 px mid-move, contrast, lines held too short.

## Decisions (owner, 2026-12-09)
1. HyperFrames by default; Remotion for a 3D shot when it does 3D better. Each is built through its own Claude skill.
2. Reanimate (github.com/NiazMorshed2007/reanimate, MIT, commit 3f7a55a, read before install) is installed in full (`~/.claude/skills/reanimate`, Bun 1.4.5, its scripts' packages and Playwright Chromium) and used to check copied moves.

## What it is
`engines/render/` (`/render <channel> <slug>`, `.claude/skills/render` symlink):
- `SKILL.md`: the method below.
- `scaffold.mjs <video-folder>`: writes a HyperFrames project in `<video>/out/render/` (generated, so not committed; re-run after any change): `index.html` (one host per shot, back to back, plus `<audio>` for voice and mix when they exist) and `compositions/sNN.html` per shot: the approved still's markup and CSS as they are, and a paused GSAP timeline that plays `motion.json` through the motion engine's own runtime. Fonts and grounds are copied into `render/assets/`.

Shared with the motion engine, so the render plays exactly the motion the owner approved in the preview:
- `engines/motion/runtime.js`: `makeSeek(root, C)`, the per-frame motion runtime taken out of `preview.mjs`, scoped to one root.
- `engines/motion/words.mjs`: word times per shot (estimated from `shots.md` spans until a voice with word timestamps exists).

## Method
1. **Gate.** `shots.md` and `motion.md` approved (no `AWAITING`). Voice and word times if they exist, else the render is a DRAFT (estimated times, silent). The sound mix if it exists.
2. **Skills.** Load the `hyperframes` skill and read its vertical, motion and format references. A shot marked `3d` in `shots.md`: load the Remotion skills, build it in `out/render/remotion/` (its source kept in the video's `assets/remotion/`), render it to mp4 and mount it in its HyperFrames scene as a `<video>` clip.
3. **Scaffold** and `hyperframes check`: 0 errors. Its warnings about the picture (safe zone, contrast, holds, text floor) go to the owner as a list; approved shots are not changed silently.
4. **Match check** (Reanimate's verify loop) for every shot whose `exception` says `matches <reel>`: re-measure our render with `measure.py` and compare its per-frame progress with the ledger row's curve; `frames.ts` + `sheet.ts compare` give the side-by-side sheet. `compare.ts` timing is advisory on reels (their camera drift and compression noise move its motion window; tried 2026-12-09) and counts on live-page references. Pass: start, end and length within 0.08 s, same ease family, distance within 10 %, nothing moving that is still in the reference. Else fix one cause and re-render, up to 5 rounds; the verification block goes in `render.md`.
5. **Stop.** `hyperframes snapshot --review`, the preview link, `render.md` (check warnings, match checks), `Status: AWAITING APPROVAL`. After the owner's yes: `hyperframes render` → `out/video.mp4` (1080x1920, 30 fps). Never uploaded.

Motion engine 2b gains a website branch: a reference that is a live page is captured with Reanimate's `capture.ts` (declared animations, per-element tracks) instead of `measure.py`.

## Trade-off
The scenes drive our runtime from one GSAP tween per shot, not one tween per move: the render matches the approved preview frame for frame, and HyperFrames' check, review, audio and render all work, but its desktop app cannot edit single moves (edits go through `motion.json`). Upgrade path: translate steps to native tweens when hand edits in the app are wanted.

## Not in scope
The voice (no voice engine yet), the sound engine (its own session), changing the safe box (a shots-engine decision for the owner).

## Check
DRAFT render of all 13 quantum-crack shots passes `hyperframes check` with 0 errors; one match check on a copy with shot 5 set to the Prodsin move.
