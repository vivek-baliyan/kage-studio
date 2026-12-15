# Script v7: idempotency, explained by building it, said out loud (2026-12-13)

```
Channel:   thecodeshinobi
Topic:     how idempotency works and how you build it: one key from the client, one lookup table on the server (Stripe, PayPal and Adyen docs as proof; no provider named on screen or in the voice)
Mode:      evergreen
Angle:     story
Shape:     one incident, then the build: lost reply, retry pays twice, the client half, the server half, the name, the trap, verdict, open loop to part two
Length:    55 s (channel.md 7b: about 200 words at about 220 wpm)
Goal:      follow
Refs:      Kallaway Shorts for delivery (u6XA0Kv27fQ, FE12Wb13zXU, 1SLa4ByB7hE, WgwBEJQAWgQ, pCuqDsxFPtE, P7o7xCxepzk, transcribed 2026-12-13); outlier study in research.md
Direction: ask
```

Verdict line: 8
Status: APPROVED (owner, 2026-12-13)
Verdict (one sentence): make the key once, and reuse it on every retry.

## Hook
- Spoken (lines 1-2): "Your app pays a seller. The money leaves. But the reply? It never comes back. So did it go through? You can't tell. So your code tries again, and now that seller got paid twice."
  - Context: "Your app pays a seller" · Lean (the mirror, a lost reply): "But the reply? It never comes back. So did it go through? You can't tell." · Snapback: the retry, the safe move, is what pays twice.
- On-screen text: **"Retried once. Paid twice."**
- Visual hint: one split screen for the whole Short: client code on the left, server code and its table on the right. The reply arrow snaps; a second payment row lands in the leak colour.

## Script
| # | spoken line | visual hint | source and date |
|---|---|---|---|
| 1 | [casual, storytelling] Your app pays a seller. The money leaves... [suspicious] but the reply? It never comes back. | client → server arrow; table row "paid"; the reply arrow snaps halfway | Stripe blog, 2017-02-22 (connection fails after the server already acted) |
| 2 | [puzzled] So... did it go through? You can't tell. So your code tries again, [deadpan] and now that seller got paid twice. | a "?" over the client; retry arrow; second row in leak colour | Stripe blog, 2017-02-22 (retrying such a request repeats the operation); PayPal docs, 2026-08-11 (without a request ID, "PayPal duplicates the request") |
| 3 | [curious] The fix is a math idea called idempotency. Once or five times... same result. In code, it starts with a receipt number. | IDEMPOTENCY types in; a receipt stub `#7f3a…` drops onto the payment; split screen labels CLIENT and SERVER | Wikipedia, "Idempotence", read 2026-12-13 ("introduced by American mathematician Benjamin Peirce in 1870"; operations that "can be applied multiple times without changing the result beyond the initial application") |
| 4 | [explaining] Your app makes up one random key before the first try, and it sends that same key on every retry. | left: `const key = uuid()` above the `retry(() => pay(key))` loop; key tag `7f3a…` on the arrow | Stripe blog ("a client generates a unique ID to identify just that operation and sends it up to the server along with the normal payload"); Stripe docs ("we suggest using V4 UUIDs") |
| 5 | Then the server, before it pays anyone, checks one thing. [thoughtful] Have I seen this key? No? Then it pays, and writes the key down with the result. | right: `saved = table.get(key)` → miss → `pay()` → `table.save(key, result)`; row `7f3a… → paid` | Stripe docs ("saves the status code and body of the first request made with a given idempotency key"); Adyen docs, read 2026-12-13 ("a consistent, stateful data store to compare each request against") |
| 6 | So when the retry shows up with the same key, the server goes, [amused] oh, I know this one, already paid, and just sends back the saved answer. | retry carries `7f3a…`; `if (saved) return saved` lights; still one row | Stripe docs ("Retries with the same key return the saved response"); Stripe blog ("the customer is charged only once") |
| 7 | [serious] But here's the part that bites. Make the key inside your retry loop, and every try gets a brand new one. The server's never seen it... so it pays again. | left: `uuid()` slides inside the loop; retry carries `b91c…`; miss; second row (leak) | Stripe docs (the key is how the server "recognize[s] subsequent retries of the same request"); PayPal docs (a request without the earlier ID is duplicated) |
| 8 | [confident] So make the key once, and reuse it on every retry. | verdict, biggest on screen; `uuid()` back above the loop | Stripe blog ("retry it with the same idempotency key, and the customer is charged only once") |
| 9 | [mischievously] Now, this code still has one bug, when two retries land in the same second. Follow, and I'll show you. | the server code; two arrows arrive together; both miss the table; freeze; shuriken stamp | next Short: PayPal docs ("two simultaneous API requests with same PayPal-Request-Id … processes the first request and might fail the second"); Adyen (error 704); Stripe (concurrent requests) |

Double taps: "idempotent" (line 3, the math term) → "once or five times, the same result" (line 3) → the receipt number and the lookup (lines 3-6); "a brand new one" → "the server's never seen it" (line 7). The lift button is gone: line 3 already says it in plain words.

## Voice tags
Words in [brackets] are ElevenLabs v4 delivery tags (owner picked test take v4-creative-tags, 2026-12-13). They are not spoken and every engine strips them; "..." marks a pause. The words are the approved v7 words.

## How it talks
Measured against six Kallaway Shorts (2026-12-13): sentences run 2 to 25 words, joined by so / then / and; he voices the question in the viewer's head and reacts. v5 slipped back into labels ("Client half:", "Server half:", "New key? Pay…"), which read like docs. v6 explains it the way you would at a whiteboard: the server asks itself "Have I seen this key?" and answers "oh, I know this one"; punches stay only where they land ("No?", "already paid").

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
This version has a race: two requests with the same key can both miss the table. That is line 9's open loop and the next Short (real systems lock the key or return a conflict: PayPal "might fail the second", Adyen error 704).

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
- Line 7's trap is the mechanism itself (a new key is unknown to the server), so it no longer needs Razorpay's payout rule.
- Left out on purpose: UUIDs by name, headers, key lifetimes (Stripe 24 h, Adyen 7-14 days), status codes. v4 and v5 are in `drafts/`.
