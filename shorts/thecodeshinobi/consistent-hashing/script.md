# Script v6: consistent hashing, story-loop pass (2026-12-13)

v5 is in `drafts/script-v5.md`. Changes and reasons: "Story-loop review" at the end.

```
Channel:   thecodeshinobi
Topic:     consistent hashing
Mode:      evergreen
Angle:     tested
Shape:     myth-bust told as a discovery, carried by one everyday analogy (see "Method")
Length:    40 s
Goal:      follow
Refs:      Fireship s9F8pu5KfyM, WbF2bLbAUik, K7iRfOs-aUw, B1t4Fjlomi8; ByteByteGo x8lcdDbKZto (transcripts in assets/refs/)
Direction: ask
```

Status: AWAITING APPROVAL
Verdict line: 9
Verdict (one sentence): the new server was fine; the way keys were dealt to servers was the problem.

> **Stale:** `shots.md`, `motion.md` and `motion.json` (and `assets/directions/`, `assets/stills/`, `out/motion-preview/`) were made for v1, which the owner rejected after the voice preview on 2026-12-13. They are left untouched and must be redone with `/shots` after this script is approved.

## Method (from the reference study, yt-dlp, 2026-12-13)
The owner's feedback on v1-v4: none was close; the hook doesn't grab and the explanation is hard to follow. So I pulled the Shorts tabs of ByteByteGo, Fireship, NeetCode, gkcs, hnasr and sudoCODE with yt-dlp (about 500 Shorts, view counts read 2026-12-13) and transcribed the top explainers:

| Short | views | what it does |
|---|---|---|
| Fireship, "Why do computers suck at math?" (2021-06-15) | 8,783,141 | first person "I always thought X, until I tried Y", a weird result, blames the wrong thing, then "they aren't broken, they just…", ends "that's why…" |
| Fireship, "Why do computers use RGB…" (2021-07-13) | 3,633,894 | opens on what we were taught, says it's wrong, explains, ends on a callback |
| Fireship, "Big O explained with a deck of cards" (2024-08-14) | 1,574,751 | one everyday object (a deck) carries every step of the explanation |
| ByteByteGo, "Why is Redis so FAST" (2024-03-11) | 1,355,447 | "3 reasons, the last is unintuitive", counter-intuitive turn mid-way |
| Fireship, "Database Sharting Explained" (2022-12-20) | 927,451 | sharding in 32 s, two ideas only, a joke ending |

What they share, and what v1-v4 lacked:
1. **The hook is a belief the viewer holds, broken in the same sentence** ("I always thought… until I tried…"). v1-v4 opened on a setup or a percentage.
2. **One everyday picture carries the whole thing** (a deck of cards). v1-v4 used servers, remainders, rings and percentages all at once.
3. **One number, late, as proof.** v1-v4 put numbers in the hook.
4. **The end calls back to the start.**

So v5: the "I always thought" hook, **dealing cards** for `hash % N` (dealing in turns *is* a remainder: card n goes to player n mod 4), a **round table** for the ring, our two measured numbers once near the end, and a verdict that calls back to line 2.

- **Angle tested:** our run (`assets/measure.py`, 100,000 keys, MD5): `hash % N` moved 79.94%, the ring 19.73% (1 spot per server) and 19.41% (100 spots).
- **Length:** v6 is 165 words, about 46 s at the channel voice's 214 wpm (v5 was 151, 42 s).

## Hook
- Spoken (line 1): "I always thought adding a server makes a cache faster, until I tested it and most of my keys landed on the wrong server."
  - Context: "adding a server … a cache"
  - Lean (the belief they hold): "makes a cache faster"
  - Snapback: "most of my keys landed on the wrong server"
- On-screen text: **"Add a server. Break your cache."**
- Visual hint: four server boxes, a fifth slides in, most key dots jump boxes and turn leak.

