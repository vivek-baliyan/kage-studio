# Research: idempotency in real payment systems (read 2026-12-13)

Owner's brief (2026-12-13): explain idempotency and how real payment systems use it; not the HTTP-spec angle. Earlier attempts are archived in `archive/2026-12-13-idempotency-keys-short/` (`idempotency-keys`: Riya story and HTTP spec; `payment-failed-money-debited`: off topic).

## Sources (pages read in full; text copies in `assets/sources/`)
| # | Title | Outlet | Date | URL |
|---|---|---|---|---|
| S1 | Payout Idempotency | Razorpay X API docs | last modified 2026-12-01 | https://razorpay.com/docs/api/x/payout-idempotency/ |
| S2 | Idempotency | PayPal Developer docs | last updated 2026-08-11 | https://developer.paypal.com/api/rest/reference/idempotency/ |
| S3 | API idempotency | Adyen docs | no date on page, read 2026-12-13 | https://docs.adyen.com/development-resources/api-idempotency/ |
| S4 | Designing robust and predictable APIs with idempotency | Stripe blog (Brandur Leach) | 2017-02-22 | https://stripe.com/blog/idempotency |
| S5 | Idempotent requests | Stripe API reference | no date on page, read 2026-12-13 | https://docs.stripe.com/api/idempotent_requests |
| S6 | Idempotence | Wikipedia | read 2026-12-13 (revision 1389778475) | https://en.wikipedia.org/wiki/Idempotence |

## Facts
### Razorpay payouts (S1)
- "Razorpay uses Idempotency Key for payout API requests, so that the requests can be retried safely. The Idempotency Key is a unique value that you generate which will be used to recognize subsequent retries of the same request." (lines 5-6)
- "This is useful when an API request is disrupted during transit." Example: "There is a network issue and the system does not return a processed value. After sometime, you retry the payout using the same Idempotency Key." "The system maps both attempts to a single payout because of the same Idempotency Key used." (lines 2, 6)
- "Subsequent requests using the same key will return the saved result, thereby avoiding duplication. Hence we recommend you to use the same Idempotency Key for all attempts of the same payout until it is processed or failed." (lines 6, 8)
- "Idempotency key has been made mandatory for all payout requests since March 15, 2025." (line 1)
- "Ensure that you do not retry the same payout using a fresh Idempotency Key when the first attempt is still processing. The system will treat them as different payouts and will process both resulting in duplication." (lines 1, 7)
- If attempts with a key are failed: "You generate a new key to retry the payout." (note for line 8: "until it's processed or failed")

### PayPal (S2)
- Header `PayPal-Request-Id`: "a unique user-generated ID that the server stores for a period of time."
- "when you omit the PayPal-Request-Id header from a request, PayPal duplicates the request." (line 3)
- "when you include a previously specified PayPal-Request-Id header in a request, PayPal returns the latest status of the previous request that used that same header."
- Example: a capture request "times out but the server captures the payment. You retry the original request with the same PayPal-Request-Id header … The server does not capture the payment again because the capture succeeded in the first call."
- "When you send two simultaneous API requests with same PayPal-Request-Id header, PayPal processes the first request and might fail the second request." (part two)
- Recommends UUIDs (38 single-byte characters max).

### Adyen (S3)
- Header `idempotency-key`, max 64 characters, "We recommend using a UUID." Keys "valid for a period of 7 to 14 days after first submission."
- "If the Adyen payments platform already processed the request, the response to the first attempt will be returned without duplication." (line 6)
- Duplicate before the first completes: "HTTP 422 – Unprocessable Entity or HTTP 409 - Conflict status with the error code 704: "request already processed or in progress"." Two requests at the same time with the same key: "One will end up being processed while the other will return a transient error." (part two)
- "To enable idempotent behavior, Adyen must retain a consistent, stateful data store to compare each request against." (line 5: the server saves the key)
- Supports idempotency on POST; "GET, DELETE and PUT are idempotent by definition".

