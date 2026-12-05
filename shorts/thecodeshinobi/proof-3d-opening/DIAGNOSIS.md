# Finish diagnosis: our proof vs the @many.talks.biz reel (0–12 s)

Date: 2026-12-05. Tools: the free HyperFrames `measure cuts` and `diff` commands (Reverse itself needs Pro), ffmpeg frame strips and full-resolution crops, read by eye. Images are in `out/diag/`.

**Diff score:** SSIM mean 0.757 (p05 0.707) over 360 frames. Two things flagged:
- In 24% of our frames, an area the original fills is left empty.
- In 13%, fine texture the original has is missing.

**The one-line cause:** the original is crisp, and its glow is a thin rim. Ours is soft, with a wide haze over everything. Most of the "cheap" feel comes from items 1–3 below.

## Ranked gaps

| # | Gap | What the original does | What ours does | Fix |
|---|---|---|---|---|
| 1 | **Bloom haze** (`zoom-paper.jpg`, `diff-worst.jpg`) | Lines are sharp white with a tight 2–4 px rim. The paper is matte with a hard outline, and the black around it stays black. | One wide bloom washes the whole frame. The paper glows like a lamp, the track has a thick halo, and a grey fog sits over the dark areas, so contrast drops. | Use selective bloom: only the glow layer (outlines, track edges, sparks, slash) goes through bloom, with radius about 0.1 and threshold 0. The paper, cards, brain faces and HUD skip bloom. Draw the paper as a non-emissive material below the bloom threshold, with its own thin outline tube. |
| 2 | **Fake glow from a widened line** | Each glowing line is a core plus a small soft rim, like a neon tube. | Thick tubes plus bloom make wide, soft bands (track edges, phone). | Make the cores thinner (track edge tube radius about half), keep their intensity about 1.2–1.5, and let the tight bloom make the rim. |
| 3 | **Paper print is faint and soft** (`zoom-paper.jpg`) | The title is bold black, about 2× our size. Axis labels and authors are crisp grey mono, and the curve is a thick black stroke. | The title is thin and grey, the date and authors are nearly invisible, and the whole sheet is soft. | Draw the paper canvas at 2× (about 1600 px wide) with anisotropy 8, a heavier title weight, near-black ink (#111), mono labels at #555, and a curve stroke about 2× wider. Keep grain off the paper. |
| 4 | **Grain and dirt everywhere** (`zoom-brain-phone.jpg`) | Grain is very light, and the darks are clean. | Strong grain (0.07) plus vignette plus bloom fog look like a dirty lens. | Lower grain to about 0.025 and keep the vignette light. |
| 5 | **The shot structure differs** (`measure cuts`) | There are two hard cuts: at 2.967 s to a closer shot of the brain and phone, and at 11.733 s to the out transition. There's one continuous move between them. | One continuous camera move, plus three stray "cuts" at 2.9, 7.9 and 8.03 s from our fast moves. | Make a hard cut at frame 89 (2.967 s) to a tighter framing, and remove the jolts at 7.9–8.03 s (the paper rising too fast). |
| 6 | **Brain model** (`zoom-brain-phone.jpg`) | A real brain shape with two hemispheres and a groove, with quad-like facets. Faces are dark, with a few lit facets. Lines are thin and crisp, with no glow. | A lumpy faceted ball (triangles), light grey faces, glowing lines. | Use a brain mesh with two lobes (or a scaled sphere pair with a groove), dark faces (#1a1a1a) with a few lighter ones, edges 1.5 px, and keep it out of bloom. |
| 7 | **Empty frames at the opening (0.5–1.5 s) and before the cut (2.1–2.9 s)** (`strip-0-2.5s.jpg`) | The feed column fills the frame from top to bottom, cards are sharp and well lit, and there's a lit floor. The phone frame only shows at 0–0.4 s. | The feed is darker and narrower, and the middle third is empty. | Brighten and enlarge the feed cards (about 1.3×), add a third column of depth, and light the floor with a visible pool under the column. |
| 8 | **Motion blur** (`strip-2.9-4.6s.jpg`, `source-end-transition.jpg`) | Moving things are blurred along their direction (the mascot falling, the dive streak, the paper spinning out at the end). The title blurs out on its own. | Moving objects are sharp. The whip and the end blur the whole frame with a CSS gaussian blur. | Add per-frame motion blur by sampling: render 4–6 sub-frames over the shutter (about 0.5 frame) and average them, since we render offline. Replace the whole-frame blur. At the end, spin the paper out with blur and leave the track sharp. |
| 9 | **The dive (4.2–5.1 s)** | The camera stays still. The mascot falls with a long white light streak, and the track draws in from one end as an open S curve that the camera follows. | The camera dives fast, the frame is empty for about 0.5 s, and the track appears already formed. | Keep the camera still for the fall and draw the trail as a long streak. Then reveal the track along its length, starting at the mascot (we already have drawRange; slow it down to 4.85–6.0 s and start it at the mascot's landing point). |
| 10 | **Caption box** (`zoom-paper.jpg`) | The whole caption group sits on a dark rounded backdrop. The pill is white with square-ish corners (radius about 10) and a subtle glow. | No group backdrop. The pill has a dark ring, and the next words float over the scene. | Add a backdrop behind `#cap` (rgba(20,20,20,.85), radius 18, padding 10/14), make the pill radius 10, and drop the 6 px ring. |
| 11 | **Background grid** (`diff-worst.jpg` at 7.9 s and 10.5 s) | Faint thin grid lines (about 6% white) cross the dark ground behind the track. | Plain black. | Add a large grid plane behind the track: lines at 0.06 opacity, fading with fog. |
| 12 | **Paper timing** | The paper arrives at about 8.2 s, after "study". | It starts rising at 7.85 s and overlaps the caption area at 7.9 s. | Move the rise to 8.15–8.55 s, with an ease-out and no overshoot. |

## What already matches
- The titles reveal letter by letter, with the same weight and position.
- The progress bar: the time, the PROOF flag and the series name.
- The beat order: feed, phone, SKIP, slash, dive, loop, paper, curve, the MOST UNCERTAIN tag.
- The mascot sprite and its colour.

## Order of work
1. Steps 1–4: selective bloom, thinner cores, a crisp paper and less grain. This is the biggest visible gain and touches only materials and post-processing.
2. Steps 5, 9 and 12: the cut at 2.967 s, the still-camera dive with the drawn track, and the paper timing.
3. Step 8: sub-frame motion blur, which costs about 5× render time (about 2 minutes for 12 s).
4. Steps 6, 7, 10 and 11: the brain model, filling the opening, the caption backdrop and the grid.

Then render, and run `node <skills>/hyperframes/scripts/plugin-cli.mjs diff <source> out/proof-gray.mp4` again; the goal is SSIM mean above 0.82.

## Result after applying all 12 (2026-12-05)
Render: `out/proof-after12.mp4`, side by side in `out/compare.mp4`. Previous scene kept at `out/scene.before-12.js`.

| Measure | Before | After |
|---|---|---|
| SSIM mean | 0.757 | 0.783 |
| SSIM p05 | 0.707 | 0.750 |
| Empty where the original is filled | 24% of frames | 16% |
| Missing fine texture (reported, not failed) | 13% | 43%; the sparser grid scores lower here, though it looks closer by eye |
| Cuts | 0 of 2 matched, 3 extra | both matched (2.967, 11.733); 1 extra (8.13, paper rise) |

The 0.82 target was not reached. What's left is mostly layout, not finish:
- The section B framing is still a little off from the original.
- The original adds a hatched light streak behind the brain at 3.5 s.
- The fall from 4.6 to 5.1 s still leaves the middle third empty.

Pass notes: I shrank the paper first (wrong; side by side, the original's paper is larger, higher and has a glowing outline), then corrected it. The grid stays at 6% opacity with wide 1.8-unit spacing, as in the original.
