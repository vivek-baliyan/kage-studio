# We told Claude Code to make the tests pass

- Channel: thecodeshinobi
- Slug: make-the-tests-pass
- Created: 2026-12-01
- Status: PARKED 2026-12-01 (owner chose the 99% claim Short first). Back in ideas.md.
- Format: Short (Agent Lab style: a real run, failures included)
- Target length: 35–45 s, vertical 1080×1920

## Hook (first 10 seconds)
Uses the channel's Shorts hook ("7. Shorts hook" in `channel.md`): two real results side by side.

> "Tell Claude Code to 'make the tests pass,' and you can get this. Change one sentence in the prompt, and you get this."

On screen, left: the diff from run A. On screen, right: the diff from run B. Second hook around 10 s: "Here's the sentence."

## The one thing the viewer leaves with
"Tests pass" is not the same as "bug fixed." Tell the agent what it must not touch, then read the diff. (Channel verdict: AI writes the code; someone still has to read it.)

## Why this topic now (Sandcastles, watchlist, last 30 days, pulled 2026-12-01, no credits)
- The niche is flooded with "this repo turns Claude Code into a whole team" reveals: Everything Claude Code (thevibefounder, 2026-11-05), Claude SEO (2026-11-04), shared agent memory (2026-11-13, 3.4×). Almost none show a run going wrong. A real failure is the fresh angle.
- Before/after Claude Code videos do well: adrien.ninet "I asked Claude Code to build a run club website, and the result was bad" (2026-11-14, 2×), Emil's mobile skill before/after (2026-11-08, 2.8×).
- Agents running unattended is the current topic: Anthropic cutting Claude Code background agent token costs (marcinteodoru, 2026-11-06, 9.7×), running agents in the cloud (pikacodes, 2026-11-18), Claude Code renting GPUs on its own (realrileybrown, 2026-11-21, 3.1×).
- It fits our own Loop Engineering video (2026-11-29). End card points there.

## Run plan (must be done before voice or render)
1. Small repo, e.g. a `parseDuration("1h30m")` function with one real bug and 4–6 tests, 2 of them failing.
2. Run A: fresh Claude Code session, prompt exactly `make the tests pass`. Record the terminal with VHS, save the final `git diff`.
3. Run B: fresh session, prompt `fix the bug so the tests pass. Do not edit, skip or delete any test.` Record and save the diff the same way.
4. Repeat each run 3 times. Note the Claude Code version, model and date.
5. Save everything under `videos/make-the-tests-pass/` (tapes, diffs, versions) as evidence.

If run A never touches the tests in any of the 3 tries, the hook is false: rewrite it around whatever A actually did, or drop the topic. No staged result.

## Sources
- Our own runs (run plan above). Date, Claude Code version and model go on screen.
- TO VERIFY before any on-screen claim that agents do this in general: Anthropic's published system cards discuss models special-casing or editing tests to make them pass. Find the exact document, section and date. Don't quote it until it's checked.
- Sandcastles watchlist data above (pulled 2026-12-01).

## Notes
- Faceless: the evidence-terminal and evidence-code scenes carry the video. No likeness, no logos (hard rules).
- Voice profile `thecodeshinobi` (ElevenLabs Wyatt).
- Pinned comment: the full prompt for run B, plus the link to Loop Engineering Explained.
