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
- Every upload gets a description with sources and a pinned comment.

## Fingerprint
**DRAFT, AWAITING APPROVAL.** Everything marked *proposal* is my suggestion. Change it or strike it.

A faceless channel needs something other than a face that makes it recognizable. That something has six parts. Sources: Erik Kos, "The New Rules of Faceless YouTube" (2026-11-30, M8BjWicRESo); vidIQ, "How to Build a Faceless Channel YouTube Won't Demonetize" (2026-08-10, d_csri5M9xw). Their policy claims are not checked yet.

### 1. Voice
- **Decided (2026-12-01): ElevenLabs.** One voice on every video and Short, never switched. This replaces the stock Kokoro `am_*`/`bm_*` voice in the kage spec, section 6. Both sources name stock AI voices as the quickest "factory" signal.
- Voice: **Wyatt - Seasoned Mentor**, ID `FrS6cKLB1wg4WYgPa9GW` (ElevenLabs library voice: male, middle-aged, American, deep, made for narration). The key and ID are in the repo-root `.env` (`ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID_THECODESHINOBI`). Checked against the API on 2026-12-01.
- It's a shared library voice, so other channels can use it too. It's still far less common than the stock voices, but a clone of your own voice would be the only fully unique option.
- Wired into kage on 2026-12-01: profile `thecodeshinobi` in `assets/voices/voices.json`. Set `"voice": "thecodeshinobi"` in a video's `scenes.json`.

### 2. Opinion
- Every video ends on a verdict the narrator stands behind. Agreeing with the source is a verdict; a neutral recap is not.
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

### 6. Title patterns
Pick the pattern that fits; no rotation rule.
1. Question: "Is Anyone Reading the Code AI Writes?"
2. Name + colon: "Loop Engineering Explained: ..."
3. We tried it: "We Gave 3 Agents the Same Bug"
4. Claim vs. reality: "'Builds an App in 5 Minutes': We Checked"
5. Incident: "The Config Push That Took Down ..."
6. How it really works: "How an Agent Loop Actually Works"

Every title makes a promise the video keeps. Tags are optional; sources say they matter little.

### 7. Shorts hook
**Decided (2026-12-01), narrowed 2026-12-07:** open on the strongest real thing you have, in the first sentence, about 3 seconds. For test-and-compare Shorts the form is two real results side by side:

> "Ask [AI] to [task], you get this. [real bad result] Change one thing, you get this."

- In that form both results must be real runs from our own footage. Other Shorts (a claim checked, a setup explained) open on the claim and its source instead.
- Say the payoff in the first sentence, about 3 seconds. Add a second hook around 10 s ("here's the one line that did it").
- Any number in the hook needs a source and a date before it goes on screen.
- Why this one: of the watchlist Shorts/Reels we studied, it beat its channel's average by the most (54×, a winkguys Claude 3D reel, 2026-11-05). We also pulled the spoken openings of 8 top watchlist videos (Sandcastles labels for the last 30 days, transcribed locally, 2026-12-01). It works faceless and fits every format. These are short-form results, so they don't prove anything for long-form intros.

### 7b. Shorts narration and HUD (2026-12-05, owner asked for narration that sounds natural; `engine/docs/reference/manytalks-study-2026-12-05.md`)
- **Talk, don't caption.** About 220 words a minute in full sentences joined by and / so / because; one fragment per beat at most, for the punch line. A 55 s Short is about 200 words. Our Shorts so far ran 160–170 wpm in fragments and read like slides.
- **Skeleton:** the 8 beats live in `.claude/skills/story-loop/SKILL.md` (Step 4), not here. Run `/story-loop` on every script.
- **HUD:** on by default, set with `"hud"` in `scenes.json`; what it draws and how it behaves: `engine/src/short/hud.js` and `engine/fixtures/_hud`.

