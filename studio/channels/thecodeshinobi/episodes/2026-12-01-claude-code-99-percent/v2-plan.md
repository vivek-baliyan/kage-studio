# v2 plan: Claude Code got 99% cheaper?

Status: **AWAITING APPROVAL** (script and approach). No voice or render until the owner approves.
v1 is frozen in `videos/claude-code-99-percent/v1/` and stays as it is.

## What we compared (2026-12-01, no Sandcastles credits)
- nateherk Shorts `hc34VXRoX7s` (50.9 s) and `0IPuk63FwU0` (62.0 s), downloaded with yt-dlp to `videos/claude-code-99-percent/refs/` (reference only, never re-used on screen).
- marcinteodoru's 99% TikTok (9.7× his average): yt-dlp times out on tiktok.com from this machine, so it isn't included.
- v1: `v1/video-draft-music.mp4`, 50.5 s.
- Measured with ffmpeg scene detection, `earshot measure` and `earshot timeline --video` (results in `refs/earshot/`), and the YouTube auto-captions for word timing.

## Measured: references vs v1

| | hc34VXRoX7s | 0IPuk63FwU0 | v1 |
|---|---|---|---|
| Hard cuts (ffmpeg, scene > 0.3) | 18, one per 2.7 s | 26, one per 2.3 s | **5, one per 8.4 s** |
| Visual changes (earshot, includes zooms and pops) | 35, one per 1.5 s | 48, one per 1.3 s | **15, one per 3.4 s** |
| Speech rate | 170 words, **3.3 words/s** (200 wpm) | (no captions) | 115 words, **2.3 words/s** (137 wpm), 11 pauses over 0.35 s, 6.3 s of silence in total |
| Loudness | −14.4 LUFS | −14.6 LUFS | −14.4 LUFS (fine) |
| True peak | −2.5 dBTP | −2.3 dBTP | −4.2 dBTP (a limiter sitting too low) |
| Dynamics (LRA) | 2.2 LU | 2.4 LU | 1.2 LU (flat, no rises or drops) |
| Attack (transients) | 63 ms | 69 ms | **285 ms** (soft, nothing punches) |
| Brightness | 2045 Hz | 1565 Hz | 1392 Hz (duller) |
| Presence band (voice clarity) | −11.2 dB | −13.5 dB | −16.7 dB (the voice sits behind the music) |
| Music (earshot tags) | corporate bed with vocal chops, a house drop at 14.7 s, a riser | glitch-hop intro, then a trap beat | one corporate bed, no change in 50 s |

Length is not the problem: both references run 50–62 s. **Density is.** They say about 45% more words per second and change the picture 2–3× as often.

## What we saw (frames and captions)

| | References | v1 | Gap |
|---|---|---|---|
| What's on screen | Real proof: screenshots of the post or article, screen recordings of the real app, real UI toggles | Cards and bars we drew | Nothing looks real, so it reads like a slideshow |
| Text layers | 3 layers: a small top label (pink highlight), the proof in the middle, one big italic serif word ("FACTORY", "ON HIS OWN") | Card text plus captions | No single word punch per beat |
| Captions | Big, bold, word by word | Chunked lines, up to 44 characters | Ours are readable but don't pop |
| Hook | "Someone's running a GTA 6 clipping page in their sleep, and it isn't you." Stakes plus "you" in the first 4 s | Claim, then contradiction (hook A) | Ours is a fact. Theirs is about the viewer. |
| Sound | Music changes by section; hits and whooshes on cuts | One bed, no effects | Nothing marks a cut |

## v2 changes

### Visuals (biggest gain)
1. **Cut every 2–3 s.** About 14 beats in 35 s instead of 5 scenes. Each beat is one new thing: a zoom, a screenshot, a number, a word.
2. **Real proof instead of drawn cards.**
   - The CHANGELOG lines (2.1.327, 2.1.328) as a real screenshot of github.com, zooming in on the line. We can capture this ourselves with headless Chrome.
   - The ClaudeDevs post: X blocks automated fetch, so **the owner takes the screenshot**. Crop out the X logo and avatar (hard rule: no logos), and keep the text and date.
   - A real Claude Code terminal with a background agent and its status line, recorded with VHS. That's the "optional run" in the brief. It also gives us our own numbers, so the hook rule ("real runs from our own footage") is met.
   - Headlines: daily.dev and other headlines that say "99%", cropped to the headline text only (no site logos), dated.
3. **Three text layers per beat:**
   - A small top label in the channel colour, for example `THE HEADLINE`, `THE FINE PRINT` or `THE FIX`.
   - The proof in the middle.
   - One big italic serif word that lands on the stressed word: `CHEAPER`, `EXCEPT`, `ONE LINE`, `5%`.
4. **Motion on everything:** slow push-in on screenshots (Ken Burns), a highlight sweep across the key line, a strike-through on "99%" when it's debunked.
5. **Word-by-word captions:** bold, white with a dark stroke, the current word in the accent colour, 1–3 words on screen at a time.

### Script
- Target **35–40 s** at about 3.2 words/s, roughly 115–125 words. That's the same word count as v1, said faster with fewer pauses. Length isn't the problem; density is.
- First line about the viewer, not the fact. Example: "If you updated Claude Code for the ninety-nine percent cut, check your usage."
- Stakes up front, aimed at the viewer: your limit, your bill.
- Cut the mechanism down to two lines. Keep "one line, rewritten every 30 seconds"; that's the image people remember.
- End on an action ("update, then check `/cost`"), not a slogan.

