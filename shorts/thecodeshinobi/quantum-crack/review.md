# Review: quantum-crack hybrid draft (out/hybrid/draft.mp4), 2026-12-09

Watched every scene at 2 frames/s plus full-size frames. Checked against `channels/thecodeshinobi/production-rules.md` (the Kallaway layout), the script engine's double tap rule and the triple hook (context, lean, snapback).

## The four problems that cost the most viewers

1. **The draft is 12 s too long.** Script v2 is 124 words. At our rule of 205-230 wpm that is about 35 s; the draft runs 47 s (158 wpm). Every scene is padded, so the hook ends late and the middle sags. Target: **36 s**, with scene lengths from the voice, not from estimates.
2. **The snapback lands at 9.5 s.** Context (scene 1) takes 5.5 s and the lean (scene 2) 4 s, so "Sounds backwards" comes after most swipe decisions. Target: snapback by **5.5 s** (scene 1 ≈ 2.8 s, scene 2 ≈ 2.4 s, scene 3 ≈ 0.9 s).
3. **The captions break our own rule.** Rule 3 says single-word captions; the draft shows the whole sentence in grey and lights it word by word. Viewers read ahead, which spoils the line and pulls their eyes off the graphic. Fix: 1-3 words at a time, the key word in the leak colour. Scenes 6 and 8 also show caption text that differs from what is spoken ("A panel of 21 cryptographers", "So why the rush?" are cut), which breaks visual alignment.
4. **Three explanations do not explain.** The lattice (scene 4) never shows a lock, so the plain-words half of the double tap has no picture. The runway (scenes 5 and 7) uses depth for "size", so "far beyond" looks *close*: the attack zone floats right above the 256 post. And "Nothing broke this week" (scene 9) has no picture at all. Details below.

Rhythm rule 8 (a new picture every 2-3 s, a bigger reset every 5-10 s) fails in scenes 1 (5.5 s), 4 (8 s), 6 (6 s) and 8 (6 s): each has a stretch of 1.5-2.5 s where nothing new arrives.

## Shot by shot

