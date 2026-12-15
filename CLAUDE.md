# Kage Studio

One repo for the owner's YouTube system: the video engine (rendering, voice, music, packaging) and the studio (channels, ideas, films and shorts, publishing metadata, stats).

## Layout
Four top-level folders, plus the channel registry:
- `channels/`: `channels.json` (the registry: id, handle, URL, language, engine, status; add a channel here first), then per channel `<id>/channel.md` (identity, promise, formats, hard rules, fingerprint, music, sound, references, effects), `<id>/brand.json` (colours, fonts, layout; read by `engine/src/brand.js`), `<id>/ideas.md` (backlog) and `<id>/stats/<date>.tsv`. Copy `channels/_template/` to start a channel.
- `films/<channel>/<slug>/` and `shorts/<channel>/<slug>/`: one folder per video holding everything for it:
  - top level: `script.md` (the main file: intake, status, verdict, spoken lines), `publish.md`, `research.md`, `scenes.json`, `lines.json`, `timings.json`
  - `assets/`: inputs for this video only (sources, evidence, refs, thumbnail work)
  - `drafts/`: old scripts, plans and versions
  - `out/`: generated media (voice, mix, frames, `video.mp4`, captions, description, CREDITS). Mostly not committed.
- `assets/`: global assets shared by every video: `music/` (cues.json, moods.json, takes), `fonts/`, `voices/` (voices.json profiles, lexicons). A video picks a voice with `"voice"` in its `scenes.json`. Assets used by one video belong in that video's `assets/`; move them here once they are reused.
- `engines/`: one folder per engine; each one with a `SKILL.md` is symlinked as a skill from `.claude/skills/<name>`. The old 7-agent `/short` pipeline is archived in `archive/2026-12-07-old-short-pipeline/`.
- `.env` (not committed): `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID_<CHANNEL>`. `.env.example` lists the names.

## Engines
The old engine is archived in `archive/2026-12-07-old-engine/` (untracked; includes its `make-video` and `story-loop` skills). Nothing from it is wired in. New work goes in `engines/<name>/`: several small, independent engines, each started from scratch and given only what a video needs. Pull from the archive only when needed.

## Rules
- Owner approves every script before voice or render. Mark it `AWAITING APPROVAL` in `script.md` and stop.
- Every claim on screen has a source with a date. No quoting from memory.
- Never upload, publish or change anything on YouTube. The owner does that by hand.
- Never print or commit the contents of `.env`.
- Show the owner every step in the studio explainer, not as loose files: after a step writes its `.md` and media, run `python3 engines/studio/build.py` and give the link `engines/studio/index.html#/<shorts|films>/<channel>/<slug>/<step>`. It opens straight from disk in Chrome (no server); new videos and steps show up on the next build.
- For video work the engine skills (`/script`, `/shots`, `/motion`, `/sound`, `/render`) are the process; don't start `superpowers:brainstorming` for it.
