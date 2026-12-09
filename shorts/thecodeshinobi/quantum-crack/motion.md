# Motion: quantum-crack

Made with `/motion` (engines/motion) from the approved `shots.md` (13 shots). Machine copy: `motion.json`; `node engines/motion/check.mjs shorts/thecodeshinobi/quantum-crack/motion.json` passes.

House rules: text lands 2 f before its word; elements arrive by moving (fade only as a 4-6 f helper), nothing grows from zero, nothing flies across the frame; holds ≥ 1.0 s with one living thing; no overshoot (card springs swapped for house eases); no crossfades; one punch, on the verdict; the caption, source line, chapter label and corner mark never move. Distances: share of frame height (↑↓) or width (←→). Eases: `engines/motion/eases.mjs`.

| # | recipe | on word → element: how it travels (ease, frames) | alive on the hold | hold | join |
|---|---|---|---|---|---|
| 1 | spotlight-hero-card | **AI** → spotlight sweeps in 3 stops, locks on the SciAm card; the other cards dim to 55 % (glide 24) · **crack** → card lifts toward camera from 88 % (snapSettle 11); "A crack, confirmed…" rises 6 % (softLand 12, fade 5) | grid drifts, behind at half speed | 1.0 | cover |
| 2 | scan-bracket-sweep | **encryption** → paragraph sheet comes down from 106 % (softLand 12); four corner brackets close in from 115 %, 2-1-2 f apart (glide 10) · **survive** → scan line reads down (cruise 30) · **quantum** → claim line bold, the rest dims (step) | scan light keeps passing | 1.0 | cut |
| 3 | timeline-travel | **Two** → Nov 30 card stands up 6 % from its tick (softLand 12) · **later** → sprint and brake to Dec 2, grid at half speed (glide 36) · **NSA** → Dec 2 card stands up 6 % · **Faster** → "+2 days" comes down from 115 % (snapSettle 8) | grid drifts | 1.2 | carry the Dec 2 card |
| 4 | card-flip-reveal | **Sounds** → Dec 2 card turns over, 4 f wind-up, no spring (softLand 20) · **backwards** → arc draws back to Nov 30 (softLand 8) | grid drifts | 1.0 | cut |
| 5 | doc-park-left-pill-deal | **target** → FIPS 203 title comes down from 112 % (snapSettle 11) · **lattice** → title parks up-left to 75 % (glide 18); pill 1 rises 4 % (softLand 12) · **2012** → pill 2 rises 4 % · **standards** → pill 3 rises 4 % | grid drifts | 1.0 | cut |
| 6 | draw-svg-trace | **puzzle** → lattice rows draw in, back rows first, 1-3 f apart (softLand 40) · **lock** → target ringed (softLand 8) · **pick** → line to the nearest point (softLand 8); "the secret" slides in 3 % (softLand 12) | lattice drifts, back rows at half speed | 1.0 | cut |
| 7 | title-demote-to-label | **needs** → "NEEDS" rises 3 % (softLand 12) · **quantum** → "quantum computer" comes down from 115 % in leak (snapSettle 11) | none: read | 1.0 | carry: it shrinks into a tag (26 f) |
| 8 | chart-live-moves | **sizes** → both bars start (cruise 30) · **guessing** → guessing pulls far ahead (cruise 20); "ORDER ONLY" label (step) | guessing bar creeps on | 1.0 | cut |
| 9 | marker-underline-title | **chief** → name line rises 3 % (softLand 12) · **There** → quote rises 6 %, line 2 3 f after line 1 (softLand 12) · **break** → marker underline left to right (softLand 10) | none: the quote is read | 1.5 | cut |
| 10 | research-card-stack-scroll | **Attackers** → session cards drop in every 12 f from 2 % above at 94 %, 1.6 f squash on landing, to 3 (softLand 6) · **today** → to 6, lower cards blur and dim | grid slides down under the stack | 1.0 | cut |
| 11 | timeline-travel | **New** → sprint past Dec 2, grid at half speed (glide 36) · **2027** → hard brake, push to 1.28 (glide 10); 2027 card stands up 6 % in leak (snapSettle 11) | grid drifts | 1.0 | travel |
| 12 | timeline-travel (pull back) | **Nothing** → pull back to the whole run (accelExit 17) · **broke** → Nov 30 card dims to ink (softInOut 9) · **moved** → 2027 takes the leak, **the punch**: 106 % and back (snapSettle 11) | grid drifts | 1.2 | cut |
| 13 | logo-shrink-wordmark-lockup | **Follow** → big shuriken contracts from 540 % to mark size, no overshoot (snapSettle 30) · **tell** → shuriken rises 6 % (glide 18); THE CODE SHINOBI letters slide in 3 %, 1-2 f apart (glide 10) · **real** → tagline rises 3 % (softLand 12) | shuriken turns slowly | 1.2 (end) | - |

Camera: only inside cards (spotlight push, timeline sprints, brakes and the pull-back) plus one travel join (11 → 12). Busy motion only in shots 1-3.

## Exceptions
- Shot 7: `shots.md` asks a 0.8 s hold; held 1.0 s (house minimum).
- Shot 10: cards land every 12 f, the card's own cadence, not the 1-3 f stagger; it is the point of the shot (a pile growing).
- Shot 12: line 9's wording is open. If it becomes "The clock sped up.", the punch moves to **sped**.
- Cards whose own motion springs (card-flip-reveal 194° → 180°, doc-park pills outBack, logo lock-up +6 % brake) run on house eases with no overshoot, so the one punch stays the only bounce in the Short.

Status: APPROVED by the owner, 2026-12-08, after the test render of shots 3, 5 and 13 (out/motion-test/). Line 9 wording still open: re-pick the punch word when it is final.

Preview (2026-12-09): `node engines/motion/preview.mjs shorts/thecodeshinobi/quantum-crack` writes `out/motion-preview/preview.mp4` (all 13 shots, 44 s, silent, word times estimated). Each step's `sel` in motion.json names its element in the still. In the preview, shot 9's underline is a class switch, not drawn left to right. Shot 12's still already reads "The clock sped up." while script.md line 9 says "The deadline moved.", so its caption stays dim until line 9 is settled.

Preview approved by the owner, 2026-12-09 ("Looks right").
