---
name: voice
description: Turn an approved Short script into the narration (ElevenLabs, the channel's one voice) and the word times every other engine lands on; takes, line redos, trim, beat, pace, loudness, local word alignment. Usage: /voice <channel> <slug>. Spends ElevenLabs credits only on the owner's yes. Stops at AWAITING APPROVAL.
---
# Voice engine

Spec: `docs/superpowers/specs/2026-12-09-voice-engine-design.md`. Input: `$ARGUMENTS` = a channel id and a slug; the folder is `shorts/<channel>/<slug>/` (below: `<dir>`).

`PY=~/.venvs/kage-voice/bin/python`. Setup, once: `uv venv ~/.venvs/kage-voice --python 3.12 && uv pip install --python ~/.venvs/kage-voice/bin/python torch torchaudio numpy soundfile`, then fetch the aligner's weights with curl (python.org Python has no SSL certificates): `curl -L -o ~/.cache/torch/hub/checkpoints/wav2vec2_fairseq_base_ls960_asr_ls960.pth https://download.pytorch.org/torchaudio/models/wav2vec2_fairseq_base_ls960_asr_ls960.pth`. `ffmpeg`, `node` on the PATH.

## 0. Gate
- `script.md` says `Status: APPROVED`. Else stop: the owner approves the script before voice. The free `preview` read (`/script` step 8) is how they hear it before that; `take` stops if `out/voice/preview.txt` differs from the script's spoken lines.
- Read the channel's profile in `assets/voices/voices.json` (voice, model, settings, tag, `edit`) and its lexicon (respellings, e.g. `NIST` → `Nist`).
- Delivery tags go in the script's spoken lines in brackets, before the phrase they colour (`[puzzled] So... did it go through?`). Every engine strips them; only the take sends them. Keep them short (one or two words; ElevenLabs' examples: [curious], [sarcastic], [excited], [whispers], [sighs]). "..." gives a pause. Avoid ALL-CAPS words: the aligner spells words of five letters or fewer as letters.
- `script.md` may hold `Verdict line: <n>` (the beat goes before it; default: the second-to-last line). It is voiced exactly as written, punctuation included; change a word or a mark in the script, never in a side file. Ask the owner which line is the verdict if it does not say.

## 1. Take (credits)
`$PY engines/voice/voice.py take <dir> <id>` is a dry run: it prints the characters. Tell the owner the number of takes and characters, and wait for their yes; then run it again with `--go`. Never spend credits without that yes.
- One whole take first (about 700 characters for a 40 s Short). The whole script in one call keeps the flow.
- `$PY engines/voice/voice.py align <dir> <id>`: local word alignment (free). It must report 0 missing.

## 2. Build and hear
`$PY engines/voice/voice.py build <dir> "<id>:1-10"`: trims every pause to `maxgap`, puts the `beat` before the verdict line, speeds up by `tempo`, sets loudness, and writes `out/voice.wav`, `timings.json` and `voice.md`. It runs the check; fix every FAIL.
- Send the owner `out/voice.wav` to hear (their rule: hear it before approving). A line that is off (a misread word, a flat key word): redo only that line, `take <dir> r1 --lines 2-3 --go` (it reads the neighbouring lines too, as context; say its characters first), `align`, then `build <dir> "<id>:1,4-10 r1:2-3"`.
- A misread jargon word: add a respelling to the lexicon and redo that line.
- The owner changes delivery (pace, beat, tag, model): change the profile only on their yes, after they heard the change. Test it on lines 1-3 first (about 200 characters).

## 3. Hand-off
- `out/voice.wav`: 48 kHz, -14 LUFS measured as it is played (mono on both stereo channels: ebur128 `dualmono`), true peak ≤ -1.5. The render plays it from 0 s; the sound engine levels against it.
- `timings.json`: `voice` (file, length, loudness, pace, takes), `lines` (absolute word times per script line), and per-shot keys in the format `/render` and `/sound` read (`{ "<shot>": { "words": [{ "w", "t" }], "len", "start" } }`), written only when every motion trigger is in its shot's words. Otherwise `voice.md` says motion must be redone for this script: render and sound must not run on a stale plan.
- After motion changes, run `build` again (no credits) to refresh the shot keys.

## 4. Stop
`voice.md` ends `Status: AWAITING APPROVAL`. On the owner's yes, change it to `Status: APPROVED by the owner, <date>`. Generated audio stays uncommitted. Never upload or publish. Never print `.env`.

## 5. Learning
When the owner rejects a take, write why in `voice.md`. The same note twice becomes a profile change or a rule here (with their yes).
