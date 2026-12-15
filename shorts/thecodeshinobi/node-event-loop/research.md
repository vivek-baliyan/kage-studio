# Research: the Node.js event loop

Read in full on 2026-12-13. Both pages last changed in the nodejs.org repo on 2026-04-02 (GitHub commit history for `apps/site/pages/en/learn/asynchronous-work/*.md`). On screen, date them "nodejs.org, updated 2026-04-02".

## Sources
| # | Title | Outlet | Date | URL |
|---|---|---|---|---|
| S1 | The Node.js Event Loop | nodejs.org (Learn) | last updated 2026-04-02 | https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick |
| S2 | Don't Block the Event Loop (or the Worker Pool) | nodejs.org (Learn) | last updated 2026-04-02 | https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop |
| R1b | Rerun of R1, logged | own run, log `assets/evidence/run-2026-12-13b.txt` | 2026-12-13 15:28 | Node v24.19.0, Apple M1, load avg 2.8 |
| R2 | Zero ms timer under a 3 s busy loop | own run, `assets/evidence/timer-zero.mjs`, log `assets/evidence/run-timer-zero-2026-12-13.txt` | 2026-12-13 18:21 | Node v24.19.0, Apple M1 |
| R1 | Our run of S2's REDOS regex | own run, `assets/evidence/stall.mjs`, log `assets/evidence/run-2026-12-13.txt` | 2026-12-13 | Node v24.19.0, Apple M1 |

## Facts (each with its source)
One thread, many clients
- "a single JavaScript thread is used by default", and the event loop lets Node do non-blocking I/O "by offloading operations to the system kernel whenever possible." (S1)
- "The secret to the scalability of Node.js is that it uses a small number of threads to handle many clients." (S2)
- Two kinds of thread: "one Event Loop ... and a pool of k Workers in a Worker Pool (aka the threadpool)." (S2) So "one thread" is true for your JavaScript, not for the whole process. The script says "runs your JavaScript on one thread".

Where slow work goes
- Network: the loop asks the OS to watch file descriptors (epoll on Linux, kqueue on macOS, IOCP on Windows) and runs the callback when the OS says one is ready. (S2) When a kernel operation completes, "the kernel tells Node.js so that the appropriate callback may be added to the poll queue." (S1)
- Worker Pool (libuv): file system APIs (all except fs.FSWatcher and the explicitly sync ones), dns.lookup/lookupService, crypto.pbkdf2/scrypt/randomBytes/randomFill/generateKeyPair, zlib (non-sync). (S2) This is the "small pool of helper threads" in line 3.
- "the Event Loop executes the JavaScript callbacks registered for events, and is also responsible for fulfilling non-blocking asynchronous requests like network I/O." (S2)
- libuv is "the C library that implements the Node.js event loop and all of the asynchronous behaviors of the platform." (S1)

The stall
- "If a thread is taking a long time to execute a callback (Event Loop) or a task (Worker), we call it 'blocked'." "While a thread is blocked working on behalf of one client, it cannot handle requests from any other clients." (S2)
- "All incoming requests and outgoing responses pass through the Event Loop. This means that if the Event Loop spends too long at any point, all current and new clients will not get a turn. You should make sure you never block the Event Loop." (S2) Applies to await and Promise.then too. (S2)
- Apache-style thread-per-client lets the OS give others a turn; in Node, "The fair treatment of clients is thus the responsibility of your application." (S2)
- REDOS example: route checks a path with `/(\/.+)+$/`. A filePath of 100 slashes then a newline makes "the Event Loop ... take effectively forever", and "all other clients [do] not get a turn until the regexp match finishes." (S2) Same blocking can be used as a denial-of-service attack. (S2)
- Other blockers named: sync crypto/zlib/fs/child_process APIs; JSON.parse on a 50 MB string took 1.3 s in their test (hardware not given). (S2)
- Timers are a minimum threshold, not an exact time; "the running of other callbacks may delay them." (S1)

