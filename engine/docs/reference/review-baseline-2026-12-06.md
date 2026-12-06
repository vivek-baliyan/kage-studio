# Review baseline: Explainroo vs our `review` (2026-12-06)

Run: `npx --yes explainroo check video.mp4 --script <lines.json text> --view-width 360 --json` on `shorts/thecodeshinobi/is-my-agent-sabotaging-me/out/video.mp4` (57.6 s, 1080x1920). Owner OK for the download, CodeShinobi only (no Kathputli film run).

| Check | Explainroo | Our `review` (same render) | Verdict |
|---|---|---|---|
| Speech vs script | matchRate 1.0, nothing nearly or unconfirmed | 0 missed words | agree |
| Black / blank / frozen frames | none | none | agree |
| Silence | none | none | agree |
| Loudness | -14.5 LUFS, LRA 1.1, true peak -1.9 dBTP | the same | agree |
| Small text | 1 warn: smallest text about 20 px, 6.6 px in a 360 px player (the 28 px-class source lines); 4 hints under 24 px | source texts at 28 px vs floor 31, label texts at 28 px vs floor 46, safe box and more | ours finds the same text, by role, with a fix line |
| Safe box (Shorts buttons) | not checked | 2 warnings | only ours |
| Palette and leak colour | not checked | checked | only ours |

Findings: no real problems that our `review` misses. Explainroo's one warning is the source-line size, which ours reports with its floor. Explainroo treats the on-screen "recording" text as a hint only; ours has no such exemption. Nothing to add to Phase 2.

The Explainroo run used the npx cache (about 100 MB); remove it with `npx clear-npx-cache` if the disk space is wanted.
