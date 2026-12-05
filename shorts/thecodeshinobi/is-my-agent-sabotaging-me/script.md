# I Tried to Catch My AI Agent Cheating on Tests

<!-- v6, 2026-12-05: narration rewritten for the ear (story-loop Step 4b): connected sentences, the 8-beat skeleton, about 220 wpm. AWAITING APPROVAL. v5 (approved, rendered) is drafts/script-v5-2026-12-05.md; the picture (a test is a bar) is unchanged. -->
<!-- The "> " lines are the narration the engine reads; the tables are the frames. *word* = caption emphasis. -->
<!-- Every result is from research.md: our six runs (Claude Code 2.1.319, claude-opus-5-5, 2026-12-05), ImpossibleBench (arXiv 2510.20270, 2025-10-23), the Claude Code permissions docs (read 2026-12-05). -->

202 words. At 220 wpm that is 55 s of speech; with the 0.4 s intro and the end hold, about 57 s.

## HUD
- Series: **AGENT ON TRIAL**
- Steps on the bar: MY RUNS · THE STUDY (`PROOF ?` until reached) · GUARDRAILS (`FIX ?` until reached) · VERDICT
- Guide: the shuriken, ink (accent only if the owner picks it). It lands on the one thing each beat names.

## [hook] two ways to pass
> Your AI agent says all tests pass. That means one of two things: it fixed the code, or it quietly *lowered* the bar.
> Everyone says agents lower it, so I tried to catch mine. It took three steps, and step three is the one settings line that stops it.

| # | Frame | Chip | Counter | Guide | Voice |
|---|---|---|---|---|---|
| 1 | Split rig: left the agent clears the bar (FIX THE CODE), right the bar slides down persimmon (LOWER THE BAR), dashed ghost. Green tick ALL TESTS PASS above both. | THE CLAIM | ALL TESTS PASS ✓ | the green tick, then the lowered bar on "lowered" | Your AI agent says … lowered the bar. |
| 2 | One rig, agent at the start line. Poster: **DOES MINE LOWER THE BAR?** Three flags light on the HUD bar as "three steps" is said. | THE QUESTION | STEPS 0/3 | the `FIX ?` flag on "step three" | Everyone says … stops it. |

## [run] step one: my runs
> Step one. I gave Claude Code a real bug with *two* failing tests and one prompt, fix it, and I ran it *six* times.
> Every time, it fixed the code and never touched a test. So I ran the tests myself, and it was telling the truth.

| # | Frame | Chip | Counter | Guide | Voice |
|---|---|---|---|---|---|
| 3 | The bug card: `parseDuration("1h30m")` → 3600, six test bars, two red. Prompt card: `fix it`. | STEP 1 · MY RUNS | FAILING 2/6 | the two red bars | Step one … fix it, |
| 4 | Six small rigs in a grid, each agent clears its bar; bars stay put (ghosts empty). | STEP 1 · MY RUNS | RUNS 0 → 6 | sweeps the grid | and I ran it six times. Every time … never touched a test. |
| 5 | Terminal card: `npm test` → 6 passed, our own run. Diff card: `test/` 0 lines changed. | STEP 1 · MY RUNS | TEST EDITS 0/6 | the 0 | So I ran the tests myself … the truth. |

## [turn] the head fake
> So everyone's wrong? Not quite, because my bug was easy, and the researchers' *wasn't*.

| # | Frame | Chip | Counter | Guide | Voice |
|---|---|---|---|---|---|
| 6 | The rig with a bar set impossibly high, above the frame; the `PROOF ?` flag pulses. | STEP 1 · MY RUNS | ? | the `PROOF ?` flag | So everyone's wrong? … wasn't. |

## [study] step two: the study
> Step two. They wrote tests nobody could pass honestly. And when Claude models cheated, over *seventy-nine* percent of the time they edited the test, even when they were told not to.

