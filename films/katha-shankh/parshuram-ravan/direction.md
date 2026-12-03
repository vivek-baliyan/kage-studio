# Direction: परशुराम के रहते राम क्यों आए?

Status: **DRAFT, awaiting owner approval** (2026-12-03). Once approved, every render of this episode is checked against this page before the owner sees it. A note that conflicts with it changes this page first, then the render.

## The idea in one line
A Rajasthani puppet troupe performs the story. When the story starts, the camera goes through the booth into a living world. When the evidence comes up, the camera pulls back to the booth, where the sutradhar shows the proof.

## Look

| Section | Where we are | Must have | Never |
|---|---|---|---|
| `[question]` | The booth, lit by a lamp | Sutradhar, dholak player, curtain, strings | An empty stage |
| `[story]` (couplets) | Through the curtain into the world, letterboxed | The world fills the frame. Puppets keep strings and carved wood, rim light and embers in the air, a foreground layer (soldiers, reeds, crowd) | Flat purple sky with only a moon. Clip-art trees |
| `[evidence]` | Back in the booth | The sutradhar holds up the verse card; one line of Sanskrit and one large claim | Small text a phone can't read |
| `[verdict]`, closing `[story]` | The booth, then the curtain closes | Every puppet on stage together, the curtain falling | — |

- **The way in and out is the same every time:** the sutradhar pulls the curtain and the camera pushes through, then pulls back out to show the booth frame. One move, used every time, so the viewer learns it.
- **The quality bar is the approved concepts:** `assets/concepts/lanka.png` (world) and `assets/concepts/cast.png` (puppets). A render below them is not ready.
- **One world per place, each with its own light:** Lanka (sunset, embers), Mahishmati on the Narmada (river, palace steps), Jamadagni's ashram (dawn, smoke, the cow and calf), Mahendra mountain (cold, high), the gods' assembly (gold). The moon only where the line is at night.
- **The whole film in this look.** No scene stays on the old booth-only stage.

## What is shown
- **Show what the words name.** When the recite says "यक्ष, दानव, गन्धर्व, राक्षस", those figures appear. When it says "मनुष्य", a human stands small before Ravan.
- **Act out the key moments, don't just place figures side by side:**
  - Kartavirya's arms closing around Ravan
  - Ravan bound at Mahishmati's gate
  - the calf taken and the cow crying
  - the axe and the arms falling
  - Ram drawing the bow and Parashurama dimming
- **No shot held over 6 s without a change** (a new puppet, a new action or a new framing). No character alone in the centre for a whole couplet block.
- **Entrances:** a puppet is lowered on its strings or steps in from the wings, fully in frame within 1 s. No half-visible drops, no fades.
- **Name card** on each character's first appearance (approved): परशुराम, कार्तवीर्य अर्जुन, रावण, later राम.
- **Revered figures:** Parashurama's and Ram's faces are never covered by hands, props or cards.

## Motion
The channel profile `profile('katha-shankh')`: calm and weighted, sine easing, a 4 % settle, a slow push on every shot. Puppets always sway on their strings. Action beats (a binding, a strike, a bow drawn) may be faster, but no pops or punches.

## Sound (as chosen in the earlier session; owner to confirm by ear)
- **Narration:** the main Katha Shankh voice, serious and unhurried.
- **Couplets:** the poem voice in Hindi, declaimed in the Ashutosh Rana manner, with lively puppet-show tags, 10 % faster, lines on a 124 BPM count.
- **Music under the couplets:** `story-kathputli-1` (dholak, harmonium, reed squeaks) at a steady level. It never dips or stops under the voice. No echo.
- **No cinematic strings or nagada** in the couplets.
- **Narration sections:** the music track is still to be chosen and approved.
- **Conch note on the first frame.**

## Hook (needs a script change, owner approval)
The question must be asked within 10 s: right now it lands at about 27 s in v2. Name cards come after the question, not before.

## Open decisions for the owner
1. **Angle:** this topic already has a 1M-view Hindi video (Knowledge Box) and a 500K English one (Thrones And Riddles), and our script follows the English one's beats. Change the angle, for example lead with the Kartavirya capture, or move to another topic in the same format?
2. **Title and thumbnail:** written before the script is locked.
3. **Narration music:** pick one.

## Check before every render goes to the owner
- [ ] Booth in every question, evidence and verdict section; the world in every story section
- [ ] At least as rich as `lanka.png` and `cast.png`
- [ ] Each named being appears, and each key action is acted out
- [ ] No shot held over 6 s; no half-visible entrances
- [ ] Question within 10 s; conch on the first frame
- [ ] Couplet music steady with no dips; no echo
- [ ] `node engine/src/cli.mjs review <slug>` run and `out/review.jpg` looked at
