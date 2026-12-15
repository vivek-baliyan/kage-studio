---
name: script
description: 'Write a YouTube Short script from real, dated sources, with a triple hook and double taps. Usage: /script <channel> <topic or "buzzing">. Stops at AWAITING APPROVAL.'
---
# Script engine

Writes the words of one Short. Shots are a different engine: give each line a one-phrase visual hint and nothing more.

The method below stays fixed. What changes by topic lives in the intake block at the top of `script.md`, the channel and `engines/script/library.md` (story shapes, hook patterns, CTAs, tells).

## 0. Intake
`$ARGUMENTS` = a channel id from `channels/channels.json` and a topic. If `shorts/<channel>/<slug>/script.md` already exists, read its intake block. Every field but Channel has a default:

```
Channel:  thecodeshinobi                     (required)
Topic:    <topic> | buzzing                  (buzzing: offer 3 topics from this week first)
Mode:     auto | buzzing | evergreen         (auto: pick and say why)
Angle:    story | tested                     (default story)
Shape:    auto | <a shape from library.md>   (auto: pick by topic and say why)
Length:   40 s                               (default 40)
Goal:     follow | comment | save | lead     (default follow; picks the CTA)
Refs:     <reel links>                       (optional)
Direction: ask | <one line>                (default ask: shots shows two stagings first)
```
Ask only for what is missing and has no default.

Read `channels/<id>/channel.md` for language, promise, verdict rule, what counts as a source, and hard rules; `channels/<id>/audience.md` if it exists; `channels/<id>/ideas.md` if it exists, and follow its "Picking the next Short" rules when no topic is given or the topic is "buzzing". The channel wins over this file.

## 1. Mode, angle, shape
- **buzzing** (this week's news) or **evergreen** (true for years). Both need dated sources.
- **story** (sourced facts) or **tested** (our own run is the proof; only when the topic can be run for real).
- Shape from `library.md`. One line each on why.

## 2. Research
- Primary sources, read in full (not search summaries), of the kind the channel accepts (news, papers and docs for a tech channel; the original texts for scripture). Each fact gets its source and date.
- Write down where sources disagree, and which headlines oversell their own body text.
- Nothing from memory. Anything unconfirmed is marked UNVERIFIED and stays off screen.

## 3. References (only when Refs are given)
- `engines/script/ref.sh <url> shorts/<channel>/<slug>/assets/refs [lang]` downloads and transcribes one reel.
- Note what it gets right and what it misses. What it misses is our angle. Never reuse its sentences.
- A new hook or story technique worth keeping goes into `library.md`, with its source.

## 4. Triple hook (first 1-2 sentences)
1. **Context**: what the video is about, in the first words.
2. **Lean**: a stat, pain, benefit or shock that pulls the viewer one way; best as a mirror of their own day.
3. **Snapback**: a contrarian turn that pulls them the other way.

Patterns in `library.md`. Write 10. Keep the one that is true and about the viewer. Add an on-screen text hook (different words, same promise) and a visual hint.

## 5. Story
Hook, then the shape's middle, then the verdict (follow the channel's verdict rule), then the CTA for the Goal from `library.md`.
- Every line adds one new fact. Never the same point twice.
- **Double tap**: any new or complex term is said twice, first in expert words, then in plain words or a simple metaphor.
- Link lines with "but" and "so", not "and then".

## 6. Cut
- Word target = Length in seconds × the channel's pace (words per second in `channel.md`; if missing, 2.7 for English, otherwise ask). Draft long, cut about 30% to reach it.
- No overstatement: say what the source says ("found a crack", not "broke").
- Read it aloud and cut the tells listed in `library.md` for the channel's language. Run the `humanizer` skill on the spoken lines.

## 7. Output (folder `shorts/<channel>/<slug>/`)
- `script.md` is the one main file: it opens with the intake block as used (defaults filled in), `Verdict line: <n>` (the line the voice puts a beat before) and `Status: AWAITING APPROVAL`; punctuation in the table is exactly how it is voiced. There is no `brief.md`.
- `research.md`: sources (title, outlet, date, URL), facts, disagreements, reference notes.
- `script.md` also holds: mode, angle, shape, word count, seconds, verdict; the hook (spoken, on-screen text, visual hint, and which words are context/lean/snapback); the table `# | spoken line | visual hint | source and date`; the 10 hooks considered.

## 8. Voice preview (free, always with the script)
A script is never delivered without its voice. Every time `script.md` is written, the first draft and every revision, run in the same turn:

`~/.venvs/kokoro/bin/python engines/voice/voice.py preview shorts/<channel>/<slug>`

Kokoro (local, model in `~/models/kokoro`) reads the spoken lines (lexicon applied, a pause before the verdict line) into `out/voice/preview.wav` and records the exact text it read in `out/voice/preview.txt`. No credits; it judges the words and length, not the channel's voice. The Kokoro voice is `preview_voice` in the channel's profile in `assets/voices/voices.json` (default `am_michael`).

Revisions replace both together: overwrite `script.md` in place and run `preview` again, which overwrites `preview.wav` and `preview.txt`. No old script or old preview is kept beside them. `/voice` refuses to spend credits while `preview.txt` differs from the script's spoken lines, so an approval is always of a script the owner heard.

Then stop and send the owner the script and `out/voice/preview.wav` together. Nothing is voiced with ElevenLabs, rendered or uploaded.
