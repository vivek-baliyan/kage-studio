# Agent Setup for 2027: The 5 Steps, and the One to Do First

<!-- DRAFT v10 (story-loop run on v7, 2026-12-07; v7-v9 in drafts/), AWAITING APPROVAL. Retelling of techie007.dev "Best claude setup" (Instagram, posted 2026-11-29 by upload timestamp, checked 2026-12-07) in our own way, as the owner asked on 2026-12-07. All five of his steps are kept; we agree with them. -->

## Gate
<!-- Tick a box only after doing the thing. `validate` fails while any is open. -->
- [x] Idea source named here, and not a repeat: techie007.dev "Best claude setup" (1,335 likes / 105 comments at 2026-12-07); shorts/ and films/ searched 2026-12-07
- [x] Hook follows channel.md section 7: the setup is the subject; sources (techie007.dev, the docs) are on-screen tags, not narration
- [x] /story-loop run 2026-12-07 (v7 kept in drafts/): big question = is the agent really done (hook), answered in step three; authority = Anthropic docs line by 10 s;  re-hook = authority to "step three is the real work", step 2 to 3 ("how do you know it works"), step 4 to 5; callback = "done" in the takeaway; no head fake, and none invented
- [x] Written for the ear, about 220 words a minute; word count: 230 words, 62.7 s
- [x] Every number on screen has an id with a date in research.md

## [hook]
> Your agent says it's done, but is it? Five changes to your Claude setup for 2027 stop it from saying "done" until the tests pass, and step three is the one that does it.

## [authority]
> Anthropic's own docs say it: Claude stops when the work looks finished, not when it is finished.

## [one]
> Step one, in settings.json: set the model to Opus, and set CLAUDE_CODE_SUBAGENT_MODEL to Sonnet. Opus orchestrates: it splits the task into pieces and delegates each one to a subagent, and every subagent executes on Sonnet.

## [two]
> Step two, add one line to CLAUDE.md: always explain with an HTML animation. The agent writes an HTML file instead of a wall of text, and you open it in your browser and watch.

## [three]
> But how do you know it works? Step three: write the verifiers first, then add a Stop hook that runs them. If one fails, the hook blocks the agent from finishing and hands it the failure, so it keeps fixing until they all pass.

## [four]
> Step four, keep a second agent from another lab, like Codex, because the best model keeps changing and a different model has different blind spots.

## [five]
> Step five: before anything risky ships, the second agent reads the diff it didn't write, then reruns the verifiers.

## [takeaway]
> So only stop reading the code once step three is in place.
> Send this to the friend who takes "done" on trust.
