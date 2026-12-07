---
name: script
description: Write a YouTube Short script from real, dated sources, with a triple hook and double taps. Usage: /script <channel> <topic or "buzzing">. Stops at AWAITING APPROVAL.
---
# Script engine

Writes the words of one Short. Shots are a different engine: give each line a one-phrase visual hint and nothing more.

Input: `$ARGUMENTS` = a channel id from `channels/channels.json` and a topic. If the topic is "buzzing" or missing, find what the channel's niche is talking about this week and offer 3 topics before writing.

Read first: `channels/<id>/channel.md` (promise, voice, hard rules) and `channels/<id>/audience.md` if it exists.

## 1. Mode and angle
- Mode: **buzzing** (this week's news) or **evergreen** (true for years). Both need dated sources.
- Angle: **story** (sourced facts, the default) or **tested** (our own run is the proof; only when the topic can be run for real).
- Say which and why in one line.

## 2. Research
- Primary sources, read in full (not search summaries). Each fact gets its source and date.
- Write down where sources disagree, and which headlines oversell their own body text.
- Nothing from memory. Anything unconfirmed is marked UNVERIFIED and stays off screen.

## 3. References (only when the owner names reels)
- `engines/script/ref.sh <url> shorts/<channel>/<slug>/assets/refs` downloads and transcribes one reel.
- Note what it gets right and what it misses. What it misses is our angle. Never reuse its sentences.

## 4. Triple hook (first 1-2 sentences)
1. **Context**: what the video is about, in the first words.
2. **Lean**: a stat, pain, benefit or shock that makes the viewer curious one way.
3. **Snapback**: a contrarian turn that pulls them the other way.

Write 10. Keep the one that is true and about the viewer. Add an on-screen text hook (different words, same promise) and a visual hint.

## 5. Story
Hook, then why, then the verdict (the channel stands behind it), then a one-line CTA.
- Every line adds one new fact. Never the same point twice.
- **Double tap**: any new or complex term is said twice, first in expert words, then in plain words or a simple metaphor ("module-LWE, a lattice problem: the math puzzle that makes the lock hard to pick").
- Link lines with "but" and "so", not "and then".

## 6. Cut
- Cut about 30%. Target 100-120 spoken words (35-45 s).
- No overstatement: say what the source says ("found a crack", not "broke").
- Read it aloud. Cut staged questions ("The result?"), "not X but Y" lines, triads, "Here's the thing", "let's dive in", "game-changer", "imagine", "unlock".
- Run the `humanizer` skill on the spoken lines.

## 7. Output (folder `shorts/<channel>/<slug>/`)
- `research.md`: sources (title, outlet, date, URL), facts, disagreements, reference notes.
- `script.md`: mode, angle, word count, seconds, verdict; the hook (spoken, on-screen text, visual hint, and which words are context/lean/snapback); the table `# | spoken line | visual hint | source and date`; the 10 hooks considered.
- `brief.md`: topic, mode, angle, verdict, and `Status: AWAITING APPROVAL`.

Then stop and show the owner the script. Nothing is voiced, rendered or uploaded.
