# Motion: idempotency-payouts

Shots v5 are one 3D world (`assets/3d/world.tpl.html`), so the motion lives in that scene: the camera keys (`K`), the slips' paths (`slipStates`), the counter, the labels and the HUD words. `motion.json` is the plan in the engine's format, and the scene follows it. `sel` names a scene object, not an HTML still, because there are no HTML stills. Word times come from `timings.json` (the voice, 60.2 s).

House rules applied in the scene (replacing the hand-picked cubic in-out curves of the shots test):
- Eases from `engines/motion/eases.mjs`, the same math copied into the page:
  - camera pushes, slip flights and the bill use `glide`;
  - pulls use `accelExit`;
  - a slip landing on the spike uses `softLand`;
  - the check ring and the money count use `cruise`, and the count goes up in steps of $10 over 9 f;
  - labels rise 30 px with `softLand` over 8 f, 2 f before their word.
- Joins: cuts on the word for most shot changes. Travels only at story turns: into the phone for the code (17.2 s), riding with the slip over the wall (25.9 s), and the saved answer back to the phone (40.25 s). The full-screen words cover the world.
- The SELLER shake on +$80 is removed (calm body): the leak colour and the count carry it.
- One punch: the verdict poster lands from 106 % (`snapSettle`, 11 f) on "reuse".
- The end mark stamps from 350 % (`snapSettle`, 18 f) on "Follow,".
- The caption, source line, chapter label and corner mark never move.
- Fixed from the shots test: the camera no longer passes inside the wall at 26-27 s. It rides higher, over it.

| # | line | recipe | on word → element: from → (ease, frames) | alive on hold | hold | join |
|---|---|---|---|---|---|---|
| 01 | 1 | glow-flyline-moves | "pays" → slip leaves the phone, through the slot, onto the spike from x -0.2 (glide, 42 f)<br>"money" → bill flies desk to SELLER; count steps 0→40 from x -0.1 (glide, 14 f)<br>"reply?" → reply heads back and tears at the wall, "✕ lost" to y 0.1 (glide, 27 f) | camera drifts ~1 px/f | 1.0 s | cut |
| 02 | 2 | crash-zoom-punch | "So..." → crash zoom into the phone from scale 0.85 (glide, 6 f)<br>"can't" → spinner replaced by a giant "?" (step, 1 f) | spinner turns | 1.0 s | cut |
| 03 | 2 | slam-entrance-moves | "tries" → try 2 comes through the slot and is speared from x -0.2 (glide, 33 f)<br>"twice." → SELLER counts 40→80 in steps, leak colour (cruise, 9 f) | camera drifts ~1 px/f | 1.0 s | cover |
| 04 | 3 | blur-slide | "fix" → camera pulls up, world fogs out to y -0.2 (accelExit, 13 f)<br>"idempotency." → word sharpens from blur from y 0.06 (softLand, 12 f) | camera drifts ~1 px/f | 1.0 s | cut |
| 05 | 3 | pill-slot-cycle | "five" → five slips go over; all land as one (glide, 30 f)<br>"result." → "×5 → paid once" rises in from y 0.02 (softLand, 8 f)<br>"code," → travel into the phone from x -0.3 (glide, 24 f)<br>"receipt" → key chip on the phone from y 0.03 (softLand, 12 f) | camera drifts ~1 px/f | 1.0 s | travel |
| 06 | 4 | row-embed | "makes" → push into the screen from scale 0.85 (glide, 18 f)<br>"key" → hex scrambles and settles on 7f3a (step, 1 f)<br>"sends" → pull back to scale 0.85 (accelExit, 13 f)<br>"same" → tries 1-3 fill, each with 7f3a (step, 1 f) | camera drifts ~1 px/f | 1.0 s | travel |
| 07 | 5 | steep-tilt-glide | "Then" → camera rides with the slip up over the wall from x -0.5 (glide, 45 f)<br>"server," → camera settles on the server desk from x -0.2 (glide, 21 f)<br>"checks" → ring runs down the spike, reading each slip from y -0.1 (cruise, 57 f)<br>"seen" → "seen 7f3a?" rises in from y 0.02 (softLand, 8 f) | ring passes down the spike | 1.0 s | carry:slip-1 |
| 08 | 5 | row-embed | "No?" → "not here" from y 0.02 (softLand, 8 f)<br>"pays," → bill to SELLER; count 0→40 from x -0.1 (glide, 14 f)<br>"down" → "paid ✓" stamped, then speared from y -0.05 (softLand, 15 f) | camera drifts ~1 px/f | 1.0 s | carry:slip-1 |
| 09 | 6 | fui-hud-moves | "So" → reply tears at the wall again to y 0.1 (glide, 27 f)<br>"retry" → try 2 comes through to the desk from x -0.2 (glide, 40 f)<br>"oh," → push to the two chips; ring stops at 7f3a, line joins them from scale 0.85 (glide, 12 f) | halo on the matched chips | 1.0 s | cut |
| 10 | 6 | glow-flyline-moves | "sends" → pull back to scale 0.85 (accelExit, 13 f)<br>"saved" → copy of the saved slip flies back through the slot; phone shows Paid ✓ to x -0.2 (glide, 34 f) | camera drifts ~1 px/f | 1.0 s | cut |
| 11 | 7 | crash-zoom-punch | "inside" → uuid() moves inside the loop, boxed (step, 1 f)<br>"brand" → try 2 gets b91c (leak) (step, 1 f) | none: the code must be read | 1.0 s | cut |
| 12 | 7 | slam-entrance-moves | "seen" → push to the two chips: b91c ≠ 7f3a from scale 0.85 (glide, 10 f)<br>"pays" → pull back to scale 0.85 (accelExit, 13 f)<br>"again." → SELLER counts 40→80, leak colour (cruise, 9 f) | camera drifts ~1 px/f | 1.0 s | cut |
| 13 | 8 | outline-word-fill | "once," → key = uuid() back above the loop (step, 1 f)<br>"reuse" → "Key once. Reuse it." covers the world, lands from 106 % from scale 1.06 (snapSettle, 11 f) | camera drifts behind the poster | 1.0 s | cut · **punch** |
| 14 | 9 | speed-ramp-freeze | "two" → two slips with 7f3a come through together from x -0.2 (glide, 30 f)<br>"same" → two rings run down the spike at once, both "not here" from y -0.1 (cruise, 22 f)<br>"second." → the world freezes (step, 1 f)<br>"Follow," → shuriken stamp from 350 % from scale 3.5 (snapSettle, 18 f) | none: frozen frame, then the end stamp | 1.2 s | end |

## Exceptions
- s07: the camera rides with the slip over the wall for about 2.2 s, longer than a 0.6-1 s travel, because following the request is the point of the chapter.
- All shots: `sel` names a 3D scene object (no HTML still), and `engines/motion/preview.mjs` does not apply. The preview is the 3D render itself: `out/motion-preview/preview.mp4`, which is `out/3d/world-voice.mp4` with the voice.

`node engines/motion/check.mjs motion.json`: ok, 14 shots.

Status: APPROVED (owner, 2026-12-15)
