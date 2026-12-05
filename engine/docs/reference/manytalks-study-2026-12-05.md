# @many.talks.biz study, 2026-12-05

The owner sent [Dgh0T2_KxNa](https://www.instagram.com/reel/Dgh0T2_KxNa/) ("the dopamine addiction loop", the source of our `/story-loop` skill) and asked what this creator does that CodeShinobi Shorts lack. I pulled the 12 reels the public profile shows without a login (yt-dlp), transcribed them locally (whisper-cpp small) and made contact sheets at 1 frame per second (flagship) and 1 per 5 s (the rest). Our two latest Shorts were measured the same way.

- Contact sheets: [manytalks-2026-12-05/sheets/](manytalks-2026-12-05/sheets/) (`flagship-*.jpg`, `others-1/2.jpg`, and ours: `claude-code-99-percent.jpg`, `is-my-agent-sabotaging-me.jpg`)
- Transcripts: [manytalks-2026-12-05/transcripts/](manytalks-2026-12-05/transcripts/) (Whisper, not checked by hand; "posi/Posey" is their "Pozy" plugin)
- The videos stayed in the session scratchpad and are not in the repo.

## The account

All 12 reels went up 2026-11-29 to 12-04, about two a day. Plays are the grid numbers on 2026-12-05; likes and comments from yt-dlp the same day.

| Reel | Topic | Length | Plays | Likes | Comments |
|---|---|---|---|---|---|
| Dgh0T2_KxNa | Story loop (dopamine loop) | 115 s | **106k** | 2,225 | 1,723 |
| DgaF4WLBNbK | AI blog posts, the one step | 61 s | 26.1k | 201 | 192 |
| DgWA9rcpozZ | 9 types of carousels | 49 s | 22.2k | 365 | 847 |
| DgawxTXhIqx | Reverse-engineer a brand's Instagram | 40 s | 8.8k | 97 | 280 |
| Dgc8Bs9BsFl | Test titles for CTR | 65 s | 8.3k | 100 | 92 |
| DgiPxQnT6rw | Why AI writes bad content (story loop 2) | 63 s | 7.4k | 84 | 225 |
| DgcnW0us_zn, DgYlzIDBmsk, DgfPh-HsjNu, DgbFX33B22d, DgdVqtGA5JT, DgacLi8Mq66 | YouTube SEO, paid vs organic, funnel, SEO poisoning, hook words, Google Maps | 16–66 s | 0.8k–1.4k | 2–10 | 0–4 |

Median about 4.4k plays; the flagship is about 24× that. It is also the longest (115 s), the broadest topic (storytelling, not a tool) and the only one in the dark 3D skin. Comments run close to likes because every reel ends "comment WORD and I'll DM you the skill"; that is an Instagram DM-automation mechanic with no YouTube equivalent.

## One system, every video

Each reel is the same template with new content. That consistency is most of why they look "professional".

**Screen furniture (fixed positions, every frame):**
1. **Top-left chip:** the current section, e.g. `STEP 2: THE COLUMN`, `GOOGLE'S RULE`.
2. **Top-right counter box:** one live number tied to the line being said (`0/50` → `50/50`, `~300` → `34,451`, `PROOF ?`). It ticks during the video.
3. **Centre card:** one object per beat (a phone, a search result, a paper, a settings panel), drawn as simple grey line art. Real proof (an FBI notice, Google's help page, a *Science* paper, a court quote) is restyled into the same card, so evidence looks like part of the world.
4. **Guide mascot:** a small orange pixel creature, the only colour on screen. Each beat it moves to the thing that matters. Your eye always knows where to look.
5. **Caption:** 1–3 words at a time, bottom third, the spoken word in a white pill, the next words greyed.
6. **Progress bar:** a timeline across the bottom with flags for each step, plus flags that read `PROOF ?`, `STEP 3 ?`, `STEP 4 ?` before you reach them. The open loop is on screen, not just in the script. Series name bottom right (`THE DOPAMINE LOOP`, `THE ONE STEP`), timer bottom left.
7. **Source line:** tiny, bottom right, or the word `illustration` when the visual is not real data.

**Motion:** one continuous world. The camera dollies and pans from object to object; hard cuts are rare (0–10 per reel by ffmpeg scene detection, several reels have none). Something changes about once a second: the caption word, the counter, the mascot, a card building.

**Look:** greyscale plus one accent. Eleven reels on white paper with black ink; the flagship is a dark 3D neon version (glowing line objects, isometric props, wireframe brain, infinity racetrack the mascot drives along). The last frame matches the first, so the reel loops.

## The narration formula

Every script follows the same beats (all 12 transcripts):

1. **Hook, 0–3 s.** A promise with a tool and an outcome. Patterns: "Claude can now X", "Never use Claude to X without this one step", "The FBI just warned…", "Why is AI so bad at X…?"
2. **Authority, by ~10 s.** "And this is way more important than you might think, because [Google admitted in court / YouTube says / a study in *Science* found]…" The source appears as a card.
3. **The skeleton, announced.** "It's only four steps … and step three is the one that really hooks them." / "Claude does three things, and the third is the one nobody does." The payoff step is named before step one.
4. **A planted re-hook** at the step 1→2 boundary: "In step three, I'll show you the plumber with 27 reviews who beats two with over 600."
5. **Steps.** Each is one action sentence plus one concrete number or example.
6. **Payoff** with a specific real number (6th place with 27 reviews; 300 → 34,451 views; 22 clicks from 39,000 impressions).
7. **Callback** to the hook number ("18,000 reviews and still number five", "500 hours a minute").
8. **CTA:** save it, send it to "the friend who [holds the wrong belief]", comment a keyword.

**Delivery:** about **225–245 words per minute**, full sentences joined by "And", "So", "Because", "Now". First person with receipts ("My last reverse-engineering reel did 149,000 views"). Music bed under the whole thing, loudness −14.1 LUFS.

## Where CodeShinobi falls short

Measured on `claude-code-99-percent` (48 s) and `is-my-agent-sabotaging-me` (57.6 s).

| | many.talks.biz | CodeShinobi now |
|---|---|---|
| Speech rate | 225–245 wpm, connected sentences | ~160–170 wpm, clipped fragments ("Three runs. Three fixes.") that read like captions, not speech |
| Skeleton | "N steps, and step 3 is the one…" in the first 10 s | the structure appears late ("Three guardrails…" at ~35 s) |
| Open loop on screen | `STEP 3 ?` flags on the progress bar | chapter tabs at the top (v3), but nothing marked as still to come |
| Where to look | mascot points at the one thing, every beat | nothing guides the eye; the v3 rig scenes leave much of the frame empty (opening, "Two failing tests", "Not quite" frames) |
| Frame fill | a centre card fills the safe area almost every second | small stage in a big dark field |
| Proof | the real document, restyled as a card in the world | a long mono source line on every frame, bottom |
| Live number | top-right counter that ticks | numbers appear as big one-off type (">79%") |
| Ending | callback to the hook number, CTA with a reason, loops to frame 1 | "Try 'fix it' on yours. Comment what happened." |
| Sameness | one template on every reel, so it reads as a brand | v1 comic, v2, v3 night in two weeks |

What we already do as well or better: sourced claims with dates (theirs are lighter), our own experiment runs as proof, and the v3 isometric objects are close to their dark 3D skin.

## What to change (proposals, owner decides)

1. **Write for speech at ~220 wpm.** Join lines with "and / so / because". Keep fragments for the one punch line per beat. A 55 s Short then holds about 200 words, not 140, so each step gets its concrete number.
2. **Lock the skeleton into the story-loop pass:** hook → authority by 10 s → "N steps, and step K is the one…" → planted "in step K, I'll show you…" → steps with one number each → payoff → callback to the hook number → CTA with a reason.
3. **Add a fixed Shorts HUD to the v3 engine scenes:** top-left section chip, top-right live counter, bottom progress bar with step flags that show `?` until reached, series name bottom right. Same positions on every Short.
4. **Give the eye a guide.** The channel already owns a shuriken (see channel look). Make it the one coloured element that travels to the thing that matters each beat, the way their mascot does.
5. **Fill the frame:** one centre card per beat inside the safe box; no beat with an empty stage.
6. **Proof as an object:** show the paper, changelog or doc page as a card in the scene; shrink the source line to a small bottom-right tag.
7. **End on the hook's number and loop:** last frame matches the first.
8. **Pick one template and keep it** for the next 10 Shorts before changing the look again.

Points 3–5 are engine work in `engine/src/short/` (`v3.js`, `rig.js`, `short.css`). Points 1–2 belong in `.claude/skills/story-loop/` and the CodeShinobi `channel.md`.
