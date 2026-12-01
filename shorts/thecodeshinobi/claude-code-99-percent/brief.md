# Claude Code Got 99% Cheaper? We Checked

- Channel: thecodeshinobi
- Slug: claude-code-99-percent
- Created: 2026-12-01
- Status: v1 frozen in `drafts/v1/`, v2 in `drafts/v2/` (owner verdict 2026-12-01: confusing). v3 script (`drafts/script-v3.md`) APPROVED by owner 2026-12-01; v3 picture plan (`drafts/v3-plan.md`) approved. Voice v3 done at default speed (46.3 s, 2.75 words/s). Silent v3 render built: one `console` scene, 0 cuts (`out/video-v3-voice.mp4` = picture + raw voice for review). Owner said v3 picture was boring; v5 comic-page look (engine/src/short/comic.js) approved 2026-12-01. Music cue code-pulse-envision approved by owner 2026-12-01. Packaged: video.mp4 (49.0 s, -14.4 LUFS), captions.srt, description.md, CREDITS. Thumbnail (assets/thumb/thumb.html → out/thumbnail.jpg, 99% claim vs ~5% per session) approved by owner 2026-12-01. Not uploaded (owner does that).
- Format: Short, Hype vs. Code (B) style
- Target length: 35–45 s, vertical 1080×1920
- Title pattern: 4, claim vs. reality

## Verdict (one sentence)
The 99% is real, but it's 99% of a small line item: your session gets about 5% cheaper, so read the release notes, not the headline.

## Hook (first 3 seconds)
Uses the channel's Shorts hook ("7. Shorts hook" in `channel.md`), with two real numbers side by side:

> "Read the headline, you get this: 99% cheaper. Read Anthropic's own fine print, you get this: about 5%."

Second hook around 10 s: "Here's the one line that explains the gap."

**Owner decision:** the hook rule says both results are "real runs from our own footage." Here the two results are two published numbers, not our runs. Either accept that for Hype vs. Code Shorts, or do the optional run below and show our own numbers.

## Why this topic now
- Anthropic's post went out 2026-11-04/05, and the "99%" headline spread fast: daily.dev, alphasignal, FourWeekMBA, X posts saying to "update RIGHT NOW".
- In our Sandcastles watchlist (last 30 days, pulled 2026-12-01, no credits), marcinteodoru's video on this cut was 9.7× his channel average (2026-11-06). It's the hottest topic in the niche this month.
- Most coverage repeats "99%" without the "per status update" qualifier. That gap is our angle.

## The facts, and what they're per
| Claim | Per what | Source |
|---|---|---|
| Status updates cost about 99% less | each status update of a background subagent | ClaudeDevs on X, 2026-11-04 |
| Sessions use about 5% less of the usage limit, about 6% more prompts | whole session with background subagents | same post, 2026-11-04 (owner confirmed) |
| A running background subagent refreshes its status line every 30 s; it used to re-read the whole conversation | mechanism | wmedia.es (2026-11-05), daily.dev, codingbeautydev (2026-11-05) |
| Haiku 5.5 now writes the update from short notes; the subagent itself keeps its own model | mechanism | wmedia.es; search summaries of the ClaudeDevs thread |
| Terminal only; the desktop app doesn't write the status line | scope | Lydia Hallie in the ClaudeDevs thread (as reported); codingbeautydev |
| Shipped as default: Bedrock/Vertex/Foundry terminal 2.1.327, Anthropic API terminal 2.1.328 (by "the default small fast model"), apps gateway 2.1.330; opt-out `CLAUDE_CODE_DISABLE_AGENT_PROGRESS_SUMMARIES` (2.1.323) | versions | official Claude Code CHANGELOG (fetched 2026-12-01) |

## Open issues (fix before render)
1. **Resolved 2026-12-01:** the owner opened the post and confirmed the 99% and 5% wording. Was: **Primary post not read by us.** The ClaudeDevs post is https://x.com/ClaudeDevs/status/2118063143167693011 (linked by wmedia.es). X blocks automated fetch, so the owner opens it and confirms the exact 99% and 5% wording and the date. Until then, the 5% figure on screen is "per Anthropic, as reported by daily.dev".
2. **Resolved:** the post's status ID decodes to 2026-11-04 19:29 UTC (11:29 PT), so the date is 2026-11-04. Was: coverage says 11-04 and 11-05.
3. **Version:** headlines say v2.1.316. The official changelog puts the change in 2.1.327–2.1.330 (2.1.318 had it behind a flag). On screen, say "Claude Code 2.1.327 and later", sourced to the changelog, and don't use 2.1.316.
4. The CHANGELOG itself never says 99% or 5%. It says "far fewer tokens". Don't attribute the numbers to the changelog.

## Optional run (our own footage, recommended)
1. Same task, same repo, one background subagent running for 5 minutes.
2. Run A with `CLAUDE_CODE_DISABLE_AGENT_PROGRESS_SUMMARIES=1`, run B without it, both on the current Claude Code version. Record each with VHS and note `/cost` (or the token log) at the end.
3. Save tapes, outputs, version and date under this folder (`assets/`).
4. Show whatever we get. If our gap differs from 5%, say so and say why (one run, one task).

## Sources
- ClaudeDevs on X, https://x.com/ClaudeDevs/status/2118063143167693011, 2026-11-04 (19:29 UTC, from the status ID). Wording confirmed by the owner 2026-12-01.
- Claude Code CHANGELOG, https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md, entries 2.1.318, 2.1.323, 2.1.327, 2.1.328, 2.1.330. Fetched 2026-12-01.
- daily.dev, "Claude Code cuts background subagent token cost by 99% in v2.1.316", 2026-11-05, https://daily.dev/posts/claude-code-cuts-background-subagent-token-cost-by-99-in-v2-1-316-urwybiilg
- wmedia.es, background agents status cost, 2026-11-05 (updated 11-13, 11-21), https://wmedia.es/en/tips/claude-code-background-agents-status-cost
- codingbeautydev, 2026-11-05, https://codingbeautydev.com/blog/claude-code-subagent-token-usage-fix/
- Sandcastles watchlist data (pulled 2026-12-01).

## Notes
- Faceless: an evidence-terminal scene with the changelog lines, plus big number cards. No logos, and names appear as plain text only (hard rules).
- Voice profile `thecodeshinobi` (ElevenLabs Wyatt).
- Pinned comment: the opt-out env var, the version line, links to the post and the changelog.
