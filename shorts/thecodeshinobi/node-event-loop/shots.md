# Shots: node-event-loop

Direction: hybrid (owner, 2026-12-13, "hybrid of both"). The loop is one built ring through the whole Short: a bead (the one thread) runs it, users sit round it. Each claim line brings in the real artefact as a proof card. See `directions.md`.
Theme: indigo. Stills: `out/stills/board.png` (22 keyframes, all pass `render.sh`), drawn by `assets/shots.py`.
Times are estimates at 220 wpm (154 words, about 42 s) until the voice exists; motion re-times them from `timings.json`.

## Chapters
| # | Topic | Lines | Ground |
|---|---|---|---|
| 01 | One thread | 1-2 | asanoha |
| 02 | Hand off | 3-5 | kage |
| 03 | The freeze | 6-7 | asanoha |
| 04 | 3 (second half) | 10.6-15.3 | 02 | the two places the work lands, as boxes: "network → OS kernel" with "epoll · kqueue · IOCP" under it, and a dashed pool of three threads, "files → pool", with "fs · dns · crypto · zlib" under it | S1 "offloading operations to the system kernel"; S2 epoll/kqueue/IOCP and the Worker Pool list; 2026-04-02 | bezier-source-converge-merge, reversed: paths open → OS box and its note → pool and its note | 1.0 s | none |

## Shots
| # | line(s) | time | chapter | on screen (the real thing) | source and date | recipe: a → b | hold | leak |
|---|---|---|---|---|---|---|---|---|
| 01 | 1 | 0.0-4.6 | 01 | the ring with one bead; users fill in round it; the nodejs.org sentence comes in under it, "a single JavaScript thread" boxed | nodejs.org Event Loop guide, 2026-04-02 | spotlight-hero-card: lone bead on an empty ring → users all round, doc strip up, box drawn on "single JavaScript thread" | 1.0 s on b | the box |
| 02 | 2 | 4.6-7.9 | 01 | `////…\n` slams into the ring; ring goes dashed, every user greys out with a clock; "× 40" | nodejs.org Don't Block guide, 2026-04-02 | slam-entrance-moves: block flies in from the left → lands in the centre, ring stops, users wait | 1.0 s | the slash block |
| 03 | 3 (first half) | 7.9-10.6 | 02 | ring moves left; two jobs on the bead, `fetch()` and `readFile()`; they leave on two dashed paths | both guides, 2026-04-02 | element-body-moves: chips sit on the bead → chips travel out along the paths | 0.5 s | none |
| 04 | 3 (second half) | 10.6-15.3 | 02 | the two places they land: an OS box (network) and a dashed pool of three helper threads (files); labels "OS", "thread pool" | S1 "offloading operations to the system kernel"; S2 Worker Pool list; 2026-04-02 | bezier-source-converge-merge, reversed: OS box draws with "network" → pool box lands with "files" | 1.0 s | none |
| 05 | 4 | 15.3-19.7 | 02 | the done path draws back from the OS box; `callback()` comes down onto the bead; the guide's own line `fs.readFile('/path/to/file', callback);` rises under it, with callback underlined | S1 (the readFile example), 2026-04-02 | draw-svg-trace: return path draws → callback chip → code line, callback marked | 1.0 s | none |
| 06 | 5 | 19.7-23.8 | 02 | the ring as a waiter's round: "waiter" inside, an order ticket rides out from the bead to a kitchen box ("kitchen · OS · pool"), then the bead moves on to the next table | none (a picture of S2's "orchestrate, not fulfill", no claim on screen) | glow-flyline-moves B: ticket rides to the kitchen → bead on to the next | 1.0 s | none |
| 07 | 6 | 23.8-28.4 | 03 | the "busy callback" chip sits on the ring; the ring breaks, users grey out with clocks, and a column of waiting requests stacks up beside it | S2 "all current and new clients will not get a turn", 2026-04-02 | tension-camera-moves: slow push-in → ring stops, queue builds | 1.0 s | none |
| 08 | 7 (first half) | 28.4-31.6 | 03 | proof: the guide's REDOS code with its URL bar, the regex `/(\/.+)+$/` boxed; under it, the guide's own words "…then the Event Loop will take effectively forever, blocking the Event Loop." | nodejs.org Don't Block guide, 2026-04-02 | scan-bracket-sweep: card up → the guide's warning → box on the regex | 1.0 s | the box |
| 09 | 7 (second half) | 31.6-35.5 | 03 | proof: our terminal with the real output, the late time lit; under it the two times as bars: due 10 ms (a sliver) against ran 13.8 s (full width) | our run, Node 24.19, M1, 2026-12-13 (`assets/evidence/run-2026-12-13.txt`) | typewriter-moves → due bar → ran bar runs out → late time types | 1.0 s | the number |
| 10 | 8 | 35.5-39.6 | 04 | the jammed ring with "heavy work" on it; the work moves off into the pool, the ring flows again; "Never block the loop." set biggest | S2 "You should make sure you never block the Event Loop", 2026-04-02 | outline-word-fill: jammed ring → verdict fills in, heavy work slides to the pool | 1.5 s | none |
| 11 | 9 | 39.6-43.5 | 04 | "Follow" inside the ring → the ring shrinks into the large shuriken stamp | none | logo-shrink-wordmark-lockup: ring and word → shuriken stamp | 1.5 s end hold | none |

## Owner changes
- 2026-12-13, at motion approval: "some shots are too simple". Shots 04-09 got more real detail from the sources: what the OS uses and who uses the pool (04), the guide's readFile line (05), a ticket and a kitchen (06), a queue of waiting requests (07), the guide's own warning (08), due against ran as bars (09). The staging and the shots around them are unchanged. The approved stills are in `out/stills-approved-2026-12-13/`.

## Exceptions and notes
- EXCEPTION (shot 06): no source line, because the waiter is a picture and makes no claim. This follows the "story beat" row.
- Shot 09 shows our logged run (13819 ms); the spoken line says "over two seconds" (lowest result across runs). For the render, record a fresh `node assets/evidence/stall.mjs 40` and use its real number.
- The pool is drawn with three threads to read as "a small pool"; no count is shown or spoken, because the real size is not in our sources.
- The ring is a through-line, so the ring-in recipes may lead more than once.
- One change about every 2 s: shots 01, 03, 04, 05 and 07 each have a second change inside (users fill, chips leave, labels land, chip grows); motion sets the exact frames.

Status: AWAITING APPROVAL (shots 04-09 redrawn 2026-12-13; the rest approved 2026-12-13)
