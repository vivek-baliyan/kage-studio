# Directions: consistent-hashing (2026-12-13)

Three key moments, end states: hook (line 1), turn (line 5, "The fix is consistent hashing"), verdict (line 9). Same Indigo theme, colours and fonts in both; they differ only in what is on screen.

Board: `out/directions/board.png` (stills drawn by `assets/directions.py`, all six pass the frame check).

## 1 · The real run
Our own terminal is the through-line: the `measure.py` run is shown as itself, and each moment boxes the one line that matters (79.94% for the hook, 19.41% for the turn, then the real `% n` line in our code struck for the verdict).
Why it fits: the angle is tested, so the proof is our run and every number on screen is a real output line. Risk: the mechanism (a ring, clockwise) never gets a picture, so lines 5 to 8 would need diagrams anyway.

## 2 · One built object
A row of four servers with key chips above; a fifth server lands and 16 of 20 chips light up as moved. At the turn the row bends into a ring; at the verdict S5 drops onto the ring, only the arc just behind it lights, and `% N` sits struck out in the middle.
Why it fits: the shape is how-it-works, and the whole idea is spatial (a ring, keys walking clockwise, one arc moving). The real run still appears as an evidence card on lines 3 and 7, where the numbers are spoken.

Recommendation: 2, with the terminal run as evidence cards on lines 3 and 7.

Picked: hybrid of 1 and 2 (owner, 2026-12-13, "hybrid of both"). The built object (server row that bends into a ring) carries the mechanism; our real `measure.py` run carries every number (lines 1, 2, 3, 7) and the verdict strikes our real `h(k) % n` line inside the ring.
EXCEPTION: the verdict borrows direction 1's struck code line and puts it in direction 2's ring.
