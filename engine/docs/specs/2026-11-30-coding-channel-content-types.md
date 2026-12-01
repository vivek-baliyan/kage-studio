# Coding channel: content types

Date: 2026-11-30 · Status: draft for owner review · Niche: AI, AI agents, software development · Narration: English

## 1. Intent

A second channel on the same pipeline as the Kathputli channel: topic → research → script → **owner approval** → voice → music → render → package. The Kathputli rule "accuracy is the product" carries over, rewritten for code: **every claim on screen is backed by a source with a date, and every command or code result shown is real.**

The look is decided at the level of scene types, not per channel:
- **Story layer:** the three comic looks (Noir, Ligne claire, Manga ink). Systems, screens and evidence are in focus, not characters.
- **Explainer and evidence layer:** lemo-opuscar styles where they fit, plus our own scene pages.
- **Libraries** (tested, see `spike/libcheck/`):
  - core: three.js, GSAP, Shiki, D3, VHS, Rough.js
  - for specific jobs: Blender (hero shots), Manim (maths/ML internals), Motion Canvas (code-edit clips)

## 2. The content types

Five formats. Each one has a fixed arc, so scripts are fast to write and the validator knows what to check. Each also has its own look, so the channel doesn't feel like one template on repeat.

### A · Incident File (post-mortems)
- **What:** a real outage, hack or engineering disaster, reconstructed minute by minute.
- **Examples:** a global outage caused by one config push, a backdoor hidden in a compression library, a trading firm losing money in 45 minutes from dead code, an 11-line package breaking the web, a production database deleted by mistake.
- **Arc:** cold open on the moment it broke → the timeline → the root cause, shown in the actual code or config → the evidence → what changed afterwards.
- **Looks:** Noir comic (story), Visual Investigation or Briefing Board (timeline), Shiki + VHS (root cause), D3 (impact numbers).
- **Length:** 10–14 min.
- **Sources:** official post-mortems, CVE records, commits and diffs, status-page archives.
- **Hard rules:**
  - Stick to what the official post-mortem says.
  - Name companies, never blame individuals.
  - No speculation presented as fact.