## Script
| # | spoken line | visual hint | source and date |
|---|---|---|---|
| 1 | I always thought adding a server makes a cache faster. Then I tested it, and most of my keys landed on the wrong server, so most of my cache was suddenly useless. | 4 servers, a 5th slides in, most key dots jump and turn leak | our run, `assets/measure-output.txt`, 2026-12-13 (79.94% moved); Karger et al., STOC '97, 1997-05 ("all cached data is useless because clients are looking for it in a different location") |
| 2 | The server was fine. The problem is how keys get dealt, like cards to four players: one, two, three, four, and around again. | four players (plain seats, no faces); cards dealt 1-2-3-4, 1-2-3-4 | analogy |
| 3 | That's what hash mod four does with your keys. | the cards become key dots; `hash(key) % 4` under the seats | our run, `assets/measure.py`, 2026-12-13 (the code we ran) |
| 4 | Now a fifth player joins and you deal again, and most cards land in a different hand. | a 5th seat, re-deal; most cards change seat and turn leak | arithmetic (a key stays only if `h % 4 == h % 5`: 4 in every 20) |
| 5 | Consistent hashing fixes this with a round table. | the term set big; the seats bend into a round table | Karger et al., STOC '97, 1997-05 (term); Dynamo, SOSP '07, 2007-10 (the ring) |
| 6 | Cards are spread around the table, and each one belongs to the next player clockwise. | cards around the rim; one card slides clockwise to the next seat | Dynamo, SOSP '07, 2007-10 ("walking the ring clockwise to find the first node") |
| 7 | When a fifth player sits down, they only take cards from the player next to them. Everyone else keeps their hand. | a 5th seat appears; only the cards just before it move to it, leak; the rest stay ink | Dynamo, SOSP '07, 2007-10 ("only affects its immediate neighbors and other nodes remain unaffected"); our run (every moved key went to the new server) |
| 8 | I tested a hundred thousand keys: dealing in turns moved eighty percent, and the round table moved nineteen. | terminal: `hash % N 79.94%` and `ring 19.41%`, both boxed | our run, 2026-12-13 |
| 9 | So the server was fine. The dealing was the problem. | `% N` struck out, the round table stays; verdict biggest on screen | verdict, calls back to line 2 |
| 10 | Follow for part two: why one seat per player isn't fair. | CTA, shuriken stamp | our run, 2026-12-13 (one point per server: 3,920 to 34,408 keys per server; fair is 20,000) |

Double taps: line 3 names `hash mod four` right after the viewer has seen it as dealing; line 5 names "consistent hashing", then lines 6-7 show it as a round table.

## Hooks considered (10)
1. **Kept.** I always thought adding a server makes a cache faster, until I tested it and most of my keys landed on the wrong server.
2. They told me to add servers when the cache gets slow. I tested it, and most of my keys ended up on the wrong server. ("they told me": who? unsourced)
3. Adding a server to your cache is like re-dealing a deck of cards. (analogy first, no stakes)
4. You add a fifth server and most of your cache stops working. (v4's form; no belief to break)
5. I added one server to my cache and broke it. ("broke" oversells: the data is still there, looked for in the wrong place)
6. Your cache has a bug that only shows up when you scale. (vague)
7. Why adding servers can make your cache worse. (title, not a spoken hook)
8. Dealing cards explains the biggest trap in scaling a cache. ("biggest" unsourced)
9. I always thought more servers means a faster cache. Then four out of five keys moved. (close second; "four out of five" before the viewer knows why)
10. Here's why your cache forgets everything when you scale. ("here's why" tell; "forgets" is wrong)

## Notes for the owner
- Line 1 says "I tested it": true of our run (`assets/measure.py`), a simulation of 100,000 keys, not a production cache. The line doesn't claim an outage.
- Line 4 says "most cards", not a number: for a real 52-card deck, 40 of 52 change hands (77%); for our 100,000 keys, 79.94%. Line 8 gives the measured number.
- Line 7: with one seat per player (as drawn), the new player takes cards from one neighbour only; that neighbour's hand shrinks and everyone else's is unchanged. Our run checked that every moved key went to the new server.
- Line 8's "nineteen" is true for both of our ring runs (19.73% and 19.41%).
- No faces on the players (hard rule: no likenesses): seats or plain silhouettes.
- `engines/script/ref.sh` expects `.mp4` but yt-dlp now saves these as `.webm`, so I transcribed by hand. That's a fix for the shared engine; I didn't edit it.
- Cut and kept for a next Short: virtual nodes and the 34,408 vs. 3,920 load gap.

## Story-loop review (2026-12-13)
Checks from the archived story-loop skill (`archive/2026-12-07-old-engine/.claude/skills/story-loop/`). Its 8-beat skeleton and 200-word target were not applied: the owner found every draft too long, and the skill drops beats 3, 4 and 7 under 45 s.
- **Stranger read:** lost at line 1's end in v5: "keys landed on the wrong server" has no cost to a stranger. v6 adds the cost in Karger's word: the cache is useless.
- **Big question:** there (line 1: why did adding a server break the cache?). Answered in line 2 ("how keys get dealt"), which opens the next question (what's wrong with dealing?), so it holds.
- **Head fake:** there and true: you'd blame the new server; the dealing is to blame (line 2, called back in line 9).
- **Re-hooks:** line 4 to 5 closes "most cards move" and opens the fix at once. Fine.
- **Skip risks in v5, and what changed:** line 1, no stake (fixed). Line 8, "We tested" after "I tested" in line 1 (now "I", one sentence). Line 10, a follow with no reason (now names part two, the uneven load we measured). Line 3 repeats line 2, kept on purpose as the double tap.
- **Not changed:** the hook's form, the cards and the round table, the late number.