### Sound
1. **SFX layer:** a whoosh on each cut, a low hit on the 99% slam, a glitch on "Except it didn't", soft clicks on the caption pops.
   - Source: earshot's built-in bank (252 sounds, `earshot sfx` / `kit`), so nothing to download.
   - The bank is code-made, so check each pick with `earshot realness`. If it reads synthetic, fall back to a CC0 pack, which needs your OK to download.
   - Check the placement with `earshot timeline --video`. Goal: strong accents on more than 30% of cuts. v1 has 20%, hc34 has 34%.
2. **Voice:** same ElevenLabs Wyatt profile, but faster. Raise the speed to about 1.15 so we land near 3.2 words/s, and cut the pauses to about 0.15 s. That alone removes most of v1's 6.3 s of silence.
3. **Voice clarity:** add a presence lift (+3 dB around 3–5 kHz) on the voice before the mix. The goal is a presence band near −12 dB (v1 is −16.7).
4. **Limiter:** raise the ceiling from 0.84 to about −1 dBTP, so the peaks reach about −1.5 instead of −4.2. This gives the punch back.
5. **Music:** keep Envision, but give it sections:
   - a 0.5 s dropout before "Except it didn't"
   - a riser into the mechanism part
   - a swell back on the verdict
   That moves the LRA from 1.2 toward the references' 2.2–2.4. Duck harder under the voice.

## v2 script draft (superseded)

**Replaced by `script-v2.md` (story-loop rewrite).** The draft below is kept for reference only.
Every number and its source stay as they are in `brief.md`. No new claims.

| # | VO | On screen | Source shown |
|---|---|---|---|
| 1 | "Claude Code just got ninety-nine percent cheaper." | Headline screenshots stack in fast, `99%` slams in. Big word: `CHEAPER` | daily.dev, 2026-11-05 |
| 2 | "Except it didn't." | A red strike through 99%, glitch sound. Big word: `EXCEPT` | |
| 3 | "Anthropic's own number for your session?" | Post screenshot (owner's), push in. Top label: `THE FINE PRINT` | ClaudeDevs on X, 2026-11-04 |
| 4 | "About five percent." | The `5%` line highlighted. Big word: `5%` | same |
| 5 | "So where did ninety-nine come from?" | Fast zoom out to the terminal | |
| 6 | "One status line." | Real terminal, background agent, status line circled. Big word: `ONE LINE` | wmedia.es, 2026-11-05 |
| 7 | "Rewritten every thirty seconds…" | Status line ticking, a `30s` timer | same |
| 8 | "…by re-reading the whole conversation." | Long transcript scrolls fast into one line | same |
| 9 | "Now a tiny model writes it from short notes." | CHANGELOG screenshot, highlight sweep on the line | CHANGELOG 2.1.328, fetched 2026-12-01 |
| 10 | "That line? Ninety-nine percent cheaper." | `99%` returns, but small, attached to the one line | ClaudeDevs, 2026-11-04 |
| 11 | "Your agent's real work? Same price." | Bar: the thin slice shrinks, the big slice doesn't move | same |
| 12 | "Update it. It's a real fix." | `claude update` typed in the terminal | |
| 13 | "Just don't expect your limit to last a hundred times longer." | Big word: `~5%`, `per session` | ClaudeDevs, 2026-11-04 |
| 14 | — | End card: Loop Engineering Explained | |

Estimated length at speed 1.15: about 30–33 s. That's under the 35–40 s target, so there's room for one more beat. For example, our own run's numbers if we do the run.

## Engine work this needs
- `screenshot` scene type: an image with push-in, highlight-box and strike-through overlays.
- Big-word overlay (italic serif) and top label on every scene type.
- Word-by-word caption mode (we already have word timings in `timings.json`).
- Beats of 2–3 s: let a scene hold several beats, each anchored to a word (anchors already exist).
- SFX track in `mix`: events placed on beat starts, with their own gain, under the loudness trim.
- Voice speed and pause settings per video in `scenes.json`.

## Decisions for the owner
1. Approve the v2 script above (or edit it).
2. Do the real run (`brief.md`, "Optional run") so v2 has real terminal footage? Recommended.
3. Take the ClaudeDevs post screenshot yourself (X blocks us).
4. SFX from earshot's bank first. Download a CC0 pack only if those read synthetic (that needs your OK).
5. v1 still needs its music cue approved (`node src/cli.mjs approve-cue code-pulse-envision`) if you want to publish v1 while v2 is built.

## v2 visual style: the limit stays on screen (look APPROVED by owner 2026-12-01)
The script is hard to follow because "99%" has no denominator. So every frame carries one: a tall **usage meter on the right edge, labelled YOUR LIMIT**, in the space the captions already leave free. The beats change around it; the meter never cuts.
- Hook: the meter is full. The 99% headline sits next to it.
- Line 2 ("runs out almost as fast"): the meter drains.
- Lines 6–7: the agent terminal. Every 30 s a red band sweeps the whole conversation, and a hairline of red lands in the meter. The lines are thin on purpose: they're about 5% of the meter, not most of it.
- Line 8: notes card replaces the sweep; the red hairlines stop.
- Lines 9–11: the meter slides to the centre and grows. The black part is `ACTUAL WORK`, the red slice at the top is the status line, and `~5%` lands beside it. The slice empties; the black part doesn't move.
- Same approved Shorts look (paper, halftone, Anton, red and yellow, word captions). The top label plus one big italic word per beat stays from the plan above.
- The terminal is drawn, so it's marked "illustration, not a real session" until we have the real run.
Test frames: `videos/claude-code-99-percent/test-frames/v2/` (1-hook, 2-reread, 3-payoff, contact.jpg). The headline in frame 1 is typed from daily.dev for now; the real cropped screenshot replaces it.
