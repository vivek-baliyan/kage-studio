# Outlier styles: what winning AI-coding videos look like (2026-12-04)

Follow-up to `outliers-2026-12-03.md`, which judged formats from titles only. This study looks at the frames.

## Method
- Outlier search re-run on 2026-12-04 with `engine/bin/outliers.py` (long and Shorts). Results: `channels/thecodeshinobi/research/outliers-{long,short}-2026-12-04.{tsv,json}`. Long: 22 rows. Shorts: 6 rows, mostly brand accounts, too thin to read.
- Sample: 17 videos from both outlier runs, picked for the open formats (experiment, incident/investigation, opinion, comparison), one per channel.
- For each: thumbnail, a frame every 5 s for 0:00–1:15, and a frame every 10 s for 5:00–5:30, downloaded with yt-dlp at low resolution into the session scratchpad (not kept in the repo). Read by eye from contact sheets.
- Views are as of 2026-12-04.

| Channel | Views | Video | Face? | Main visual |
|---|---|---|---|---|
| RelfWolf | 1.60M | Everyone's Letting AI Hack Their TVs… So I Tried It | yes | real posts and articles with credit lines, live footage |
| Kai | 472K | I Checked What Claude & ChatGPT Are Really Sending Over the Network | no | thin white line drawings on near-black, log rows, one row highlighted |
| Sir Swag Academy | 479K | Teenagers vibe coding a GTA6 PC port (Short, 26 s) | no | cartoon parody |
| a1crew | 386K | Something Strange Is Happening to Developers Who Work With AI | yes | presenter plus framed graphic cards, two-tone headlines |
| Griffin Wooldridge | 531K | UI Libraries for Claude Code (Ban the AI Look) | yes, briefly | screen of UI components |
| Michael Hoff | 261K | Laid off as an AI engineer | yes | talking head only |
| ReachMora | 255K | Claude Code for FREE (Hidden Setting) | no | blue vignette, glass icon cards, screen recordings with a box on one value |
| Beau Johnson | 248K | 20 Insane Things People Built With Claude | corner cam | countdown badge (20, 19…), real posts with handles |
| ProvenTube | 182K | I Made Viral Documentary Videos Using Only Claude Code | no | maroon, pill titles with one highlighted word, cartoon icons |
| ZazenCodes | 152K | Build a Better Software Factory with Claude Code | yes | node diagrams over terminal |
| ai Nova Sapiens | 130K | Where to move after a Claude Code ban | yes | white stat cards over face |
| Epic Programmer | 112K | I Cancelled Claude Code. Here's What I Use Now | no | dark UI, chapter progress bar, real ToS line highlighted, score bars |
| Matt Feroz | 70K | I Maintain T3 Code. Please Stop Shipping AI Slop | yes | hand-written list and doodles on dark |
| AI Academy | 24K | ChatGPT vs Claude vs Gemini vs Grok — I Tested All 4 | yes | real articles with a red box, blue title cards |
| Fabian | 12K | I Tested OpenCode 2.0 Against Claude Code and Codex | no | dark navy slides, headline top-left, icon nodes, one yellow accent |
| Lifey Guy | 6K (146×) | Cursor vs Claude Code vs Codex: 10-Round SHOWDOWN | no | purple, "ROUND 1 OF 10" pips, running score, source line at bottom |
| Daily AI Minute | 6K (41×) | the same request, 57 seconds vs 18 minutes | no | light cards, three columns one per tool, GREAT/OK/POOR verdicts, captions |

## What repeats (count of separate channels)
1. **Faceless works.** 8 of 17 show no face at all, including Kai (472K) and Epic Programmer (112K). The channel's no-face rule is not a handicap.
2. **Real evidence on screen, with a credit.** 6: RelfWolf, AI Academy, Beau Johnson, Epic Programmer, ReachMora, Fabian. Real posts, articles, docs or logs, shown flat, with outlet or handle and date under them. Lifey Guy and Daily AI Minute also print a sources line.
3. **One box or highlight on the line that matters.** 5: Kai (yellow log row), Epic (ToS line), AI Academy (red box), ReachMora (box on a value), RelfWolf.
4. **A score or progress marker that stays on screen.** 4: Lifey Guy (round pips and running score), Daily AI Minute (verdict chips per column), Epic Programmer (chapter bar), Beau Johnson (countdown badge).
5. **Same task, side by side.** 3: Daily AI Minute, Lifey Guy, Fabian. Columns, one per tool, same request.
6. **Sparse diagrams on dark.** 4: Kai, Fabian, ZazenCodes, Epic. Headline top-left, a few nodes, one accent.
7. **Dark grounds.** 13 of 17. Only Daily AI Minute and parts of Griffin and ProvenTube are light.
8. **Thumbnails: 2–4 huge words, often a number.** "RIP OUT THE ADS", "YOU ARE JUST A BAIT", "LAID OFF.", "NEVER AGAIN", "TESTED ALL FOUR", "57 SECONDS vs 18 MINUTES", "100% FREE". Kai's is text only, no face, no object.
9. **Not seen:** taped paper, marker loops on a board, collage textures. The documentary-board look (old template B) has no example in this set.

## What this means for thecodeshinobi
- Keep: the slide explainer (A, matches 6) and the colour-coded line style (C, closest to Kai).
- Rebuild: evidence as a flat real screenshot with a credit line and one box (B), not a taped board.
- Add: a scoreboard that stays on screen through the runs (E). An experiment with runs A, B, C fits it directly.
- Use the kinetic poster type (D) only for thumbnails and the first seconds of a Short.
- Look v3's Naples paper ground goes against the dark majority. That stands out, but it is a bet; Daily AI Minute is the one light winner in the set.

Templates: `channels/thecodeshinobi/look-v3/templates.jpg`.
