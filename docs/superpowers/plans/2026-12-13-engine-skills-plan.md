# Plan: five skills to improve the engines

Status: AWAITING APPROVAL

## What to take from each test (2026-12-13)
Each item goes into an engine only after its own test clip and the owner's yes.

| Skill | Take | Into | Proof so far |
|---|---|---|---|
| 3dviz-pro-max | Brand-safe 3D recipe: no bloom (its blur lifts the ground), additive halo sprites for glow, fog in the ground colour for depth, the key element drawn on top, the truth computed (e.g. the exact nearest point) | render: a 3D shot option next to Remotion | **Added 2026-12-13** (owner's yes): `engines/render/3d/` (starter + capture with a ground check) and SKILL.md step 2. Tested: starter passes, a lifted ground fails |
| dream-loop | The match check: re-render, compare every frame with the approved video (`ffmpeg ... ssim`), pass at mean ≥ 0.999; its judge rubric for any new scene against its approved still | render: step 3 check | **Added 2026-12-13**: `engines/render/same.mjs` + SKILL.md step 3b. Mean plus a per-frame content test; it found a half-drawn frame in the published quantum-crack (146, 4.87 s). Fix: wait for paint before each capture (hybrid, 5:54 instead of 3:48; only frame 146 then differs) and read WebGL pixels directly (3D: two runs pixel-identical) |
| media-use | Its gap scan, offered once: on-screen text with no voice, a silent cut, 10 s+ with no music, a placeholder | render: review before `AWAITING APPROVAL` | not tested yet |
| gsap-skills | Nothing to add: confirms that frame-exact seeking through our own runtime is the right design | none | both renderers |
| style-sampling | Nothing until the owner buys Pro (templates are locked) | none | account on Free |

Order: 3dviz recipe → match check → gap scan.

## How every test works (before anything is added)
1. Copy a finished Short into a sandbox: `shorts/thecodeshinobi/_test-<skill>/` (quantum-crack is the base; the real one is never touched). Note: the published quantum-crack was made by its hybrid renderer (`assets/hybrid/render.mjs`, which can write stills), not `engines/render`; its shots/motion files are only in git history (before `76210b1`). Test on the hybrid renderer unless the step needs the render engine.
2. Run only the one engine step the skill changes, with the skill, on 1-2 shots.
3. Render a short moving clip (3-6 s) next to the same clip without the skill. Brand mark and ground lines stay on every frame.
4. Owner watches both and says keep or drop. Only on "keep" does the skill get a line in that engine's `SKILL.md`.
5. Delete the sandbox folder after the verdict.

## 1. gsap-skills → render (and motion's hand-off)
What: use the GSAP timeline/performance rules where `scaffold.mjs` writes GSAP for HyperFrames. Motion keeps its own `eases.mjs`.
- Pro: render already writes GSAP (4 places); low risk, no new tools, no cost.
- Pro: catches timing and seek bugs before the full render.
- Con: small gain if the current scaffold already renders clean.
- Test: one shot with a move + a hold; compare frame-by-frame smoothness and `render-check.json`.
- **Result 2026-12-13: drop.** No GSAP to improve. The hybrid renderer (`quantum-crack/assets/hybrid/`) uses none; the render engine uses one linear tween that calls `engines/motion/runtime.js` each frame, on purpose. GSAP's performance rules target live playback; both renderers seek frame by frame. No clip rendered: it would be identical.

## 2. dream-loop → render check
What: borrow its loop only: target image vs live screenshot, fix until they match. Our approved shot stills are the target images, so no image generation is needed.
- Pro: render output provably matches the approved stills.
- Pro: fits the rule "don't replace approved visuals".
- Con: built for games/apps and assumes generated targets; we use only the loop idea.
- Con: more render passes, so slower.
- Test: render 2 shots, screenshot the end frame, diff against the stills; count fixes it finds.
- **Result 2026-12-13: drop (owner to confirm).** No stills exist and image generation was ruled out (FLUX too heavy for an 8 GB M1), so the targets were the published `final.mp4` frames. A sandbox re-render (`_test-dream-loop/`, 3 min 48 s) matches all 1711 frames: mean SSIM 0.9998, worst 0.89 at frame 147 by SSIM's 1-based count. **Correction (later the same day): that is frame 146, and it is not compression:** the published video has a half-drawn frame there (tiled headers, card missing). I had looked at the wrong frame. The loop's exit test (score >= 8) passes before round 1, so there is nothing to fix. Its real use, building a new scene toward a dream image, needs generated targets. Worth keeping without the skill: the one-line `ffmpeg ... ssim` check as a "re-render still matches the approved video" test after engine changes.

## 3. media-use → sound and render
What: free/local parts only: colour grades and LUTs in render, Openverse or bundled sound effects as a backup to Earshot.
- Pro: one consistent grade on every Short; a fallback when Earshot has no fitting sound.
- Con: sends a usage note to HyperFrames unless refused; HeyGen parts need sign-in or credits (skip them).
- Con: overlaps the sound and voice engines; must not replace Earshot or the ElevenLabs voice.
- Test: grade 2 shots with one LUT; add one backup sound on one event; owner compares by eye and ear.
- **Result 2026-12-13: drop (owner to confirm).** Sandbox `_test-media-use/`, run offline (`--local-only`, no beacon). Grade: its own `film-fade` LUT on the hook (0-6 s) moves every brand colour: ground #101a2e → #40444c, ink #dde9ee → #c8c9c6, leak #ed6d3d → #ca795c. That breaks "three colours, nothing else"; grades are built for real footage. Sounds: the 19 bundled effects are generic UI sounds with no source or licence in their manifest, so they fail the CREDITS rule; its free Openverse route is what Earshot already searches.

## 4. style-sampling → shots (two directions)
What: use its proven explainer styles (collage, science, 3D brand) as idea sources for the two directions in `/shots`.
- Pro: stronger, tested staging ideas for the direction board.
- Con: its styles are full episode templates; risk of drifting from the channel's brand and fixed look.
- Con: sends a usage note to HyperFrames unless refused.
- Test: draw one extra direction (hook, turn, verdict stills) from one style; owner compares it with the current two.
- **Result 2026-12-13: blocked; drop unless the owner buys Pro.** Templates are a HyperFrames Pro feature pulled from HeyGen's server; the account is on Free, so nothing can be pulled, and the skill forbids rebuilding a template from memory. Even with Pro, each template brings a whole series' look (Vox-, Kurzgesagt-, Fern-like episodes, 1 min and up), which conflicts with the channel's fixed three-colour brand; borrowing only "staging ideas" is not what the skill does.

## 5. 3dviz-pro-max → render 3D shots
What: build the rare `3d` shot with it instead of, or before, Remotion.
- Pro: more accurate 3D subjects (scientific models, objects).
- Con: 3D shots are rare; a second 3D path next to Remotion adds upkeep.
- Con: heaviest skill; slowest to test.
- Test: one 3D shot (e.g. the qubit) both ways, 4 s each; keep the better one, not both.
- **Result 2026-12-13: drop (owner to confirm).** The published shot 4 (the lattice field, "ILLUSTRATIVE · 3-D") is already 3D, drawn by hand on a 2D canvas. Sandbox `_test-3dviz/`: the same lattice and closest-dot beat rebuilt in Three.js r170 (a local copy, nothing downloaded) following the skill's workflow, 4 s, three rounds (15 s per render). Gain: crisper parallax and an exact nearest point. Losses, still there after round 3: bloom, fog and stacked edges lift the ground from #0f1b2d to #202937-#2a323e (a brand break), nearer dots can hide the secret, and it needs per-shot tuning. The hand-made panel stays on brand and reads clearly at a glance. No Remotion version built: the published shot already settles the question.

## Order
1 → 2 → 3 → 4 → 5: cheapest and most certain first. Stop after any step if the test shows no clear gain.
