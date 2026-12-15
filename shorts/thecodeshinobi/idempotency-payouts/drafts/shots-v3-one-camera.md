# Shots: idempotency-payouts

Direction: 1 · the wall (owner, 2026-12-14; see `directions.md`). One world for the whole Short: your app (a phone) on the left, the server on the right, a brick wall between them with one slot. A payment is a $40 slip pushed through the slot; the server spears every slip it pays on a receipt spike (its table); a SELLER card counts the money. The key is one chip (key glyph + 7f3a), the same on the phone, on every slip and on the spike. The client can't see past the wall, so the server side goes dark while the phone waits. One line of code per side, the line running now; the objects carry the meaning, so it reads with the sound off.
Theme: indigo. Stills: `out/stills/board.png` (28 keyframes, all pass `render.sh`), drawn by `assets/shots.py` (v3, after a cold review). The three picked direction moments are the b keyframes of shots 03, 12 and 13. Captions in the stills are cut to two lines so the world can use the full stage. Times from `timings.json` (60.2 s). The rejected v1 (code boxes) is in `drafts/shots-v1-rejected.md`.

## Chapters
| # | Topic | Lines | Ground |
|---|---|---|---|
| 01 | Paid twice | 1-2 | asanoha |
| 02 | The key | 3-4 | kage |
| 03 | The check | 5-6 | asanoha |
| 04 | The trap | 7-8 | kage |
| 05 | The race | 9 | asanoha |

