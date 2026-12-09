# Script v2: an AI found a crack in post-quantum encryption (new facts, 2026-12-09)

Mode: buzzing. Angle: story, with a verdict. About 38 s, 10 lines. v1 (approved 2026-12-07) is in `drafts/script-v1-2026-12-07.md`. This version adds what came out Dec 1-3. Status: APPROVED by the owner, 2026-12-09.

Verdict (one sentence): nothing is broken today, but the warning is real, so the move to the new locks stays on schedule.

Each line gets one picture that shows what it says (see `out/rethink/index.html`, the scenes in that file are numbered like the lines).

| # | spoken line | picture | source and date |
|---|---|---|---|
| 1 | An AI just found a crack in the math behind post-quantum encryption. | a padlock, an "AI" chip draws a crack | Scientific American 2026-11-30; The Quantum Insider 2026-11-30 |
| 2 | Two days later, the NSA told government systems to move to it. Faster. | the crowd rushes to the cracked lock | Breaking Defense 2026-12-02; Quantum Computing Report 2026-12-02 |
| 3 | Sounds backwards. | arrows turn into the crack, "?" | |
| 4 | The crack is in a lattice problem, the math puzzle that makes the lock hard to pick. | lock dissolves to dots, target, nearest dot | Scientific American 2026-11-30; NIST FIPS 203 2024-08-13 |
| 5 | But it only wins at sizes far beyond the real locks, and it needs a quantum computer. | a size scale: 256 today, the attack's zone far right | Trail of Bits 2026-12-01; MIT Technology Review 2026-12-01 |
| 6 | A panel of 21 cryptographers: the attack "falls far short of compromising the current NIST standards." | 21 dots, the verdict | Cryptography Incident Review Group via The Block and MIT Technology Review, 2026-12-01 |
| 7 | They also said: expect the attack to get better. | the zone slides closer, a gap stays | CIRG via SecurityWeek 2026-12-01 ("reasonable to expect that the attack will be improved") |
| 8 | So why the rush? Attackers can save encrypted traffic today, and read it once quantum computers arrive. | envelopes into a vault, clock sweeps, locks open | NSA advisory PP-26-4956 via Quantum Computing Report 2026-12-02; NSA press release 2026-12-02 via dev.to 2026-12-03 ("already collecting encrypted information to decrypt once the capabilities become available") |
| 9 | Nothing broke this week. And the 2027 date was already set. | the 2027 gate stands still; systems sprint to it | PQC Handbook 2026-12-02 ("dates are unchanged"); SITG Consulting 2026-12-03 ("No new date"); Encryption Consulting 2026-12-03 |
| 10 | Follow, and I'll tell you when a crack is real. | CTA | |

## Changes from v1 and why
- Line 6: the Rob Joyce RSA quote is gone. SecurityWeek (2026-12-01) says this research does not involve RSA, so the quote confuses. The panel verdict answers "is it real?" directly.
- Line 5: "slower than guessing" (SciAm) became the size gap (Trail of Bits, MIT TR). It is the same fact in a form you can see.
- Line 7 is new: the panel also expects improvement. Without it the Short says "all fine", and the panel did not.
- Line 9: settled 2026-12-09. Four pages agree the advisory sets no new date and 2027 (new national security system purchases) was already set: PQC Handbook, SITG Consulting, dev.to, Encryption Consulting. The NSA PDF itself could not be read (the server refuses automated reads and serves it as a download). The year 2027 was first set is not in any of them, so the Short says only "already set".

## Open points
- "Government systems" in line 2: the advisory is for national security systems (QCR). Say "national security systems" if you want it exact; it is longer to speak.
- Line 8: QCR says the advisory names "harvest now, decrypt later"; Encryption Consulting does not. The line avoids the phrase.
- No Anthropic primary source was read (papers, X post, cirg.org). Quotes come through outlets. Read them before the voice step.
