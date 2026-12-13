# Render: quantum-crack (DRAFT)

Draft with the approved voice (out/voice.wav), no music or sound effects yet (sound mix not built for v3). 57.3 s, 1080x1920, 30 fps, 18 scenes. Video: `out/video-draft.mp4`. Scaffold: `out/render/` (generated).

Check: `out/render-check.json`. 8 errors-class overlaps, all in shot 14; the rest are warnings. `gsap_callback_dom_measurement` x18 is expected.

## Findings by shot (no still or plan changed)
| Shot | Time | Finding |
|---|---|---|
| 14 | 40.6-43.8 | content_overlap (error): TLS session rows overlap "saved, unread" in the illustrative stack; text_occluded same area; contrast on the 09:41 labels |
| 2 | 3.2 | outside_safe_zone: quote lines and source; contrast on "survive / quantum / computers"; line_unread on the 3 quote lines |
| 4 | 9.5 | outside_safe_zone + canvas_overflow: timeline labels 2012, NOV 30, DEC 2, 2027, 2030, "AI finds a crack", "NSA: immediately accelerate" (the timeline runs wide on purpose) |
| 5 | 10.6 | line_unread: "AI finds a crack", "move to the cracked one", source (short hold) |
| 6 | 11.7 | line_unread: "under the new standard" |
| 7 | 14.1 | outside_safe_zone: "with a secret hiding at", plain-words line; text_over_line "target" |
| 9, 10 | 19-26 | line_unread "where the attack wins" (escaped_container), "the new attack" |
| 11 | 25.9 | outside_safe_zone: panel quote and source; contrast on "far / short" |
| 13 | 34.7 | outside_safe_zone: "it lowers its long-term confidence", source |
| 15 | 43.8 | line_unread: NSA quote and source |
| 16, 17 | 46-54 | outside_safe_zone: 2030 label, captions |
| 18 | 54.1 | outside_safe_zone + line_unread: "a crack, only when it's real", CTA |

Most "outside_safe_zone" hits are captions and sources that the still check passed (x120-888, y288-1248), so the render check is probably measuring the caption box edge, not the text. Shot 14 overlap and the contrast hits are the ones worth a look.

## Match check
No shot matches a reference reel. Not run.

## Open
- Shot 14: fix the TLS rows overlap in shots (owner decides).
- Sound mix not built (`/sound`). Final render = this video with the mix.
- Watch: `open shorts/thecodeshinobi/quantum-crack/out/video-draft.mp4`

Status: AWAITING APPROVAL
