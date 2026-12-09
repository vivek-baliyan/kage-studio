# Sound engine: design

Date: 2026-12-09. Status: approved by the owner in chat ("sure but we need to keep it flexible"), 2026-12-09.

## Why
The old engine's music and sound (beat grids, a fixed `sfxKit`) were archived on 2026-12-07 with the rest of the old engine. Nothing now chooses the music, its arc, the sound for each thing that happens on screen, the levels, or the licence and credit for each file. The script, shots and motion engines decide words, pictures and timing; this engine decides what is heard under the narrator.

## What it is
`engines/sound/`, a Claude skill plus two small scripts. `.claude/skills/sound` is a symlink to it, so `/sound <channel> <slug>` runs it.

- `SKILL.md`: the method below.
- `events.mjs <video dir>`: the absolute time of every motion step, from `timings.json` when the voice exists, otherwise estimated with the motion engine's `engines/motion/words.mjs` (the same estimate the render engine uses for a DRAFT, so draft sound and draft picture line up).
- `sound.py draft|make|mix|check <video dir>`, run with Earshot's python (`~/.local/share/uv/tools/earshot/bin/python`: numpy, soundfile, librosa; `earshot`, `node`, `ffmpeg` on the PATH): drafts the plan from the events and the palette, makes each sound with Earshot, mixes, writes credits, checks the rules. With no arguments it runs its self-test.
- `cue.py <cues.json> <outdir>`: generates a music cue with ACE-Step 1.5 (run inside ACE-Step's own environment, `~/tools/ace-step`); used only when no approved cue fits.

Per channel, one new file: `channels/<id>/sound.json`, the **palette** (approved once, then changed only with the owner's OK): sound families by change and object, levels, density, the arc, and the allowed music moods.

Output, in `shorts/<channel>/<slug>/`:
- `sound.json`: the plan (music cue and arc, one row per sound: shot, word, change, family, seed, level, alignment).
- `sound.md`: the same as a table, then `Status: AWAITING APPROVAL`.
- `out/sound/`: each made sound; with a voice, `preview.wav` (voice + mix) for the loudness check.
- `out/mix.wav`: music + effects only, never the voice: the render engine plays `out/voice.*` and `out/mix.*` as two tracks. Levels are set against the voice's measured loudness, or against the palette's `voice_lufs` before a voice exists (DRAFT).
- `out/CREDITS`: one line per file with title, author, source URL, licence.

Not in scope: voice, render, upload, editing the script, shots or motion engines or their outputs.

## Evidence it rests on (all read 2026-12-07 to 2026-12-09)
- **Reference reels**, split into voice and music+effects with Demucs and read with Earshot (notes in the shared side-session notes). Tech explainers that talk (ByteByteGo x2, Fireship, techie007) run no music under the voice, or music only at the end, with tiny effects locked to cuts (ByteByteGo: 54 % of cuts hit within a frame). Story and science explainers run a soft bed 17-22 LU under the voice: Kurzgesagt (22 LU, almost no effects), Zack D. Films (17 LU, a whoosh on most moves, one sub drop at the reveal). winkguys 108x: a lo-fi bed only ~5 LU under and almost no effects; winkguys 86x: 16 LU, two music stop-downs in the hook. Prodsin: no music, foley and whooshes on 50 % of cuts.
- **Guides**: music 18-25 dB under narration (shortsfast, overseeros); a whoosh on every cut reads cheap and sound design is mostly subtraction (overseeros, uppbeat); YouTube normalises to about -14 LUFS.
- **MoSound** (Huang et al., CHI 2026, Adobe Research; 3 designers with 10+ years in motion graphics): designers sound only "the most significant objects and events" for story, attention, emotion and brand, and shape each sound to its motion (direction, speed, appearing, disappearing).
- **Licences**: YouTube Audio Library is never claimed by Content ID (YouTube Help); free tracks elsewhere can be (YouTube Help; incompetech's own page on false claims); CC0 effects can still match a registered song now and then (Freesound forum). ACE-Step 1.5: MIT, its model card allows commercial use of output. Earshot: every sound is resynthesised from named CC0 recordings (Freesound, BigSoundBank), credited per family in its `data/*/CREDITS.md`.
- **Hand proof** on quantum-crack: four sound worlds rendered on the keyframe animatic (2026-12-09); the owner chose **real-object** (v1).
- `channels/thecodeshinobi/production-rules.md`: delivery at -14 LUFS, true peak at or below -1 dBFS, one deliberate beat before the key line.

## Decisions (owner, in chat)
1. **Sources.** Music: approved cues in `assets/music/cues.json` first; if none fits the mood, generate with ACE-Step 1.5 locally and the owner approves the take by ear before it joins the library. Effects: Earshot (CC0), then the bundled Pixabay set; Freesound or Sonniss only with the owner's OK for that source. Nothing is downloaded without the owner's OK for that source.
2. **Sound world: real objects.** The sound is what the thing on screen would make: a card set down, a page turning, a pencil, a marker, a clock, a latch. One designed hit per Short, on the verdict.
3. **Music arc A.** The bed runs from frame 1; music and effects stop dead after the line before the verdict (about 3 s of silence, the "beat before the key line"); the music comes back +3 dB with the one designed hit on the motion engine's punch step; it fades under the CTA.
4. **Same method, new takes.** Every video uses the channel palette; each sound is a fresh Earshot seed, never one the last three videos used. New families join the palette only with the owner's OK.

## Method (`SKILL.md`)
0. **Gate.** `motion.md` exists and is not `AWAITING APPROVAL`. Read `motion.json`, `script.md`, `channels/<id>/channel.md` §9-10 and `channels/<id>/sound.json`.
1. **Which events get a sound.** Only the ones that carry the story: the hook's main reveal, the snapback, each new object that lands or is drawn, a camera sprint, the verdict, the lock-up at the end. Not: caption steps, dims, list items after the first, holds, a scan or a number counting (the music carries those). A shot may have none.
2. **Which sound.** Name the change (motion's `change`) and the object (`what`), then take the palette row, e.g. `arrives` + document → `book/place`; `drawn` + stroke → `marker/whiteboard`; `view moves` (a sprint) → `whoosh/airy`. A pair with no row: pick the nearest Earshot family by its description and mark it `NEW` for the owner.
3. **Shape and place.** The sound's peak lands where the motion lands: an arrival at its last frame, a stroke from its first frame and trimmed to its length (`frames`), a whoosh peaking at the middle of the move. Times come from `events.mjs`.
4. **Rules.** At most one sound per 2.5 s (a texture such as two clock ticks counts once). Nothing in the silence. One designed hit, on the punch. Effects 8-12 dB under the voice, the hit 6 dB under; the bed 18 LU under; master -14 LUFS, true peak -1 dBTP.
5. **Music.** Pick the cue by the video's mood from approved cues; start it on a bar so the stop and the return fall cleanly; record its licence.
6. **Output and stop.** `sound.json`, `sound.md`; `sound.py make`, `mix`, `check` with no FAIL; show the owner `sound.md` and the mix on the draft animatic or render; stop at `AWAITING APPROVAL`.

## Check (`sound.py check`)
Fails on: a file with no source or licence in `out/CREDITS`; an effect within 2.5 s of the previous one (textures excepted); a sound inside the silence; more than one designed hit or none on the punch; a step word not in that shot's words; a cue not approved in `cues.json`; a seed used by one of the last three videos; integrated loudness off -14 LUFS by more than 1 LU or true peak above -1 dBTP (with voice only). Self-test: a good plan passes and each broken rule fails.

## Flexibility (owner: "keep it flexible")
- No number, sound or rule is fixed in code. All of it is in the channel palette `channels/<id>/sound.json`: levels, the arc (bed on or off, silence length, fades), the gap, the moods, the hit, and the rules that map a motion step to a sound (regexes on its trigger word `on`, its `change` and its `what`; first match wins; `"sound": null` silences).
- A video's `sound.json` overrides any palette key for that video only; its `rules` go ahead of the palette's (e.g. the topic's own object on the hook word). So another channel can pick another world (tech-quiet: `"arc": {"bed": false}` and tiny UI sounds) with a new palette and no code change.
- The draft is a starting point: the skill edits the plan by judgment, and `check` holds the rules whatever the plan says.
The verdict line of quantum-crack is being rewritten (script v2, AWAITING APPROVAL, 2026-12-09), so the punch word will change. The engine anchors the silence and the hit to the motion engine's punch step, never to a word written here. Test: run on quantum-crack with the current motion plan; if the plan changes, run again with no code change.

## Rules carried from CLAUDE.md
The owner approves the sound plan before the final mix and render. Never upload or publish. Never print or commit `.env`. Every file's source and licence is recorded for the description and CREDITS.
