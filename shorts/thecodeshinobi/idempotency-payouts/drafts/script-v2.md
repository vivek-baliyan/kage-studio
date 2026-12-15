# Script v2: idempotency, taught from the developer's seat (2026-12-13)

```
Channel:   thecodeshinobi
Topic:     idempotency keys, taught as the developer who builds the pay button (Stripe, PayPal, Razorpay docs as proof)
Mode:      evergreen
Angle:     story
Shape:     how-it-works, as a lesson: the bug in your code, the fix in three steps, the term with a double tap, the one rule
Length:    40 s
Goal:      follow
Refs:      outlier study in research.md
Direction: ask
```

Verdict line: 8
Status: AWAITING APPROVAL
Verdict (one sentence): one payment gets one key, and every retry reuses it.

## Hook
- Spoken (line 1): "You're building a pay button, and one retry just charged your user twice. Real payment APIs stop that with one header: an idempotency key."
  - Context: "You're building a pay button" · Lean (the mirror, the dev's own bug): "one retry just charged your user twice" · Snapback: "Real payment APIs stop that with one header: an idempotency key."
- On-screen text: **"Your retry charged them twice."**
- Visual hint: an editor with `pay()` and a `retry()` call; the user's card shows two charges (leak); then one header line types in: `Idempotency-Key:`.

## Script
| # | spoken line | visual hint | source and date |
|---|---|---|---|
| 1 | You're building a pay button, and one retry just charged your user twice. Real payment APIs stop that with one header: an idempotency key. | editor with `pay()` + `retry()`; card shows 2 charges (leak); `Idempotency-Key:` types in | Stripe docs, read 2026-12-13 ("safely retrying requests without accidentally performing the same operation twice"); PayPal docs, 2026-08-11 (no header: "PayPal duplicates the request") |
| 2 | The server charged the card, but the response got lost, so your app retried, and the server saw a brand new payment. | request out; server charges; response arrow breaks; retry arrives; charge #2 (leak) | Stripe blog 2017-02-22 (connection fails after the server acted; the retry repeats it); Razorpay X docs, 2026-12-01 ("network issue and the system does not return a processed value") |
| 3 | Step one: your app makes one unique key, a UUID, and sends it in a header. | STEP 1; `const key = uuid()`; header `Idempotency-Key: 7f3a…` | Stripe docs ("we suggest using V4 UUIDs"); PayPal docs ("PayPal recommends that you use the UUID standard") |
| 4 | Step two: the server saves that key with the result. | STEP 2; server table row: `7f3a… → charged ₹500` | Stripe docs ("saves the status code and body of the first request"); Razorpay X docs ("saves the response to the first request") |
| 5 | Step three: a retry with the same key gets the saved result back, not a second charge. | STEP 3; retry with `7f3a…`; table hit; same result returns, card shows 1 charge | Razorpay X docs ("Subsequent requests using the same key will return the saved result"); Stripe blog ("the customer is charged only once") |
| 6 | That's idempotent: like pressing a lift button five times, one lift still comes. | IDEMPOTENT set big; lift button pressed 5×, one lift arrives | Stripe docs (same operation not performed twice); lift: our metaphor |
| 7 | The rule: reuse the same key on every retry. A new key looks like a new payment, and Razorpay's docs warn it can pay twice. | retry with `b91c…`; two table rows, two payouts (leak); Razorpay doc line as an evidence card | Razorpay X docs, 2026-12-01 ("do not retry the same payout using a fresh Idempotency Key when the first attempt is still processing … duplication") |
| 8 | So: one payment, one key, every retry. | verdict, biggest on screen | Razorpay X docs ("use the same Idempotency Key for all attempts of the same payout until it is processed or failed") |
| 9 | Follow for part two, where two retries with the same key land at once. | CTA, shuriken stamp | next Short: PayPal ("processes the first request and might fail the second"); Adyen (error 704, 422/409) |

Double taps: "idempotency key" (line 1 names it; steps 1-3 show what it does); "idempotent" (line 6: the term, then the lift button); "a brand new payment" (line 2, then again in line 7 as "a new key looks like a new payment").

## 10 hooks considered
1. **Kept.** You're building a pay button, and one retry just charged your user twice. Real payment APIs stop that with one header: an idempotency key. (the dev's own bug, then the fix every payment API uses)
2. Your payment code has a retry. That retry can charge your user twice. (no turn)
3. Every payment API asks you for one header. Here's what it does. ("here's" tell)
4. Your API timed out, so you retried, and now your user paid twice. (good mirror; the fix comes late)
5. Stripe, PayPal and Razorpay all want the same header before they move money. (triad, not about the viewer)
6. Retries are good, until one of them charges a card twice. (soft)
7. The network lost your payment response. Do you retry? (staged question)
8. One missing header, two charges. (fragments)
9. Since March 2025 Razorpay won't send a payout without this header. (v1's hook; a rule, not a lesson)
10. Senior devs never retry a payment without this. ("never", unsourced)

## Notes for the owner
- 149 words, about 42 s at the channel voice's 214 wpm.
- Told as a lesson to the developer: the bug in their code, then STEP 1 / 2 / 3 on screen, then the name, then the rule. Real systems are only the proof (Stripe, PayPal, Razorpay as plain text, no logos).
- Line 7 "it can pay twice": Razorpay says this when the first attempt is still processing; "can" keeps it to that.
- The header name differs by API (Stripe `Idempotency-Key`, PayPal `PayPal-Request-Id`); the screen shows Stripe's.
- Left out on purpose: key lifetimes (Stripe 24 h, Adyen 7-14 days), status codes, concurrent retries (part two). All in `research.md`.
