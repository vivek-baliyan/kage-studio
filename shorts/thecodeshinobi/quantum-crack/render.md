# Render: quantum-crack

DRAFT, 2026-12-09 (redrawn in the new safe box): all 13 shots, 44.0 s, estimated word times, silent (no voice yet). `out/video-draft.mp4`, made by `engines/render/scaffold.mjs` + HyperFrames. Against the approved preview: average 34.6 dB PSNR over 1320 frames; the only frames under 30 dB are the edges of fast moves, where HyperFrames adds motion blur.

## Check findings (HyperFrames `check`)
2026-12-09, after the owner moved the safe box to HyperFrames' zone (x 120-888, y 288-1248) and the stills were redrawn inside it: no YouTube safe-zone finding left in a rendered frame. The 15 left on the axis labels (shots 3 and 11) and one on the FIPS card (shot 5) are the check sampling the frame before the motion runtime places them (held 0 ms); the rendered frames are clean. TikTok's narrower right edge below 840 px is not applied (YouTube channel).
Still for the owner to decide:
| finding | shots | what it means |
|---|---|---|
| line_unread | 1, 2 (3), 4, 5, 8, 13 | a line leaves before 0.5 s + 0.3 s a word; the closing line needs 2 s. Estimated times: re-check with the voice |
| contrast_aa_failure | 15 | dimmed cards and dim caption words under 4.5:1 |
| content_overlap | 10 (8) | the stacked "saved, unread" cards overlap their text while they deal |
| text_below_floor | 12 | "line 9 wording open" draft note at 20 px (goes when line 9 is final) |

## Match check (test copy: shot 5's FIPS card set to `ref:prodsin-tablet-land`, scratchpad only)
| element / property | timing (start / length) | ease ref → ours | progress RMS / max | result |
|---|---|---|---|---|
| .fips y + scale | 0 / 8 f vs 8 f | prodsin-tablet-land → same curve | 0.013 / 0.029 | pass |
Sheet: `out/render-trial/match-check/sheet.png`. Residual: after landing, the reel's tablet keeps drifting with its camera; ours holds still (our hold rule allows 1 px/f drift on the ground only). Reanimate's pixel `compare.ts` fails on reels by design (different content, reel camera drift and compression noise), so the element track decides.

Status: DRAFT, AWAITING APPROVAL of the findings above. Final render waits for the voice.
