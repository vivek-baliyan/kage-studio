# How these videos are made: narration, visuals, sound (measured 2026-12-07)

Same three videos as `archive/2026-12-07-old-short-pipeline/channel-rules/story-rules.md`. Numbers come from ffmpeg (loudness, silence, cuts) and local Whisper (words, pace); the visual notes come from frame sheets I looked at. What I could not measure is marked **unknown**.

| | K1 script format | K2 Comprehension Maxxing | V Victor lecture |
|---|---|---|---|
| Format | 1080x1920, 38.8 s | 1080x1920, 89.8 s | 1920x1080, 533 s |
| Words / pace | 148 / 229 wpm | 306 / 204 wpm | 1,986 / 223 wpm |
| Sentence length (words) | avg 16, median 14 | avg 13, median 11, max 32 | avg 21, median 18 |
| Loudness | -14.2 LUFS, LRA 3.3 | -14.5 LUFS, LRA 6.4 | -23.3 LUFS, LRA 3.0 |
| Peak | -0.6 dBFS | +0.5 dBFS (clipped) | -4.4 dBFS |
| Silence (below -50 dB) | none; quietest 5% of frames at -34 dB | none; -32 dB | 9.6% of frames; real pauses up to 0.7 s |

## Narration
- **Fast, even and tight.** About 205-230 wpm for the Reels, with no gaps over 0.12 s between phrases. The pauses are cut out, so the voice never rests. The lecture keeps natural pauses (up to 0.7 s) at the same 223 wpm, which feels calmer.
- **Short spoken sentences**, median 11-14 words in the Reels. The longest are about 30 words and are lists.
- **Plain, repeated sentence moves:** "This is the X." / "The first is... The 2nd tip is..." / "Now, if you want..." Each block opens by naming what it is, then says why, then gives one example.
- **Close-mic, compressed voice.** Dynamic range between the quietest and loudest 5% of frames is 21-22 dB for the Reels versus 37 dB for the lecture. The Reels are limited hard for loudness.

## Visuals (the Kallaway Reel layout)
Three zones on a black ground, always the same:
1. **Top: the graphic.** A small title ("Visual Alignment") in a bold sans with one italic serif accent word ("Hawk Eye Narratives", "Ultimate *Scriptwriting Format*"), then one object under it. Red is the only accent colour; objects glow softly.
2. **Middle: the caption, one word at a time**, white bold sans, centred just above the face.
3. **Bottom: the speaker** in a framed window, lit studio behind.
- **The graphic builds with the words.** In K1 the "Video Script" page adds one coloured section per term as it is said: Hook, Lock-in zone, Body block 1, Re-hook 1, Body block 2, and so on. In K2 a retention curve appears when he says "retention", a brain appears at "decay", a cone narrows at "dive down". Every term gets its picture at the moment it is spoken (this is the visual alignment rule in practice).
- **Numbered tiles** ("1", "2") in a dark rounded square mark each tip, with the title staying the same until the next tip.
- **Real evidence shown inside a framed card** with a progress bar (the Mr Beast clips), then a grid of nine frames.
- **Punch-ins:** about every 5-10 s the layout switches to the face filling the frame. K1 has 7 hard cuts in 38.8 s, K2 has 10 in 89.8 s; the graphic itself changes about every 2-3 s.
- **Ending:** a card showing the doc ("Comment 'Script' To Get The Doc") with the lead-magnet pages, in the same style.
- **Lecture (Victor):** plain light slides, one idea per slide, the title is the point ("Find the arbitrage"), one diagram or screenshot, the speaker small top-right. Only 8 hard cuts in 9 minutes: the slide changes are the rhythm.

## Sound
- **Delivery level:** -14 LUFS for the Reels (the Instagram level), -23 LUFS for the lecture. A true-peak limit of -1 dBFS is safe; K2 clips slightly at +0.5.
- **No dead air at all in the Reels.** **Unknown:** whether a music bed or sound effects sit under the voice. Measurement cannot tell a bed from room tone: the quietest parts are never below -34 dB, and no whooshes or hits can be separated from speech. Treat music and effects as undecided until you listen and tell me what you hear.
- The lecture has no sign of music: it has true quiet between phrases.

## Rules for our Shorts
1. **Pace:** 205-230 wpm, sentences about 11-14 words, pauses trimmed so no gap passes 0.15 s, except one deliberate beat before the key line.
2. **Loudness:** -14 LUFS integrated, true peak at or below -1 dBFS.
3. **Layout:** three fixed zones: title plus one graphic on top, single-word captions in the middle, no face for us (faceless), so the lower zone shows the evidence or the second graphic. Fixed positions, never moving.
4. **One graphic per idea, built in sync with the spoken word.** If a term is said, its picture appears on that word.
5. **Title style:** bold sans with one accent-word in a different weight; one accent colour only (our persimmon leak colour).
6. **Numbered tiles** for steps; the same title stays until the next number.
7. **Real evidence in a framed card**, then a grid of several for scale.
8. **Rhythm:** a hard change of picture every 2-3 s; a bigger reset (zoom, full-screen graphic) every 5-10 s.
9. **Ending card** shows what the viewer gets, in the same style.
10. Undecided: music bed and effects (ask the owner to listen to these three videos and say what is there).
