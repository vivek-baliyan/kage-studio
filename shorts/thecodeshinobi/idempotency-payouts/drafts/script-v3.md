# Script v3: idempotency, the v2 lesson retold with the story loop and Kallaway's structure (2026-12-13)

```
Channel:   thecodeshinobi
Topic:     idempotency keys, taught as the developer who builds the pay button (Stripe, PayPal, Razorpay docs as proof)
Mode:      evergreen
Angle:     story
Shape:     how-it-works as a lesson, in Kallaway's frame: hook, lock-in (stake, proof, promise of three steps), three ordinal steps, the term, the planted trap, closing callback, CTA
Length:    40 s
Goal:      follow
Refs:      outlier study in research.md; Kallaway anatomy (archive/2026-12-07-old-short-pipeline/channel-rules/kallaway-script-anatomy.md)
Direction: ask
```

Verdict line: 9
Status: AWAITING APPROVAL
Verdict (one sentence): keep the retries; give each payment one key and reuse it on every retry.

## Hook
- Spoken (lines 1-2): "Your pay button has a retry, and that retry can charge your user twice. The easy fix is to stop retrying, but then you never know if a timed-out payment went through."
  - Context: "Your pay button has a retry" · Lean (the mirror): "that retry can charge your user twice" · Snapback (head fake): "The easy fix is to stop retrying, but then you never know…"
- On-screen text: **"Your retry charged them twice."**
- Visual hint: editor with `pay()` and `retry()`; the user's card shows two charges (leak); then `retry()` struck out and a "?" over the bank.

## Script
| # | spoken line | visual hint | source and date |
|---|---|---|---|
| 1 | Your pay button has a retry, and that retry can charge your user twice. | editor `pay()` + `retry()`; card shows 2 charges (leak) | PayPal docs, 2026-08-11 (no key: "PayPal duplicates the request"); Stripe blog 2017-02-22 (retry after the server acted) |
| 2 | The easy fix is to stop retrying, but then you never know if a timed-out payment went through. | `retry()` struck out; request out, response breaks, "?" over the bank | Razorpay X docs, 2026-12-01 ("There is a network issue and the system does not return a processed value") |
| 3 | Stripe and Razorpay fix it in three steps, and step three can still pay twice. | 1 · 2 · 3 placeholders; the 3 glows leak | Stripe docs, read 2026-12-13; Razorpay X docs, 2026-12-01 (the mechanics of steps 1-3 and the fresh-key trap) |
| 4 | Step one: your app makes one unique key, a UUID, and sends it in a header. | STEP 1; `const key = uuid()`; header `Idempotency-Key: 7f3a…` | Stripe docs ("we suggest using V4 UUIDs"); PayPal docs ("use the UUID standard") |
| 5 | Step two: the server saves that key with the result, so even a lost reply is remembered. | STEP 2; server table row `7f3a… → charged ₹500`; reply arrow breaks, row stays | Stripe docs ("saves the status code and body of the first request"); Razorpay X docs ("saves the response to the first request") |
| 6 | Step three: the retry sends the same key, and the server returns the saved result instead of charging again. | STEP 3; retry `7f3a…`; table hit; card shows 1 charge | Razorpay X docs ("Subsequent requests using the same key will return the saved result"); Stripe blog ("the customer is charged only once") |
| 7 | That's idempotent: press a lift button five times, one lift still comes. | IDEMPOTENT big; lift button pressed 5×, one lift | Stripe docs (same operation not performed twice); lift: our metaphor |
| 8 | But make a new key while the first payment is still processing, and Razorpay's docs say it pays both. | first row `processing`; retry `b91c…`; two rows, two payouts (leak); Razorpay doc line as evidence card | Razorpay X docs, 2026-12-01 ("do not retry the same payout using a fresh Idempotency Key when the first attempt is still processing … process both resulting in duplication") |
| 9 | So keep the retries: one payment, one key, every retry. | verdict, biggest; `retry()` back, un-struck | Razorpay X docs ("use the same Idempotency Key for all attempts of the same payout until it is processed or failed") |
| 10 | Follow for part two: two retries, same key, same moment. | CTA, shuriken stamp | next Short: PayPal ("processes the first request and might fail the second"); Adyen (error 704) |

Double taps: "idempotency key" (shown in steps 1-3 before it's named); "idempotent" (line 7, then the lift button); "a new key" (line 8 explains why step one's "one key" matters).

## Story loop check (v2 → v3)
| part | v2 | v3 |
|---|---|---|
| Stakes | there: "charged your user twice" | same, and the head fake adds the second stake: not knowing if the money left (line 2) |
| Big question | missing: line 1 gave away the answer ("an idempotency key") | "how do you retry without paying twice?" is open after line 2; the key is not named until line 4 |
| Head fake | missing | line 2: "stop retrying" is the fix you'd think of, then the snap; line 6 sounds solved, then line 8 snaps |
| Re-hook | weak after step 3 | line 3 plants "step three can still pay twice"; that stays open through lines 4-7 and pays off in line 8 |

Skip risks fixed: v2 line 1 closed the question in the hook; v2 line 6 (after step 3) closed everything and nothing new opened; the trap now pays off the plant from line 3.

Kallaway moves used: lock-in = stake (line 2), proof (Stripe and Razorpay, line 3), promise with a count ("three steps", line 3); ordinal bodies ("Step one / two / three"), each action then why; one analogy (lift); closing calls back to the hook (line 9 "keep the retries" answers line 2's "stop retrying"). Not used: a human-scale number (none earns its place in 40 s), intensifiers.

## 10 hooks considered
1. **Kept.** Your pay button has a retry, and that retry can charge your user twice. The easy fix is to stop retrying, but then you never know if a timed-out payment went through.
2. This is the one header that stops your retries charging users twice. (Kallaway's "This is…" shape; names the answer too early)
3. Your payment timed out. Did the money leave? (staged question)
4. Stripe and Razorpay both handle retries the same way, and you can still get it wrong. (no mirror)
5. You'd retry a failed payment, right? That retry can charge twice. ("right?" tell)
6. One retry, two charges. (fragments)
7. If I built a payment API today, the first thing I'd add is one header. (Sukhad's counterfactual; we are not the example)
8. Your user tapped pay once and got charged twice. (lacks the dev's own code)
9. Every payment API has a header most developers misuse. ("most" unsourced)
10. Retries make payments reliable, and they can also pay twice. (no person)

Three other openings, each raising a different question:
- "Your user tapped pay once, and your app charged them twice. Here's the line of code that did it." (what line?)
- "Stripe and Razorpay both ask for one header before they move money, and they let you retry forever because of it." (why does one header make retries safe?)
- "Your payment request timed out. If you retry, you might pay twice. If you don't, you might not pay at all." (so which is it?)

## Notes for the owner
- 150 words, about 42 s at the channel voice's 214 wpm. v2 is in `drafts/script-v2.md`.
- "three steps" is our teaching frame; each step is what the docs describe, not a phrase the docs use.
- Line 8 is Razorpay's rule for payouts while the first attempt is still processing; "the first payment is still processing" keeps it to that case.
- Left out on purpose: key lifetimes (Stripe 24 h, Adyen 7-14 days), status codes, concurrent retries (part two).
