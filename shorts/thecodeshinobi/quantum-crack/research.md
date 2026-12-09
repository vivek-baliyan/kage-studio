# Research: quantum-crack, new since 2026-12-07 (fetched 2026-12-09)

All secondary. Quotes are as printed by the outlet. Primary sources still to read: Anthropic's papers (github.com/anthropics/formal-math, lattices folder, linked from SecurityWeek), Anthropic's X post, cirg.org, the NSA advisory PDF.

## The research
- Anthropic published four lattice-cryptography papers, 2026-11-30. One is a quantum algorithm that solves some problems behind ML-KEM and ML-DSA faster than known methods, but only at very large sizes. (Trail of Bits 2026-12-01; MIT Technology Review 2026-12-01; The Block 2026-12-01)
- ML-KEM and ML-DSA use degree 256; FN-DSA 512 or 1024. The attack needs far larger. (Trail of Bits, footnote)
- Anthropic: its paper "explicitly says" the attacks are not practical for ML-KEM/ML-DSA parameters (Trail of Bits). "We still believe that ML-KEM and ML-DSA are two of the strongest public key algorithms available" and the results "lower our long-term confidence in structured lattices" (MIT TR, quoting Anthropic).
- Anthropic: "For real-world key sizes, the method is still dramatically slower than the methods that already exist." (The Block)
- Trail of Bits: "Right now, do nothing"; keep migrating; build crypto agility. RSA, ECC, AES, SHA-2 not affected.
- Found by "unreleased Claude models" (The Block) or "an internal research Claude model" (SecurityWeek). Not named.

## The independent panel
- Cryptography Incident Review Group (CIRG), 21 experts. "The reported attack falls far short of compromising the current NIST standards" (MIT TR). "The scale of the new attack is galactic" (SecurityWeek). "It is reasonable to expect that the attack will be improved in the near future" (SecurityWeek). Advice: keep migrating, use the strongest level you can, mix algorithms, be able to swap quickly.
- Dating mismatch: The Block says CIRG launched Sunday; SecurityWeek says its assessment came Monday. Probably two events.
- Reactions (not for the Short): PQShield CEO Ali El Kaafarani, MIT TR: "Nothing in these findings suggests organisations should pause their migration". "Nothingburger" is a crypto CEO (Mert Mumtaz, Helius) on a pre-release rumor; not a cryptographer.

## The NSA advisory
- "Immediate Actions to Push Toward Post-Quantum", PP-26-4956, 2026-12-02: owners, operators, vendors of national security systems should "immediately accelerate migration" (Quantum Computing Report 2026-12-02). Six priorities: inventory; TLS 1.3 with PQ or hybrid; PQ-capable CAs; reissue certs and re-sign firmware; vendor updates; isolate non-upgradable systems.
- No new deadline; restates CNSA 2.0 milestones: 1 Jan 2027 new NSS acquisitions must support CNSA 2.0 (Encryption Consulting 2026-12-03; QCR lists the same dates).
- Disagreements between the two pages: the final date (QCR 31 Dec 2031, EC 2035 for NSS), whether the advisory itself uses "harvest now, decrypt later". Neither claim is used in the script.
- A joint ONCD/NSA/CISA statement said frontier-AI findings "do not present an immediate and widespread threat" (EC, via CASRAI, not fetched). Eight companies including Anthropic and OpenAI backed the guidance (EC; Fortune link dated 2026-12-03). Not yet used.
- NIST had already picked HQC (different math) as a backup for ML-KEM in March 2025, final standard expected 2027 (search snippet, not fetched). Candidate for a later Short.

## Line 9 check (2026-12-09)
- NSA PDF (media.defense.gov, CSA_Immediate_Actions_Push_Toward_PQC.PDF): not read. 403 to automated fetch, served as a download in a browser.
- PQC Handbook 2026-12-02: "The dates are unchanged from the NSA's October 2026 FAQ"; "It changes no CNSA 2.0 date or algorithm"; CNSA 2.0 in new acquisitions from 2027.
- SITG Consulting ~2026-12-03: "No new date, no new algorithm, no new mandate"; "1 January 2027 for new US national security system acquisitions".
- dev.to 2026-12-03: "The advisory sets no new date"; from 2027 new national security systems must support quantum-resistant algorithms (CNSS Policy 15). Quotes the NSA press release: "adversaries are already collecting encrypted information to decrypt once the capabilities become available" (supports line 8).
- KPMG (Dec 2026): no dates at all.
- None says when the 2027 date was first set.
