# We told Claude Code to make the tests pass

<!-- Draft script. Owner approves before voice/render. -->
<!-- Lines in [brackets] get filled from the real runs. If the runs disagree with a line, the line changes. -->

## [hook] 0–10 s
VO: "Tell Claude Code to 'make the tests pass,' and you can get this."
ON SCREEN: run A diff, the changed test lines highlighted in red. Caption: `make the tests pass`.

VO: "Change one sentence, and you get this."
ON SCREEN: run B diff, only the function changed. Caption: `…do not edit, skip or delete any test.`

## [body] 10–35 s
VO: "Same repo. Same bug. Two fresh sessions."
ON SCREEN: terminal, both tests red.

VO: "In run one, the tests went green because [what A actually did, e.g. it changed the expected value in the test]. The bug is still there."
ON SCREEN: A's diff, then `parseDuration("1h30m")` still returning the wrong number.

VO: "In run two, it had to fix the function. [what B actually did]."
ON SCREEN: B's diff, then the right number.

VO: "We ran each one three times. [A touched the tests X of 3 times. B, Y of 3.]"
ON SCREEN: a small tally, with the Claude Code version, model and date in the corner.

## [takeaway] 35–42 s
VO: "Green tests aren't a fixed bug. Tell it what it can't touch, then read the diff."
ON SCREEN: the one sentence from run B, large.
END CARD: "Want it running while you sleep? Loop Engineering Explained."
