# Claude Code Got 99% Cheaper? (v3 script)

Status: **APPROVED by owner 2026-12-01** ("Approve as written"; the three checks below are accepted as written). Replaces `script-v2.md` (owner, 2026-12-01: "the script was confusing as well").
Facts and sources are unchanged from `brief.md`; nothing new is claimed. Goes with the one-stage picture in `v3-plan.md`.

## Why the v2 script is confusing
| Problem | In v2 | Fix in v3 |
|---|---|---|
| Too many numbers | 99%, 30 s, 5%, 6% more prompts, "last month" | Three: 99%, 30 seconds, 5% |
| One thing, four names | "one sentence", "status line", "that one line", "that line" | Always "status line", then "that line" |
| Too many open questions | 4 loops in 43 s (why? of what? which sentence? why expensive?) | 2 loops: **why does your limit still run out?** and **what line?** |
| Riddles before the picture | "99% of one sentence" comes before the viewer knows what the sentence is | Say what it is first, then say it's the 99% |
| Extra jump | "small model from short notes" | "from short notes" only; the model swap goes in the pinned comment |
| Claim we can't source as said | "run out almost as fast" | "still runs out", with Anthropic's 5% as the answer |
| Two endings | "update" plus "ask: of what?" | One ending: update, but don't expect much |

The references we measured (`v3-plan.md`) use one idea per sentence, plain nouns and about 2.5 words a second. v3 follows that.

## v3 script
Loops: **Q** = a question opens, **A** = it's answered. Times assume about 2.5 words/s.

| # | VO | Loop | Focus on the stage | Source shown |
|---|---|---|---|---|
| 1 | "The headline says Claude Code got ninety-nine percent cheaper." | stakes | Headline drops onto the terminal, `99%` lights up | daily.dev, 2026-11-05 |
| 2 | "So why does your limit still run out?" | **Q1** | Usage bar at the bottom drains. `WHY?` | |
| 3 | "Because that ninety-nine percent isn't your whole bill. It's one small line." | head fake. **Q2: what line?** | Headline leaves; `99%` shrinks and slides toward the bottom of the terminal | ClaudeDevs on X, 2026-11-04 |
| 4 | "When an agent runs in the background, Claude Code shows a status line. It tells you what the agent is doing." | A2 | The status line glows | wmedia.es, 2026-11-05 |
| 5 | "Every thirty seconds, that line gets rewritten. And to write it, Claude used to re-read the agent's whole conversation." | why it cost | `EVERY 30s`. Red sweep re-reads the whole log into the line, looping | wmedia.es, 2026-11-05 |
| 6 | "Now it writes it from short notes. That's the ninety-nine percent." | Q2 closed | Sweep stops, notes card feeds the line, `99%` sticks to the line | CHANGELOG 2.1.328 (fetched 2026-12-01); 99%: ClaudeDevs, 2026-11-04 |
| 7 | "But that line was a tiny part of your session. With background agents, Anthropic says a session uses about five percent less." | **A1 (payoff)** | Zoom out: the line is one thin row of the whole terminal. `~5%` | ClaudeDevs on X, 2026-11-04 |
| 8 | "The real work your agent does costs the same." | | The rest of the terminal keeps working | same |
| 9 | "So update. It's a real fix. Just don't expect your limit to last much longer." | takeaway | `claude update` typed at the prompt | CHANGELOG 2.1.327+, fetched 2026-12-01 |

126 words, about 50 s at 2.5 words/s. That's over the brief's 35–45 s. To get back to 45 s, cut line 8: line 7 already carries the payoff. That leaves about 117 words, about 47 s.

## Pinned comment (not on screen)
- Terminal only: the desktop app doesn't write the status line (Lydia Hallie in the ClaudeDevs thread, as reported).
- The update is written by the default small fast model (CHANGELOG 2.1.328); your agent keeps its own model.
- Anthropic's numbers: about 99% less per status update; about 5% less of the limit and about 6% more prompts per session with background agents (ClaudeDevs, 2026-11-04).
- Opt out: `CLAUDE_CODE_DISABLE_AGENT_PROGRESS_SUMMARIES` (2.1.323).

## For the owner to check
1. Line 2, "still run out": true for anyone who hit the limit before, and the 5% is the answer. OK, or do you want "barely last longer"?
2. Dropping "about six percent more prompts" from the voice (it moves to the pinned comment). OK?
3. Line 5 says "Claude used to re-read". The sources say the update process re-read the conversation. Is "Claude" plain enough, or say "it"?
