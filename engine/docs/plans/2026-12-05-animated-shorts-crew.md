# Animated Shorts Crew Plan: one line in, a checked short out

**Goal:** Any channel can go from one idea to a finished, checked animated Short with a set of roles that run in order and check each other's work: Director, Fact-checker, Artist, Composer, Editor and QA. The owner approves the plan once and the finished cut once.

**Source:** the sales page for "The Animated Shorts Studio" (sciencein8bit.com/guide, read 2026-12-05). It sells a desktop app that runs on the buyer's Claude plan, plus a 119-page guide. The method it describes: Define → Check → Build → Score → Post, with six roles. We take the **method only**. We don't copy their app, guide, characters (such as "Pinch"), pixel art, music or brand, and we don't buy the guide to copy it.

**Relation to `2026-12-05-master-plan.md`:** most of their QA and sound work is already planned there, so this plan reuses it and doesn't repeat it:

| Their feature | Already covered by |
|---|---|
| Sources for every claim | the CLAUDE.md rule, `research.md` |
| Hook first, re-hooks | `/story-loop` |
| Size, text placement inside the safe area | master Phase 2 (`review` v2, 1b text audit, `short/safe.js`) |
| Volume, true peak, silence | master Phase 2 (1d) |
| Frozen frames, dead air | `review.mjs` today, plus master Phase 2 (1c single-frame pops) |
| Music timed to the cut | master Phase 4 |
| Sound effects on screen events | master Phase 5 |
| Moves on the beat | master Phase 6 |
| Cold reviewer | master Phase 7 |

This plan adds what's left: the crew skill, the loop seam, the cover in a grid, a 2D character rig, a 2D layered world with a camera, and looks as packs.

## Where the engine is today (2026-12-05)

- `/make-video` is the only end-to-end skill, and it's tied to Katha Shankh (Hindi, Kathputli, 8–12 min films).
- TheCodeShinobi Shorts are made by hand with `short/v3.js`, `short/rig.js` (isometric line art) and `kit3d/`.
- Characters exist only as Kathputli puppets in `engine/src/cast/` (one file per character, no shared set of expressions).
- The camera is `camera.js` + `moves.js`. There's no layered world with depth for 2D scenes.
- `review.mjs` checks the opening, dead air and the end hold. It doesn't check that the last frame flows into the first.
- There's no cover step. Thumbnails are made by hand in `assets/`.
- A look is a `styles/<name>/` folder (only `tholu` so far) plus `channels/<id>/brand.json`.

## Global constraints

- Same as the master plan: no new npm dependencies, deterministic frames, voice sync wins, `npm test` stays green, one commit per part.
- The owner approves the script before voice or render (`AWAITING APPROVAL` in `brief.md`, then stop). The crew never skips this gate.
- Never upload or post. The crew stops at `out/video.mp4`, `out/cover.png` and `publish.md`.
- Every character, world and look is drawn fresh for our channels. Nothing is traced from another channel.
- CodeShinobi keeps its rules (no code on screen, Indigo/persimmon).

## Order

| Part | What | Size | Needs |
|---|---|---|---|
| A | `/crew` skill: six roles with a check between each | medium | nothing; it calls the engine as it is |
| B | Loop seam check and the cover in a profile grid | small | nothing |
| C | 2D character rig: expressions, blinks, poses | medium | owner picks the first character's channel |
| D | Layered world and camera for 2D scenes | medium | C, for the stall-and-character test scene |
| E | Looks as packs | medium | C and D; owner picks the first look |

You can do A and B now. C to E wait on decision Q1.

---

## Part A: `/crew` skill

`.claude/skills/crew/SKILL.md`. It works for any channel and reads the channel's rules from `channels/<id>/channel.md` and `brand.json`. `/make-video` stays as it is for Katha Shankh films.

Each role writes one file and the next role reads it. A role that finds a problem sends the work back one step, at most twice, then stops and asks the owner.

| Role | Writes | Checks before handing on |
|---|---|---|
| Director | `brief.md`: idea, the one picture, hook, length, look, mood | the idea fits `channel.md`'s promise and hard rules |
| Fact-checker | `research.md`: claims with dated sources, saved under `assets/sources/` | every on-screen claim has a source; anything unsourced is cut |
| Writer | `script.md` through `/story-loop` | **stop: `AWAITING APPROVAL`** |
| Artist | `scenes.json`, then `still` frames at each beat | stills are read against the brand (palette, safe box, type sizes) |
| Composer | `out/music.json` (master Phase 4), sound effects (master Phase 5) once they exist | every cue is approved in `cues.json` |
| Editor | `voice` → `render` → `mix` | `review` has no hard failures |
| QA | `out/review.json`, `review.jpg`, cover, `publish.md` | **stop: owner watches the cut** |

