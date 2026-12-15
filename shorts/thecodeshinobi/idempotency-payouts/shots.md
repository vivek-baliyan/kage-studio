# Shots: idempotency-payouts

Direction: 1 · the wall (owner, 2026-12-14; see `directions.md`). One world for the whole Short: your app (a phone) on the left, the server on the right, a brick wall between them with one slot. A payment is a $40 slip pushed through the slot; the server spears every slip it pays on a receipt spike (its table); a SELLER card counts the money. The key is one chip (key glyph + 7f3a), the same on the phone, on every slip and on the spike. The client can't see past the wall, so the server side goes dark while the phone waits. One line of code per side, the line running now; the objects carry the meaning, so it reads with the sound off.
**v5 · 3D, one continuous flow (owner 2026-12-14: "why not use 3dviz", then "explain with animations how everything works in the flow").** The same world is built once in Three.js (`assets/3d/world.tpl.html`, from the render engine's 3D starter, its RULE lines kept; `assets/3d/make.py` builds `world.html`). One camera moves through it on the voice's word times, so the whole Short is one moving shot with cuts only where a full-screen word takes over. What the animation shows, step by step: the slip physically goes from the phone through the slot to the server; the money (a bill) flies from the desk to the SELLER card; the reply tears at the wall ("✕ lost"); the check is a ring running down the spike, reading each slip; a match joins the two chips with a line and lights them; "writes it down with the result" stamps "paid ✓" on the slip before it is speared; the saved answer is a copy that flies back through the slot to the phone. The channel chrome (mark, chapter, code lines for app and server, captions, source) is drawn into the same canvas.
Moving test with the voice: `out/3d/world-voice.mp4` (60.3 s, 30 fps). Stills: `out/stills/board.png`, 28 frames taken from that render at each shot's start and end (v4 2D stills in `out/stills-v4/`, `drafts/shots-v4-2d.py`).
Theme: indigo. The three picked direction moments are the b keyframes of shots 03, 12 and 13. Captions in the stills are cut to two lines so the world can use the full stage.
Camera (v4, owner 2026-12-14: "why we have same shots mostly in whole video"): the world stays the same, the camera moves through it. Each shot frames it differently (wide, close on the phone, spike close-up, type only, macro on the key, inside the phone, the server's side of the wall, two chips compared, the code full frame, a poster). The spike close-up comes back in 12 to rhyme with 03. Times from `timings.json` (60.2 s). The rejected v1 (code boxes) is in `drafts/shots-v1-rejected.md`.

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
| 01 | 1 | 0.0-5.2 | 01 | **WIDE**: the whole world, established once: phone "Pay $40", the slip goes through the slot ("pays", 0.5) and is speared on the receipt spike, SELLER +$40 ("money leaves", 2.0); the reply starts back ("reply", 3.0) and breaks at the wall with an ✕ ("never", 4.0); the phone spins | Stripe blog, 2017-02-22 | glow-flyline-moves | 0.4 s | none |
| 02 | 2a | 5.2-7.6 | 01 | **CLOSE ON THE PHONE**: the phone fills the left of the frame, the wall's edge and a dark blur of the server at the right; the spinner (a) becomes a giant "?" ("can't tell", 6.8) | Stripe blog 2017-02-22; PayPal docs 2026-08-11 | crash-zoom-punch from the wide shot into the phone | 0.5 s | none |
| 03 | 2b | 7.6-11.1 | 01 | **SPIKE CLOSE**: a tall needle, slips at 1.5×, the wall's edge at the left, SELLER big top-right; try 2 flies in ("tries again", 8.4) and is speared above the first, "paid again"; SELLER counts up to +$80 and shakes ("twice", 10.7) | same | slam-entrance-moves (score-slam) | 0.4 s | +$80 |
| 04 | 3a | 11.5-14.7 | 02 | **TYPE ONLY**: the world cuts away; "idempotency" blurs in and sets, full width | Wikipedia, Idempotence, read 2026-12-13 | blur-slide | 0.5 s | none |
| 05 | 3b | 14.7-19.1 | 02 | **MACRO**: three ghost tries pile up "×5 →" next to one "paid once" slip ("same result", 16.2); then the key chip (key glyph + 7f3a) stamps in, filling the frame, "one key, made by your app" ("receipt number", 18.5; the screen says key, because a receipt comes after paying) | Wikipedia, read 2026-12-13 | pill-slot-cycle, then the chip stamps in | 0.4 s | the key chip |
| 06 | 4 | 19.5-25.4 | 02 | **INSIDE THE PHONE**: the phone screen fills the frame; `key = uuid()` and the chip is made ("key", 21.2); then `retry(pay(key))` and three tries stack, each tied to the one key by a line ("same key", 24.0). Nothing is sent yet | Stripe blog 2017-02-22; Stripe docs read 2026-12-13 | row-embed | 0.4 s | the key chip |
| 07 | 5a | 25.7-29.2 | 03 | **SERVER POV**: the wall face fills the frame, seen from the server; the slip with 7f3a pushes out of the slot toward the camera; server code `saved = get(key)`; "seen 7f3a?" ("seen this key", 29.6) | Stripe docs, Adyen docs, read 2026-12-13 | steep-tilt-glide | 0.5 s | none |
| 08 | 5b | 29.2-33.5 | 03 | **SPIKE CLOSE**: the empty spike in brackets: "not here" ("No?", 30.5); then `save(key, paid)` and the slip with its chip is speared, SELLER +$40 ("writes", 32.0) | same | row-embed | 0.3 s (motion may borrow the 0.35 s gap) | +$40 |
| 09 | 6a | 33.9-37.3 | 03 | **WIDE → COMPARE**: a: the wide world, the reply breaks again and the phone spins (the reason for the retry); then try 2 goes through, and a cut to two chips side by side, big: try 2 7f3a = on the spike 7f3a, "seen it ✓" ("know", 37.7) | Stripe docs read 2026-12-13; Stripe blog 2017-02-22 | fui-hud-moves (reticle-lock-on) on the match | 0.5 s | none |
| 10 | 6b | 37.3-41.2 | 03 | **CLIENT POV → CLOSE ON THE PHONE**: the wall face seen from your side: a "saved · paid ✓" slip pushes out of the slot ("already paid"); then the phone close-up: "Paid ✓", and SELLER beside it still +$40, "still once" | same | glow-flyline-moves (reverse) | 0.35 s | none |
| 11 | 7a | 41.5-46.1 | 04 | **THE CODE, FULL FRAME**: three lines of client code at 46 px, `key = uuid()` lit ("bites", 42.6); it becomes `retry(() => pay(uuid()))` with `uuid()` boxed inside the loop, "a new key on every try" ("inside", 44.0) | Stripe docs read 2026-12-13; PayPal docs 2026-08-11 | crash-zoom-punch | 0.4 s | none |
| 12 | 7b | 46.1-50.2 | 04 | **COMPARE → SPIKE CLOSE**: two chips side by side: try 2 b91c ≠ on the spike 7f3a, "never seen" ("brand new", 46.8); then the spike close-up from shot 03 again, on purpose: b91c speared above 7f3a, SELLER +$80 and shakes ("again", 50.0) | same | slam-entrance-moves (score-slam) | 0.45 s (into the verdict beat) | +$80 |
| 13 | 8 | 50.7-54.0 | 04 | **WIDE → POSTER**: the wide world with `key = uuid()` back outside the loop ("once", 51.6); then a poster: "Key once. Reuse it." at 124 px with the 7f3a chip as its hero, "every try · one payment" | Stripe blog, 2017-02-22 | outline-word-fill | 0.35 s (+ 0.45 s beat before) | none |
| 14 | 9 | 54.3-60.2 | 05 | **SERVER POV**: the wall face from the server: two slips with the same chip push out of the slot together ("two retries", 56.7), "both: not here"; freeze ("second", 58.4); then the shuriken stamp over the dimmed wall, "part 2 · the race" ("Follow", 59.1) | PayPal docs 2026-08-11 (two simultaneous requests) | speed-ramp-freeze, then the end stamp | 1.5 s end hold | none |

Changes run about one per 1.6-2.3 s; the words in brackets are the triggers from `timings.json`, and motion sets the frames.

## Owner changes
- 2026-12-14, owner: "why not use 3dviz?" and "do thinking and research to create better shots that explain with animations how everything works in the flow". v5: the world in 3D, one camera through it, every step of the flow animated as cause and effect (above). Research used: the outlier study in `research.md` (what works: one picture, money twice as the stake, key sent along, saved result returned) and the docs' flow (S1, S4, S5: the server saves the key with the status and body of the first result and returns it on a retry). The table's framings still hold; the camera now moves between them instead of cutting.
- 2026-12-14: v1 (code boxes and arrows) rejected: "there is no explanation in the visuals; think out of the box so the visual explains everything meaningfully." Redrawn in direction 1 · the wall.
- 2026-12-14, owner: "the shots look better, let's do a fresh review so they become professional and better at explaining." A reviewer with no context checked every still with the sound off. v3 applies its findings: the world about 1.5× larger; a real brick wall with a lit slot; a tapered receipt spike that pierces slips (no arrowhead); a separate SELLER card that counts up, in the leak colour when paid twice; one key chip everywhere; tries stacked inside the phone; on-screen "key" instead of "receipt"; no slip sent in shot 06; the broken reply replayed in 09; the full world under the verdict; one shadow and line weight; labels no longer cover the spike.
- 2026-12-14, owner: "why we have same shots mostly in whole video, we could not find better visuals?" Agreed: v3 was one fixed wide camera. v4 keeps the world and moves the camera, as in the camera plan (one framing per shot, above). v3 is in `drafts/shots-v3-one-camera.*`.

## Notes and exceptions
- Source lines name no provider (owner, 2026-12-13); the real names are in the table above for the description. Wikipedia is named, because it is not a provider.
- EXCEPTION (through-line): the slot is the one way in or out, so a slip through the slot leads most shots. It is the world's single mechanism, like the ring in node-event-loop.
- The code is our example, simplified (script.md): `retry(pay(key))` stands for the retry loop. Its race (line 9) is shot 14 and part 2.
- The spike is the server's table: a slip on it is a row (key and result). The SELLER card is the money, kept apart from the server, so double payment shows as a number, not only as a second slip.
- `7f3a` and `b91c` are short made-up keys; the voice says "random key", not UUID.

## Open question
1. The voice says "receipt number" while the screen says "key" (a receipt comes after paying). Keep the voice as approved, or re-voice that one line later?


Cleanup (owner, 2026-12-15): working files were removed once the video was done. The old drafts and v4 stills are in git history (commit 6385512).

Status: APPROVED (owner, 2026-12-15: v5, the 3D flow)
