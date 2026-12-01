# Claude Code Got 99% Cheaper? (v2 script)

Status: **APPROVED by owner 2026-12-01**, wording as written (lines 1, 2 and 6 kept as they are).
Method: the story loop (`~/Desktop/Projects/Story loop/Guide.md`): stakes, big question, head fake, re-hooks. Facts and sources are unchanged from `brief.md`; nothing new is claimed.

## Why v1 and the first v2 draft lose people (story-loop check)

| Part | v1 / first v2 draft | Problem |
|---|---|---|
| Stakes | "Claude Code just got ninety-nine percent cheaper." | It's about a product, not the viewer. Nothing of theirs is at risk. |
| Big question | "Anthropic's own number for your session? About five percent." | The biggest payoff (5%) comes at 8 s. After that, the viewer has no reason to stay. |
| Head fake | "Except it didn't." | It's there, but it gives the answer away at once. |
| Re-hooks | "Every background agent shows a little status line…" | Nothing opens a question; it's an explanation. **SKIP RISK** at about 9 s. |
| Ending | "Read the release notes, not the headline." | A slogan; no payoff left to wait for. |

## v2 script

Loops are marked in brackets. Q = a question opens; A = it's answered.

| # | VO | Loop | On screen | Source shown |
|---|---|---|---|---|
| 1 | "Ninety-nine percent cheaper. That's the headline on last month's Claude Code update." | stakes | Headline screenshots stack in. Big word: `99%` | daily.dev, 2026-11-05 |
| 2 | "So why does your usage limit run out almost as fast?" | **Q1 (big question)** | A usage meter draining. Big word: `WHY?` | |
| 3 | "The ninety-nine is real. Anthropic posted it themselves." | head fake, setup | Post screenshot (owner takes it), push in | ClaudeDevs on X, 2026-11-04 |
| 4 | "It's just not ninety-nine percent of your bill." | head fake, snap. **Q2: then of what?** | Strike-through on `99%`. Glitch sound. | |
| 5 | "It's ninety-nine percent of one sentence." | A2. **Q3: which sentence?** | Big word: `ONE SENTENCE` | |
| 6 | "Every background agent shows a little status line. Every thirty seconds, it gets rewritten." | A3. **Q4: why was it expensive?** | Real terminal, status line circled, `30s` timer | wmedia.es, 2026-11-05 |
| 7 | "And to write that one line, it re-read the agent's whole conversation. Every time." | A4 | Long transcript scrolls fast into one line | wmedia.es, 2026-11-05 |
| 8 | "Now a small model writes it from short notes. That line? Ninety-nine percent cheaper." | A2 closed. **Q1 is still open** | CHANGELOG screenshot, highlight sweep | Claude Code CHANGELOG 2.1.328, fetched 2026-12-01; 99%: ClaudeDevs, 2026-11-04 |
| 9 | "So how much of your session was that one line?" | re-hook into Q1 | Bar: a thin slice labelled `status line` | |
| 10 | "With background agents running, Anthropic's own number: about five percent. Roughly six percent more prompts." | **A1 (payoff)** | Big word: `~5%`. Bar: thin slice shrinks, big slice doesn't move | ClaudeDevs on X, 2026-11-04 |
| 11 | "Everything your agent actually does costs the same." | | Big slice labelled `actual work` | same |
| 12 | "It's a real fix, so update. But next time a headline says ninety-nine percent, ask: of what?" | takeaway | `claude update` typed, then big words `99% OF WHAT?` | |
| 13 | — | end card | Loop Engineering Explained | |

About 135 words. At about 3.2 words/s (voice speed around 1.15 with short pauses) that's about 42 s, inside the brief's 35–45 s.

## Three alternative first lines (each raises a different question)
1. "Ninety-nine percent cheaper. So why does your usage limit run out almost as fast?" (Why? This is the one above, merged into one line.)
2. "Claude Code got ninety-nine percent cheaper, and your limit barely noticed." (How can both be true?)
3. "One sentence in Claude Code was costing you every thirty seconds." (Which sentence?) The money angle comes second.

## For the owner to check
- Line 2, "almost as fast": Anthropic's figure is about 5% less of the limit per session with background subagents, and about 6% more prompts. Is "almost as fast" fair to you, or do you want "barely any slower"?
- Line 1, "last month's": the change shipped in 2.1.327 and 2.1.328, and the post is dated 2026-11-04. Today is 2026-12-01, so "last month" is right if we publish in December.
- Line 6: "every background agent" applies to the terminal; the desktop app doesn't write the status line (reported, Lydia Hallie in the thread). Do you want that said in the pinned comment only, or on screen?
