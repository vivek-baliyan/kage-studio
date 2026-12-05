# Open-source effect libraries (2026-12-05)

Started from Ian Tang's reel "4 tips to separate your Claude videos" (instagram.com/reel/DeWzv0mMi8_, seen 2026-12-05). Tip 1: our video is code, so borrow existing open-source projects for the look, give Claude the repo link, then set palette and timing ourselves.

**Engine constraint.** Our renderer captures an HTML page frame by frame at a given time `t` (`engine/src/render/`, three.js vendored in `engine/kit3d/vendor/`). A library fits only if it can draw any `t` on demand and gives the same frame every run: seekable timelines, seeded noise, physics stepped from 0 in order. Anything that runs on its own clock or `Math.random()` needs wrapping.

## The reel's list (star counts as shown in the reel)
| Library | What it gives | Stars (reel) | Fit |
|---|---|---|---|
| Anime.js | timeline animation, SVG morph, stagger | 73k | seekable timelines; good for both channels |
| PixiJS + pixi-filters | fast 2D WebGL, ~40 filters (glow, bloom, displacement, CRT, grain) | 48k / 1.1k | strong for CodeShinobi glow and depth |
| Rough.js | hand-drawn, sketchy shapes | 21k | seeded, so deterministic; sketch diagrams |
| Matter.js | 2D rigid-body physics | 18k | step from 0 each render; compare with our `engine/src/physics.js` |
| p5.brush | watercolour fills, brush strokes, splines on p5.js | 972 | painted texture; strong for the Kathputli/scripture look |
| thinking-orbs (Jakubantalik) | dotted particle "thinking" orbs, MIT | 44 | an "agent is thinking" motif for CodeShinobi |

Also on screen: patrickheng.com (scroll-physics text demo), an "animator's toolbox" landing page.

## Found ourselves (stars not checked yet)
- **Post effects:** @vysmo/effects (30 WebGL2 filters: halftone, dither, VHS, datamosh, ASCII, scanlines), VFX-JS (glitch presets plus custom GLSL), glitchGL (pixelate, CRT, glitch), pmndrs/postprocessing (three.js bloom, grain, chromatic aberration; fits kit3d).
- **Drawing and texture:** Spectral.js (realistic paint colour mixing), Paper.js, Two.js, Zdog (flat pseudo-3D), p5.js-svg, Turtletoy-style plotter lines.
- **Motion and sequencing:** GSAP, Theatre.js (keyframe editor, seekable), Lottie (play After Effects files by frame).
- **Lists to mine:** terkelg/awesome-creative-coding, camilleroux/awesome-generative-art (last push Oct 2024), codeberg evasync/creative-coding-resources, the p5.js library directory (p5js.org/libraries).

Before adopting any of these: check the licence, recent commits, and that it can render a given frame on demand.

## Next
Pick 2 or 3 per channel, prototype one storyboard frame each in `channels/<id>/look-v3/`, and have the owner choose.
