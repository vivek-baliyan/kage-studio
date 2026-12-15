# Script v4: idempotency, told as one payout, in a spoken voice (2026-12-13)

```
Channel:   thecodeshinobi
Topic:     idempotency keys, told as one payout your app sends (Razorpay payout docs as the proof, Stripe and PayPal behind them)
Mode:      evergreen
Angle:     story
Shape:     one incident told as it happens: lost reply, retry pays twice, the key as a receipt number, the trap, verdict, CTA
Length:    40 s
Goal:      follow
Refs:      Kallaway Shorts for delivery (u6XA0Kv27fQ, FE12Wb13zXU, 1SLa4ByB7hE, WgwBEJQAWgQ, pCuqDsxFPtE, P7o7xCxepzk, transcribed 2026-12-13); outlier study in research.md
Direction: ask
```

Verdict line: 9
Status: AWAITING APPROVAL
Verdict (one sentence): one payout, one key, every retry.

## Hook
- Spoken (lines 1-2): "Your app pays a seller. The money leaves. But the reply? It never comes back. So did it go through? You can't tell. So your code tries again, and now that seller got paid twice."
  - Context: "Your app pays a seller" · Lean (the mirror, a lost reply): "But the reply? It never comes back. So did it go through? You can't tell." · Snapback: the retry, the safe move, is what pays twice.
- On-screen text: **"Retried once. Paid twice."**
- Visual hint: one diagram that stays for the whole Short: app on the left, Razorpay on the right, a ledger under Razorpay. The reply arrow snaps; a second payout row lands in the leak colour.

## Script
| # | spoken line | visual hint | source and date |
|---|---|---|---|
| 1 | Your app pays a seller. The money leaves. But the reply? It never comes back. | app → Razorpay arrow; ledger row "paid"; the reply arrow snaps halfway | Razorpay X docs, 2026-12-01 ("There is a network issue and the system does not return a processed value") |
| 2 | So did it go through? You can't tell. So your code tries again, and now that seller got paid twice. | a "?" over the app; retry arrow; second ledger row in leak colour | Stripe blog, 2017-02-22 (a retry after the server already acted repeats it); PayPal docs, 2026-08-11 (no request ID: "PayPal duplicates the request") |
| 3 | That's why Razorpay makes every payout carry a key, since March 2025. | the ledger clears; a key tag clips onto the payout arrow; Razorpay doc line as evidence card | Razorpay X docs, 2026-12-01 ("Idempotency key has been made mandatory for all payout requests since March 15, 2025") |
| 4 | Not a password. Just a random string your app makes up, like a receipt number. | key tag zooms: `7f3a…`, labelled "receipt no." | Stripe docs, read 2026-12-13 ("a unique key … we suggest using V4 UUIDs"); receipt number: our metaphor |
| 5 | Razorpay writes it down, right next to the payout. | ledger row: `7f3a… → paid` | Razorpay X docs ("Razorpay saves the response to the first request made with an Idempotency Key") |
| 6 | So the retry comes in with the same receipt. Already paid. It just hands back the first answer. | retry carries `7f3a…`; ledger row lights; the same reply goes back; still one row | Razorpay X docs ("The system maps both attempts to a single payout"; "Subsequent requests using the same key will return the saved result") |
| 7 | That's idempotent. Press a lift button five times, you still get one lift. | IDEMPOTENT set big over the diagram; a lift button pressed 5×, one lift | Stripe docs (retry "without accidentally performing the same operation twice"); lift: our metaphor |
| 8 | But here's the part that bites. Make a new key while the first one's still processing, and Razorpay's own docs say it pays both. Look. | retry carries `b91c…`; first row "processing"; two rows, two payouts (leak); evidence card with the line boxed | Razorpay X docs, 2026-12-01 ("do not retry the same payout using a fresh Idempotency Key when the first attempt is still processing … will process both resulting in duplication") |
| 9 | So one payout, one key, every retry. | verdict, biggest on screen, over the one-row ledger | Razorpay X docs ("use the same Idempotency Key for all attempts of the same payout until it is processed or failed") |
| 10 | Follow, and next I'll show you two retries landing in the same second. | CTA, shuriken stamp | next Short: PayPal docs ("When you send two simultaneous API requests with same PayPal-Request-Id header, PayPal processes the first request and might fail the second request"); Adyen (error 704) |

Double taps: "a key" (line 3) → "a random string … like a receipt number" (line 4); "idempotent" (line 7) → the lift button; "a new key" → "a new receipt" (line 8).

## How it talks (v3 → v4)
Measured against six Kallaway Shorts (2026-12-13): his sentences run 2 to 25 words, he asks the viewer's question out loud, reacts, and points at the screen.
| | v3 | v4 |
|---|---|---|
| Sentences of 5 words or fewer | 0 | 7 |
| Questions asked out loud | 0 | 2 |
| Narrator reacts | never | "the part that bites", "Already paid." |
| Points at the screen | never | "Look." on the evidence card |
| Story | three numbered steps and a trap | one payout, start to finish; the steps happen inside it |

## 10 hooks considered
1. **Kept.** Your app pays a seller. The money leaves. But the reply? It never comes back. So did it go through? You can't tell. So your code tries again, and now that seller got paid twice.
2. Your pay button has a retry, and that retry can charge your user twice. (v3; describes code, not a moment)
3. One lost reply, and your seller gets paid twice. (fragment, gives away the turn)
4. Your code did the right thing. It retried. And that's exactly how the seller got paid twice. (good, but "the right thing" comes before we know what happened)
5. Razorpay won't send a payout without one string. Here's why. (rule first, no person)
6. The money left. The reply didn't. What does your code do now? (staged question)
7. Retrying a payout is the safest thing you can do, until it pays twice. (soft)
8. Imagine paying a seller twice because of one bad Wi-Fi moment. ("imagine" opener)
9. Every payment API has the same rule about retries. (unsourced "every")
10. Your seller just texted you: "you paid me twice?" (invented scene presented as real)

## Notes for the owner
- The story is now about a payout (your app paying a seller), because Razorpay's trap and its mandatory-key rule are written for payouts. Stripe and PayPal back the general mechanism.
- Spoken lines are written as speech: fragments, two questions and the asides are on purpose. Punctuation is how Kokoro reads them.
- "seller" is our example; Razorpay's docs talk about payouts in general.
- Left out on purpose: UUIDs by name, headers, key lifetimes (Stripe 24 h, Adyen 7-14 days), status codes, concurrent retries (the CTA's next Short). All in `research.md`.