- [ ] Write the skill. It starts a video with `engine/bin/new.sh <channel> short <slug> "<title>"`.
- [ ] A `crew.log.md` in the video folder: one line per hand-off (role, file, pass or the reason it went back), so the owner can see what happened.
- [ ] Dry run on a CodeShinobi idea from `channels/thecodeshinobi/ideas.md`, up to the approval gate.

**Done when:** one Short goes from an idea to `AWAITING APPROVAL`, and after approval to a reviewed `video.mp4`, with only the owner's two approvals in between.

## Part B: Loop seam and cover

### B1. Loop seam

- [ ] `review --short --loop`: compare the last frame with the first frame (same grey 270 px measure as `measureDiffs`). Report the change as a number, and warn when it's above a limit set from two test videos: one made to loop and one that doesn't.
- [ ] `scenes.json` may set `"loop": true`. Then `validate` checks that the last scene ends on the same layout as the first, and `review` runs the loop check without the flag.
- [ ] Loops and the 1 s end hold don't mix: with `loop: true` the end hold check is skipped.

### B2. Cover in a grid

- [ ] `cli.mjs cover <slug> [--at 1.2]`: a still at a time, or at the `poster` scene, written to `out/cover.png` at 1080 × 1920.
- [ ] `out/cover-grid.jpg`: the new cover next to the covers of the channel's last five Shorts (read from their `out/cover.png`), cropped the way a profile grid crops them, so the owner can see whether it stands out.
- [ ] Test: the crop on a known frame matches a stored sample.

## Part C: 2D character rig

A character is data plus parts, not one file of drawing code per character like `cast/`.

- [ ] `engine/src/rig2d/` with a character format: parts (body, eyes, mouth, brows, arms) as SVG groups, pivots for each part, and named expressions (`curious`, `surprised`, `pleased`, `worried`) as part poses.
- [ ] Blinks: seeded from the scene id, 2–5 s apart, 0.12 s long, and never during an expression change. Deterministic per frame.
- [ ] Expression changes anchored to words, like every other move (`{"face": "surprised", "at": "thirteen"}`), using the channel's motion profile in `kit/motion.js`.
- [ ] Mouth flaps from voice loudness, only when the character is the one speaking.
- [ ] One test character for the channel chosen in Q1, drawn new.
- [ ] Tests: same `t` gives the same frame; blink times are the same on every render.

## Part D: Layered world and camera

- [ ] `engine/src/world2d.js`: a scene is a list of layers, each with a depth. The camera's pan and zoom move far layers less than near ones.
- [ ] Camera moves reuse `moves.js` and the easings in `kit/motion.js`: `glide`, `zoom`, `settle`.
- [ ] One test scene: a backdrop, a middle layer, a front prop and a Part C character, with a glide and a settle.
- [ ] `review` on the test scene passes opening and dead air.

## Part E: Looks as packs

A look is palette, line, texture, type, motion profile and sound kit together, so the crew can switch looks without touching scene code.

- [ ] `styles/<look>/look.json` beside the drawing code: palette roles, stroke, grain, font roles, motion profile name, sound kit name. `brand.json` names its look.
- [ ] Port `tholu` to the format first, so nothing changes for Katha Shankh.
- [ ] Add the first new look chosen in Q2. Pixel look rules if it's chosen: integer scale, snapping to the pixel grid, no smoothing, sprite blinks.

---

## Open questions for the owner

| # | Question | Why it matters |
|---|---|---|
| Q1 | Which channel gets the first animated-character Short: TheCodeShinobi, Katha Shankh, or a new channel (for example a science one)? | Sets the character, look and voice for Parts C to E. A new channel starts in `channels.json`. |
| Q2 | Which look first? | Pixel art is what the source channel is known for. Picking a different look makes our shorts easier to tell apart. |
| Q3 | Should the crew also write the voice-over, or is it music and on-screen words only, like the source channel? | Music-only Shorts skip `voice` and change how timings are anchored (to beats instead of words). |

## Risks

- **Looking like a copy.** Pixel science Shorts with chiptune music are a recognisable niche. Q2 and drawing every character fresh are the protection.
- **Fake numbers.** The page's view counts are their claims. Nothing in this plan depends on them.
- **Too many moving parts.** Part A only calls commands that exist. Each new role step lands only when its engine part has landed.