## Shots
| # | line(s) | time | chapter | on screen (the real thing) | source and date | recipe: a → b | hold | leak |
|---|---|---|---|---|---|---|---|---|
| 01 | 1 | 0.0-5.2 | 01 | phone "Pay $40"; a $40 slip goes through the slot ("pays", 0.5) and is speared on the receipt spike; the SELLER card counts up to +$40 ("money leaves", 2.0); a dashed reply starts back ("reply", 3.0) and breaks at the wall with an ✕ ("never", 4.0) while the phone spins | Stripe blog, 2017-02-22 | glow-flyline-moves: slip through the slot → speared, reply broken | 0.4 s | none |
| 02 | 2a | 5.2-7.6 | 01 | the server side goes dark and blurred (the app can't see it); the spinner becomes a big "?" ("can't tell", 6.8) | Stripe blog 2017-02-22; PayPal docs 2026-08-11 | tension-camera-moves (pull-back): server dims → "?" | 0.5 s | none |
| 03 | 2b | 7.6-11.1 | 01 | code becomes `retry(pay($40))`, phone "Try again"; a second $40 slip through the slot ("tries again", 8.4); the lights come up: two slips on the spike, "paid again"; SELLER counts up to +$80 and shakes once ("twice", 10.7) | same | slam-entrance-moves (score-slam): try 2 in the slot → second slip speared, count-up | 0.4 s | +$80 |
| 04 | 3a | 11.5-14.7 | 02 | the world dims (opacity, blur); "idempotency" slides in | Wikipedia, Idempotence, read 2026-12-13 | blur-slide: dimmed world → word set | 0.5 s | none |
| 05 | 3b | 14.7-19.1 | 02 | "pay ×1" rolls to "×5" over "= paid once"; then the world comes back cleared (empty spike, SELLER $0) and a key chip (key glyph + 7f3a) stamps onto the phone ("receipt number", 18.5; on screen it says "key", because a receipt comes after paying) | Wikipedia, read 2026-12-13 | pill-slot-cycle, then the chip stamps in (impact-feedback, small) | 0.4 s | the key chip |
| 06 | 4 | 19.5-25.4 | 02 | `key = uuid()`; the chip is made on the phone ("key", 21.2); then `retry(pay(key))` and three tries stack inside the phone, each carrying the same chip ("same key", 24.0). Nothing is sent yet | Stripe blog 2017-02-22; Stripe docs read 2026-12-13 | row-embed: chip made → tries stack, one per ~0.8 s | 0.4 s | the key chip |
| 07 | 5a | 25.7-29.2 | 03 | try 1's slip, with the chip, goes through the slot; server code `saved = get(key)`; corner brackets lock on the spike: "7f3a here?" ("seen this key", 29.6) | Stripe docs, Adyen docs, read 2026-12-13 | fui-hud-moves (reticle-lock-on): slip arrives → brackets on the spike | 0.5 s | none |
| 08 | 5b | 29.2-33.5 | 03 | "not here" ("No?", 30.5); server code `save(key, paid)`; the slip with 7f3a is speared, SELLER +$40 ("writes", 32.0) | same | row-embed: "not here" → slip speared, count-up | 0.3 s (motion may borrow the 0.35 s gap) | +$40 |
| 09 | 6a | 33.9-37.3 | 03 | the reply breaks at the wall again and the phone spins (why there is a retry); try 2's slip, same chip, goes through the slot ("retry", 34.3); brackets lock on the speared 7f3a: "seen it ✓" ("know", 37.7) | Stripe docs read 2026-12-13; Stripe blog 2017-02-22 | fui-hud-moves: reply breaks → try 2 → brackets on the match | 0.5 s | none |
| 10 | 6b | 37.3-41.2 | 03 | server code `return saved` ("already paid"); a "saved · paid ✓" slip comes back through the slot; the phone shows "Paid ✓"; SELLER stays +$40 | same | glow-flyline-moves (reverse): return lit → reply through the slot | 0.35 s | none |
| 11 | 7a | 41.5-46.1 | 04 | punch in on `key = uuid()` ("bites", 42.6); it becomes `retry(pay(uuid()))` ("inside", 44.0); the phone says "new key each try": try 1 7f3a, try 2 b91c | Stripe docs read 2026-12-13; PayPal docs 2026-08-11 | crash-zoom-punch: on the key line → new chip per try | 0.4 s | none |
| 12 | 7b | 46.1-50.2 | 04 | the b91c slip goes through the slot ("brand new", 46.8); "never seen"; server code `pay()`; b91c is speared above 7f3a, SELLER counts up to +$80 and shakes ("again", 50.0) | same | slam-entrance-moves (score-slam): b91c in the slot → speared, count-up | 0.45 s (into the verdict beat) | +$80 |
| 13 | 8 | 50.7-54.0 | 04 | `key = uuid()` back outside the loop, b91c gone ("once", 51.6); then "Key once. Reuse it." on top, biggest, over the full world: tries 1-3 all 7f3a, one slip on the spike, a "saved · paid ✓" slip coming back, SELLER +$40 | Stripe blog, 2017-02-22 | outline-word-fill: key line back → verdict filled | 0.35 s (+ 0.45 s beat before) | none |
| 14 | 9 | 54.3-60.2 | 05 | two slips with the same chip come through together ("two retries", 56.7); brackets on the empty spike: "both: not here"; freeze ("second", 58.4); then the shuriken stamp with "part 2 · the race" ("Follow", 59.1) | PayPal docs 2026-08-11 (two simultaneous requests) | speed-ramp-freeze: flow → freeze, then the end stamp | 1.5 s end hold | none |

Changes run about one per 1.6-2.3 s; the words in brackets are the triggers from `timings.json`, and motion sets the frames.

## Owner changes
- 2026-12-14: v1 (code boxes and arrows) rejected: "there is no explanation in the visuals; think out of the box so the visual explains everything meaningfully." Redrawn in direction 1 · the wall.
- 2026-12-14, owner: "the shots look better, let's do a fresh review so they become professional and better at explaining." A reviewer with no context checked every still with the sound off. v3 applies its findings: the world about 1.5× larger; a real brick wall with a lit slot; a tapered receipt spike that pierces slips (no arrowhead); a separate SELLER card that counts up, in the leak colour when paid twice; one key chip everywhere; tries stacked inside the phone; on-screen "key" instead of "receipt"; no slip sent in shot 06; the broken reply replayed in 09; the full world under the verdict; one shadow and line weight; labels no longer cover the spike.

## Notes and exceptions
- Source lines name no provider (owner, 2026-12-13); the real names are in the table above for the description. Wikipedia is named, because it is not a provider.
- EXCEPTION (through-line): the slot is the one way in or out, so a slip through the slot leads most shots. It is the world's single mechanism, like the ring in node-event-loop.
- The code is our example, simplified (script.md): `retry(pay(key))` stands for the retry loop. Its race (line 9) is shot 14 and part 2.
- The spike is the server's table: a slip on it is a row (key and result). The SELLER card is the money, kept apart from the server, so double payment shows as a number, not only as a second slip.
- `7f3a` and `b91c` are short made-up keys; the voice says "random key", not UUID.

## Open question
1. The voice says "receipt number" while the screen says "key" (a receipt comes after paying). Keep the voice as approved, or re-voice that one line later?

Status: AWAITING APPROVAL