### Stripe (S4, S5)
- Blog: "a client generates a unique ID to identify just that operation and sends it up to the server along with the normal payload." (line 5)
- Docs: "Stripe saves the status code and body of the first request made with a given idempotency key after endpoint execution begins." "Retries with the same key return the saved response, including `500` errors." "Stripe automatically removes keys after they're at least 24 hours old."

### The word (S6)
- "The term was introduced by American mathematician Benjamin Peirce in 1870", for elements of algebras "that remain invariant when raised to a positive integer power".
- Idempotence: operations that "can be applied multiple times without changing the result beyond the initial application"; for functions, f(f(x)) = f(x).
- From idem + potence, "the same power".

### Key lifetime, compared (not spoken; part two or three)
Stripe: removed after at least 24 h. Adyen: valid 7-14 days. PayPal: "for a period of time", per API. Razorpay: not stated on S1.

## Disagreements and limits
- What a concurrent duplicate gets back differs: PayPal "might fail the second request"; Adyen returns 422/409 with error 704 or a transient error; Stripe saves nothing for a request that "conflicts with another request that's executing concurrently" (docs, read 2026-12-13 for the earlier draft). Kept for part two.
- The lift-button picture (line 4) is our metaphor; ByteMonk uses an elevator button too (below). No sentence reused.
- Airbnb's engineering post "Avoiding Double Payments in a Distributed Payments System" (medium.com/airbnb-engineering) is blocked by Cloudflare for automated reads. UNVERIFIED, off screen; could carry a part three if the owner opens it.
- No claim about how many payouts or payments get retried; none of the sources gives a number.

## Outlier study (yt-dlp, 2026-12-13)
From about 190 results for "idempotency" searches (full list: `assets/refs/outliers-idempotency.tsv`, views / subscribers as read 2026-12-13) plus the payment-specific ones:

| Video | Channel (subs) | Views | Views/subs | What it does |
|---|---|---|---|---|
| [Idempotency in Cows and REST APIs](https://www.youtube.com/watch?v=6dVNdFwqeKs) | restapitutorial (2,770) | 206,399 | 74x | dry definition, "What?", an everyday picture, then the HTTP methods |
| [Idempotency in APIs Explained + Code Example](https://www.youtube.com/watch?v=dZTkBeB_dmg) | Arkynate (818) | 28,681 | 35x | one plain sentence, payment retry as the stake, key in a header, saved result returned |
| [Idempotency - What it is and How to Implement it](https://www.youtube.com/watch?v=XAccGbtl3Z8) | Alex Hyett (77,200) | 95,412 | 1.2x | (captions blocked, HTTP 429) |
| [Build a robust Payments service using Idempotency Keys](https://www.youtube.com/watch?v=m6DtqSb1BDM) | Arpit Bhayani (222,000) | 91,204 | 0.41x | Instagram double-tap like as the picture, then "/pay/B/20000" retried twice |
| [Designing Idempotent API Endpoints for Payments at Stripe](https://www.youtube.com/watch?v=J2IcD9FZvZU) | Arpit Bhayani (222,000) | 48,535 | 0.22x | opens on a transfer API retried after a network glitch, money deducted twice |
| [Nobody likes being charged twice!](https://www.youtube.com/watch?v=Pu0jiwA5Nwo) | Stripe Developers (1,150,000) | 169,748 | 0.15x | "Picture this" checkout, Wi-Fi drops, charged twice; keys plus queues |
| [Idempotency and Intelligent Retry, PayPal](https://www.youtube.com/watch?v=S3nq_Iq4eMI) | ByteMonk (409,000) | 11,106 | 0.03x | elevator-button picture, key flow at PayPal, backoff |
| [Sandbox Short: Idempotency](https://www.youtube.com/watch?v=J9jkEdNo5F8) | Square Developer (12,000) | 3,039 | 0.25x | the biggest idempotency Short found |

What works across them: the term said, then one everyday picture; money retried twice as the stake; key in a header, server saves the result, retry gets the saved result.
What none of them has, our angle: a real system's current rule and its trap. Razorpay made the key mandatory for payouts on 2025-03-15, and its own docs say a fresh key on a retry pays out twice.
Idempotency Shorts are all small (top 3K views), so the topic is open for a Short.