### B · Hype vs. Code (claim checks)
- **What:** a viral claim checked against the paper, the repo or a reproduction we run ourselves.
- **Examples:** "this agent builds a full app in 5 minutes", "model X beats every human coder", "this benchmark proves Y".
- **Arc:** the claim (hook) → what was actually tested → we try it ourselves → the evidence → the verdict, rated on a fixed scale (holds up / partly / doesn't hold up).
- **Looks:** Manga ink (hook and verdict), Security X-ray (looking inside the claim), D3 (benchmarks), VHS (our reproduction).
- **Length:** 8–10 min.
- **Sources:** the paper (section and figure), the repo (commit and `file:line`), the leaderboard (with retrieval date), our own VHS tapes.
- **Hard rules:**
  - Every reproduction is a `.tape` file that the build re-runs.
  - If we couldn't reproduce something, say so; never fake the output.

### C · How It Works (explainers)
- **What:** one mechanism, explained from the outside in.
- **Examples:** how an agent loop works, what MCP is, how tokenisation works, how RAG finds things, what actually happens on `git commit`, how a compiler turns text into machine code.
- **Arc:** a question the viewer has → the system as a picture → one layer at a time → a live demo (VHS) → the one-sentence takeaway.
- **Looks:** Ligne claire cut-away, isometric three.js diorama, Transit Map (pipelines), Rough.js notebook (sketch passages), Manim only when the maths is the point.
- **Length:** 10–12 min.
- **Sources:** official docs and specs (with version), source code at a pinned commit.
- **Hard rules:** pin versions. Explainers go stale, so the description names the version and date.

### D · Agent Lab (we run the experiment)
- **What:** we give AI agents a real task and show what actually happens, failures included.
- **Examples:** three agents get the same bug and we watch who fixes it; can an agent keep a project green for 7 days; what happens when two agents edit the same repo.
- **Arc:** the task and the rules → the runs (sped up) → where they diverged → the scorecard → what it tells you.
- **Looks:** VHS (real runs), Blob Simulation (many runs at once), D3 (scorecard), Manga ink for the dramatic moments.
- **Length:** 10–15 min.
- **Sources:** our own logs, which become the evidence. Every run is saved with its prompt, model, version and date.
- **Why it matters:** this is the most original format and the hardest to copy, because the material comes from our own runs, not someone else's article. That also protects against YouTube's "repetitive content" rules.
- **Hard rules:**
  - Publish the full setup in the description.
  - Never cherry-pick a run without saying so.
  - Check each agent tool's terms before showing it.

### E · Origin Story (history)
- **What:** how a key idea or tool came to be.
- **Examples:** the 2017 paper behind today's LLMs, why Git was written in two weeks, how Unix pipes changed programming, the first program that beat a world champion at Go.
- **Arc:** the world before → the problem → the turning point → what it led to → why it still matters to you.
- **Looks:** Ligne claire or Noir comic, an archive-style board for documents, Transit Map for "what it led to".
- **Length:** 12–15 min.
- **Sources:** the original papers, mailing-list posts, talks (dated), and the authors' own accounts.
- **Hard rules** (the coding channel's version of the dignity rule):
  - **Real people are never drawn as likenesses or caricatures.** Show them as silhouettes, their handwriting, their documents or their screens.
  - Quote people only from a dated source.

### Not in v1
- **Weekly AI news:** stale within days, easy to look templated, and it competes on speed, not depth. Revisit once there's an audience.
- **Shorts:** out of scope for v1, as on the Kathputli channel. Each long video can later yield 2–3 Shorts.

## 3. Scene types (the reusable parts)

Every content type is a mix of a small set of scene pages. Each page exposes `render(t)` and takes its content as data.

| Scene type | Built with | Used by |
|---|---|---|
| `cold-open`: hook page in a comic style | GSAP comic camera | all |
| `story-comic`: Noir, Ligne claire or Manga panels | SVG + GSAP, three.js sets | A, D, E |
| `evidence-code`: real code, line highlight, `.skip`-style edits | Shiki tokens + GSAP morph | A, B, C |
| `evidence-terminal`: a real command and its output | VHS tape → frames | A, B, C, D |
| `chart`: numbers, benchmarks, timelines | D3 | A, B, D |
| `diagram`: how parts connect | three.js isometric diorama, Rough.js, Transit Map | C, E |
| `investigation-board`: timeline with pinned evidence | lemo Briefing Board / Visual Investigation | A |
| `verdict`: rating stamp and summary | GSAP | B, D |
| `hero-3d`: one striking shot per video | Blender (slow) or three.js | optional |

**Rough scene mix:**
- A: story 30 % · evidence 35 % · board and charts 35 %
- B: evidence 45 % · charts 25 % · story 30 %
- C: diagrams 55 % · evidence 30 % · story 15 %
- D: terminal 50 % · charts 30 % · story 20 %
- E: story 55 % · documents 25 % · diagrams 20 %

## 4. Validator rules (added to the Kathputli ones)

- Every on-screen claim has a source in `research.md` with **a URL and a retrieval date**.
- Every code snippet is quoted from a **pinned commit** (`repo@hash:file:line`), or is our own code and actually runs.
- Every terminal scene comes from a `.tape` file that ran during this build, and its output is not edited.
- Every number names its source and date. Benchmark numbers name the benchmark version.
- No real person is drawn as a likeness. No company logos are drawn; names appear as plain text.
- Incident videos: every causal claim must appear in the official post-mortem or a primary source.
- Captions stay up for at least 1.8 s (same as Kathputli). Code on screen stays up for at least 3 s per line the viewer is asked to read.

## 5. Cadence and variety

- One long video a week to start.
- **All five formats are available from launch** (owner decision, 2026-11-30). The topic picks the format: an outage is an Incident File, a viral claim is Hype vs. Code, and so on. There is no fixed rotation.
- Each new video must change at least two of: its opening scene type, its comic look, its music mood. This is enforced the same way as the Kathputli "no repeated opening move" rule. It keeps the channel varied even when several topics in a row suit the same format.

## 6. Voice and music

- **Voice:** ElevenLabs, voice "Wyatt - Seasoned Mentor" (decided 2026-12-01, replaces Kokoro `am_*`/`bm_*`: stock voices read as a factory channel). Profile `thecodeshinobi` in `pipeline/voices.json`; set `"voice": "thecodeshinobi"` in a video's scenes.json. `pipeline/voice_elevenlabs.py` keeps the same phrase-by-phrase pipeline and gaps, and takes word timings from the API's character alignment. Key and voice ID come from the environment or the repo-root `.env`.
- **Pronunciation lexicon:** tech terms such as kubectl, nginx, PostgreSQL, Wasm, SQL and GPT.
- **Music:** ACE-Step cue library by mood:
  - noir jazz (A)
  - tense synth (A, B)
  - curious lo-fi (C)
  - lab ambient (D)
  - warm orchestral (E)
  - verdict sting (B, D)

## 7. Decisions and findings so far (2026-11-30)

**Approach**
- Same repo, not a fork. Finish Kathputli v1 first, then split into a shared **engine** (timeline, script, render, voice, mix, package) and per-niche **packs** (style, cast, moves, scene types, research rules, validator rules, music moods).
- Every look gets test frames approved before any engine work.
- 3D is allowed on this channel. The no-3D rule belongs to the Kathputli channel.

**Styles: three rounds of test frames**

| Round | File | Looks | Decision |
|---|---|---|---|
| 1 | `spike/code-styles.html` | Blueprint, CRT terminal (pixel sprites), Risograph zine | **Rejected:** too simple and cheap, too generic-tech; characters shouldn't be the focus |
| 2 | `spike/code-comic.html` | Noir graphic novel, Ligne claire, Manga ink | **Kept, all three.** Comic look with systems, screens and evidence in focus |
| 3 | `spike/motion-lab.html` | 3D noir corridor (three.js), isometric diorama (three.js), comic page camera (GSAP), code evidence morph (GSAP), engineer's notebook (Rough.js) | **Kept as candidates.** All are `render(t)`; no videos made yet, by owner request |

**lemo-opuscar** (full catalogue at github.com/lemomo-ai/lemo-opuscar; only 7 styles are copied into `docs/reference/`)
- **Licence:** docs are CC BY-NC, with an extra permission to adapt them for our own films, commercial films included. The films are ours, with no credit needed. Code is MIT.
- **Rendering:** its page contract matches ours (`render(t)`, `DUR`, `READY`). Its `core/render` (multi-worker capture, stills, readcheck) can replace `spike/render.mjs`, and each style's `demo/` code can be a starting template. The owner is fine using lemo's renderer when a style is worth it.
- **Worth using:**
  - Security X-ray, Circuit Board, Transit Map
  - Engineering Briefing Board, Visual Investigation
  - Exploded Teardown, Data Storytelling
- **Good:**
  - Isometric Infographic, Line-Art Cutaway
  - Tabletop App Flythrough, Blob Simulation
  - Broadcast News Package (use our own voice)
- **Skip:** Halftone Dossier, Archive Light Table, Spreadsheet Film, Dark Tech Keynote, 60s Spy Titles.
- **Blocked:** Manga Panels, Text Flash Cuts and Comic History need an AI image generator, which conflicts with the no-AI-images rule.

**Libraries: hands-on checks** (files in `spike/libcheck/`)

| Library | Result | Decision |
|---|---|---|
| three.js | Toon + ink corridor and isometric diorama; about 0.2 s per frame | **Core** (3D) |
| GSAP | Comic camera and code morph, seekable | **Core** (motion) |
| Shiki | VS Code-quality highlighting | **Core** (code) |
| D3 | Chart fully driven by `t` | **Core** (data) |
| VHS | Real command, real output, from a re-runnable `.tape` | **Core** (terminal evidence) |
| Rough.js | Hand-drawn diagram with a fixed seed | **Core** (sketch explainers) |
| Blender 5.3 | Scripted, headless, toon shading + Freestyle ink lines; about 10 s per frame | **Hero shots only** |
| Manim | Works; chart and number labels need LaTeX; generic 3Blue1Brown look; renders its own clips | **Maths/ML scenes only** |
| Motion Canvas | Best code-edit animation; own editor and exporter | **Clips only, if needed** |
| shiki-magic-move | Mid-morph frames differ between runs (internal timers) | **Skip.** Use Shiki tokens + GSAP morph |
| excalidraw-animate 0.7.2 | Crashes on every arrow and line from code-built Excalidraw 0.18 scenes | **Skip.** Rough.js, or hand-drawn Excalidraw SVG with our own draw-on |
| Lottie, Rive, Penrose, Mermaid, p5.js, Remotion, Revideo | Not needed: proprietary editors, static output, a licence issue or slowed development | Skip |

**Setup notes**
- Homebrew: `cairo`, `pkg-config`, `vhs` (with `ttyd`), and the `blender` cask.
- The `spike/` lab (including `spike/libcheck`, its Manim venv and Vite web tests) was removed on 2026-12-01. `.claude/launch.json` now has one preview server, `frame` (port 8123, repo root): open `/src/render/page.html?slug=<slug>` and call `render(t)` in the console to inspect a frame.
- npm only works here with `NPM_CONFIG_USERCONFIG=/dev/null`, because `~/.npmrc` holds an expired token (`npm login` fixes it for good).
- `spike/render.mjs` gained `URL=` and `WEBGL=1` (software WebGL) options. It clears `spike/frames/` on every run.
- three.js r170, GSAP 3.12.5 and Rough.js 4.6.6 are saved in `spike/vendor/`.

## 8. Open questions for the owner

1. ~~Which formats to launch with~~ **Decided: all five, chosen per topic.**
2. The first topic for the first video.
3. Channel name and branding (open, as for Kathputli).
4. Whether Agent Lab may show commercial AI tools by name (check each tool's terms).
