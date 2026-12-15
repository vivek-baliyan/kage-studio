# Render: idempotency-payouts

**Final, not a draft:** `timings.json` (the voice's word times), `out/voice.wav` and `out/mix.wav` (approved sound) all exist.
Length 60.24 s, 1080x1920, 30 fps.

## How it is built
- The picture is one 3D shot: `assets/3d/world.tpl.html`, built by `assets/3d/make.py` and rendered by `engines/render/3d/capture.mjs` to `out/3d/world.mp4`.
  - It is 1809 frames, and the background matches the brand colour exactly (#0f1b2d).
  - The channel frame (mark, chapter, code lines, captions, source line) is drawn into it.
  - This is the picture approved in shots v5 and motion.
- HyperFrames (`out/render/`, generated) is the one timeline: the `world.mp4` clip (muted), plus `voice.wav` and `mix.wav` as their own audio tracks. `engines/render/scaffold.mjs` was not used, because it plays 2D stills and this Short has none.

## Check (`out/render-check.json`)
`hyperframes check`: ok. Lint, runtime, layout, motion, contrast, craft and audio all have 0 errors and 0 warnings. One warning came up and was fixed: the mix slot was 60.24 s against a 60.09 s file, and is now set to 60.09 s.
- Limit: the text is part of the video, so the check's layout, contrast and safe-area passes can't see it. The text was placed inside the safe box (x 120-888, y 288-1248) and at 28 px or more when it was drawn. The captions sit at the kit's positions.
- `snapshot --review` frames at 6, 18, 30, 42 and 54 s were looked at: `out/render/.hyperframes/artifacts/snapshots/402cabd2-…/review-phone.jpg`.

## Same-as-approved check
Not needed. No picture renderer changed after the approved preview: the engine changes in this round were to sound (`events.mjs`, `sound.py`), not to `capture.mjs` or HyperFrames.

## Match check
None. No shot copies a reference reel.

## Preview
The HyperFrames preview runs at http://localhost:3002/#project/render (stop it with `hyperframes preview out/render --stop`). The same picture and sound: `out/sound/preview-video.mp4`.

## Final render (owner approved, 2026-12-15)
`out/video.mp4`: 1080x1920, 30 fps, 60.27 s, 1808 frames, H.264 + AAC, 15.8 MB. Made by `npx hyperframes render -o ../video.mp4 --quality delivery --video-frame-format png` in `out/render`.
- Loudness: the first render measured -11.3 LUFS, because HyperFrames puts the mono voice and mix on both stereo channels (+3 dB), and the sound engine had measured them as mono files. Fixed with `data-volume="0.708"` (-3 dB) on both audio tracks. Final: **-14.2 LUFS, true peak -3.8 dBTP**, the same as the approved preview. Its audio fits the approved voice + mix at gains 0.997 / 0.992 (mono fold).
- Picture against the 3D master (`engines/render/same.mjs out/3d/world.mp4 out/video.mp4`): FAIL on the engine's bar, for two reasons:
  - The frame count is 1808 against 1809. The root is 60.24 s, the voice's length, so the last 1/30 s of the end-stamp hold is dropped.
  - The mean SSIM is 0.9950 against 0.999. HyperFrames decodes the clip and encodes it once more. The SSIM is best at offset 0 (0.995 against 0.988 at ±1 frame), so frames are not shifted.
  - **No frame differs in content** (none over 1 % of pixels off by more than 48 levels). The worst frames, at 14.67 s and 54.27 s, were checked side by side and look the same.
- Engine fix (2026-12-15): `lufs()` in `engines/voice/voice.py` and `engines/sound/sound.py` now measures mono files as they are played (ebur128 `dualmono=true`), so new voices come out at -14 LUFS in the stereo video with no `data-volume`. This Short's `out/voice.wav` predates the fix: it now measures -11.3 LUFS as played, and its render keeps `data-volume="0.708"`. A re-voice would fix it at the source.

Nothing is uploaded. The owner uploads by hand.


Cleanup (owner, 2026-12-15): working files were removed once the video was done. `out/render/`, `out/3d/world.mp4` and `out/render-check.json` are rebuilt by `assets/3d/make.py`, then `capture.mjs`, then the steps above.


More orange (owner, 2026-12-15: "the orange colour is very less"): the spoken key words in the captions, the big "idempotency" and "Reuse it." now take the leak colour. Orange is in 54 of 121 frames sampled at 2 per second, up from 26. Re-rendered: 3D 1809 frames, background colour exact; HyperFrames check ok; -14.2 LUFS, true peak -3.8 dBTP; same.mjs gives the same re-encode loss as before (SSIM 0.995, 1808 frames).

Status: RENDERED (owner approved, 2026-12-15)
