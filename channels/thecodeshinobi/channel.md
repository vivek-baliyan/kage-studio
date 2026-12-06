# TheCodeShinobi

- Handle: [@TheCodeShinobi](https://www.youtube.com/@TheCodeShinobi)
- Language: English
- Niche: AI coding, AI agents, Claude Code, software development
- Engine: kage. The formats are in `engine/docs/specs/2026-11-30-coding-channel-content-types.md`
- Status: live since 2026-11-13

## Promise to the viewer
<!-- one sentence: what does every video give them? fill in -->

## Formats (from the kage coding-channel spec)
| Format | What | Length |
|---|---|---|
| A · Incident File | real outage or disaster, reconstructed | 10–14 min |
| B · Hype vs. Code | viral claim checked against paper/repo/our own run | 8–10 min |
| C · How It Works | one mechanism, explained from the outside in | 10–12 min |
| D · Agent Lab | we run AI agents on a real task, failures included | 10–15 min |
| E · Origin Story | history of a tool or idea | see spec |
| Shorts | one sharp observation, cut from a long video where possible | < 60 s |

## Hard rules
- Every claim on screen names a source and a date. Every command or code result shown is real.
- No real person is drawn as a likeness, and no company logos. Names appear as plain text.
- Every upload gets tags, a description with sources, and a pinned comment.

## Fingerprint
**DRAFT, AWAITING APPROVAL.** Everything marked *proposal* is my suggestion. Change it or strike it.

A faceless channel needs something other than a face that makes it recognizable. That something has six parts. Sources: Erik Kos, "The New Rules of Faceless YouTube" (2026-11-30, M8BjWicRESo); vidIQ, "How to Build a Faceless Channel YouTube Won't Demonetize" (2026-08-10, d_csri5M9xw). Their policy claims are not checked yet.

### 1. Voice
- **Decided (2026-12-01): ElevenLabs.** One voice on every video and Short, never switched. This replaces the stock Kokoro `am_*`/`bm_*` voice in the kage spec, section 6. Both sources name stock AI voices as the quickest "factory" signal.
- Voice: **Wyatt - Seasoned Mentor**, ID `FrS6cKLB1wg4WYgPa9GW` (ElevenLabs library voice: male, middle-aged, American, deep, made for narration). The key and ID are in the repo-root `.env` (`ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID_THECODESHINOBI`). Checked against the API on 2026-12-01.
- It's a shared library voice, so other channels can use it too. It's still far less common than the stock voices, but a clone of your own voice would be the only fully unique option.
- Wired into kage on 2026-12-01: profile `thecodeshinobi` in `assets/voices/voices.json`. Set `"voice": "thecodeshinobi"` in a video's `scenes.json`.

### 2. Opinion
- Every video ends with a verdict the narrator stands behind. A neutral recap is not allowed.
- *Proposal, standing view:* "AI writes the code; someone still has to read it." This was the theme of video 1 and it runs through the formats (Hype vs. Code, Agent Lab, Incident File).
- Each script's `brief.md` states the video's verdict in one sentence before the script is written.

### 3. Look
- **Decided by owner 2026-12-05: look v3, three templates in one video.** Each template takes its colours from one plate of Sanzo Wada's *A Dictionary of Color Combinations* (hex from github.com/mattdesl/dictionary-of-colour-combinations) and uses nothing else. Reference: `look-v3/storyboard.jpg` (one whole video, mock data), templates in `look-v3/templates.jpg`, reasons in `look-v3/README.md` and `engine/docs/reference/outlier-styles-2026-12-04.md`.

- **Colours: Indigo night for the whole video** (owner decision 2026-12-05, replacing Red earth, Wada No. 190, which the owner called slop): night `#0f1b2d` ground, palest indigo `#dce9ee` for every line and word, persimmon `#ed6d3d` only for the leak (the key, its copies, the worst run, the boxed line). Nothing else on any frame. Text on ground 13.9:1, leak on ground 5.6:1. Reference: `look-v3/storyboard-kit.jpg`; why this one over Moss night, Seashell day and every earlier plate: `look-v3/README.md`, "Explainer kit".
- **Three themes in rotation** (owner decision 2026-12-05): **Indigo night** (default, above), **Graphite** (`#15171b` ground, `#e4e7eb` ink, `#ff5a36` leak) and **Frost**, the light one (`#eef1f4` ground, `#1a1e24` ink, `#d92d5b` leak; evidence cards turn white). One theme per video, set with `"theme": "indigo" | "graphite" | "frost"` in `scenes.json`; no theme means Indigo. Same rules in each: three colours, leak colour only for the leak; every other shade is a mix of ground and ink. The values live in one file, `channels/thecodeshinobi/brand.json`; change a colour there, never in a renderer (`engine/tests/brand.test.js` fails on a hex colour in the 2D Shorts CSS, `hud.js`, `rig.js` or the 3D kit's HUD page). Board: `look-v3/palettes-screen-1.jpg`; why: `look-v3/README.md`, "Screen-colour search".

  | Template | Job in a video | Colour jobs |
  |---|---|---|
  | D · Kinetic poster | thumbnail and the first 3 s only | ink type, ink band with night text, persimmon on the leak word |
  | E · Scoreboard rounds | the backbone: setup, each run, result, playbook | ink type and grid, ink live cell, the worst run filled persimmon, ink log panel |
  | B · Screenshot evidence | proof cuts: a real log, doc or post shown flat | ink sheet, night path bar, the one line boxed in persimmon |

  Every template sits on night. The cut to proof shows by the ink sheet, not by a second ground colour.

- **Scoreboard:** a run grid sits at the top of every E frame (y 320, under the mark), the same place every time: RUN n OF 3 with pips, then one cell per run. The current run is the dark cell; runs not yet done are dimmed. It fills in as the video goes and ends as the result columns.
- **Evidence:** a B frame shows the real thing flat, with its path or URL on a black bar, one red-outlined box on the line that matters and a credit line under it (who, what, line or date). No taped paper, no board.
- **Thumbnails:** 2–4 huge words and one number in D, no face. The thing the video is about (for example the key) is the object.
- **Type** (owner decision D1, 2026-12-05): **Inter** for headlines, captions, poster words, card titles and big numbers; **JetBrains Mono** for anything that is data (labels, counters, source line, chips, logs, progress bar). Montserrat only as a fallback; Anton only for the Shorts published before 2026-12-05. Both are embedded in `assets/fonts/`. Nothing under 28 px at 1080 wide.
- **Glow and HUD** (owner decisions D2–D4, 2026-12-05): glow on one lit thing per beat at most, never on text or the HUD. The HUD (chip, counter, step bar, guide shuriken) is on by default and drawn in ink; the guide never takes the leak colour.
- **Channel mark:** a faceted shuriken in ink plus THE CODE SHINOBI, top-left at y 230 on every frame (owner decision 2026-12-05, replacing the 忍 seal). The last frame stamps a large shuriken and holds 1.5 s.
- **Layout:** everything inside the Shorts safe box x 72–930, y 220–1500; one left margin at x 72; source line at about y 1450.
- **Source line:** every claim frame carries a mono source line (who, what, date). Test frames say MOCK DATA.
- B-roll: no stock footage, and no logos or likenesses (hard rules). Real terminal and repo footage counts as evidence, not decoration.
- *Replaced:* Red earth (Wada No. 190), the three-plate look v3 sets, the 2026-12-01 comic palette (ink, paper, screen green, red, yellow) and the look v2 "Sumi & Signal" draft (`look-v2/`). Kept from v2: the motion grammar (section 8) and the safe box.
- In the engine (2026-12-05): Shorts scene types `poster` (D), `score` and `playbook` (E) and `shot` (B), in `engine/src/short/v3.js`, styled by the `.v3` rules in `engine/src/short/short.css`. Example and render check: `engine/fixtures/_v3` (mock data). The old comic tokens and scene types stay as they were, so Shorts published before 2026-12-05 still render the same. Colours and fonts come from `brand.json` through `engine/src/brand.js`; check a change in every theme with `node engine/bin/brand-check.mjs <slug>` (sheets in `out/check-<theme>.jpg`).

### 4. Human proof
- *Proposal:* a 60–90 s channel trailer in your own voice: who runs it, why it exists, what the promise is. Upload it unlisted and set it as the homepage trailer (Customize channel > Home > Channel trailer). The owner records and uploads it.
- Agent Lab videos show the real runs and the failures, which also works as proof.

### 5. Show format
- Five formats with fixed arcs (A–E above). Each video stands on its own story.
- *Proposal:* group Shorts into series by format (for example "Agent Lab" Shorts) once YouTube's Shorts seasons are available on the channel.

### 6. Title patterns
Rotate these. No two videos in a row use the same pattern. *Proposal:*
1. Question: "Is Anyone Reading the Code AI Writes?"
2. Name + colon: "Loop Engineering Explained: ..."
3. We tried it: "We Gave 3 Agents the Same Bug"
4. Claim vs. reality: "'Builds an App in 5 Minutes': We Checked"
5. Incident: "The Config Push That Took Down ..."
6. How it really works: "How an Agent Loop Actually Works"

Every title makes a promise the video keeps. Tags still go on every upload (hard rule), but sources say they matter little, so don't spend time on them.

### 7. Shorts hook
**Decided (2026-12-01).** Every Short opens with the same hook: two real results, side by side.

> "Ask [AI] to [task], you get this. [real bad result] Change one thing, you get this."

- Both results must be real runs from our own footage (hard rule). The gap between them carries the channel's verdict.
- Say the payoff in the first sentence, about 3 seconds. Add a second hook around 10 s ("here's the one line that did it").
- Any number in the hook needs a source and a date before it goes on screen.
- Why this one: of the watchlist Shorts/Reels we studied, it beat its channel's average by the most (54×, a winkguys Claude 3D reel, 2026-11-05). We also pulled the spoken openings of 8 top watchlist videos (Sandcastles labels for the last 30 days, transcribed locally, 2026-12-01). It works faceless and fits every format. These are short-form results, so they don't prove anything for long-form intros.

### 7b. Shorts narration and HUD (2026-12-05, owner asked for narration that sounds natural; `engine/docs/reference/manytalks-study-2026-12-05.md`)
- **Talk, don't caption.** About 220 words a minute in full sentences joined by and / so / because; one fragment per beat at most, for the punch line. A 55 s Short is about 200 words. Our Shorts so far ran 160–170 wpm in fragments and read like slides.
- **Skeleton:** hook (0–3 s) → source by about 10 s → "N steps, and step K is the one…" → "in step K I'll show you…" before step 2 → steps with one number each → payoff → callback to the hook's number → CTA with a reason. The `/story-loop` skill checks this.
- **HUD** (engine, `engine/src/short/hud.js`): with `"hud"` in `scenes.json` every v3 frame gets the section chip top-left, a live counter top-right, the source as a small tag, the series name and a progress bar whose step flags read `STEP n ?` until reached, and the shuriken as the guide that flies to what matters each beat. It replaces the corner mark and the rig chapter rail. Example: `engine/fixtures/_hud` (the sabotage Short with a HUD). Guide colour: ink by default; `"guide": "accent"` makes it persimmon, which breaks the "persimmon only for the leak" rule, so the owner decides.

### 8. Motion (from the skill test, 2026-12-03; `engine/docs/reference/skill-test-2026-12-03.md`)
- **Personality: snappy and decisive.** `profile('thecodeshinobi')` in `engine/src/kit/motion.js`: `easeOut`, durations 0.18 / 0.35 / 0.6 s, slide-and-scale entrances, no overshoot on UI. One punch (about 6 % scale) on the claim only.
- **Phone-first.** The line that matters fills the frame: zoom into the terminal instead of showing the whole session small. No text under 28 px at 1080 wide.
- **One clear moment per beat.** Show the tool doing its one job (a test turning from red to passing, a line struck out), not a log scrolling past.
- **End on the verdict,** biggest on screen, the last frame held still 1–1.5 s. The "99 % cheaper" Short ends with no hold (measured 2026-12-03).
- **3D:** plain three.js. The three.js skill made the hero shot worse in our test.

### 9. Music (filled in further by master plan Phases 4 and 6)
- **Approved cue:** `code-pulse-envision`, "Envision" by Kevin MacLeod (incompetech.com, CC BY 4.0; the credit goes in `out/CREDITS`). It is the only approved cue (`assets/music/cues.json`). `code-verdict-getting-it-done` is a candidate the owner has not heard.
- **Moods allowed:** `code-pulse` (steady, curious, under the steps) and `code-verdict` (resolves, under the payoff). Prompts in `assets/music/moods.json`: minimal electronic, synth plucks, soft kick, no vocals. Nothing folk, orchestral or with vocals.
- **Tempo:** not measured yet. Phase 4 runs `beats.py` on `envision.mp3` and writes the tempo here; Envision is not an ACE-Step take, so expect a loose grid and check by ear.
- **Mix:** voice on top, music ducked under it (sidechain), the master at −14 LUFS (`engine/src/audio.mjs`).
- **Snap to beats:** off until Phase 6 lands. Then (planned default, reel-tips A2) on for entrances and cuts, only when a beat is within 0.15 s of the word; the word wins otherwise.

### 10. Sound
- The engine is ready (master plan Phase 5, 2026-12-06): a video sets its kit in `scenes.json` `"sfxKit"`. Kinds: `hit` (crash moves, sparks, `big`, `comic.sfx`), `cut` (3D hard cuts), `title` (3D title lines). Effects sit 8 dB under the voice, not ducked; a Short has at most one sound per 2.5 s.
- Kit (owner approved 2026-12-06): `"sfxKit": {"hit": "film-hit", "cut": "film-whoosh", "title": "ui-toggle-on"}`. Made with Earshot 1.0.0 from CC0 recordings; the files are in `assets/sfx/` (not committed, like the music takes). Other sounds in `sfx.json` need `approve-sfx` first.
- Proposed rule, for the owner to decide in Phase 5: one sound per lit moment (the beat that gets the glow), never on top of a line's key word.

### 11. References (match these before starting a new video)
The `.jpg` files are not committed (`.gitignore`); each is rebuilt from the source named next to it.
- **Look:** `look-v3/storyboard-kit.jpg` (from `look-v3/build-kit.py`): the explainer kit in Indigo night, the composition every Short starts from. The rest of the adopted look: `look-v3/README.md`.
- **Engine frames in every theme:** `engine/fixtures/_v3/out/check-{indigo,graphite,frost}.jpg` and `engine/fixtures/_hud/out/check-*.jpg` (from `node engine/bin/brand-check.mjs _v3 _hud`).
- **A rendered Short:** `shorts/thecodeshinobi/is-my-agent-sabotaging-me/out/review.jpg` (v5, from `node engine/src/cli.mjs review is-my-agent-sabotaging-me`). Replace it with a better sheet when one exists.
- **3D:** `engine/fixtures/_kit3d/out/stills/` (from `node engine/kit3d/render.mjs ../fixtures/_kit3d --still <times>`).

### 12. Effects
- None adopted yet. Candidates are in `engine/docs/reference/effect-libraries-2026-12-05.md`; the owner picks from storyboard frames in master plan Phase 8 (reel-tips B3), and each picked effect is written here with when it is allowed and how strong it is.
- Until then: glow on one lit thing per beat, never on text or the HUD (section 3); no grain, blur or library effects in a video.

### Before publishing
1. Swap test: if this channel's name were swapped with another AI-coding channel, would anyone notice?
2. Rewatched a day later, start to finish, as a stranger.
3. The video keeps the title's promise.
4. Checked on a TV or the biggest screen at hand.
5. AI label on if anything looks like a real event or person and isn't.
6. `node engine/src/cli.mjs review <slug>` shows no warnings, and `out/review.jpg` has no frame with unreadable text.
7. `node engine/src/cli.mjs coldreview <slug>`, a fresh subagent reads `out/cold-review/PROMPT.md`, and `coldreview <slug> --check` passes (no P0).

## Published so far (snapshot 2026-12-01, via yt-dlp)
| Date | Title | Type | Views |
|---|---|---|---|
| 2026-11-13 | Is Anyone Reading the Code AI Writes? | long, 6:44 | 37 |
| 2026-11-29 | Loop Engineering Explained: Letting Claude Code Run While You Sleep | long, 12:12 | 2 |
| — | All five AI agents went to the same wrong door | short | 11 |
| — | Why you can't spot the bug in your own prompt | short | 8 |

Learnings: neither long video had tags. The Shorts are the main way people found the channel. Run `engine/bin/stats.py` for fresh numbers.