### 8. Motion (from the skill test, 2026-12-03; `engine/docs/reference/skill-test-2026-12-03.md`)
- **Personality: snappy and decisive.** `profile('thecodeshinobi')` in `engine/src/kit/motion.js`: `easeOut`, durations 0.18 / 0.35 / 0.6 s, slide-and-scale entrances, no overshoot on UI. One punch (about 6 % scale) on the claim only.
- **Phone-first.** The line that matters fills the frame: zoom into the terminal instead of showing the whole session small. No text under 28 px at 1080 wide.
- **One clear moment per beat.** Show the tool doing its one job (a test turning from red to passing, a line struck out), not a log scrolling past.
- **End on the verdict,** biggest on screen, the last frame held still 1–1.5 s. The "99 % cheaper" Short ends with no hold (measured 2026-12-03).
- **3D:** plain three.js. The three.js skill made the hero shot worse in our test.

### 9. Music (filled in further by master plan Phases 4 and 6)
- **Approved cue:** `code-pulse-envision`, "Envision" by Kevin MacLeod (incompetech.com, CC BY 4.0; the credit goes in `out/CREDITS`). It is the only approved cue (`assets/music/cues.json`). `code-verdict-getting-it-done` is a candidate the owner has not heard.
- **Moods allowed:** `code-pulse` (steady, curious, under the steps) and `code-verdict` (resolves, under the payoff). Prompts in `assets/music/moods.json`: minimal electronic, synth plucks, soft kick, no vocals. Nothing folk, orchestral or with vocals.
- **Mix:** voice on top, music ducked under it (sidechain), the master at −14 LUFS (`engine/src/audio.mjs`).

### 10. Sound
- The engine is ready (master plan Phase 5, 2026-12-06): a video sets its kit in `scenes.json` `"sfxKit"`. Kinds: `hit` (crash moves, sparks, `big`, `comic.sfx`), `cut` (3D hard cuts), `title` (3D title lines). Effects sit 8 dB under the voice, not ducked; a Short has at most one sound per 2.5 s.
- Kit (owner approved 2026-12-06): `"sfxKit": {"hit": "film-hit", "cut": "film-whoosh", "title": "ui-toggle-on"}`. Made with Earshot 1.0.0 from CC0 recordings; the files are in `assets/sfx/` (not committed, like the music takes). Other sounds in `sfx.json` need `approve-sfx` first.
- Proposed rule, for the owner to decide in Phase 5: one sound per lit moment (the beat that gets the glow), never on top of a line's key word.

### 11. References (match these before starting a new video)
The `.jpg` files are not committed (`.gitignore`); each is rebuilt from the source named next to it.
- **Look:** `look-v3/storyboard-kit.jpg` (from `look-v3/build-kit.py`): the explainer kit in Indigo night, the composition every Short starts from. The rest of the adopted look: `look-v3/README.md`.
- **Engine frames in every theme:** `engine/fixtures/_v3/out/check-{indigo,graphite,frost}.jpg` and `engine/fixtures/_hud/out/check-*.jpg` (from `node engine/bin/brand-check.mjs _v3 _hud`).
- **3D:** `engine/fixtures/_kit3d/out/stills/` (from `node engine/kit3d/render.mjs ../fixtures/_kit3d --still <times>`).

### Before publishing
Every video:
1. Swap test: if this channel's name were swapped with another AI-coding channel, would anyone notice?
2. The video keeps the title's promise.
3. AI label on if anything looks like a real event or person and isn't.
4. `node engine/src/cli.mjs review <slug>` shows no warnings, and `out/review.jpg` has no frame with unreadable text.

Long videos also:
- Rewatched a day later, start to finish, as a stranger; checked on a TV or the biggest screen at hand.
- `node engine/src/cli.mjs coldreview <slug>`, a fresh subagent reads `out/cold-review/PROMPT.md`, and `coldreview <slug> --check` passes (no P0).

## Learnings
Learnings: neither long video had tags. The Shorts are the main way people found the channel. Run `engine/bin/stats.py` for fresh numbers.
