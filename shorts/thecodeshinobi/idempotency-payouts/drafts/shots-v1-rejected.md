# Shots: idempotency-payouts

Direction: one persistent split screen (owner, 2026-12-14; see `directions.md`). Client code left (x 120-420), request and reply arrows in the gutter, server code and its table right (x 540-888); the client's tries list sits under its code. Every shot changes that one diagram; only shots 04-05 (the word) and 13b (the verdict) dim it behind a keyword, and it comes back.
Theme: indigo. Stills: `out/stills/board.png` (28 keyframes, all pass `render.sh`), drawn by `assets/shots.py`. Times from `timings.json` (60.2 s).

Code on screen (from script.md, shortened to fit 18 mono characters a line):
```
CLIENT              SERVER
key = uuid()        saved = get(key)
retry(() =>         if (saved)
  pay(key))           return saved
                    r = pay()
                    save(key, r)
```
The trap (shots 11-12) moves the key inside the loop: `retry(() =>` / `  pay(uuid()))`.

## Chapters
| # | Topic | Lines | Ground |
|---|---|---|---|
| 01 | Paid twice | 1-2 | asanoha |
| 02 | The key | 3-4 | kage |
| 03 | The table | 5-6 | asanoha |
| 04 | The trap | 7-8 | kage |
| 05 | The race | 9 | asanoha |

## Shots
| # | line(s) | time | chapter | on screen (the real thing) | source and date | recipe: a → b | hold | leak |
|---|---|---|---|---|---|---|---|---|
| 01 | 1 | 0.0-5.2 | 01 | the split screen; `pay` flies client → server; row `— · paid` lands ("money leaves", 2.0); the reply arrow starts back ("reply", 3.0) and snaps halfway ("never", 4.0) | Stripe blog, 2017-02-22 | glow-flyline-moves (flyline-arc): pay in flight → paid row, reply snapped | 0.4 s | none |
| 02 | 2a | 5.2-7.6 | 01 | client side: `try 1 · no reply`; a big "?" bounces over the client | Stripe blog 2017-02-22; PayPal docs 2026-08-11 | icon-performance-moves (attention-bounce): no ? → ? | 0.5 s | none |
| 03 | 2b | 7.6-11.1 | 01 | `retry` flies; `try 2` joins the list; a second row presses up under the first: `paid ×2` | same | list-stack-press: retry in flight → second row, counter ×2 | 0.4 s | the second row |
| 04 | 3a | 11.5-14.7 | 02 | the diagram dims (opacity, blur); "idempotency" slides in, "math · 1870" under it | Wikipedia, Idempotence, read 2026-12-13 | blur-slide: dimmed diagram → word set | 0.5 s | none |
| 05 | 3b | 14.7-19.1 | 02 | "pay ×1" rolls to "×5" over "= one payment"; then the diagram clears back to empty and a receipt stub `#7f3a…` drops onto the request arrow ("receipt", 18.5) | Wikipedia, read 2026-12-13 | pill-slot-cycle (×1 → ×5, result fixed), then element-body-moves (contact-shadow-lift) for the stub | 0.4 s | the stub |
| 06 | 4 | 19.5-25.4 | 02 | `key = uuid()` embeds above the retry loop ("key", 21.2); the key tag rides the arrow; tries 1-3 all list `7f3a…` ("same key", 24.0) | Stripe blog 2017-02-22; Stripe docs read 2026-12-13 | row-embed: empty slot → key line in; tries fill one per ~1 s | 0.4 s | the key tag |
| 07 | 5a | 25.7-29.2 | 03 | the key arrives; brackets lock on `saved = get(key)`; the table header asks `7f3a… ?`, a dashed empty row | Stripe docs, Adyen docs, read 2026-12-13 | scanline-annotate-focus: key arrives → get(key) bracketed | 0.5 s | none |
| 08 | 5b | 29.2-33.5 | 03 | "miss" on "No?" (30.5); `r = pay()` then `save(key, r)` light; row `7f3a… · paid` embeds ("writes", 32.0) | same | row-embed: miss → row in | 0.3 s (motion may borrow the 0.35 s gap) | the new row |
| 09 | 6a | 33.9-37.3 | 03 | `try 2 · 7f3a…` flies with the same tag; a reticle locks on the row: "hit" ("know", 37.7) | Stripe docs read 2026-12-13; Stripe blog 2017-02-22 | fui-hud-moves (reticle-lock-on): retry in flight → hit | 0.5 s | none |
| 10 | 6b | 37.3-41.2 | 03 | `if (saved) return saved` lights ("already paid"); the saved answer flies back intact, `paid ✓` on try 2; table says "1 row" | same | glow-flyline-moves (reverse flyline): return lit → reply arrives | 0.35 s | none |
| 11 | 7a | 41.5-46.1 | 04 | punch in on `key = uuid()` ("bites", 42.6); `uuid()` slides into `pay(...)` inside the loop ("inside", 44.0); try 2 now reads `b91c…` | Stripe docs read 2026-12-13; PayPal docs 2026-08-11 | crash-zoom-punch: on the key line → key inside the loop | 0.4 s | the new key |
| 12 | 7b | 46.1-50.2 | 04 | `b91c…` flies; "miss" ("never seen", 48.4); `pay()` + `save()` light; a second row `b91c… · paid` slams in ("again", 50.0) | same | slam-entrance-moves (score-slam): b91c in flight → second row | 0.45 s (into the verdict beat) | the second row |
| 13 | 8 | 50.7-54.0 | 04 | `uuid()` slides back above the loop ("once", 51.6); the diagram dims and "Key once. Reuse it." fills in, biggest on screen, with the right client code under it | Stripe blog, 2017-02-22 | outline-word-fill: key line back → verdict filled | 0.35 s (+ 0.45 s beat before) | none |
| 14 | 9 | 54.3-60.2 | 05 | server only lit: two `7f3a…` retries land together ("two retries", 56.7), both hit `get(key)` on an empty table: "miss ×2"; freeze ("second", 58.4); then the shuriken stamp with "part 2 · the race" ("Follow", 59.1) | PayPal docs 2026-08-11 (two simultaneous requests) | speed-ramp-freeze: flow → freeze, then the end stamp | 1.5 s end hold | none |

