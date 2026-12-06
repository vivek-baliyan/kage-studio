---
name: make-video
description: Make a Kathputli-style Hindi scripture-explainer video for the channel, from a topic to a finished MP4. Use when the owner says "make a video about …", "/make-video <topic>", or asks to research, script or render a new episode. Runs research → script → OWNER APPROVAL → voice, music, render, package.
---

# Make a video

Read first: `engine/docs/specs/2026-11-30-kathputli-video-pipeline-design.md`. Its §6 motion tiers and §11 answers are hard rules. Run every command from the repo root.

Pick a short ASCII slug for the topic (for example `parshuram-ravan`). Start it with `engine/bin/new.sh katha-shankh film <slug> "<title>"`. Everything goes in `films/katha-shankh/<slug>/` (written `<video>/` below).

## 1. Research → `<video>/research.md`

- **Fetch the real texts** with WebFetch: Sanskrit originals and public-domain translations (Griffith's Valmiki Ramayana, Ganguli's Mahabharata). Save every excerpt you quote under `<video>/assets/sources/<name>.txt`, with its URL as the first line. Modern copyrighted translations may be read to cross-check, but never copied into the video.
- **Never put a verse on screen unless it's in a saved source file.** If you can't find and save it, drop the claim. Never quote from memory.
- **Citation format, exactly:** `[[वाल्मीकि रामायण (गीता प्रेस) K.S.Sh]]`.
  - Gita Press (Southern recension) numbering.
  - When the Baroda critical edition numbers the verse differently, add it after: `(critical ed. K.S.Sh)`.
  - Mahabharata: `[[महाभारत (गीता प्रेस) Parva.Adhyaya.Shloka]]`. Puranas: name the text and recension the same way.
- **Structure:**
  - `## Summary`: 2–3 sentences in Hindi.
  - `## Claims`: one bullet per claim, each tagged **textual** (the verse says it) or **interpretive/popular** (commentary or later retellings), each with its citation.
  - `## Sources`: one bullet per citation used, with its URL.

## 2. Script → `<video>/script.md`

- **Length:** 8–12 minutes of narration, about 850–1,250 Hindi words (Kokoro with the phrase pauses runs about 100 words a minute at speed 0.92).
- **Format:** first line `# <Hindi title>`. Sections are `## [question]`, `## [story]`, `## [evidence]`, `## [verdict]`, then a closing `## [story]`. Each narration line starts with `> `.
- **`[story]` lines are short rhymed couplets.** Each pair of lines rhymes on its last word, and the rhyme words are shown in gold. Don't put a fact in a couplet that isn't in `research.md`.
- **`[evidence]` is plain prose,** one evidence scene per cited verse.
- **Captions:** keep each line under about 12 words, so it fits the caption ribbon.
- **Hold attention with the story loop** (`/story-loop`, guide in `engine/docs/reference/story-loop/`): stakes and one big question in the opening `[question]`, at least one true head fake, and a new question opened each time one closes. Check the draft against `Checklist.md` before asking for approval.

## 3. Scenes → `<video>/scenes.json`

Use the format in `engine/docs/plans/2026-11-30-kathputli-video-pipeline.md` ("Data formats"), and `engine/fixtures/_spike/scenes.json` as a worked example.

**Moves:** see `engine/src/moves.js` for the move names and tiers, and `engine/src/cast/index.js` for who exists.

**Tier rules:**
- **Tier 1** (revered: Parshuram, Ram, Vishnu, Shiva, Valmiki, Narada, Sita, Lakshman, Hanuman, Bharat): only `lower-in`, `glide-slow`, `mudra`, `expression`, `tilt`, `nod`, `blink`, `close-eyes`, `open-eyes`, `raise-prop`, `set-down-prop`, `draw-bow`, `release-arrow`, `effect`, `halo-lit`, `aura-fire`, `calm-glow`. Each tier-1 entrance is `lower-in` (or the curtain rise in scene 1).
- **Battles follow gesture plus effects:** the tier-1 figure does `draw-bow` → `release-arrow` (`args.at` = target) or `effect` (`bow-breaks`, `halo-flash`), and opponents and the side cast react (`brandish`, `cower`, `gasp`).
- **Tier 2** (Ravan, kings, asuras): weighty moves such as `glide`, `advance`, `brandish`, `laugh`, `nod`.
- **Tier 3** (sutradhar, drummer, attendant, crowds): the lively moves.

**Every video:**
- uses at least 4 shot kinds
- opens differently from the previous video
- keeps each actor's `mark` the same across scenes, because actions carry over between stage scenes

**Music:** each scene names a `music` mood: `story-calm`, `story-tension`, `wrath`, `evidence`, `reveal` or `outro`.

**New characters:** if the script needs someone not in `engine/src/cast/`, add a module (copy the nearest one, and set `tier` by the rules above). Then render one approval frame:

`node engine/src/cli.mjs still <slug> <sceneId>`

Show `<video>/out/still.jpg` and **wait for the owner's yes** before using the character.

## 4. Check, then STOP for approval

```bash
node engine/src/cli.mjs lines <slug>
node engine/src/cli.mjs validate <slug>
```

Fix until `validate` prints `ok`. Then **stop**: show the owner `script.md` and the Claims list from `research.md`, and ask them to approve or edit.
- **Do not run anything below until the owner approves in chat.**
- **If they edit `script.md`:** run `lines` again, fix every anchor in `scenes.json` that points at changed words, and run `validate` again.

## 5. After approval: produce

```bash
node engine/src/cli.mjs all <slug>
```

This runs voice → `validate --post` → render → mix → package → review.
- **Caption errors:** if `validate --post` reports a caption shown too briefly, shorten or merge those lines (that's a script change, so ask the owner), or adjust pauses in `engine/pipeline/voice.py`.
- **Missing music:** if mix says no approved cue exists for a mood, generate takes with `uv run --project engine/tools/ACE-Step-1.5 python engine/pipeline/music.py --mood <mood> --takes 3`, ask the owner to listen, then run `node engine/src/cli.mjs approve-cue <id>`.

- **Review warnings:** `review` checks that something moves within 3 s, nothing sits still for over 4 s, and writes `out/review.jpg` (8 frames). Read that sheet yourself before the owner sees anything: text readable, the focal figure big enough, strokes drawn rather than faded (motion rules in `channels/katha-shankh/channel.md`). Fix what you see in the scenes, then render again.

- **Cold review:** after `review` passes and before the owner sees anything, run `node engine/src/cli.mjs coldreview <slug>`, start a fresh subagent on `out/cold-review/PROMPT.md` (it sees only that folder, never this conversation), then `coldreview <slug> --check`. P0 must be zero: fix them, render again, review again (two fix rounds at most). List the P1 and P2 findings for the owner.
- **Brief:** fill the Verdict, Rhythm (energy per scene, copied into `scenes.json` as `"energy"`), Look and Rules sections of `brief.md` before asking for approval; `validate --post` warns on a flat curve, a peak with no dip, three alike scenes and gaps over 3 s.

Finally, show `<video>/out/contact.jpg` and give the path to `out/video.mp4`, along with `out/description.md` and `out/captions.srt`.