Our run (R1, 2026-12-13, Node v24.19.0, Apple M1, other sessions running on the machine)
- `stall.mjs N` sets a 10 ms timer, then runs S2's regex on N slashes + newline.
- 20 slashes: regex 1 ms, timer ran at 11 ms. 30: 105 ms / 107 ms. 40: 13,791 ms / 13,819 ms.
- An earlier scratch run of 40 slashes took 2,575 ms. Timings vary a lot run to run (load from other sessions), but every 40-slash run held the loop for more than two seconds, and time grows roughly 1.5 to 2.5x per extra slash pair. Hence "over two seconds" in the script, the floor across runs.
- We did not run 100 slashes (S2's number); at this growth it would not finish.

Rerun (R1b, 2026-12-13 15:28, for script v2)
- 30 slashes 127 ms; 36: 2,652 ms; 38: 6,287 ms; 40: 21,534 / 14,852 / 13,170 ms (timer ran 2-5 ms after the regex let go each time). Three more unlogged 40-slash runs in the same session: 12,984 / 13,149 / 15,988 ms.
- So the 2,575 ms scratch run above was the outlier, and it was never logged. Logged floor for 40 slashes: 13,170 ms. Script v2 says "over thirteen seconds". Each extra pair of slashes multiplied the time by about 2.4 to 2.6.

More from S2 (re-read 2026-12-13, nodejs.org page)
- "each of your JavaScript callbacks should complete quickly. This of course also applies to your await's, your Promise.then's, and so on."
- On evil input: "a malicious client could submit this 'evil input', make your threads block, and keep them from working on other clients. This would be a Denial of Service attack."

The fix (S2)
- Keep callbacks small: bound input, reason about complexity. Partition (yield with setImmediate) or offload to a separate pool (Child Process, Cluster, C++ addon). "the Event Loop should orchestrate client requests, not fulfill them itself."
- Don't block the Worker Pool either: one long task cuts the pool by one worker until it ends. Kept off screen (time).

## Disagreements and limits
- The pitch's hook said "thousands of users at once". Neither source gives a number; S2 says "many clients". UNVERIFIED, off screen. The script says "a crowd of users".
- S2 lists offloading options from an older era ("reasonably complete as of Node.js v9", node-webworker-threads). It does not mention `worker_threads`. The script says "move heavy work off it" and names no tool, so it stays inside S2.
- S2's pool size `k` is never given. The default of 4 threads is UNVERIFIED (not in these sources), so the script says "a small pool".
- S1's phase diagram (timers, poll, check ...) and the Node 20 change (timers now run after poll) are accurate but too fine for 40 s. Left out on purpose; the waiter picture does not contradict it.
- V8 has changed since S2's REDOS text was written; our run on Node 24 confirms the regex still backtracks exponentially.

## Angle
The topic is worn: most explainers stop at "one thread, async I/O, the loop". What stands out here is the stall, shown with a real run: the exact regex from Node's own guide, a 10 ms timer, and the clock. The channel rule "every code result shown is real" is met by `assets/evidence/run-2026-12-13.txt` (shots can screen-record a fresh run).

## Reference notes (2026-12-13, for script v3)
The owner asked for a storytelling method chosen from references. Sandcastles global search: blocked on the Starter plan. yt-dlp: YouTube returned HTTP 429 after two subtitle downloads. Captions saved in `assets/refs/`.
- **techie007.dev, "How to prevent double booking in tatkal"** (Instagram reel, 2026-10-06, 1,057,874 views, 11.5x channel average; Sandcastles analysis). Scenario hook with two named people and one seat, "how do you make sure only one gets it?", then the naive code, why it fails, the fix. Gets right: a human clash on a shared resource makes a system topic a story. Misses: no proof that the failure happens. Our angle: the same clash on Node's one thread, proved with our run.
- **aibutsimple, looped-transformer reel** (Instagram, 2026-10-31, 100,373 views; Sandcastles analysis). Build-up chain: "if you take X… so you… but… so you get Y", name at the end. Gets right: the viewer builds the thing. Misses: no stakes.
- **Lydia Hallie, "JavaScript Visualized - Event Loop, Web APIs, (Micro)task Queue"** (YouTube, eiC58R16hb8, 1.27M views at fetch). Long; starts by zooming out to the runtime parts. Browser, not Node. Gets right: one visual per component. Misses: no story; too long for a Short.
- **"The Genius Behind Node.js Single Thread Model"** (YouTube, os7KcmJvtN4, 90.5K views at fetch). Restaurant, waiters, one chef. Shows the analogy is the stock one; v1 and v2 used it and were rejected.
- Event-loop Shorts found on YouTube search are small (top: O9h8ZOgQU14, "Event loop in under 60 seconds", 4,132 views, music and on-screen text only, no narration), so there is no proven Short on this exact topic to beat.

## R2 (2026-12-13, for script v5)
- `setTimeout(log, 0)`, then `while (Date.now() - start < 3000) {}`. Timer ran at 3,015 / 3,004 / 3,008 ms; the loop ended at 3,000 ms each time. Matches S1: a timer is a threshold, and "the running of other callbacks may delay them".
