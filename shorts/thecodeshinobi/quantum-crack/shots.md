# Shots: quantum-crack (script v3)

Direction 1: the real pages and dates (owner pick, 2026-12-12; see `directions.md`). Theme: indigo. Stills: `out/stills/` (two keyframes per shot, 36 frames) and `out/stills/board.png`; drawn by `assets/shots.py`. Every frame passed the frame check (text ≥28 px, inside the safe box x 120-888 y 288-1248, ≤1 leak item). Times are the real shot spans from `timings.json` (voice v4, 56.1 s), set by the motion engine's word split; they replace the first estimates.

Chapters (ground: odd asanoha, even kage): 01 The crack (L1) · 02 The rush (L2-3) · 03 The lock (L4-5) · 04 The panel (L6-7) · 05 What it means (L8-10).

Through-line: the timeline (2012 → 2030) leads in shots 3, 4, 5, 16 and 17: the script turns on dates five times.

| # | line(s) | time | chapter | on screen (the real thing) | source and date | recipe: a → b | hold | leak |
|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 0.0–2.6 | 01 The crack | the week's real headlines as cards; the SciAm one lifts | SciAm 2026-11-30; BD 2026-12-02; NIST FIPS 203 2024-08-13 | spotlight-hero-card: light finds the SciAm card on a dim page → card lifts, "A crack, confirmed by cryptographers" | 1.0 s | "crack" |
| 2 | 1 | 2.6–5.0 | 01 | SciAm's own sentence, set as text | SciAm 2026-11-30 | scan-bracket-sweep: brackets frame the paragraph, scan reads → claim line bold and held | 1.0 s | none |
| 3 | 2 | 5.0–7.1 | 02 The rush | the crack card on the timeline | SciAm 2026-11-30 | timeline-travel: sprint → crack card held ("That alone is unsettling.") | 1.0 s | the crack card |
| 4 | 2 | 7.1–10.6 | 02 | timeline: NOV 30 crack, DEC 2 NSA "immediately accelerate", "+2 days" | BD 2026-12-02; QCR 2026-12-02 (national security systems) | timeline-travel: sprint on → brake on Dec 2, "+2 days" | 1.2 s | the crack card |
| 5 | 3 | 10.6–11.7 | 02 | the NSA card turns over to what it points at | BD 2026-12-02 | card-flip-reveal: Dec 2 card mid-turn → back face "move to the cracked one", an arc back to Nov 30 | 0.8 s (line is 0.9 s) | the crack card |
| 6 | 4 | 11.7–14.0 | 03 The lock | FIPS 203's real title | NIST FIPS 203 2024-08-13; SciAm 2026-11-30 | doc-park-left-pill-deal: title card full → parks small, pills deal: lattice problem, from 2012, under the new standard | 1.0 s | none |
| 7 | 4 | 14.1–15.9 | 03 | a field of dots, a target ringed (plain-words half of the double tap) | plain-words repeat of the lattice problem | draw-svg-trace: lattice half drawn → fully drawn, target ringed | 0.8 s | none |
| 8 | 4 | 15.9–19.4 | 03 | the dot nearest the target is the secret | plain-words repeat of the lattice problem | draw-svg-trace: target ringed → line to the nearest dot, "the secret" | 1.5 s | none |
| 9 | 5 | 19.4–23.8 | 03 | a size ruler: 256 (degree today) far left, the attack's zone far right; order only | Trail of Bits 2026-12-01 (degree 256); MIT TR 2026-12-01 | chart-live-moves: close to 256, zone off-frame → whole run in view, zone far right | 1.0 s | none |
| 10 | 5 | 23.8–25.9 | 03 | the condition, big | SciAm 2026-11-30 | title-demote-to-label: "NEEDS quantum computer" big → tag on "the new attack" | 0.8 s | "quantum computer", then the tag |
| 11 | 6 | 25.9–31.6 | 04 The panel | the panel statement as text, 21 dots | CIRG via MIT TR 2026-12-01 | marker-underline-title: quote set → marker under "falls far short" | 1.5 s | none |
| 12 | 7 | 31.6–34.7 | 04 | the ruler again: the zone slides left, a ghost stays, a gap bracket "still far"; pill "keep migrating" | CIRG via SecurityWeek 2026-12-01 ("reasonable to expect that the attack will be improved") | brace-expand: zone far right → zone slid in, ghost and gap stay | 1.0 s | none |
| 13 | 7 | 34.7–38.7 | 04 | Anthropic's own words as text | Anthropic via MIT TR 2026-12-01 ("lower our long-term confidence in structured lattices") | document-typewriter-reveal: quote typing → full quote, "confidence" lit | 1.5 s | "confidence" |
| 14 | 8 | 38.7–43.8 | 05 What it means | "So why the hurry?", then captured sessions stacking up, unread (illustrative, labelled) | NSA via BD 2026-12-02 | research-card-stack-scroll: 3 cards → 6, only the top sharp | 1.0 s | none |
| 15 | 8 | 43.8–46.1 | 05 | the NSA's own words as text | NSA press release 2026-12-02 via dev.to 2026-12-03 | paper-title-card: quote set → marker under "already collecting" | 1.0 s | none |
| 16 | 9 | 46.1–51.4 | 05 | the whole timeline, 2027 lit, "already set" | SciAm 2026-11-30; PQC Handbook 2026-12-02; SITG 2026-12-03 | timeline-travel (pull back): whole run → Nov 30 dims, 2027 takes the leak | 1.5 s | the 2027 card |
| 17 | 9 | 51.4–54.1 | 05 | the warning card lit, then "on schedule" | PQC Handbook 2026-12-02 ("dates are unchanged") | timeline-travel: warning lit → both held, "on schedule" | 1.0 s | the warning card, then the 2027 card |
| 18 | 10 | 54.1–57.2 | 05 | the mark, then the wordmark | none (CTA) | logo-shrink-wordmark-lockup: big shuriken → shrinks and locks up with THE CODE SHINOBI | 1.0 s | none |

## Exceptions and open questions
- EXCEPTION (shots 7-8): no artefact exists for "a field of dots, a secret nearest a target"; the lattice is drawn, labelled as a plain-words repeat.
- EXCEPTION (shots 9, 12): the ruler is a built object. The sources give "degree 256" and "far larger", no numbers for the attack; the ruler shows order only. Shot 12 reuses it as a second through-line (sizes and the gap).
- EXCEPTION (shot 14): no artefact for "saving encrypted traffic"; the sessions are drawn and labelled ILLUSTRATIVE.
- OPEN: shot 6's pill "from 2012" is not spoken in v3 (SciAm says a 14-year-old problem); keep it as a sourced fact or drop it.
- OPEN: shot 5 holds 0.8 s because the line is 0.9 s ("Sounds backwards, right?"); the next shot starts at 11.7 s.
- OPEN: the voice's per-shot keys are not written until `/motion` is redone for these 18 shots.

Status: APPROVED by the owner, 2026-12-12 (open points: shot 6 "from 2012" pill, shot 5 hold of 0.8 s)
