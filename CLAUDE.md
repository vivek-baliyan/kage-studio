# Kage Studio

One repo for the owner's YouTube system: the video engine (rendering, voice, music, packaging) and the studio (channels, ideas, films and shorts, publishing metadata, stats).

## Layout
Four top-level folders, plus the channel registry:
- `channels/`: `channels.json` (the registry: id, handle, URL, language, engine, status; add a channel here first), then per channel `<id>/channel.md` (identity, promise, formats, hard rules, fingerprint, music, sound, references, effects), `<id>/brand.json` (colours, fonts, layout; read by `engine/src/brand.js`), `<id>/ideas.md` (backlog) and `<id>/stats/<date>.tsv`. Copy `channels/_template/` to start a channel.
- `films/<channel>/<slug>/` and `shorts/<channel>/<slug>/`: one folder per video holding everything for it:
  - top level: `brief.md`, `script.md`, `publish.md`, `research.md`, `scenes.json`, `lines.json`, `timings.json`
  - `assets/`: inputs for this video only (sources, evidence, refs, thumbnail work)
  - `drafts/`: old scripts, plans and versions
  - `out/`: generated media (voice, mix, frames, `video.mp4`, captions, description, CREDITS). Mostly not committed.
- `assets/`: global assets shared by every video: `music/` (cues.json, moods.json, takes), `fonts/`, `voices/` (voices.json profiles, lexicons). A video picks a voice with `"voice"` in its `scenes.json`. Assets used by one video belong in that video's `assets/`; move them here once they are reused.
- `engine/`: `src/` (render engine and CLI), `pipeline/` (Python voice and music), `tests/`, `fixtures/` (test videos `_spike`, `_cast`, `_evidence`), `templates/` (what `new.sh` copies), `docs/` (specs, plans, reference), `bin/` (scripts), and the untracked `archive/` (old spikes and conversation logs).
- `.claude/skills/make-video/`: the `/make-video` skill (Hindi scripture videos, every state style).
- `.claude/skills/story-loop/`: the `/story-loop` skill, used on every script (stakes, big question, head fake, re-hooks). Guide and checklist in `engine/docs/reference/story-loop/`.
- `.env` (not committed): `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID_<CHANNEL>`. `.env.example` lists the names.

## Commands
- `node engine/src/cli.mjs <cmd> <slug>`: lines, validate, voice, evidence, music, render, mix, package, review, all, still. The slug is found in `films/` or `shorts/`.
- Music: `music <slug>` fits each cue to the cut on its bar lines and writes `out/music.json` (a scene's `"music": {"mood", "hit": "word#n"}` puts the first downbeat on that word); `mix` reads it. Cues need a beat grid first: `~/.local/bin/uv run --with librosa python engine/pipeline/beats.py [cue-id ...]` after adding or replacing a take. A `loose` grid is mixed the old way.
- Sound effects: files in `assets/sfx/<set>/`, catalogued in `assets/sfx/sfx.json`. `sfx-scan --source "…" --licence "…"` adds new files (unapproved, role guessed from the name, loudness measured); the owner listens, then `approve-sfx <id>`. Nothing unapproved plays except in `mix <slug> --audition`, which `package` refuses. A video picks its kit with `"sfxKit": {"hit", "cut", "title": "<id>"}` in `scenes.json`; `big` hits and `comic.sfx` get the hit, 3D crash moves and sparks the hit, 3D cuts the cut, 3D title lines the title; 2D scene cuts get nothing. A scene's `"sfx": [{"at", "id"|"kind", "gain"}]` places sounds by hand, `"sfx": false` turns its defaults off. `sfx <slug>` writes `out/sfx.json` (checks: approved, ≥ 0.12 s apart, a Short ≤ 1 per 2.5 s, a film ≤ 5 a minute); `mix` reruns it and plays effects on their own bus, not ducked, 8 dB under the voice. CREDITS name every sound.
- `node engine/src/cli.mjs review <slug|file.mp4> [--strict] [--short] [--script timings.json]`: measures motion (opening, dead air, end hold, one-frame pops), black frames and silence, loudness and true peak, the brand palette and leak colour, text (size by role, clipped, overlapping, safe box, reading time) and speech (Whisper against the script). Writes `out/review.json` (hard failures first), `out/review.jpg` and `out/cuts.jpg`. `--strict` exits 1 on a hard failure; `all` uses it, and `package` refuses until the render has a fresh review with no broken text or missing words. Look at both sheets before showing a render. Motion rules for every channel: `engine/docs/reference/skill-test-2026-12-03.md`; shared easings and channel profiles: `engine/src/kit/motion.js`.
- 3D Shorts in the @many.talks.biz style: a video folder with `scene3d.js` is a 3D video, and `cli.mjs validate/voice/render/still/review/mix/package/all` handle it. The theme comes from `scenes.json`, with one scene per shot; captions come from `timings.json`. Run `node engine/kit3d/render.mjs <slug> [--serve | --still 1,4.5]` to work on the kit directly. Guide: `engine/kit3d/README.md`; test fixture: `_kit3d`.
- `npm test`: engine tests. `cd engine/pipeline && python3 -m unittest test_voice`: voice tests.
- `engine/bin/new.sh <channel> <film|short> <slug> "<title>"`: start a video
- `engine/bin/stats.py [id ...]`: pull public stats with yt-dlp (installed at /opt/homebrew/bin/yt-dlp)
- New video idea: follow `engine/docs/reference/growth-playbook-2026-12-05.md` (pain map from `/last30days`, outliers, filter, proof list, two numbers). Per-channel audience research goes in `channels/<id>/research/`, candidates in `channels/<id>/ideas.md`.
- `engine/bin/outliers.py search "q1" "q2" | channels @h ...`: free Sandcastles-style outlier search (views ÷ channel median). Method and last results: `engine/docs/reference/outliers-2026-12-03.md`

## Rules
- Owner approves every script before voice or render. Mark it `AWAITING APPROVAL` in `brief.md` and stop.
- Every claim on screen has a source with a date. No quoting from memory.
- Never upload, publish or change anything on YouTube. The owner does that by hand.
- Never print or commit the contents of `.env`.
