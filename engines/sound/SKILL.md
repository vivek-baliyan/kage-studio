---
name: sound
description: 'Choose the music, its arc and one real-object sound per story event for an approved Short, level and mix them under the narrator, and record the source and licence of every file. Usage: /sound <channel> <slug>. Stops at AWAITING APPROVAL.'
---
# Sound engine

Spec: `docs/superpowers/specs/2026-12-09-sound-engine-design.md`. Input: `$ARGUMENTS` = a channel id and a slug; the folder is `shorts/<channel>/<slug>/` (below: `<dir>`).

`PY=~/.local/share/uv/tools/earshot/bin/python` (Earshot's environment: numpy, soundfile, librosa). `earshot`, `node`, `ffmpeg` on the PATH.

## 0. Gate
- `motion.md` exists and its `Status:` is not `AWAITING`. Else stop.
- `node engines/sound/events.mjs <dir>` must run: every motion trigger is in its shot's words. If the script changed after motion, stop and say so (motion must be redone first).
- Read `channels/<channel>/sound.json` (the palette: levels, arc, gap, moods, hit, rules) and `channel.md` §9-10.

## 1. Draft
`$PY engines/sound/sound.py draft <dir>`: events + palette → `sound.json` and `sound.md`.
- It keeps only events a palette rule gives a sound, by priority, one per `gap` seconds; nothing in the silence before the punch; one hit on the punch (the motion plan's punch step); fresh Earshot seeds (none used by the last `seed_memory` videos).
- Then judge as a sound designer: sound only what carries the story (the hook's reveal, a new object landing or drawn, a camera sprint, the verdict, the end mark). Edit `sound.json` by hand or with per-video keys, and run `draft` again:
  - `"rules": [...]` go ahead of the palette's, e.g. the topic's own object on the hook word: `{"on": "^crack$", "sound": "ice/crack", "pri": 3, "align": "end"}`. Keys `on`, `change`, `what` are regexes on the motion step; `"sound": null` silences a match.
  - `"levels"`, `"arc"`, `"gap"`, `"hit"` override the palette for this video only. `"arc": {"bed": false}` drops the bed; `"silence": 0` drops the stop.
  - `"cue"`: an id from `assets/music/cues.json` with `"approved": true` and a mood in the palette's `moods`; `"cue_from"` pins the source offset (default: a bar lands on the punch).
  - A row may carry `"texture": true` (ticks, a scribble) to sit inside the gap.
- Pick a sound for a pair with no rule from `earshot sounds` by its description; a new family joins the palette only with the owner's OK.
- No approved cue fits: generate takes with `engines/sound/cue.py` (ACE-Step, ~7 min per 50 s cue on CPU), add them to `cues.json` with `"approved": false`, and let the owner pick by ear.

## 2. Make, mix, check
`$PY engines/sound/sound.py make <dir>`, then `mix`, then `check`.
- `out/mix.wav` = music + effects only: the render plays `out/voice.*` as its own track. Levels are set against the voice's measured loudness, or against `voice_lufs` with no voice (DRAFT).
- `out/CREDITS`: the cue's source and licence, and the CC0 recording behind every Earshot take.
- With a voice, `out/sound/preview.wav` (voice + mix) is checked at `master_lufs` ±1 and `true_peak`.
- `check` must print no FAIL.

## 3. Stop
Show the owner `sound.md` and the mix: the draft render if one exists, otherwise a still animatic. End `sound.md` with `Status: AWAITING APPROVAL` and stop. Never upload or publish.
