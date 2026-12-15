# Script v5: idempotency, explained by building it (2026-12-13)

```
Channel:   thecodeshinobi
Topic:     how idempotency works and how you build it: one key from the client, one lookup table on the server (Stripe, PayPal and Adyen docs as proof; no provider named on screen or in the voice)
Mode:      evergreen
Angle:     story
Shape:     one incident, then the build: lost reply, retry pays twice, the client half, the server half, the name, the trap, verdict, open loop to part two
Length:    40 s
Goal:      follow
Refs:      Kallaway Shorts for delivery (u6XA0Kv27fQ, FE12Wb13zXU, 1SLa4ByB7hE, WgwBEJQAWgQ, pCuqDsxFPtE, P7o7xCxepzk, transcribed 2026-12-13); outlier study in research.md
Direction: ask
```

Verdict line: 9
Status: AWAITING APPROVAL
Verdict (one sentence): make the key once, and reuse it on every retry.

## Hook
- Spoken (lines 1-2): "Your app pays a seller. The money leaves. But the reply? It never comes back. So did it go through? You can't tell. So your code tries again, and now that seller got paid twice."
  - Context: "Your app pays a seller" · Lean (the mirror, a lost reply): "But the reply? It never comes back. So did it go through? You can't tell." · Snapback: the retry, the safe move, is what pays twice.
- On-screen text: **"Retried once. Paid twice."**
- Visual hint: one split screen for the whole Short: client code on the left, server code and its table on the right. The reply arrow snaps; a second payment row lands in the leak colour.

## Script
| # | spoken line | visual hint | source and date |
|---|---|---|---|
| 1 | Your app pays a seller. The money leaves. But the reply? It never comes back. | client → server arrow; table row "paid"; the reply arrow snaps halfway | Stripe blog, 2017-02-22 (connection fails after the server already acted) |
| 2 | So did it go through? You can't tell. So your code tries again, and now that seller got paid twice. | a "?" over the client; retry arrow; second row in leak colour | Stripe blog, 2017-02-22 (retrying such a request repeats the operation); PayPal docs, 2026-08-11 (without a request ID, "PayPal duplicates the request") |
| 3 | The fix is idempotency. You build it in two halves. | IDEMPOTENCY types in; the split screen labels CLIENT and SERVER | Stripe docs, read 2026-12-13 (idempotent requests: "safely retrying requests without accidentally performing the same operation twice") |
| 4 | Client half: make one random key, like a receipt number, and send it with every try. | left: `const key = uuid()` above the `retry(() => pay(key))` loop; key tag `7f3a…` on the arrow | Stripe blog ("a client generates a unique ID to identify just that operation and sends it up to the server along with the normal payload"); Stripe docs ("we suggest using V4 UUIDs") |
| 5 | Server half: before paying, look the key up. New key? Pay, then save it with the answer. | right: `saved = table.get(key)` → miss → `pay()` → `table.save(key, result)`; row `7f3a… → paid` | Stripe docs ("saves the status code and body of the first request made with a given idempotency key"); Adyen docs, read 2026-12-13 ("a consistent, stateful data store to compare each request against") |
| 6 | The retry brings the same key. Seen it. Already paid. So it sends back the saved answer. | retry carries `7f3a…`; `if (saved) return saved` lights; still one row | Stripe docs ("Retries with the same key return the saved response"); Stripe blog ("the customer is charged only once") |
| 7 | That's idempotent. Press a lift button five times, you still get one lift. | IDEMPOTENT set big over the split screen; a lift button pressed 5×, one lift | Stripe docs (same operation not performed twice); lift: our metaphor |
| 8 | But here's the part that bites. Make the key inside the retry loop, and every try gets a new one, so it pays again. | left: `uuid()` slides inside the loop; retry carries `b91c…`; miss; second row (leak) | Stripe docs (the key is how the server "recognize[s] subsequent retries of the same request"); PayPal docs (a request without the earlier ID is duplicated) |
| 9 | So make the key once, and reuse it on every retry. | verdict, biggest on screen; `uuid()` back above the loop | Stripe blog ("retry it with the same idempotency key, and the customer is charged only once") |
| 10 | And this code still has one bug: two retries in the same second. Follow for that one. | the server code; two arrows arrive together; both miss the table; freeze; shuriken stamp | next Short: PayPal docs ("two simultaneous API requests with same PayPal-Request-Id … processes the first request and might fail the second"); Adyen (error 704); Stripe (concurrent requests) |

Double taps: "idempotency" (line 3) → the two halves that build it (lines 4-6) → "idempotent" with the lift button (line 7); "a random key" → "like a receipt number" (line 4); "a new one" → "the server's never seen it" (line 8).

## How it talks
Measured against six Kallaway Shorts (2026-12-13): his sentences run 2 to 25 words, he asks the viewer's question out loud, reacts, and points at the screen. Kept here: short punches ("Seen it. Already paid."), two spoken questions, "the part that bites", and an open loop pointing at the code on screen.

## The code on screen (simplified on purpose)
```js
// client
const key = uuid()                 // once, before the first try
await retry(() => pay(order, key))

// server
const saved = await table.get(key)
if (saved) return saved
const result = await chargeCard(order)
await table.save(key, result)
return result
```
This version has a race: two requests with the same key can both miss the table. That is line 10's open loop and the next Short (real systems lock the key or return a conflict: PayPal "might fail the second", Adyen error 704).

## 10 hooks considered
1. **Kept.** Your app pays a seller. The money leaves. But the reply? It never comes back. So did it go through? You can't tell. So your code tries again, and now that seller got paid twice.
2. Your pay button has a retry, and that retry can charge your user twice. (v3; describes code, not a moment)
3. One lost reply, and your seller gets paid twice. (fragment, gives away the turn)
4. Your code did the right thing. It retried. And that's exactly how the seller got paid twice. (good, but "the right thing" comes before we know what happened)
5. Here's the five lines of code that stop double payments. (no person, no stake)
6. The money left. The reply didn't. What does your code do now? (staged question)
7. Retrying a payment is the safest thing you can do, until it pays twice. (soft)
8. Imagine paying a seller twice because of one bad Wi-Fi moment. ("imagine" opener)
9. Every payment API has the same rule about retries. (unsourced "every")
10. Your seller just texted you: "you paid me twice?" (invented scene presented as real)

## Notes for the owner
- No provider is named in the voice (owner, 2026-12-13). The sources stay in the source column and go in the description.
- "seller" and the code are our example; the mechanism is what Stripe, PayPal and Adyen document.
- Line 8's trap is the mechanism itself (a new key is unknown to the server), so it no longer needs Razorpay's payout rule.
- Left out on purpose: UUIDs by name, headers, key lifetimes (Stripe 24 h, Adyen 7-14 days), status codes. v4 is in `drafts/script-v4.md`.
