# Look study: layered, multi-tool tech reels (2026-12-03)

Why we did it: the owner said look v2 "Sumi & Signal" (`channels/thecodeshinobi/look-v2/`) had some good parts but looked worse overall. They asked us to study formats that combine several tools in one frame. Reference accounts from the owner: @techie007.dev, @aibutsimple and @mr.pynk. These accounts are not faceless. We take only their faceless inserts and layout ideas.

Method:
- Sandcastles, Starter plan. Global search is tier-blocked, so we added @techie007.dev and @mr.pynk to the watchlist and used `search_my_videos`.
- `analyze_video` on 8 reels (8 credits).
- yt-dlp downloads of the same reels, kept in the session scratchpad for frame study only. We republish nothing.
- Views and outlier scores are Sandcastles numbers read on 2026-12-03.

## The reels

| Reel | Account | Views | Outlier | Posted | Layout (Sandcastles) |
|---|---|---|---|---|---|
| Tatkal double booking, https://www.instagram.com/reel/DeJK36fMxuk/ | techie007.dev | 1.06M | 11.5× | 2026-10-06 | faceless animation |
| Zomato battery / pricing, https://www.instagram.com/reel/DfWfiGQsUYw/ | techie007.dev | 750K | 9× | 2026-11-05 | notes/article greenscreen |
| Looped transformer, https://www.instagram.com/reel/DfKQVjzCUid/ | aibutsimple | 99K | 1× | 2026-10-31 | faceless visual explainer |
| Claude skill: brand campaigns, https://www.instagram.com/reel/DeKJck6uCOh/ | mr.pynk | 720K | 1068× | 2026-10-06 | studio set, full-screen hybrid |
| Claude skill: motion graphics, https://www.instagram.com/reel/Df2q9FtuPc1/ | mr.pynk | 222K | 109× | 2026-11-17 | studio set, full-screen hybrid |
| Claude skill: 3D videos, https://www.instagram.com/reel/DfWy0LqMaYI/ | winkguys | 515K | 55× | 2026-11-05 | in-world vlog, full-screen hybrid |

All six are "breakdown explainers" in Sandcastles' terms. The Zomato reel is the closest to our fake-key video: reverse-engineer an app, find three "hits", and end on an honest verdict ("this data is definitely going from your device", without claiming more than that).

## What the faceless frames have in common

1. **A dark base.** Deep navy or near-black (#0b0e14 to #12161d), never paper. On a phone feed a dark frame with light elements looks rich. A pale frame with a few small objects looks empty. This is the main reason v2 looked worse: washi plus three small cards left about 60% of the frame as flat beige.
2. **A big title at the top, every beat.** techie007 puts a white sans title at about 7% of frame height at the top ("Hit 1: Karma"). The viewer always knows which beat they're in.
3. **Real code in thin panels.** These are code panels, not slides:
   - a small grey file path in the header (`com.zomato.karma · HardwareInfoHelper.java`);
   - 2–3 lines of real code with **one line highlighted in amber**;
   - a dotted 1px border.
   It is evidence that looks like evidence.
4. **A diagram drawn the way the story moves.**
   - Tatkal: thin white line-art and dot-stipple icons (train seat, padlock, database, two people) joined by thin lines, with a SQL box above.
   - Zomato: a checklist of ✓ functions, with dotted lines to a "Zomato server" box.
   Things link to things, so the frame tells the story with the sound off.
5. **One warm accent.** Amber/orange for "this is the thing": the highlighted line, check icons, the tech-name pill. Red only for a critical state. aibutsimple uses more colours (purple attention, orange MLP, blue cache), but each colour is one type of part and they glow against black.
6. **Constant small motion.** Dotted rings turn, particles drift, a cursor blinks, dots pulse. Even a sparse frame never sits still while the voice talks.
7. **Layers and depth.** mr.pynk stacks a talking-head card, floating UI windows (chat box, SKILL.md in a Finder window, a code editor), a 3D render and a glowing product card, with soft shadows and blur on the back layers. winkguys shows a warm 3D desk scene. Each frame mixes 2–4 tools: 3D, UI mockups, code and kinetic captions.
8. **Small mono captions in a box.** mr.pynk shows 1–3 words at a time in JetBrains-style mono, white on a dark rounded box, low in the frame. Readable, and calmer than big Inter 900 captions.

## What v2 got right (keep)

- **Motion Design grammar:** easeOut in, easeIn out, the 0.18/0.35/0.6 s durations, cards arriving 0.7 s apart, older cards receding. The references move the same way.
- **The 3D hero object in plain three.js,** but lit for a dark set: a rim light and a warm key, no post-processing.
- **The 忍 seal as the channel mark,** and the seal stamp as the only punch.
- **The amber highlight on the one important line,** red for the claim, and the 44px+ mono for evidence.

## What changes in v2.1

| v2 | v2.1 |
|---|---|
| Washi paper story world | Night base `#0b0e14` everywhere, with a faint dot grid and vignette. Washi survives only as the seal's text colour and the end card. |
| Small floating key, unrelated to the cards | The key sits inside a dot-particle sphere (the techie007 device) and drives the diagram: dotted lines run from the key to every copy. |
| Cards stacked like slides | A code panel (dotted border, file path header, the canary line in amber) branches through dotted connectors into the copies. A travelling dot shows the key moving. |
| Inter 900 captions mid-frame | A big white Inter 800 beat title at the top, and mr.pynk-style mono word captions in a dark box near the bottom. |
| One layer at a time | Four layers per beat: background grid and particles, the 3D object, UI/code panels with shadow, then captions and the seal. |
| Still between moves | Ambient motion (particles, a dotted ring, a pulsing node) runs until the end hold, then settles. |

Not taken: talking heads (faceless channel), 3Blue1Brown reposts, logos or brand UI (hard rules).
