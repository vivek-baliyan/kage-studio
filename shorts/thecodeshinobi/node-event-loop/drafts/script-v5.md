# Script v5: the Node.js event loop (a zero millisecond timer that fired three seconds late)

```
Channel:   thecodeshinobi
Topic:     the Node.js event loop
Mode:      evergreen
Angle:     tested (our run R2 is the whole story)
Shape:     tested
Length:    40 s (this draft runs about 31 s: the owner found every earlier draft too long)
Goal:      follow
Refs:      none
Direction: ask
```

Verdict line: 8
Status: AWAITING APPROVAL

> History, all 2026-12-13: v1 rejected after the voice preview; v2 (opened on the regex run) "still not good"; v3 (two users) "sounds wrong for this topic"; v4 ("single threaded is half true") "degrading consistently". Owner's answers on v4: none of the drafts was close; all were **hard to follow, boring and too long**. Blocking as the angle was not rejected.
>
> Stale: `shots.md`, `motion.md` and `motion.json` were made for v1. Left untouched; redo them after this script is approved.

## What changed and why
- **One example the viewer can hold in their head:** `setTimeout(..., 0)` above a three second `while` loop. Every Node developer has written both lines. The regex needed explaining (slashes, backtracking); this needs none.
- **One idea:** the loop only runs the next thing when your code finishes. Dropped: the worker pool, the OS, await, denial of service, the waiter, characters.
- **Short spoken sentences**, about 13 words each; 114 words, about 31 s.
- **The hook is the result**, and it is a real run (R2), so the surprise is ours, not a claim.

## Hook
- Spoken (line 1): "This Node timer is set to zero milliseconds, and it fired three seconds late."
- Context: "This Node timer". Lean: "is set to zero milliseconds". Snapback: "and it fired three seconds late."
- On-screen text: `setTimeout 0 ms → ran at 3015 ms`
- Visual hint: the code, two lines big; the timer line printing `ran at 3015 ms`.

## Script
Punctuation is how it is voiced.

| # | spoken line | visual hint | source and date |
|---|---|---|---|
| 1 | This Node timer is set to zero milliseconds, and it fired three seconds late. | `setTimeout(log, 0)` big; terminal prints `timer set to 0 ms ran at 3015 ms` | R2 `assets/evidence/run-timer-zero-2026-12-13.txt`: ran at 3,004 to 3,015 ms in 3 runs, Node v24.19.0, Apple M1 (2026-12-13) |
| 2 | Right under it sits one loop that keeps the thread busy for three seconds. | `while (Date.now() - start < 3000) {}` slides in under it | R2 `assets/evidence/timer-zero.mjs` (2026-12-13) |
| 3 | Node runs your JavaScript on one thread. | one thin thread | S1 "a single JavaScript thread is used by default" (nodejs.org, updated 2026-04-02) |
| 4 | When a timer or a network reply is ready, its code waits in a queue. | timer card and reply card drop into a queue | S1 callbacks are added to a queue per phase; S2 the Event Loop "executes the JavaScript callbacks registered for events" (2026-04-02) |
| 5 | The event loop runs the next one only when your current code finishes. | the queue feeds the thread one card at a time; label EVENT LOOP | S1 "When the queue has been exhausted or the callback limit is reached, the event loop will move to the next phase"; S1 timers: "the running of other callbacks may delay them" (2026-04-02) |
| 6 | So while that loop spins, nothing else runs, not even a zero millisecond timer. | the `while` line glows; the timer card stuck at the front of the queue | R2 (2026-12-13); S1 (2026-04-02) |
| 7 | On a server, that means every user waits on your one slow function. | many request cards pile up behind it | S2 "if the Event Loop spends too long at any point, all current and new clients will not get a turn" (2026-04-02) |
| 8 | So never block the loop: keep each function quick, and move heavy work to another process. | verdict set big: NEVER BLOCK THE LOOP | S2 "You should make sure you never block the Event Loop"; offloading (Child Process, Cluster) (2026-04-02) |
| 9 | Follow for more of how Node really runs. | CTA, shuriken stamp | |

## 10 hooks considered
1. "This Node timer is set to zero milliseconds, and it fired three seconds late." **Kept**: real, one line, no jargon, the surprise is in the first sentence.
2. "setTimeout zero doesn't mean now." True (S1: a threshold, not an exact time) but no number to hold.
3. "A zero millisecond timer in Node can wait forever." "Forever" overstates; ours waited three seconds.
4. "Your Node server has one thread, and one loop can stop it." Abstract.
5. "This code prints the timer last, even though it's set to zero." Accurate, weaker than a time.
6. "Zero milliseconds. Three seconds. Same timer." Fragments, a listed tell.
7. "Why did a zero millisecond timer take three seconds?" Staged question.
8. "Node can serve thousands of users on one thread, until this line." "Thousands" has no source.
9. "One while loop froze every user on our server." We didn't run a server.
10. "We set a timer for zero and waited three seconds for it." Close to 1, slower to the point.

## Open points for the owner
- 114 words, about 31 s at 220 wpm: shorter than the 40 s target, on purpose.
- The three seconds is our own choice of loop length, said openly in line 2, so the number is a demonstration, not a discovery. The regex run (13 s) stays in `research.md` if you want a "found in the wild" version instead.
- Tells pass by hand (the humanizer skill was not run): no staged questions, dashes, triads or "not X but Y".
