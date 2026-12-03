# Research: I Leaked a Fake API Key to My Coding Agent

Every line here has a source and the date we read it. Anything marked TO VERIFY must not go on screen yet.

## 1. Cursor's security incident (the news peg)
Source: Cursor Team, "An update on our recent security incident", 2026-11-13, https://prod.cursor.com/blog/security-incident-update (read 2026-12-03).
- An attacker used a key Cursor had issued to Fireworks to copy a storage bucket of coding-agent traces. Most traces were from 2025 and came from sessions without Privacy Mode.
- A small number of traces held credentials that had not been redacted.
- Fewer than 0.01% of customers had API credentials exposed. Traces were exposed for fewer than 0.05% of non-Privacy-Mode users.
- Privacy Mode users were not affected.
- The page links to an earlier notice (2026-10-30) about a tampered Anthropic.claude-code 2.1.312/2.1.313 extension on the Cursor marketplace. TO VERIFY: read that notice before we mention it.

On-screen framing: this is one company's disclosure. Our test checks one tool on one machine. We don't claim it proves anything about any other provider.

## 2. What Claude Code says it stores and sends
Sources: Claude Code docs, "Data usage", https://code.claude.com/docs/en/data-usage, and "The .claude directory", https://code.claude.com/docs/en/claude-directory.md. Neither page shows a last-updated date. Read 2026-12-03.

**Stored on your machine**
- Transcripts are kept in plain text under `~/.claude/projects/<project>/<session>.jsonl`. The default is 30 days, changed with `cleanupPeriodDays`.
- "Anything that passes through a tool is written to a transcript on disk: file contents, command output, pasted text."
- "If a tool reads a `.env` file or a command prints a credential, that value is written to `projects/<project>/<session>.jsonl`."
- The 30-day cleanup skips `history.jsonl` (prompt history) and auto memory.
- Desktop app transcripts are kept at any age by default (`desktopSessionCleanupPeriodDays`).
- The docs suggest these fixes: a lower `cleanupPeriodDays`, `CLAUDE_CODE_SKIP_PROMPT_HISTORY`, and permission rules that deny reads of credential files. `claude purge` deletes transcripts.

**Sent to Anthropic**
- All prompts and model outputs, encrypted with TLS 1.2+.
- Consumer plans keep data 30 days, or 5 years if the user allows it to be used for model improvement.
- Commercial plans keep data 30 days and don't use it for training.

**Redaction**
- Error reports and `/feedback` uploads redact "known patterns" of keys and tokens.
- Nothing in the docs says the transcript itself, or the prompt sent to the model, is redacted.

**Telemetry**
- Metrics "never include your code, prompts, or file paths". They can be turned off with `DISABLE_TELEMETRY`, `DISABLE_ERROR_REPORTING` and `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`.

## 3. Our own runs
Results go in `assets/runs/` and are summarized here once done. Record the date, the Claude Code version (2.1.319 on 2026-12-03) and the model.

## 4. Format signal
From `engine/docs/reference/outliers-2026-12-03.md` (yt-dlp, uploads from 2026-11-02 to 2026-12-01):
- Kai, "I Checked What Claude & ChatGPT Are Really Sending Over the Network": 469K views, 8.2× the channel median, 2026-11-19.
- RelfWolf, "Everyone's Letting AI Hack Their TVs… So I Tried It": 1.56M views, 313×, 2026-11-15.
- Reversal verdicts do best on small channels (Epic Programmer 64×, Matt Feroz 64×).

## Open questions
- TO VERIFY: does the canary show up anywhere besides the transcript (file-history, shell snapshots, paste cache, debug logs)? The runs answer this.
- TO VERIFY: Cursor's Privacy Mode docs, if the video shows Cursor at all. Check Cursor's terms first (spec, Agent Lab hard rules).
