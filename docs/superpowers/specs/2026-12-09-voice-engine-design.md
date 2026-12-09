# Voice engine design (2026-12-09)

Turns an approved Short script into the narration and the word times every other engine lands on. Built and proved on `shorts/thecodeshinobi/quantum-crack/` (take v3b, approved by the owner 2026-12-09).

## What it does
`/voice <channel> <slug>` (skill `engines/voice/SKILL.md`, symlinked to `.claude/skills/voice`). One script, `engines/voice/voice.py`:
- `take <dir> [--lines a-b]`: one ElevenLabs text-to-speech call for the whole script, or for lines a-b (a redo: the neighbours are read too, as context, and only the asked line is kept). Saves `out/voice/takes/<id>.mp3` and `<id>.json` (the voice text and settings). Prints the characters before it calls; the skill asks the owner first.
- `align <dir> <id>`: local forced alignment (torchaudio wav2vec2, `~/.venvs/kage-voice`) of the take against its voice text: `<id>.words.json`, one entry per script word.
- `build <dir> <spec>`: cuts the chosen take, or takes per line (`a:1-10` or `a:1,8 r1:2-3 a:4-10`), trims, sets the beat, speeds up, sets loudness, and writes `out/voice.wav`, `timings.json`, `voice.md`.
- `check <dir>`: fails on the rules below. `selftest`: a good timing passes, each broken rule fails.

## Profile and delivery (owner decisions, 2026-12-09)
`assets/voices/voices.json` → `thecodeshinobi`: Wyatt - Seasoned Mentor, `eleven_v3`, stability 0.5, similarity 0.75, style 0, speaker boost; a direction tag `[fast, punchy, like telling a friend something wild]` before the text; edit: gaps 0.12 s, beat 0.45 s before the verdict line, tempo 1.10, -14 LUFS integrated, true peak -1.5 dBTP.
- **Voice text** = the script's spoken lines, with `assets/voices/lexicon-en.json` respellings (`NIST` → `Nist`) and the line's own punctuation overrides in `brief.md` `Voice:` lines (`3: Sounds backwards?`). Never other words: the script is approved as written.
- **Verdict line**: the line with the verdict (from `brief.md` `Verdict line:`, else the second-to-last line). The beat goes before it.
- **Why v3 + editing**: take A on `eleven_multilingual_v2` (speed 1.1) read at 151 wpm with 0.3-1 s pauses after every sentence (documentary rhythm). Six Kallaway reels measured 205-242 wpm with no pause of 0.12 s or more; inside a sentence he rushes the set-up (up to 400-550 wpm on short phrases) and slows on the key words. Wyatt's pitch range was not narrower (14 vs 10-12 semitones), so the gap was rhythm, not melody. The owner rejected v2 line fixes (`FASTER.`, `Faster!`, `move to it... faster.`) and chose v3 by ear. v3 also reads ~155 wpm and adds 0.5-0.9 s pauses; trimming them and x1.10 gives 213 wpm (v3b, 35.0 s). x1.20 on v2 made Whisper mishear a word; x1.10 stays clean.

## Word times
v3's own `with-timestamps` alignment is up to 0.6 s off its audio, and the API key has no forced-alignment permission, so alignment is local: wav2vec2 (`WAV2VEC2_ASR_BASE_960H`, torchaudio `forced_align`), numbers spoken as words (`2027` → twenty twenty seven), acronyms as letters. Against take A's ElevenLabs times (v2, good): median 15 ms, p90 58 ms, max 0.14 s. Free and repeatable. Whisper.cpp token times were tried and drift up to 0.4 s (p90).

## Hand-off (agreed with the owner 2026-12-09)
`out/voice.wav` (48 kHz mono, -14 LUFS): the render plays it as its own track from 0 s; the sound engine measures it and levels the bed and effects against it.
`timings.json`:
```json
{ "voice": { "file": "out/voice.wav", "dur": 35.0, "lufs": -14.0, "wpm": 213, "take": "v3-full", "beat_before": 9 },
  "lines": [ { "n": 1, "s": 0.03, "e": 3.1, "words": [ { "w": "An", "s": 0.03, "e": 0.12 } ] } ],
  "1": { "words": [ { "w": "An", "t": 0.03 } ], "len": 2.9, "start": 0 } }
```
- `lines`: absolute seconds per word, per script line. The hybrid draft (one scene per line, moves on word index) reads these.
- Shot keys (`"1"`, `"2"`, … = `motion.json` `shot`): the format `engines/render/scaffold.mjs` and `engines/sound/events.mjs` already read (`t` = seconds into the shot, `len`). Each line's words are split between its shots the way the motion engine does (`engines/motion/words.mjs`); a shot starts halfway through the pause before its first word (shot 1 at 0), and the last shot runs to the end of the voice plus its `hold`. Written only when every motion trigger word is in its shot's words; otherwise `voice.md` says motion must be redone for this script, and no shot keys are written (render and sound must not run on a stale plan).

## Check (fails on)
A script word missing or out of order; a word not aligned; a gap over 0.15 s except the beat; pace outside 205-230 wpm; integrated loudness off -14 by more than 0.5 LU; true peak above -1 dBTP; shot keys whose words differ from the line's words.

## Rules
- Runs only when `script.md` says `APPROVED`. Every take costs credits: the skill states the characters and waits for the owner's yes. Generated audio is not committed.
- Stops with `voice.md` `Status: AWAITING APPROVAL` and the file for the owner to hear. Never uploads.
- Never prints or commits `.env`; the key is read in code.

## Not in scope
Music, effects and the mix (sound engine), the picture and its timing rules (motion), redoing motion for script v2 (motion engine: `motion.json` for quantum-crack is still on v1 words, so its shot keys wait), a voice clone or a second voice.

## Sources
- ElevenLabs docs, read 2026-12-09: [prompting controls](https://elevenlabs.io/docs/best-practices/prompting/controls) (v3 has no SSML breaks; speed 0.7-1.2; caps add emphasis; phoneme tags only on flash v2), [create speech with timing](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps) (alignment fields, `previous_text`/`next_text`, 44.1 kHz PCM needs Pro), [forced alignment](https://elevenlabs.io/docs/capabilities/forced-alignment) (billed at the speech-to-text rate).
- Kallaway reels DZU1D_8OI62 (2026-06-08), DgfMAleseg3 (2026-12-03), Dgh4CtBs-sn (2026-12-04), DgkaOjNsJ5j (2026-12-05), DgnXDCfxS1m (2026-12-06), DaiCxAkOpNb; measured with ffmpeg, librosa pYIN and whisper.cpp, 2026-12-09.
- Kane Kallaway on rhythm (vary sentence length and talking speed; match the platform's pace): "Uploading..." podcast episode summary, [Castmagic](https://www.castmagic.io/podcast/rhythm-hooks-and-a-billion-views-kane-kallaways-short-form-video-content-secrets), undated, read 2026-12-09.
- `channels/thecodeshinobi/production-rules.md` (2026-12-07): 205-230 wpm, gaps ≤0.15 s, one beat before the key line, -14 LUFS, true peak ≤ -1.
