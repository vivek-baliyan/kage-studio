# Motion: node-event-loop

Plan in `motion.json` (check: ok, 11 shots). Preview: `out/motion-preview/preview.mp4`, about 43.5 s with no sound. Word times are estimated from the `shots.md` time spans until a voice exists.
House profile: snappy and decisive, house eases only, no overshoot. The one punch is on the verdict (shot 10).
The ring is the through-line. On the hold it turns slowly (0.3 deg/f), so the bead keeps running the loop. In the two freeze shots it stops dead.

| # | line | recipe | on word → element: from → (ease, frames) | alive on hold | hold | join |
|---|---|---|---|---|---|---|
| 01 | 1 | spotlight-hero-card | "JavaScript" → doc strip: from y +0.06 (softLand 12) · "thread" → box round "a single JavaScript thread" (step) · "crowd" → 14 users fill round the ring, y +0.02, gaps 1-3 f (glide 10) | ring turns | 1.0 s | cut |
| 02 | 2 | slam-entrance-moves | "slashes" → `////…\n` block: from x −0.2 (snapSettle 11) · "single" → "× 40": y +0.03 (softLand 12) · "freeze" → ring breaks into dashes, users grey (step) · "all" → clocks land on each user (softLand 12, staggered) | none: the frozen loop is the point | 1.0 s | cut |
| 03 | 3 | element-body-moves | "slow" → two exit paths: x −0.03 (softLand 12) · "work" → fetch() rides the top path out (glide 18) · "handed" → readFile() rides the bottom path out (glide 18) | ring turns | 1.0 s | carry:ring |
| 04 | 3 | bezier-source-converge-merge | "off" → two paths open (softLand 12) · "network" → OS box: x +0.05 · "system" → "epoll · kqueue · IOCP" · "files" → pool box: x +0.05 · "threads" → "fs · dns · crypto · zlib" (softLand 12 each) | ring turns | 1.0 s | carry:ring |
| 05 | 4 | draw-svg-trace | "finishes" → done path draws back (softLand 8) · "callback" → callback() comes down onto the bead: y −0.04 (softLand 12) · "bit" → readFile line rises: y +0.05 (softLand 12) · "waiting" → callback underlined (step) | ring turns | 1.0 s | cut |
| 06 | 5 | glow-flyline-moves | "waiter" → waiter label · "passes" → line out (softLand 12) · "order" → ticket rides from the bead toward the kitchen (glide 18) · "kitchen" → kitchen box: x +0.05 (softLand 12) · "next" → the bead moves on (glide 18) | ground drifts | 1.0 s | cut |
| 07 | 6 | tension-camera-moves | "code" → busy callback lands (softLand 12) · "runs" → slow push in, 0.94 → 1 (glide 60) · "busy" → ring breaks (step) · "nobody" → users grey (step) · "else" → "waiting" label · "gets" → 5 requests stack up, gaps 2-3 f (glide 10) · "served" → clocks land (softLand 12, staggered) | none: frozen | 1.0 s | cover |
| 08 | 7 | scan-bracket-sweep | "regex" → the guide's code card: y +0.06 (softLand 12) · "guide" → the guide's warning: y +0.04 (softLand 12) · "slashes" → box round the regex (step) | ground drifts | 1.0 s | cut |
| 09 | 7 | typewriter-moves | "timer" → terminal with the run: y +0.05 (softLand 12) · "ten" → due row, a sliver · "milliseconds" → ran row (softLand 12) · "waited" → ran bar runs out (cruise 24) · "two" → 13819 ms types out (cruise 9) | ground drifts; text still | 1.0 s | cut |
| 10 | 8 | outline-word-fill | "never" → **Never block the loop.** comes down from scale 1.12 (snapSettle 11) + the one 6 % punch · "callback" → pool lands beside the ring · "move" → path to the pool (softLand 12) · "heavy" → heavy work slides into the pool: x −0.2 (glide 18) | small ring turns; verdict still | 1.5 s | cut |
| 11 | 9 | logo-shrink-wordmark-lockup | "Follow" → shuriken stamps down from 350 % (snapSettle 18) | stamp turns 0.15 deg/f | 1.4 s | end |

## Owner changes
- 2026-12-13: motion approved as it was ("motion is fine"), but "some shots are too simple". Shots 04-09 got richer stills, and their steps were redone to the same house rules. The earlier plan is in `drafts/motion-v1.json`.

## Exceptions
- Shot 03: the two chips travel up to 0.36 of the frame (over the 0.25 limit). They ride their paths out of the ring, and that path is the point of the shot.
- The boxes in shots 01 and 08 appear in one frame on their word, and are not drawn on. Drawing a clip over the box hid the boxed words, the very words the box points at.
- Dashed paths (03, 04, 06, 10) slide in rather than draw, so they keep their dashes. Only the solid return path in shot 05 draws.
- Shot 07's chip reads "busy callback" from the moment it lands on "code". The keyframes differ in wording ("your code" → "busy callback"); the runtime can't swap text and move the chip in the same step.

## Changes to the approved stills (no visual change except one)
- The stills now carry class names (ring, users, bead, chips, labels), so motion can move them.
- Waiting users are greyed with a mix colour instead of opacity, because the runtime overrode the opacity.
- Shot 05's end still now shows the return path from the OS box. It was in the start still, and now stays to the end.

## Not checked
- Times are estimates. Every trigger moves to the real word once `timings.json` exists from a voice take, which will cost ElevenLabs credits on your yes.

Status: AWAITING APPROVAL
