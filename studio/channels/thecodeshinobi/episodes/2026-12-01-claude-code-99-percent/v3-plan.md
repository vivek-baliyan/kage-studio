# v3 plan: one stage, one focus, loops on screen

Status: **APPROVED by owner 2026-12-01** (visual approach: "that fine"; script `script-v3.md`: "Approve as written"). Re-voice at default speed. The focus table below uses v3 lines 1–9.
v2 render: `videos/claude-code-99-percent/video-v2-voice.mp4` (46.1 s). Owner verdict: confusing.

## References (2026-12-01)
Picked from the Sandcastles watchlist with free calls only (`search_my_videos`, faceless layouts, sorted by outlier score; no `analyze_video`, no credits). Downloaded with yt-dlp to `videos/claude-code-99-percent/refs/v3/` (reference only, never re-used on screen). Contact sheets (1 frame/s) and Whisper transcripts in `refs/v3/analysis/`.

| Video | Outlier | Views | Length | Hard cuts | Words/s | What stays on screen |
|---|---|---|---|---|---|---|
| leadgenman `DShpQ-2jdBs` Automation vs AI Agents | 133.7× | 3.8 M | 20 s | 0 | (text only) | One coffee clip: a clean pour, then a spill. A two-column list builds on top. |
| winkguys `DePKR3pTpIm` Claude made my motion graphics | 107.7× | 742 K | 57 s | 1 | 2.5 | One laptop screen the whole time. One big word per beat on it. |
| leadgenman `DeAQ1OzNb7d` | 154.8× | 2.7 M | 28 s | 0 | (text only) | Static slideshow |
| aibutsimple `DaK-dK_CW_c` Dragon Hatchling (BDH) | 11.7× | 586 K | 116 s | 0 | 2.5 | One dark canvas. One graph of nodes that keeps moving; it morphs to explain each step. |
| realrileybrown `C1XvttgL4K9` Robot restaurant | 18.6× | 1.0 M | 60 s | 19 | 2.4 | One dark textured background; clips and icons sit on it. One caption line. |
| nateherk `7GTWAXCTy0o` | 4.9× | 144 K | 91 s | 12 | 4.7 | Screen recording plus captions |
| **v2 (ours)** | | | 46 s | 10 | **3.0** | **Six looks:** paper card, speed lines, dark terminal, changelog card, bar chart, command strip |

marcinteodoru's TikToks didn't download (tiktok.com times out from this machine). `rea-video` is broken: its install folder (`code-shinobi-assets/tools/rea-video`) is gone. ffmpeg, Whisper and earshot did the same job.

Sound isn't the gap. earshot: the references sit at −14 to −15 LUFS with LRA 1.2–2.3; v2's voice track is at −17.3 LUFS before music, so the mix will fix that.

## Why v2 is confusing (what the references do differently)
1. **One stage.** Each reference keeps one world for the whole video: a laptop, a canvas, a background. v2 changes world 6 times in 46 s, so the viewer has to re-orient every ~7 s.
2. **One thing to read.** The references show one text at a time: one big word, or one caption line. v2 stacks up to six: top label, card text, big word, caption, the YOUR LIMIT meter, and the source line.
3. **B-roll doesn't follow the words.** The coffee pours and spills at its own pace; the BDH graph keeps pulsing. Only the one thing the viewer must notice (the list item, the node lighting up) lands on the word. v2 gives almost every line its own big word (`WHY?`, `REAL.`, `BY ANTHROPIC`, `ONE SENTENCE`, `RE-READ`, `EVERY TIME`, `THAT LINE`, `REAL FIX`), so nothing stands out.
4. **Slower voice.** The references speak at 2.4–2.5 words/s; v2 runs at 3.0. The v2 plan pushed density the wrong way.
5. **The loop is visible.** `DShpQ` is a story loop in pictures: the clean pour sets things up, the spill is the head fake. The viewer gets it before reading a word.

## v3: the terminal is the stage
One background-agent terminal fills the frame from the first second to the last. It is the b-roll: the log keeps scrolling and the status line keeps ticking on its own clock, faster than the voice and never synced to it. The narration only moves the **focus**: one highlight, or one big word, at a time. Each story loop owns one focus and keeps it until the loop closes.

| Loop | v3 line | Focus (the only thing that lands on a word) | What the stage does meanwhile |
|---|---|---|---|
| Stakes | 1 | The daily.dev headline drops onto the terminal; `99%` lights up | Agent working, log scrolling, status ticking |
| Q1 opens | 2 | The usage bar at the bottom of the terminal drains. Big word: `WHY?` | Same |
| Head fake, Q2 | 3 | The headline leaves; `99%` shrinks and slides toward the status line | Same |
| A2: the line | 4 | The status line glows | Status line rewrites every ~2 s on screen |
| Why it cost | 5 | `EVERY 30s`. A red sweep re-reads the whole log into the status line | Sweep loops 2–3 times |
| Q2 closed | 6 | The sweep stops; a notes card feeds the line. `99%` sticks to the line | Log keeps scrolling |
| A1 payoff | 7 | Zoom out: the status line is one thin row of the whole terminal. `~5%` | The rest of the terminal keeps working |
| | 8 | (no new focus) | The log keeps working, unchanged |
| Takeaway | 9 | `claude update` typed at the prompt | |

What goes: the YOUR LIMIT meter on the right edge (the usage bar inside the terminal does its job), top labels, the paper and speed-line scenes, the changelog card and the separate bar-chart scene, and every big word except `WHY?`, `EVERY 30s` and `~5%` (`99% OF WHAT?` left with the v2 ending).
What stays: word-by-word captions, one small line lower third; the small source line (house rule); the red and yellow accents; the "illustration, not a real session" tag until the real run replaces the drawn terminal.

## Voice
Re-voice at the default speed (no 1.15 boost) to land near 2.5 words/s, about 52–55 s. That needs a new ElevenLabs pass, so it costs credits: your call. The other option is to keep the current voice.wav and only rebuild the picture.

## Engine work
- A `stage` scene type: one terminal that persists across all lines, with its own loop clock (log scroll, status ticks) independent of word anchors.
- Focus events on the stage, anchored to words: `headline`, `drain`, `glow`, `sweep`, `notes`, `zoomOut`, `type`, `big`.
- Turn off the meter, labels and big words outside the stage's focus events.

## Decisions for the owner
1. Approve the one-stage approach above.
2. Re-voice slower (credits), or keep the current voice?
3. Test frames first (one per loop, 8 frames), or go straight to a full render?
