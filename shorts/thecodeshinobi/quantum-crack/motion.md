# Motion: quantum-crack (script v3)

Made with `/motion`. Plan: `motion.json` (18 shots, passes `engines/motion/check.mjs`). Preview: `out/motion-preview/preview.mp4` (all 18 shots, no sound; word times estimated from the shot spans, the render uses the real ones in `timings.json`, which the voice build already wrote for 18 shots). Frame sheets checked by eye for every shot.

| # | line | recipe | on word → element: from → (ease, frames) | alive on hold | hold | join |
|---|---|---|---|---|---|---|
| 1 | 1 | spotlight-hero-card | AI → .page: (glide, 24 f); crack → .hero: (snapSettle, 11 f); crack in post-quantum encryption → .say: from {"y": 0.06} (softLand, 12 f) | ground grid drifts 1 px/f | 1.0 | cover |
| 2 | 1 | scan-bracket-sweep | math → .doc: from {"scale": 1.06} (softLand, 12 f); built → .br: from {"scale": 1.15} (glide, 10 f); survive → .scan: from {"y": -0.1} (cruise, 30 f); quantum → .db p.lit: (step, 1 f) | the scan light keeps passing slowly | 1.0 | cut |
| 3 | 2 | timeline-travel | alone → .ax: from {"x": 0.11} (glide, 30 f); days later → .tk:nth-child(6): from {"x": 0.03} (softLand, 12 f) | ground grid drifts 1 px/f | 1.0 | cut |
| 4 | 2 | timeline-travel | told → .ax: from {"x": 0.093} (glide, 30 f); security → .tk:nth-child(6) .tc: from {"y": 0.06} (softLand, 12 f); faster → .gap: from {"scale": 1.15} (snapSettle, 8 f) | ground grid drifts 1 px/f | 1.0 | cut |
| 5 | 3 | card-flip-reveal | Sounds → .tk:nth-child(6) .tc: from {"ry": -90} (softLand, 20 f); backwards → .arc: (softLand, 8 f) | ground grid drifts 1 px/f | 1.0 | cut |
| 6 | 4 | doc-park-left-pill-deal | crack → .fips: from {"scale": 1.12} (snapSettle, 11 f); lattice → .fips: (glide, 18 f); problem Picture a huge → .pills b: from {"y": 0.04} (glide, 10 f) | ground grid drifts 1 px/f | 1.0 | cut |
| 7 | 4 | draw-svg-trace | field → svg.lat[data-bg] line: (softLand, 40 f); hiding at → svg.lat:not([data-bg]) > circle…: (softLand, 8 f) | the lattice drifts 1 px/f | 1.0 | cut |
| 8 | 4 | draw-svg-trace | closest → svg.lat:not([data-bg]) > line, …: (softLand, 8 f); target → svg.lat:not([data-bg]) > text:n…: from {"x": 0.03} (softLand, 12 f) | the lattice drifts 1 px/f | 1.5 | cut |
| 9 | 5 | chart-live-moves | attack → .post: from {"y": 0.04} (softLand, 12 f); sizes → .zone: from {"x": 0.55} (glide, 30 f); bigger than anything → .zone b: from {"y": 0.02} (softLand, 12 f) | the post line creeps 1 px/f | 1.0 | cut |
| 10 | 5 | title-demote-to-label | only → .tg: from {"scale": 1.5, "y": 0.03} (glide, 18 f); quantum → .atk: from {"y": 0.03} (softLand, 12 f) | none: the tag is read | 1.0 | cut |
| 11 | 6 | marker-underline-title | 21 → .dots i: from {"y": 0.02} (softLand, 6 f); panel → .quote: from {"y": 0.06} (softLand, 12 f); falls → .mu: (softLand, 10 f) | none: the quote is read | 1.5 | cut |
| 12 | 7 | brace-expand | migrating → .pillm: from {"y": 0.03} (softLand, 12 f); expect → .zone:not(.ghostz): from {"x": 0.21} (glide, 24 f); expect → .ghostz: from {"y": 0.02} (softLand, 12 f); get better → .rgap: (softLand, 8 f) | the ghost zone drifts 1 px/f | 1.0 | cut |
| 13 | 7 | document-typewriter-reveal | Anthropic → .who: from {"y": 0.03} (softLand, 12 f); lowers → .quote: from {"y": 0.06} (softLand, 12 f); confidence → .quote .leak: from {"scale": 1.15} (snapSettle, 11 f) | none: the quote is read | 1.5 | cut |
| 14 | 8 | research-card-stack-scroll | Attackers → .sw:nth-child(-n+3): from {"y": -0.02, "scale": 0.94} (softLand, 6 f); today → .sw:nth-child(n+4): from {"y": -0.02, "scale": 0.94} (softLand, 6 f); quantum computers arrive → .badge: from {"y": 0.02} (softLand, 12 f) | ground grid slides down 1 px/f under the stack | 1.0 | cut |
| 15 | 8 | paper-title-card | NSA → .quote: from {"y": 0.06} (softLand, 12 f); says → .who: from {"y": 0.03} (softLand, 12 f); collecting → .mu: (softLand, 10 f) | none: the quote is read | 1.0 | cut |
| 16 | 9 | timeline-travel | Nothing → .axw: from {"scale": 2} (accelExit, 17 f); broken → .tk.dim: (softInOut, 9 f); 2027 → .tk:nth-child(7) .tc: (snapSettle, 11 f); already set → .gap: from {"scale": 1.15} (snapSettle, 8 f) | ground grid drifts 1 px/f | 1.0 | cut |
| 17 | 9 | timeline-travel | warning → .tk:nth-child(5) .tc: (softInOut, 9 f); on schedule → .gap: from {"scale": 1.15} (snapSettle, 8 f) | ground grid drifts 1 px/f | 1.0 | cut |
| 18 | 10 | logo-shrink-wordmark-lockup | Follow → .star: from {"scale": 5.4} (snapSettle, 30 f); tell → .star: from {"y": 0.05} (glide, 18 f); tell → .wm: from {"x": 0.03} (glide, 10 f); real → .fl: from {"y": 0.03} (softLand, 12 f) | the shuriken turns 0.2 deg/f | 1.2 | end |

## How the shots split the voice
A shot's words end at its last trigger (a multi-word trigger reaches to its last word), so the boundaries are: line 1 after "encryption," (shot 1 ends 2.6 s); line 2 after "later," (5.0 to 7.1 s, then 7.1 to 10.6 s); line 4 after "huge" (the FIPS card holds until the dots begin on "field"), then after "at"; line 5 after "anything" (the ruler), then "we use, and only with a quantum computer"; line 7 after "better."; line 8 after "arrive,"; line 9 after "set.". `shots.md` times were updated to these real spans.

## Exceptions
- shot 6: line-bound: the sentence is short, so the hold before the dots begin on "field" is about 0.7 s
- shot 9: the ruler is a built object; its view move travels over 25 % of the frame
- shot 10: the big-then-demote beat (a to b) is played as the tag shrinking from 150 %; the b still is the end state
- shot 14: cards land every 12 f (the card's cadence), wider than the 1-3 f children gap; the "So why the hurry?" re-hook text exists only in still a, so the preview cannot show it (the caption carries it)
- shot 14: the "So why the hurry?" re-hook text is in still `a` only; the caption carries it in the preview.
- shot 6 has about 0.7 s of hold, not 1.0 s: the sentence is short and the dots must begin on "field".
- Punch: one, on shot 17 ("on schedule"), the verdict.

Status: APPROVED by the owner, 2026-12-12
