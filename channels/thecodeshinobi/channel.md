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
- Decided in kage (coding-channel spec): comic story layer (Noir, Ligne claire, Manga ink), with a fixed look for each format. The rule is to change at least two of opening scene type, comic look and music mood from one video to the next.
- **Palette: locked by owner 2026-12-01.** Taken from the approved round-2 comic spikes (`spike/code-comic.html`). Every look and format uses these five colours, each for one job only:

  | Colour | Hex | Job |
  |---|---|---|
  | Ink | `#050506` | Outlines, hatching, night. Every look is drawn in it. |
  | Paper | `#fbf8f1` | Page and panel gutters, case files, caption boxes, evidence documents |
  | Screen green | `#7cff6b` | Light from a screen only, inside an ink drawing. Never a whole green-on-black terminal world (the CRT look was rejected in round 1). |
  | Red | `#e63946` | The claim: the hype number, "THE CLAIM" stamp, the circled line |
  | Yellow | `#f6d55c` | What the evidence shows: narration boxes, the repo's real result, the one focus on screen |

  Out: blueprint cyan, riso pink/blue, CRT phosphor green-on-black (all rejected in round 1), and green as a "pass" colour.
- Still open: test frames approved for each look; one title font and one caption style across all looks, so a frame is recognizable with the sound off.
- *Proposal:* add a single recurring channel mark (for example a shinobi glyph in one corner and a fixed end card) that appears in every format.
- B-roll: no stock footage, and no logos or likenesses (hard rules). Real terminal and repo footage counts as evidence, not decoration.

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

### 8. Motion (from the skill test, 2026-12-03; `engine/docs/reference/skill-test-2026-12-03.md`)
- **Personality: snappy and decisive.** `profile('thecodeshinobi')` in `engine/src/kit/motion.js`: `easeOut`, durations 0.18 / 0.35 / 0.6 s, slide-and-scale entrances, no overshoot on UI. One punch (about 6 % scale) on the claim only.
- **Phone-first.** The line that matters fills the frame: zoom into the terminal instead of showing the whole session small. No text under 28 px at 1080 wide.
- **One clear moment per beat.** Show the tool doing its one job (a test turning from red to passing, a line struck out), not a log scrolling past.
- **End on the verdict,** biggest on screen, the last frame held still 1–1.5 s. The "99 % cheaper" Short ends with no hold (measured 2026-12-03).
- **3D:** plain three.js. The three.js skill made the hero shot worse in our test.

### Before publishing
1. Swap test: if this channel's name were swapped with another AI-coding channel, would anyone notice?
2. Rewatched a day later, start to finish, as a stranger.
3. The video keeps the title's promise.
4. Checked on a TV or the biggest screen at hand.
5. AI label on if anything looks like a real event or person and isn't.
6. `node engine/src/cli.mjs review <slug>` shows no warnings, and `out/review.jpg` has no frame with unreadable text.

## Published so far (snapshot 2026-12-01, via yt-dlp)
| Date | Title | Type | Views |
|---|---|---|---|
| 2026-11-13 | Is Anyone Reading the Code AI Writes? | long, 6:44 | 37 |
| 2026-11-29 | Loop Engineering Explained: Letting Claude Code Run While You Sleep | long, 12:12 | 2 |
| — | All five AI agents went to the same wrong door | short | 11 |
| — | Why you can't spot the bug in your own prompt | short | 8 |

Learnings: neither long video had tags. The Shorts are the main way people found the channel. Run `engine/bin/stats.py` for fresh numbers.
