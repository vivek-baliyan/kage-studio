# Render: quantum-crack

DRAFT, 2026-12-09: all 13 shots, 44.0 s, estimated word times, silent (no voice yet). `out/video-draft.mp4`, made by `engines/render/scaffold.mjs` + HyperFrames. Against the approved preview: average 34.6 dB PSNR over 1320 frames; the only frames under 30 dB are the edges of fast moves, where HyperFrames adds motion blur.

## Check findings (HyperFrames `check`, for the owner to decide; nothing changed)
| finding | shots (count) | what it means |
|---|---|---|
| outside_safe_zone | 1 (12), 3 (13), 5 (6), 6 (5), 8 (7), 9 (7), 10 (6), 11 (11), 13 (4) | text below 1248 px or near the sides, where Shorts/Reels draw their buttons; our safe box allows to 1500 |
| line_unread | 1, 2 (3), 4, 5, 8, 13 | a line leaves before 0.5 s + 0.3 s a word; the closing line is up 1.4 s, needs 2 s. Estimated times: re-check with the voice |
| contrast_aa_failure | 1 (4), 10 (2) | dimmed cards and the dim caption words under 4.5:1 |
| content_overlap | 10 (8) | the stacked "saved, unread" cards overlap their text while they deal |
| text_below_floor | 12 | "line 9 wording open" note at 20 px (a draft note, goes when line 9 is final) |
| text_occluded | 1 | a background card's text under the hero card (intended) |

## Match check (test copy: shot 5's FIPS card set to `ref:prodsin-tablet-land`, scratchpad only)
| element / property | timing (start / length) | ease ref → ours | progress RMS / max | result |
|---|---|---|---|---|
| .fips y + scale | 0 / 8 f vs 8 f | prodsin-tablet-land → same curve | 0.013 / 0.029 | pass |
Sheet: `out/render-trial/match-check/sheet.png`. Residual: after landing, the reel's tablet keeps drifting with its camera; ours holds still (our hold rule allows 1 px/f drift on the ground only). Reanimate's pixel `compare.ts` fails on reels by design (different content, reel camera drift and compression noise), so the element track decides.

Status: DRAFT, AWAITING APPROVAL of the findings above. Final render waits for the voice.
