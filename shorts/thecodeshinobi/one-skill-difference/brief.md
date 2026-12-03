# Same prompt, one skill: 5 Claude Code animation skills tested

- Channel: thecodeshinobi
- Slug: one-skill-difference
- Kind: short
- Created: 2026-12-03
- Status: demos done (2 rounds, owner verdict 2026-12-03). Round 3 and the lazy-prompt test are on hold (owner: "do not need to run now"). Script not written.
- Format: Short, Agent Lab (D) style (our own runs, failures included)
- Target length: 50–58 s, vertical 1080×1920
- Title pattern: 3, "we tried it"

## Why this video
Five reels from 2026-12-03 (`engine/docs/reference/reels-study-2026-12-03.md`) list "Claude skills that make pro animation" and show only the polished result. None of them shows what Claude makes **without** the skill, so the viewer can't tell what the skill added. We run both and show both.

## Verdict (one sentence, fill in after the runs)
With the same prompt and the same feedback, the skill won 3 of 5 (HyperFrames, anidoodle, Motion Design), tied 1 (kinetic type) and lost 1 (Three.js: the cup without the skill looked richer in both rounds). Owner's judgement on the round-2 videos, 2026-12-03.

| Tool | Round 1 (my read) | Round 2 (owner) |
|---|---|---|
| HyperFrames | slight edge to skill | skill |
| Three.js (lighting + post-processing) | no skill | no skill |
| anidoodle | tie | skill |
| Kinetic typography | tie | tie |
| Motion Design (LottieFiles) | skill | skill |

Cost: round 1 about $15, round 2 about $31 (10 runs, Opus). Compare videos: `assets/runs/<tool>/compare-round-{1,2}.mp4`. Lessons for the engine and both channels: `engine/docs/reference/skill-test-2026-12-03.md`.

## Hook (channel Shorts hook, `channel.md` section 7)
> "Ask Claude to animate this, you get this. [real before] Add one skill, you get this. [real after]"

Lead with the item that has the biggest gap. Second hook around 10 s: "Four more. One of them didn't help." (only if true)

## Lineup (owner, 2026-12-03)
Each item: about 9 s on screen, with an `0N / 05` counter and an evidence card (repo, author, stars and the date we checked).

| # | Skill | Demo brief (the same for before and after) |
|---|---|---|
| 1 | HyperFrames (HeyGen) | 8 s launch film for a made-up CLI tool |
| 2 | Three.js skills (lighting + post-processing) | 3D hero shot of one object, slow camera move |
| 3 | Motion Design (LottieFiles) | A UI element animating in, for example a notification stack |
| 4 | anidoodle | An ink illustration that draws itself |
| 5 | Kinetic typography | One headline animated in |

Demo subjects are fictional. No logos, no real people (hard rules).

## Test rules (owner, 2026-12-03: "equal rounds")
1. **Same model, same prompt, fresh empty folder** for every run, through headless Claude Code (`claude -p`).
2. **Before:** `claude -p --setting-sources project` in a folder with an empty `.claude/skills/`. Only Claude Code's built-in skills load (dataviz, artifact-design and the rest). Checked 2026-12-03.
3. **After:** the same setup with the one skill linked into `.claude/skills/`. The skill list is identical apart from that skill (checked 2026-12-03). The prompt doesn't name the skill. The log records whether Claude called it.
3a. Same tools for both: Read, Write, Edit, Glob, Grep, Skill and Bash. No web, no Artifact, no subagents. Bash runs in Claude Code's sandbox (`.claude/settings.json` in each work folder): network only to registry.npmjs.org, cdn.jsdelivr.net, cdnjs.cloudflare.com and raw.githubusercontent.com; the HyperFrames CLI, Playwright, the anidoodle tools and our recorder are excluded from the sandbox so they can launch Chrome. Owner, 2026-12-03: "we must fix the handicap first". Deliverable: `index.html` (we record it with `engine/bin/capture-html.mjs`) or the run's own `out.mp4`, 1080×1080.
3b. HyperFrames ran with its full skill set (hyperframes, hyperframes-cli, hyperframes-registry, media-use), installed with the owner's OK. Both sides also see this repo's own make-video and story-loop skills (the same on both sides).
3c. Round 2, Three.js: both sides first went to Blender, so the feedback for both got one more line, "Build it with three.js in index.html; don't use any other 3D software" (owner chose to redo). The original note is `assets/runs/threejs/feedback-round-2-original.md`.
3d. Four round-2 runs hit the 5-hour usage limit; they were reset to their round-1 files and resumed from a clean copy of the round-1 session. The failed attempts are in `round-2-limit-hit/`.
4. **Up to 3 rounds each.** Round 2 and 3 feedback is written once per demo and sent unchanged to both runs. The video says "3 rounds each".
5. Keep every prompt, every reply and every output in `assets/runs/<tool>/{before,after}/round-N/`. What's on screen is the final round of each, unretouched apart from scaling.
6. If an after isn't better, that goes in the video.

## Sources
<!-- per tool: repo URL, author, licence, stars + date checked -->

## Notes
- Visual moves to borrow (from the reels study): show the output playing, item counter, the whole list up front, repo evidence cards, before and after in one frame, a constant channel mark.
- The comment-for-DM call to action doesn't work on YouTube; point to the pinned comment instead.