| # | line | now | what goes wrong | fix | new length |
|---|---|---|---|---|---|
| 1 | An AI just found a crack… | SciAm card fades in, grows, scrolls to a serif paragraph | **Frame 0 is nearly empty** (card at 0 opacity, caption grey): the first frame decides the swipe. The 32 px serif paragraph is a reading test in the hook. The card body runs into the caption at y≈1030. | Open on the card already full and lit, "crack" highlighted on frame 0. Drop the paragraph. On "crack": a real crack (leak line) splits the headline card with a hit. On "post-quantum": pill `built to survive quantum computers`. | 2.8 s |
| 2 | Two days later, the NSA… Faster. | two cards stack, "+2 days" pill | The contradiction is never drawn: "move to **it**" has no arrow to what "it" is. "Faster." gets only a small pill pulse. | Hard cut, NSA card slams in under the cracked card. On "move to it": a leak arrow from "immediate" back up into the crack. On "Faster.": punch-in (scale 1.15) + the word FASTER big for 0.4 s. | 2.4 s |
| 3 | Sounds backwards. | cards collide, a big "?" over them | The "?" covers the two words the joke is about. | Keep the collide, but put the "?" between the cards so "crack" and "immediate" stay readable. Then a hard cut. | 0.9 s |
| 4 | The crack is in a lattice problem, the math puzzle that makes the lock hard to pick. | 3D dot lattice, slow push, target ring, "the secret" | 8 s with gaps (1.5-3.6 s and 4.3-5 s add nothing). Dots spill over the brand mark and title, and below the caption. **No lock appears** while "lock hard to pick" is spoken; viewers see a sparkly cube. | Beat 1 (on "lattice problem"): the lattice draws itself, pill as now. Beat 2 (on "math puzzle"): target lands, "find the closest dot". Beat 3 (on "lock"): pull back, the lattice sits *inside* a padlock body, the nearest dot is the keyhole: "the secret = the key". Clip the lattice to the graphic band (y 470-1030) so mark and title stay clean. | 4.2 s |
| 5 | But it only wins at sizes far beyond the real locks, and it needs a quantum computer. | low runway, 256 post, orange zone | Depth reads backwards: far = small and *above*, so the zone looks right next to 256. "256" floats on the left, its post on the right. "what ML-KEM and ML-DSA use today" is jargon. | Flat size ruler, left to right (the script's own picture note). `256 · today's locks` on the left; the camera pans right fast along the ruler (the travel *is* the distance) to the orange zone `where the attack wins`. On "quantum computer": a padlock icon on the zone gets the tag `+ needs a quantum computer`. Label 256 as "degree 256" (Trail of Bits says degree). | 3.6 s |
| 6 | A panel of 21 cryptographers: … "falls far short…" | 21 dots, the CIRG card, slow highlight | Same quote on screen twice (card + caption) in two fonts: reading load. Caption drops "A panel of 21 cryptographers" while it is spoken. Highlight crawls for 2.2 s. | 21 dots become 21 small person icons on "21 cryptographers". On "falls far short": the card shows only that phrase, big, and the 21 icons tick at once. Caption follows the voice. | 4.0 s |
| 7 | They also said: expect the attack to get better. | the runway still, zone grows slightly | The change is almost invisible (180→120 in depth). The point, "a gap stays", is not shown. | On the new ruler: the zone slides left toward 256, a ghost stays at its old spot; it stops short; a bracket between them `still far`. | 2.4 s |
| 8 | So why the rush? Attackers can save… read it once quantum computers arrive. | locks fly into a vault, a time bar, locks turn orange | "So why the rush?" is the re-hook at ~60 % and gets no beat (caption skips it). The quantum computer is a blue glow and a line, which reads as a scratch. Orange **closed** locks do not read as "opened". | Beat 0: hard cut, `WHY THE RUSH?` full frame for 0.6 s (the re-hook reset). Keep the vault fill. On "quantum computers arrive": a drawn quantum computer (the chandelier) docks on the vault; shackles pop open and each envelope turns into lines of readable text. | 4.6 s |
| 9 | Nothing broke this week. And the 2027 date was already set. | NSA card, a rail, 3 squares slide to a gate | "Nothing broke" has no picture; the NSA card shown is the opposite message. Three grey squares do not read as "systems". All of it sits in the top third. | Callback to the hook: the cracked SciAm card returns, the crack shrinks to a hairline, stamp `NOT BROKEN`. Then the timeline: a `2027` gate already standing with a `set in <year>` tag (take the year from the NSA PDF; it is still OPEN in the script), server icons run to it. | 3.6 s |
| 10 | Follow, and I'll tell you when a crack is real. | shuriken spins, wordmark | The chapter title still says "What moved" over the CTA. | Drop the chapter title here. End on a frame that matches frame 0 (the SciAm card with its crack) so the Short loops into its own hook; the replay counts as watch time. | 2.2 s |

Total with the new lengths: about 31-36 s once the voice sets the real times.

## Sound (still undecided by the rules)
The draft is silent. Our visuals rely on hits: card slams (1, 2), the crack (1), "Faster" (2), the re-hook (8), shackles popping (8), the stamp (9). Without a sound on each, half of the punch is lost. Decide the bed and the hit set when the voice is in.

## Facts to settle before voice
- Line 9 / scene 9: the 2027 date and when it was set: read the NSA PDF (PP-26-4956). The script marks it OPEN.
- Scene 5: show "degree 256", the word Trail of Bits uses, not a general "size".

## Applied (2026-12-09)
All fixes above are in `assets/hybrid/scenes.html` (old version: `drafts/hybrid-scenes-v1-2026-12-09.html`). New draft: `out/hybrid/draft.mp4`, **38.3 s** (was 47 s), silent.
- Every move is keyed to a spoken word (`wt(i)`), at 215 wpm. When the voice lands, only the word times change, and the pictures follow.
- Captions: 1-3 word chunks, each word appears as it is spoken, key words in the leak colour, always the spoken words.
- Snapback ("Sounds backwards") now lands at 7.4 s (was 9.5 s). Getting it under 6 s needs shorter lines 1-2, which is a script change for the owner.
- Scene 9 shows "2027 · already set" with no year for when it was set, until the NSA PDF is read.

Status: APPLIED. New draft APPROVED by the owner, 2026-12-09. Script v2 still awaits approval; line 9's 2027 date checked 2026-12-09 against four pages (PDF itself unreadable), see research.md.
