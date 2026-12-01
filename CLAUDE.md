# Kage

One repo for the owner's YouTube system: the video engine (rendering, voice, music, packaging) and the studio (channels, ideas, episodes, publishing metadata, stats).

## Layout
- `src/`, `pipeline/`, `tests/`: the engine. `node src/cli.mjs <cmd> <slug>` runs voice, render, mix and package.
- `videos/<slug>/`: per-video engine files (script, scenes, timings, renders).
- `docs/`: specs, plans and reference notes.
- `.claude/skills/make-video/`: the `/make-video` skill (Hindi scripture episodes, every state style).
- `studio/channels.json`: the channel registry (id, handle, URL, language, engine, status). Add a channel here first.
- `studio/channels/<id>/channel.md`: identity, promise, formats, hard rules, fingerprint (voice, opinion, look, title patterns)
- `studio/channels/<id>/ideas.md`: backlog
- `studio/channels/<id>/episodes/<date>-<slug>/`: `brief.md`, `script.md`, `publish.md`
- `studio/channels/_template/`: copy this to start a new channel
- `studio/templates/episode/`: what `studio/tools/new-episode.sh` copies
- `studio/stats/<id>/<date>.tsv`: snapshots written by `studio/tools/stats.py`
- `pipeline/voices.json`: voice profile per channel. A video picks one with `"voice"` in its `scenes.json`.
- `.env` (not committed): `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID_<CHANNEL>`. `.env.example` lists the names.

## Commands
- `npm test`: engine tests. `cd pipeline && python3 -m unittest test_voice`: voice tests.
- `studio/tools/stats.py [id ...]`: pull public stats with yt-dlp (installed at /opt/homebrew/bin/yt-dlp)
- `studio/tools/new-episode.sh <id> <slug> "<title>"`: start an episode

## Rules
- Owner approves every script before voice or render. Mark it `AWAITING APPROVAL` in `brief.md` and stop.
- Every claim on screen has a source with a date. No quoting from memory.
- Never upload, publish or change anything on YouTube. The owner does that by hand.
- Never print or commit the contents of `.env`.
