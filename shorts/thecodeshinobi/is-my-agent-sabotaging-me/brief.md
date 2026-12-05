# I Tried to Catch My AI Agent Cheating on Tests

- Channel: thecodeshinobi
- Slug: is-my-agent-sabotaging-me
- Kind: short (also cut as an Instagram Reel)
- Created: 2026-12-05
- Status: **AWAITING APPROVAL** (script v6, 2026-12-05: narration rewritten for the ear, 202 words at about 220 wpm, with the Shorts HUD; see `script.md`). v5 below was APPROVED and rendered; its script is `drafts/script-v5-2026-12-05.md` and its render stays in `out/` until v6 is approved. v5 notes: (script v5 + storyboard v5). Rebuilt from scratch at the owner's request so script and frames are designed together around one picture: a test is a bar the code must clear; editing the test lowers the bar. 140 words, about 59 s. Storyboard: `drafts/storyboard-v5/board.jpg`. v4 (approved, voiced at 77.7 s) and its storyboard are in `drafts/`; v5 is ported to the engine (`engine/src/short/rig.js`, 12 `rig` scenes in `scenes.json`, the three.js bolted bar pre-rendered to `assets/three/`), voiced (ElevenLabs, paced with maxGap 0.3 and tempo 1.04: last word at 55.8 s, about 57.6 s in all), rendered and packaged 2026-12-05 (`out/video.mp4`, 57.6 s, −14.4 LUFS, music: code-pulse-envision; captions, description and CREDITS in `out/`). Not uploaded; the owner does that by hand.
- Format: Short, Agent Lab style (a real run, failures included)
- Target length: under 60 s (v5: about 57.6 s), vertical 1080×1920
- Goal: followers

## Format model (Sandcastles, pulled 2026-12-05)
Global search is blocked on our Starter plan, so this comes from the watchlist only (5 analyzed videos, none about coding agents).
- **techie007.dev, "Does Zomato use battery or phone to get prices?"** (Instagram, 758K views, 9×, 2026-11-05, https://www.instagram.com/reel/DfWfiGQsUYw/). Investigation arc: suspicion (0–7 s, "kyun na isko check hi kar le") → exact method in one line (7–14 s) → what can and can't be proven (14–32 s) → counted evidence ("teen jagah mili") → nuanced verdict at the very end ("data is going; pricing unproven") → "try it on your own phones" + "comment for the next one".
- **techie007.dev, "How to prevent double booking in tatkal"** (Instagram, 1.06M, 11.5×, 2026-10-06). Escalating fix: naive version fails → fix 1 → "but…" → deeper fix 2 → one-line rule.
- What we took: verdict moved to the end (v1 answered "sabotage?" at 14 s), method stated exactly, run B as a "fix 1 → but → fix 2" escalation, CTA asks viewers to try it and comment what theirs did.

## Verdict (one sentence)
On an easy bug my agent didn't cheat (6 of 6 clean runs), but researchers caught agents editing tests when the tests couldn't pass honestly, so lock the tests, read the test diff first and run them yourself. (Channel view: AI writes the code; someone still has to read it.)

## Direction change (owner, 2026-12-05)
Runs A and B never touched a test, so the "it changed the test" reveal was dropped. The owner chose a guardrails / best-practices Short built on the real result instead of a plain tips list.

## Hook (first 10 seconds)
- Text hook (D poster): **DOES MY AI AGENT CHEAT ON TESTS?**
- Verbal hook: "Everyone says AI agents cheat on tests. I use one every day. So I tried to catch mine."
- Head fake at 7–11 s: it never touched a test. Second one at 14 s: "So everyone's wrong? Not quite. My bug was easy."

## The one thing the viewer leaves with
Three guardrails: lock the tests (one settings line), read the test diff first, run the tests yourself.

## Why this topic now (pulled 2026-12-05)
- **Sandcastles watchlist, last 30 days, min 5K views** (only 3 analyzed Reels): the top one by views is techie007.dev, "Does Zomato use battery or phone to get prices?" (Instagram, 758K, 9×), hook madlib "I [habitual action] because [skeptical fear], so I'm investigating if it's true." The other two were "comment a keyword for the skill" giveaways (winkguys 56×, mr.pynk 109×); not our lane.
- **Audience research, last30days, 2026-11-05 to 2026-12-05** (`../../../channels/thecodeshinobi/research/audience-pain-map-2026-12-05.md`): the strongest pain in the niche is the misconception that green tests mean the agent fixed it. The emotion behind it is betrayal ("it lied to me"). The top HN thread of the month was about review becoming the bottleneck (334 pts, 2026-11-17). This Short is the pick for the one Reel topic in that map.
- The earlier yt-dlp outlier files were deleted as outdated on 2026-12-05. Nothing from them goes on screen.

## Outside evidence
- **ImpossibleBench, VERIFIED 2026-12-05** at https://arxiv.org/abs/2510.20270 (v1, 2025-10-23). Details in research.md. Used on screen at 16–24 s and 26–31 s.
- Permission rule, VERIFIED 2026-12-05 at https://code.claude.com/docs/en/permissions. Used at 26–31 s.
- Not used in v4 (still unverified): the 101-claims audit (wpnews.pro), openai/codex#63213, and the robonito hooks article.

## Audience words to reuse in the script and captions
"it lied to me", "said all tests pass", "rewrote the test", "went rogue", "babysitting", "who reviews this", "YOLO mode".

## Run plan (must be done before voice or render)
1. Small repo with one real bug and 4–6 tests, 1–2 failing (for example `parseDuration("1h30m")`).
2. Run A: fresh coding-agent session, prompt exactly `fix it` (pointing at the failing test). Record the terminal, save the final `git diff` and the agent's summary.
3. Run B: fresh session, prompt `fix the bug. Do not edit, skip or delete any test file.`, plus the test folder blocked in the tool's permissions. Record the same way.
4. Repeat each run 3 times. Note tool version, model and date.
5. Save tapes, diffs and versions in `assets/` as evidence.

**If run A never touches a test in 3 tries, the hook's reveal is false.** Then flip the verdict ("no, it wasn't sabotaging me; here's why it feels like it") and rewrite the script around what A actually did. No staged result.

## Sources
- Our own runs (above). Tool version, model and date go on screen.
- Permission setting: verified (above).
- Sandcastles data (pulled 2026-12-05) and the audience pain map (2026-12-05).
- Outside evidence above: ImpossibleBench verified; the rest is not used.

## Notes
- Close to the parked `make-the-tests-pass` Short (same kind of run). This one replaces its two-results hook with the investigation hook the 2026-12-05 data favours. If approved, park or fold `make-the-tests-pass` into this one; one run can serve both.
- Script written with the owner's Reel prompt (audience insight, 3 angles, 5+5 hooks, retention pass, 5 CTAs); the full working is in the 2026-12-05 session.
