# Directions: idempotency-payouts

Round 1 (owner, 2026-12-14): one persistent split screen, client code left, server code and table right, built line by line. Shots drawn on it were rejected the same day: "there is no explanation in the visuals; think out of the box so the visual explains everything meaningfully." The code boxes showed what the code says, not what happens.

Round 2 keeps the split (client left, server right) and one line of code per side, but objects carry the meaning, so it reads with the sound off. Board: `out/directions/board.png` (end states of hook, turn, verdict; all pass `render.sh`). Drawn by `assets/directions.py`.

## 1 · The wall
The split line is a brick wall with a slot. Your app pushes a $40 slip through; the server puts every slip it pays on a spike; the reply dies at the wall. Why it fits: the hook's question is "did it go through? You can't tell", and a wall you can't see through is that sentence. Paid twice = two slips on the spike. The key is the number on the slip; the trap is a new number on each slip; the verdict is one number on every try and the server sending back "already paid".

## 2 · Torn tickets
Before the first try your app tears a ticket in two and keeps one half; the server pins the other half on its board. The torn edge is drawn from the key, so the same key means the edges match. Why it fits: "same key" becomes something you see (two edges that fit) instead of a hex string you must read; the trap is a new tear each try, edges that fit nothing. The hook shows the seller's phone getting "+ $40 received" twice.

Recommendation: 1, the wall. It explains the cause (you can't see the server) as well as the fix, and its objects (slip, spike, slot) carry through all 9 lines, including line 9's race: two slips through the slot at once, both checked against an empty spike. The torn edge from 2 could be the slip's key mark if you want both.

Picked: 1 · the wall (owner, 2026-12-14).


Cleanup (owner, 2026-12-15): working files were removed once the video was done. `assets/directions.py` is in git history (commit 6385512).

Status: PICKED (owner, 2026-12-14)
