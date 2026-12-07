# Motion: quantum-crack

Made with `/motion` (engines/motion) from the approved `shots.md` (13 shots). Machine copy: `motion.json`; `node engines/motion/check.mjs shorts/thecodeshinobi/quantum-crack/motion.json` passes.

House rules: text lands 2 f before its word; holds ≥ 1.0 s with a 1 px/f drift; no overshoot (card springs swapped for house eases); no crossfades; one punch, on the verdict; the caption, source line, chapter label and corner mark never move. Ease names: `engines/motion/eases.mjs`.

| # | line | recipe | on word → what (ease, frames) | hold | join |
|---|---|---|---|---|---|
| 1 | 1 | spotlight-hero-card | **AI** → spotlight locks on the SciAm card (glide 24) · **crack** → card lifts, "crack" in leak (snapSettle 11) | 1.0 | cover |
| 2 | 1 | scan-bracket-sweep | **encryption** → corner brackets drop (glide 10, 1-2 f apart) · **survive** → scan line reads down (cruise 30) · **quantum** → claim line bold (step) | 1.0 | cut |
| 3 | 2 | timeline-travel | **Two** → Nov 30 card stands up (softLand 12) · **later** → sprint and brake to Dec 2 (glide 36) · **NSA** → Dec 2 card up (softLand 12) · **Faster** → "+2 days" (step) | 1.2 | carry the Dec 2 card |
| 4 | 3 | card-flip-reveal | **Sounds** → Dec 2 card turns over, no spring (softLand 20) · **backwards** → arc back to Nov 30 (softLand 8) | 1.0 | cut |
| 5 | 4 | doc-park-left-pill-deal | **target** → FIPS 203 title full (snapSettle 11) · **lattice** → title parks left, pill 1 (softLand 12) · **2012** → pill 2 · **standards** → pill 3 | 1.0 | cut |
| 6 | 4 | draw-svg-trace | **puzzle** → lattice draws in (softLand 40) · **lock** → target ringed (softLand 8) · **pick** → line to nearest point, "the secret" (softLand 8) | 1.0 | cut |
| 7 | 5 | title-demote-to-label | **quantum** → "NEEDS quantum computer" lands big (snapSettle 11) | 1.0 | carry: it demotes to a tag (26 f) |
| 8 | 5 | chart-live-moves | **sizes** → both bars start (cruise 30) · **guessing** → guessing pulls ahead (cruise 20), "ORDER ONLY" label (step) | 1.0 | cut |
| 9 | 6 | marker-underline-title | **simply** → quote arrives (softLand 12) · **break** → marker under "break of RSA" (softLand 10) | 1.5 | cut |
| 10 | 7 | research-card-stack-scroll | **Attackers** → session cards drop every 12 f, to 3 (softLand 6) · **today** → to 6, lower cards blur (softLand 6) | 1.0 | cut |
| 11 | 8 | timeline-travel | **New** → sprint past Dec 2 (glide 36) · **2027** → brake, push 1.28 (glide 10), 2027 card up in leak (snapSettle 11) | 1.0 | travel |
| 12 | 9 | timeline-travel (pull back) | **Nothing** → pull back to the whole run (accelExit 17) · **broke** → Nov 30 dims (softInOut 9) · **moved** → 2027 takes the leak, **the punch** (snapSettle 11) | 1.2 | cut |
| 13 | 10 | logo-shrink-wordmark-lockup | **Follow** → shuriken contracts 5.4 → 1, no overshoot (snapSettle 30) · **tell** → wordmark letters slide in (glide 10) | 1.2 (end) | - |

Camera: only inside cards (spotlight push, timeline sprints and brakes) plus one travel join (11 → 12). Busy motion only in shots 1-3.

## Exceptions
- Shot 7: `shots.md` asks a 0.8 s hold; held 1.0 s (house minimum).
- Shot 12: line 9's wording is open. If it becomes "The clock sped up.", the punch moves to **sped**.
- Cards whose own motion springs (card-flip-reveal 194° → 180°, doc-park pills outBack, logo lock-up +6 % brake) run on house eases with no overshoot, so the one punch stays the only bounce in the Short.

Status: AWAITING APPROVAL