Changes run about one per 1.6-2.3 s: the times in brackets are the trigger words from `timings.json`; motion sets the frames.

## Notes and exceptions
- Source lines name no provider (owner, 2026-12-13): they read "payment API eng. blog · 2017-02-22", "payment API docs · read 2026-12-13" or "payment API blog + docs · 2017–2026"; the table above keeps the real names for the description. Wikipedia is named, because it is not a provider.
- EXCEPTION (through-line): the request/reply arrows lead three shots (01, 10, and the flights in 03, 09, 12). They are the diagram itself, so the "a technique leads once" rule does not apply to them.
- The code is our example, simplified on purpose (script.md). It has the race that line 9 opens; shot 14 shows it and part 2 resolves it.
- `uuid()` stands for "one random key"; the voice does not say UUID, and nothing on screen explains it.
- The diagram uses about the top 60 % of the stage (y 470-870), which leaves room for a third caption line.

## Open questions
1. Is "payment API docs" enough as the source line, or should it say "3 payment APIs' docs" to show it is more than one?
2. Shot 05 clears the two paid rows before the key arrives (the fix starts on a clean table). Keep it, or keep the double payment on screen as a reminder?

## Owner changes
- 2026-12-14: rejected: "there is no explanation in the visuals; think out of the box so the visual explains everything meaningfully." The code boxes and arrows say what the code does, not what happens to the money. Two new directions are in `directions.md`; the shots are redrawn after the pick.

Status: REJECTED (owner, 2026-12-14), redraw after the direction pick