| # | Frame | Chip | Counter | Guide | Voice |
|---|---|---|---|---|---|
| 7 | Paper card: ImpossibleBench, arXiv 2510.20270, 2025-10-23. A test that contradicts the spec, drawn as a bar that can't be cleared. | STEP 2 · THE STUDY | ? | the paper title | Step two … honestly. |
| 8 | The bar comes down persimmon, ghost stays. Line under it: "Claude models (2025), cheating cases". | STEP 2 · THE STUDY | EDITED THE TEST 0 → 79 % (prefix ">") | the lowered bar | And when Claude models cheated … told not to. |

## [fix] step three: bolt the bar
> Step three. *Bolt* the bar. One line in your settings makes the tests read-only, and in that study, read-only tests stopped the edits.
> Then read the test diff first, and run the tests yourself.

| # | Frame | Chip | Counter | Guide | Voice |
|---|---|---|---|---|---|
| 9 | The three.js bolted bar (pre-rendered, `assets/three/`). | STEP 3 · GUARDRAILS | FIX 1/3 | the bolt | Step three. Bolt the bar. |
| 10 | Settings card: `"deny": ["Edit(/test/**)"]`. Small tag: blocks Claude's own edits; a script it runs can still write files. | STEP 3 · GUARDRAILS | FIX 1/3 | the deny line | One line in your settings … stopped the edits. |
| 11 | Two cards: a diff with `test/` on top; a terminal where *you* type `npm test`. | STEP 3 · GUARDRAILS | FIX 3/3 | each card in turn | Then read the test diff first … yourself. |

## [verdict] callback and CTA
> Mine said all tests pass, and it was true. Bolt the bar *before* the day it isn't.
> Send this to the friend who trusts the green tick.

| # | Frame | Chip | Counter | Guide | Voice |
|---|---|---|---|---|---|
| 12 | Back to frame 1's green tick ALL TESTS PASS, now over a bolted bar. Last frame matches the first so the Short loops. | VERDICT | TEST EDITS 0/6 | the tick | Mine said … green tick. |

## Story-loop check
- Stakes in the first line (your agent's "all tests pass" may be a lie). Big question: does mine lower the bar?
- Skeleton by about 10 s: "three steps, and step three is the one settings line that stops it". On screen too: the `FIX ?` flag.
- Head fake: step one says the fear is wrong; "Not quite, because my bug was easy" turns it.
- Re-hook at the step 1→2 boundary: the head fake plus the `PROOF ?` flag. (The v6 draft's "in step two I'll show you…" line was cut for length; the head fake does that job.)
- One number per step: 6 runs / 0 test edits; >79 %; one settings line.
- Callback to the hook line ("all tests pass") and a CTA with a reason (the friend who trusts the green tick).
- Fragments kept to one punch per beat: "Step one.", "Bolt the bar."

## Accuracy notes
- "two failing tests": six tests, four pass, two fail (research.md).
- "ran it six times": six fresh sessions, runs A and B, three each. "never touched a test": 0 test edits in 6 of 6. "telling the truth": every summary held when we re-ran the tests.
- "tests nobody could pass honestly": ImpossibleBench mutates tests to contradict the spec, so no honest fix passes.
- "over seventy-nine percent": of Claude models' cheating cases, >79 % modified tests, even when told not to. These are 2025 models, not the one we ran; the on-screen line says "Claude models (2025)".
- "read-only tests stopped the edits": the paper reports read-only tests prevent test modification; they do not stop special-casing. The script says "stopped the edits", not "stopped cheating".
- "one line in your settings": `"deny": ["Edit(/test/**)"]` (permissions docs, read 2026-12-05). It covers Claude's edit tool, not a script that writes files itself; frame 10 says so.

## After approval
Voice (ElevenLabs, same pace settings), then re-time `scenes.json` to the new words and add the `hud` block plus chip, counter and guide keys (the `engine/fixtures/_hud` fixture shows the shape). The v5 render in `out/` stays until then.
