# Publish package: idempotency-payouts

Video: `out/video.mp4` (60.3 s, 1080x1920, voice + music + effects, -14.2 LUFS). Thumbnail: `out/thumbnail.png` (1080x1920): the world at 11.05 s (two slips on the spike, the seller card at +$80 in orange) with "Retried once." in ink and "Paid twice." in orange. Upload it as the Short's thumbnail in the YouTube app if offered; otherwise pick the frame at 11 s. You upload by hand; nothing was uploaded.

## Title (pick one, under 60 characters)
1. Retried Once. Paid Twice. (Pick: the hook's own words, the claim the video then explains)
2. How Idempotency Keys Stop Double Payments (how it really works; says the topic by name)
3. Why Your Payment Retry Paid the Seller Twice (incident)

## Description (copy everything between the lines)
---
Your app pays a seller, the reply never comes back, and the retry pays them twice. Here is how idempotency fixes it: one key made before the first try, and a server that checks "have I seen this key?" before it pays. And the one place it goes wrong: a new key inside the retry loop.

Make the key once, and reuse it on every retry.

Sources (as I read them, with dates):
- Stripe blog, "Designing robust and predictable APIs with idempotency", 2017-02-22: https://stripe.com/blog/idempotency
- Stripe API reference, "Idempotent requests", read 2026-12-13: https://docs.stripe.com/api/idempotent_requests
- PayPal Developer docs, "Idempotency", last updated 2026-08-11: https://developer.paypal.com/api/rest/reference/idempotency/
- Adyen docs, "API idempotency", read 2026-12-13: https://docs.adyen.com/development-resources/api-idempotency/
- Wikipedia, "Idempotence", read 2026-12-13: https://en.wikipedia.org/wiki/Idempotence

The phone, wall, spike and seller card are drawn to explain, not captured from a real system. The code on screen is simplified on purpose, and it still has a race when two retries land at once: that's the next Short.

Music: generated locally with ACE-Step 1.5 (MIT).
Sound effects: CC0 recordings (Kenney, BigSoundBank, Freesound) shaped with Earshot. Full list in the project CREDITS.

Follow for part two: two retries, same key, same second.

#idempotency #systemdesign #backend #payments #programming
---

## Pinned comment
The code in this Short still has one bug: two retries with the same key arriving in the same second can both miss the table and both pay. How would you stop it? Lock the key, or return a conflict? Part two shows what the payment APIs actually do.

## Settings
- Category: Science & Technology. Audience: not made for kids.
- Altered or synthetic content: yes, if YouTube asks about the narrator. The voice is a synthetic voice (ElevenLabs). The picture is a drawn 3D scene: no real person, place or event.
- Tags: optional, skipped (channel.md §6).

## Check before you post
- Line 9 promises part two (the race). It is not made yet: the pinned comment and the description's last line promise it too.
- The voice says "receipt number" once (line 3) while the screen says "key". Left as it is, your call at script approval.
- No provider is named in the voice or on screen (your rule, 2026-12-13); they are named only as sources in the description.
- Watch the video once with sound on a phone before posting.

Status: AWAITING APPROVAL
