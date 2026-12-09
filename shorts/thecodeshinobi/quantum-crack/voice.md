# Voice: quantum-crack

Voice Wyatt - Seasoned Mentor, `eleven_v3`, settings {"stability": 0.5, "similarity_boost": 0.75, "style": 0, "use_speaker_boost": true}, tag `[fast, punchy, like telling a friend something wild]`. Takes: `v3-full:1-10` (in `out/voice/takes/`).
Edit: gaps ≤0.12 s, 0.45 s beat before line 9 (verdict), x1.1, loudness -14 LUFS.

| | value |
|---|---|
| length | 35.0 s |
| pace | 213 wpm |
| loudness | -14.1 LUFS, true peak -1.8 dBTP |
| per-shot timings | not written: motion.json is for another script (shot 2 fires on ['survive', 'quantum'], not in its words): redo /motion, then build again |
| check | pass |

Files: `out/voice.wav`, `timings.json` (audio not committed: rebuild with `build` from `out/voice/takes/v3-full.mp3`). Picture with voice: `out/hybrid/draft-voice.mp4` (hybrid draft, scenes timed from `timings.json`).

## What the owner heard and decided (2026-12-09)
- Line 9 stays as in script v2: "Nothing broke this week. And the 2027 date was already set."
- Take A (`eleven_multilingual_v2`, speed 1.1): 151 wpm raw, documentary pauses. Trimmed + x1.10 (183 wpm) was the best of three tempos; x1.20 blurred words.
- Line 2 redos on v2 (`FASTER.`, `Faster!`, `move to it... faster.`): all rejected. "Sounds backwards" must sound like a question: `Voice: 3: Sounds backwards?` in brief.md.
- Rejected because the rhythm was a narrator's, not a talker's: six Kallaway reels run 205-242 wpm with no pauses and rush the set-up words. The owner chose Eleven v3 with a direction tag by ear (lines 1-3 test), then the whole take v3b: trimmed, x1.10, 35.0 s, 213 wpm.
- The approved v3b was levelled with one-pass loudnorm (-14.6 LUFS); this build is the same cut, levelled to -14.1 with gain + limiter. Same words, times and pace.
- Shot keys wait for `/motion` on script v2 (`motion.json` still fires on v1 words such as "survive").

Status: APPROVED by the owner, 2026-12-09 (take v3b).
