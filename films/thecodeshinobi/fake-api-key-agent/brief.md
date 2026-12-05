# I Leaked a Fake API Key to My Coding Agent. Here's Where It Went.

- Channel: thecodeshinobi
- Slug: fake-api-key-agent
- Kind: film
- Created: 2026-12-03
- Status: researching. Next: owner OKs the run plan, then we do the runs. The script comes after the runs, then waits for owner approval.
- Format: D · Agent Lab, with an investigation angle (the open lanes in `engine/docs/reference/outliers-2026-12-03.md`)
- Target length: 10–12 min
- Title pattern: "We tried it" (the last video used "Name + colon").

## Hook (first 10 seconds)
Draft. It depends on what the runs find, and we don't stage a result.
> "Two weeks ago, a coding-tool company said some of its agent logs had leaked, and a few still held people's API keys. So I planted a fake key in a project, let my agent do one normal task, and went looking for every copy of it."

Re-hook around 60 s: the first copy is a file most people never open.

## The one thing the viewer leaves with
Verdict (draft, confirmed by the runs): **once an agent reads a secret, it's copied into places you don't watch. Keep secrets where the agent can't read them.** This is the channel's standing view applied to secrets: the agent does the work, and someone still has to check where it put things.

## Run plan (before any script)
Use only a fake key. Never use a real credential, and never use this repo's `.env`.
1. **Test repo:** a small throwaway app in `assets/runs/repo/`, with a `.env` holding a unique canary key, e.g. `SHINOBI_API_KEY=sk-shinobi-CANARY-<random>`. The key works nowhere.
2. **Run A (defaults):** start a fresh Claude Code session in the repo. Give it a normal task that makes it read config ("the app crashes on start, fix it"; the bug is a misnamed env var). Record the terminal with VHS.
3. **Hunt:** `grep -rl` the canary across the repo, git, `~/.claude/` (projects, history.jsonl, file-history, shell-snapshots, paste-cache, debug, todos), `/tmp` and the macOS temp dir. Note every file, how long it's kept (from the docs), and whether it's plain text.
4. **Run B (defenses):** use a new canary and a permission rule denying reads of `.env`. Optionally also `CLAUDE_CODE_SKIP_PROMPT_HISTORY`. Same task, same hunt. Does the agent still fix the bug? Where does the key end up now?
5. **Run C (the human mistake):** use a new canary, and paste the key into the prompt yourself ("here's my key, use it"). Same hunt.
6. Run each setup 3 times. Save the prompt, version, model, date and the list of hits in `assets/runs/<run>/`. Report every run, not just the best one.
7. **Off the machine:** we don't sniff network traffic. What reaches the provider comes from the docs (prompts and outputs are sent; consumer data is kept 30 days or 5 years). On screen, label it "per the docs", not "we saw".
8. **Clean up:** run `claude purge` on the test project afterwards, and show that on camera as part of the fix.

If a run finds no copies outside the transcript, that's the story ("one copy, and here's how to stop it"). We don't make it bigger.

## Arc (Agent Lab)
1. **Cold open:** the Cursor disclosure, then the plant.
2. **Rules:** the fake key, one normal task, three setups.
3. **Runs:** sped-up VHS footage.
4. **The hunt:** each copy found is a beat, shown as a file path, a zoom on the line, and how long it's kept.
5. **Scorecard:** copies per setup.
6. **Verdict and fixes:** the deny rule, a key that isn't in a file the agent can read, a shorter cleanup period, `purge`.

## Looks
- VHS for the real runs.
- Noir comic for the cold open: the leak shown as a case file with no logos.
- D3 for the scorecard.
- Palette per `channel.md`: red for the claim, yellow for the evidence. If look v2 (`channels/thecodeshinobi/look-v2/motion.mp4`) is approved first, use it: washi for the cold open and scorecard, night slate cards for the hunt, the seal stamping the verdict.

## Sources
Listed in `research.md`:
- Cursor, 2026-11-13
- Claude Code docs on data usage and the .claude directory, read 2026-12-03
- our runs

## Notes
- Hard rules: no logos, and no likeness of any person. Name Cursor and Fireworks in plain text only. Check the tool terms before showing Cursor's UI. We show only Claude Code's terminal.
- Publish the whole setup in the description: the repo, the prompts and the grep command.
- Shorts to cut from it: "Your agent wrote your API key to this file", using the two-results hook (Run A against Run B).
- Voice: `thecodeshinobi`. Tell the `/story-loop` skill about the script when it's written.
