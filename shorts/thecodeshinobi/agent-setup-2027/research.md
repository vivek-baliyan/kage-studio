# Research: agent-setup-2027

| id | claim | source | date | checked |
|---|---|---|---|---|
| t007-reel | "Best claude setup", his 5 tips: (1) model split in settings.json, (2) HTML animations via CLAUDE.md so you need not read docs or code to understand, (3) verifiers/tests first, done only when they pass, (4) two agent subscriptions, (5) second-agent review before production | https://www.instagram.com/p/DgVxD_RyVY9/ by techie007.dev; audio transcribed locally (whisper small) | posted 2026-11-29 (upload timestamp), checked 2026-12-07 | yes, watched and transcribed |
| t007-likes | 1,335 likes, 105 comments, 62.6 s | same post, via yt-dlp | 2026-12-07 | yes |
| opusplan | `opusplan` uses Opus in plan mode, then switches to Sonnet for execution | https://code.claude.com/docs/en/model-config ("opusplan model setting") | read 2026-12-07 | yes |
| bp-check | Claude stops when the work looks done; with nothing to run that says whether it is done, "that makes you the test suite"; give it a pass/fail check | https://code.claude.com/docs/en/best-practices, section "Give Claude a check to run" | read 2026-12-07 | yes |
| bp-claudemd | every line in CLAUDE.md takes attention on every task; keep it short | same page, "Keep CLAUDE.md short" | read 2026-12-07 | yes |
| bp-verify | /verify has Claude build and run the app; it catches problems "tests and typechecks miss" | same page | read 2026-12-07 | yes |
| subagent-model | `CLAUDE_CODE_SUBAGENT_MODEL` sets the default model for subagents; Claude delegates to subagents on its own; independent pieces run in parallel; an `env` block in settings.json is an ordinary key | https://code.claude.com/docs/en/model-config ; best-practices ("Know what subagents cost") ; https://code.claude.com/docs/en/settings | read 2026-12-07 | yes |
| stop-hook | a Stop hook in .claude/settings.json: exit code 2 blocks the stop, and what the command prints to stderr goes back to Claude as the reason it can't finish yet | best-practices, "Enforce the check with a Stop hook" | read 2026-12-07 | yes |

Steps 1 and 3 match the docs (opusplan, bp-check); steps 2, 4 and 5 are his habits and the script says so. The verdict (do step three first) is our opinion.
"Orchestrates / executes" and "verifiers / gate completion" are techie007's words on his cards; the docs say plan mode / execution and "a check to run".
