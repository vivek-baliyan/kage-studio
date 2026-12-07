# Script engine: design

Date: 2026-12-07. Status: approved by the owner in chat.

## Why
The old Shorts pipeline (7 `short-*` agents, `/short`, and the channel rule files `story-rules.md`, `kallaway-script-anatomy.md`, `prompt-format.md`, `topic-prompt.md`, `agents.md`) wrote scripts the owner said read "like a real bad AI wrote it". Seven handoffs each added structure and none added a point of view. It is moved to `archive/2026-12-07-old-short-pipeline/`.

A test script written by hand on 2026-12-07 (this week's post-quantum encryption news) was approved by the owner. The engine writes down what produced it.

## What it is
`engines/script/`, a Claude skill (the work is research and writing, not code):

- `SKILL.md`: the method below, one page.
- `ref.sh <url> <outdir>`: downloads a reference reel or Short with yt-dlp and transcribes it with whisper-cli.

`.claude/skills/script` is a symlink to `engines/script`, so `/script <channel> <topic>` runs it.

The script engine writes words only. Shots are a separate engine (not built yet); the script gives each line a one-phrase visual hint for it.

## Method
1. **Mode and angle.** Mode: *buzzing* (what people talk about this week) or *evergreen* (true for years). Angle: *story* (sourced facts, the default) or *tested* (our own run is the proof, only when the topic allows one). The engine picks and says why in one line.
2. **Research.** Primary sources, read in full, each with a date. Note where sources disagree. Nothing from memory.
3. **References (optional).** `ref.sh` on reels the owner names. Note what each got right and what it missed; what they missed is our angle. Never copy their sentences.
4. **Triple hook** (Kallaway, reel De_5mQ0R8PE, 2026-10-27): context in the first words, then a lean (stat, pain, benefit or shock), then a contrarian snapback. Write 10, keep one that is true and about the viewer, plus an on-screen text hook and a visual hint.
5. **Story.** Hook, then why, then verdict, then a one-line CTA. Each line adds one new fact. Every new or complex term gets a **double tap**: say it in expert words, then again in plain words or a simple metaphor.
6. **Cut.** About 30% off the draft; target 100–120 words (about 35–45 s). No overstatement ("crack", not "broke"). Run the `humanizer` skill.
7. **Output.** `shorts/<channel>/<slug>/research.md`, `script.md` (line | visual hint | source and date) and `brief.md` marked `AWAITING APPROVAL`. Stop.

## Rules carried from CLAUDE.md
Owner approves every script before voice or render. Every claim on screen has a dated source. Nothing is uploaded.

## Check
`ref.sh` is run once on a real reel and must print a transcript. The method is checked by the owner reading the next script it writes.
