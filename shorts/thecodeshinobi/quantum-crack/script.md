# Script v3: an AI found a crack in post-quantum encryption (longer, spoken like a person, 2026-12-12)

Channel: thecodeshinobi · Topic: an AI found a crack in post-quantum encryption; the NSA says move faster anyway · Goal: follow · Length: about 57 s
Mode: buzzing. Angle: story. Shape: news-twist (two facts that clash). 203 words, 10 lines, about 57 s at the voice's 214 wpm. v1 (2026-12-07) and v2 (2026-12-09, 124 words, about 35 s) are in `drafts/`. Same facts as v2, nothing new. Status: APPROVED by the owner, 2026-12-12
Verdict line: 9
Verdict (one sentence): nothing is broken today, but the warning is real, so the move to the new locks stays on schedule.

Why v3: v2 was 35 s of clipped fragments. v3 explains in whole sentences, with the feelings the facts carry: unease at the crack, confusion at the NSA's reaction, steadiness from the panel, a chill at "already collecting", then calm.

Hook (triple): context "An AI just found a crack in post-quantum encryption, the math built to survive quantum computers." (line 1) · lean "That alone is unsettling." (line 2) · snapback "the NSA told national security systems to move to it, and faster." (lines 2-3). On-screen text: "AI found a crack. NSA says: faster." Visual: a padlock, the crack drawn by an "AI" chip.

| # | spoken line | picture | source and date |
|---|---|---|---|
| 1 | An AI just found a crack in post-quantum encryption, the math built to survive quantum computers. | a padlock, an "AI" chip draws a crack | Scientific American 2026-11-30; The Quantum Insider 2026-11-30 |
| 2 | That alone is unsettling. But two days later, the NSA told national security systems to move to it, and faster. | the crack card, then the NSA card slams in under it; an arrow back to the crack | Breaking Defense 2026-12-02; Quantum Computing Report 2026-12-02 (advisory is for national security systems) |
| 3 | Sounds backwards, right? | arrows turn into the crack, "?" |  |
| 4 | The crack is in a lattice problem. Picture a huge field of dots, with a secret hiding at the one closest to a target. That puzzle keeps the lock hard to pick. | lock dissolves to dots, a target, the nearest dot is the secret | Scientific American 2026-11-30; NIST FIPS 203 2024-08-13 |
| 5 | The attack solves it faster than any known method, but only at sizes far bigger than anything we use, and only with a quantum computer. | a size ruler: 256 today, the attack's zone far right, "+ needs a quantum computer" | Trail of Bits 2026-12-01; MIT Technology Review 2026-12-01; The Block 2026-12-01 ("dramatically slower" at real key sizes) |
| 6 | A panel of 21 experts reviewed it and said the attack "falls far short of compromising the current NIST standards." | 21 dots, the verdict phrase set big | Cryptography Incident Review Group via MIT Technology Review 2026-12-01 |
| 7 | They still said keep migrating, and expect the attack to get better. Anthropic itself says it lowers its long-term confidence in this kind of math. | the zone slides closer, a gap stays; "keep migrating" | CIRG via SecurityWeek 2026-12-01 ("reasonable to expect that the attack will be improved"); Anthropic via MIT Technology Review 2026-12-01 ("lower our long-term confidence in structured lattices") |
| 8 | So why the hurry? Attackers can save encrypted traffic today and read it once quantum computers arrive, and the NSA says they are already collecting it. | envelopes into a vault, a clock sweeps, locks open | NSA press release 2026-12-02 via dev.to 2026-12-03 ("already collecting encrypted information to decrypt once the capabilities become available"); Quantum Computing Report 2026-12-02 |
| 9 | Nothing is broken today, and the 2027 date for new national security systems was already set. The warning is real, so the move stays on schedule. | the 2027 gate already standing, systems run to it | PQC Handbook 2026-12-02 ("dates are unchanged"); SITG Consulting 2026-12-03 ("No new date"); Encryption Consulting 2026-12-03 |
| 10 | Follow, and I'll tell you when a crack is real. | CTA |  |

## What changed from v2
- Whole sentences and a human beat ("That alone is unsettling." "Sounds backwards, right?" "So why the hurry?") instead of fragments. No staged "The result?" questions, no "not X but Y", no dashes in speech.
- Line 4 is the double tap in a picture: the expert word ("lattice problem") then the plain one (dots, a target, a hidden secret).
- Line 6: "21 experts" (research.md says 21 experts), not "21 cryptographers".
- Line 7 now carries the panel's advice (keep migrating) and Anthropic's own doubt about this kind of math, so the middle is not only "it is fine".
- Line 8 says the NSA says attackers are "already collecting" traffic (its press release), which gives the emotional turn.
- Line 9 keeps v2's reasoning but says the verdict in one breath: nothing broken, the 2027 date was already set, the warning is real.
- Line 2 says "move to it, and faster": "it" is post-quantum encryption from line 1.

## Open points
- v3 is about 22 s longer than the approved v2 voice (34.6 s). The voice, hybrid draft, shots and motion are all for v2 and are stale: voice needs a new take (about 1,200 characters, ElevenLabs credits on your yes), then shots, motion, render.
- Quotes still come through outlets; no primary source (Anthropic papers, cirg.org, the NSA PDF) was read.
- Line 8: "already collecting" is the NSA's press-release wording via dev.to; Quantum Computing Report and Encryption Consulting differ on whether the advisory itself uses "harvest now, decrypt later", which the line avoids.
- Line 6: the panel statement is dated Dec 1 by MIT TR; The Block and SecurityWeek disagree on Sunday or Monday (probably two events).
