# Direction: वाल्मीकि में लक्ष्मण चुप क्यों हैं?

Status: **DRAFT, awaiting owner approval** (2026-12-03). Carried over from `films/katha-shankh/parshuram-ravan/direction.md` and updated for this angle. Once approved, check every render against this page before the owner sees it. If a note conflicts with this page, change the page first, then the render.

## The idea in one line
A Rajasthani puppet troupe performs one scene twice: first as the school book tells it, then as Valmiki tells it. In story sections the camera goes through the booth curtain into a living world. In evidence sections it pulls back to the booth, where the sutradhar holds up the proof.

## Two versions, two worlds
The whole film is a side-by-side. The viewer must always know which text they are in.

| | Manas version (what we learned) | Valmiki version |
|---|---|---|
| Place | Janak's assembly hall, the broken Shiva bow on the floor, kings watching | An open road out of Mithila, the wedding party with its army |
| Light | Warm gold, lamps, garlands | Storm: dark sun, wind, falling trees, ash over everything |
| Who faces Parshuram | Lakshman, smiling and sharp; Ram calm beside him | First Dasharatha with folded hands, then an angry Ram |
| Lakshman | Centre of the scene | One figure among "the king's sons", silent, never lit alone |
| End | The bow moves to Ram by itself; Parshuram goes to the forest | Ram strings the Vaishnava bow, the arrow strikes Parshuram's worlds; he leaves for Mahendra |

- **A text tag in the corner** of every story shot: `रामचरितमानस` or `वाल्मीकि रामायण`, with a different colour for each, the same every time.
- **The Manas world has to look like the memory** (bright, a crowd, a court). The Valmiki world has to look like a surprise (the same people, now on a road in a storm). The change of world is the reveal.

## Look

| Section | Where we are | Must have | Never |
|---|---|---|---|
| `[question]` | The booth, lit by a lamp | Sutradhar, dholak player, curtain, strings. The school line on a slate or a book page | An empty stage |
| `[story]` (couplets) | Through the curtain into the world, letterboxed | The world fills the frame. Puppets keep strings and carved wood, rim light, embers or ash in the air, a foreground layer (soldiers, sages, crowd) | Flat sky with only a moon. Clip-art trees |
| `[evidence]` | Back in the booth | The sutradhar holds up the verse card: one line of the source, its reference, and one large claim | Small text a phone can't read |
| `[verdict]`, closing `[story]` | The booth, both versions side by side, then the curtain closes | Every puppet on stage together | — |

- **The way in and out is the same every time:** the sutradhar pulls the curtain, the camera pushes through, then pulls back out to the booth frame.
- **Quality bar:** `assets/concepts/lanka.png` (world) and `assets/concepts/cast.png` (puppets). A render below them is not ready.
- **New puppets needed (concepts first, owner approves):** Ram, Lakshman, Dasharatha, Vasishtha, Janak, the sages. Parshuram is already approved in `cast.png`.

## What is shown
- **Show what the words name.** Birds crying, deer circling, trees falling, the sun going dark, ash on the army, gods and gandharvas gathering to watch.
- **Act out the key moments:**
  - Lakshman laughing at Parshuram (Manas)
  - the axe raised and the hall crying out (Manas)
  - Dasharatha with folded hands, ignored (Valmiki)
  - Ram taking the bow from Parshuram's hand and stringing it (Valmiki)
  - Parshuram dimming, the arrow released, Parshuram leaving for the mountain (Valmiki)
- **No shot held over 6 s without a change.**
- **Entrances:** a puppet is lowered on its strings or steps in from the wings, fully in frame within 1 s.
- **Name card** on each character's first appearance: परशुराम, लक्ष्मण, राम, दशरथ.
- **Revered figures:** the faces of Ram, Lakshman and Parshuram are never covered by hands, props or cards.

## Motion
The channel profile `profile('katha-shankh')`: calm and weighted, sine easing, a 4% settle, a slow push on every shot. Puppets always sway on their strings. The storm may move faster (wind, ash), but there are no pops or punches.

## Sound (as chosen in the earlier session; owner to confirm by ear)
- **Narration:** the main Katha Shankh voice.
- **Couplets:** the poem voice in Hindi, declaimed in the Ashutosh Rana manner, 10% faster, lines on a 124 BPM count.
- **Music under the couplets:** `story-kathputli-1` at a steady level, never dipping or stopping. No echo, no cinematic strings, no nagada.
- **Storm:** wind and thunder may sit under the Valmiki couplets as sound effects, under the music.
- **Narration sections:** the music track is still to be chosen.
- **Conch note on the first frame.**

## Hook
The question within 10 s: line 2, «तो वाल्मीकि रामायण में, लक्ष्मण चुप क्यों हैं?». Name cards come after it.

## Open decisions for the owner
1. **Title and thumbnail:** options in `brief.md`.
2. **Narration music:** pick one.
3. **New puppet concepts:** Ram, Lakshman, Dasharatha.

## Check before every render goes to the owner
- [ ] Booth in every question, evidence and verdict section; the world in every story section
- [ ] The text tag (Manas or Valmiki) on every story shot
- [ ] At least as rich as `lanka.png` and `cast.png`
- [ ] Each named being appears; each key action is acted out
- [ ] No shot held over 6 s; no half-visible entrances
- [ ] Question within 10 s; conch on the first frame
- [ ] Couplet music steady with no dips; no echo
- [ ] `node engine/src/cli.mjs review lakshman-parshuram` run and `out/review.jpg` looked at
