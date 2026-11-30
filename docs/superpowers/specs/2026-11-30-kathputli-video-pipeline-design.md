# Kathputli scripture-explainer video pipeline: design

Date: 2026-11-30 · Status: ready for owner review · Project folder: `/Users/user/Henry/kage`

## 1. Intent

The owner is starting their **own YouTube channel** in the niche of FaithvsFact: explainers on Hindu scripture that tell a story, then separate what the texts actually say (Valmiki Ramayan, Puranas, Mahabharat) from popular retellings. They want a **mostly automated** system: a topic goes in, a finished video comes out. The owner only reviews and approves the script.

The channel has its own look instead of copying FaithvsFact's flat-vector style. It uses a **Rajasthani Kathputli puppet show**: a painted puppet stage, string puppets and a sutradhar (narrator). **Hindi narration** is told in small rhymed couplets for the story beats, with a plain-prose evidence section in each video.

Why this shape:
- **Accuracy is the product.** A wrong or invented citation hurts the channel more than plain visuals would.
- **YouTube demonetises mass-produced, repetitive content**, so every video has to be researched, distinct and human-reviewed.
- **The owner wants open-source tools for now**, with licences that allow commercial use. ElevenLabs and ChatGPT Go are not used in the pipeline.

## 2. Goals, non-goals, anti-goals

**Goals**
- One command (or one Claude Code request) runs topic → research → script → **approval stop** → voice → music → render → MP4 with captions.
- Long-form 16:9 videos, 8–12 minutes each (§11).
- Every factual claim on screen or in the narration has a citation (text, book, chapter and verse).
- A reusable **character library** and **move library**, so a new video is mostly data (script plus scene list) rather than new art.
- Runs locally on the owner's Mac (Apple Silicon, 16 GB RAM). No paid APIs.

**Non-goals for v1**
- AI video generation, stock footage, or AI images made per video.
- Automatic upload to YouTube, thumbnails (made by hand for now), Shorts and vertical formats.
- Languages other than Hindi.

**Anti-goals** (a failure even if it technically works)
- **Disrespectful depiction of revered figures.** Deities, avatars and rishis hopping, spinning, slumping, turning their back or posed for comedy. See §6.
- **Invented scripture.** A verse, number or quote not found in the cited source.
- **Template sameness:** every video looking and sounding identical.
- **Imitating FaithvsFact's look**, or using any non-commercial-licensed model, sample or font.
- **A 3D-rendered look.** It was tried and rejected; the style is flat and painted.

## 3. Constraints

- **Hardware:** macOS on Apple Silicon (arm64), 16 GB RAM. Node 24, Python 3.12 (via `uv`), ffmpeg 9.1, Google Chrome, Homebrew.
- **Licences:** only Apache-2.0, MIT, CC0, CC-BY or OFL (CC-BY items are credited in a `CREDITS` file per video). No CC-BY-NC, and no models such as MusicGen, XTTS or MMS-TTS.
- **npm on this Mac has an expired auth token** (`npm login` fixes it). Until it's fixed, avoid npm installs or ask the owner to fix it first.
- `/Users/user/Henry/kage` **is not a git repository yet**.
- **Approval stop:** after the script is written, nothing is voiced or rendered until the owner approves it.

## 4. Approaches considered

| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | **Reusable cast plus scene compositor.** Characters and moves are drawn in code once; each video is a script plus a scene list rendered deterministically. | Most up-front work; per video, cheapest, most consistent and most distinctive. | **Chosen** |
| B | One AI image per scene with a slow zoom | Needs 30–60 new images per video, which can't be automated with the owner's ChatGPT Go (no API). Looks cheap and risks demonetisation. | Rejected |
| C | Run the lemo-opuscar skill per video | Takes 30–60 minutes of agent time per *minute* of film, and every film looks different. | Rejected as the engine; **its style guides are the reference for motion and camera rules** |

**Visual style**
- **Chosen:** Kathputli stage for story scenes, plus an evidence collage for fact scenes. The owner approved both test frames.
- **Rejected:** Sanjhi paper-cut (it was the earlier direction), and the 3D-projected physics puppet.

**Render engine.** The owner chose **HyperFrames** (HeyGen, Apache-2.0, HTML → MP4, built for agents) over Remotion (source-available licence) and Revideo (development slowed). The spike proved a simpler contract:
- a page exposes a deterministic `window.render(t)`
- a ~40-line Chrome DevTools Protocol script captures frames (`spike/render.mjs`: 420 frames at 1080p in about 36 s)
- ffmpeg muxes the audio

*Left to the builder:* check whether HyperFrames can host the `render(t)` page directly (its seekable-animation adapter), and use it if it adds value: preview, captions, lint. Otherwise keep the CDP capture script. Either way the **scene page contract stays `render(t)`**, so the two are interchangeable.

## 5. What the owner decided (as decided)

1. **Look:** Rajasthani Kathputli, flat and painted.
   - **Stage:** a carved Rajput multifoil arch, bandhani curtains, mirror-work and gota trim, a painted backdrop, and diyas on the ledge.
   - **Puppets:** carved wooden faces with kohl-lined almond eyes. Reference implementation: `spike/kathputli.html`.
2. **Motion modelled on real Kathputli performances**, for example https://youtube.com/shorts/4YX81knWa30, but kept **flat**: 2D rigs, 2D string physics, front and back views, no 3D projection.
3. **Three motion tiers** (§6). Revered figures move only their hands, head and expressions. Small side characters carry the energy.
4. **Narration in Hindi with small rhymes** (couplets) for story beats, and prose for evidence.
5. **Open-source voice and music for now:**
   - voice: Kokoro (Apache-2.0)
   - music: ACE-Step 1.5 (MIT) generating Rajasthani folk instrumentals
   - the music must sound like real instruments; code-synthesised imitations were rejected
6. **lemo-opuscar's style guides** are the reference for performance, camera and pacing rules.
7. **Faith/Fact split:**
   - story scenes play on the puppet stage
   - evidence scenes are a paper collage: a palm-leaf manuscript with the Sanskrit verse highlighted, a citation tag, a translation card, and "popular belief vs. what the text says" cards
   - test frame: `spike/fact-collage.html`, which the owner approved

## 6. Motion tiers (hard rules)

| Tier | Who | Allowed | Never |
|---|---|---|---|
| **1 · Revered** | Deities, avatars, rishis (Ram, Parshuram, Vishnu, Shiva, Valmiki, Narada…), plus Sita, Lakshman, Hanuman and Bharat | **Always face the viewer** (darshan). Slow head tilt (up to ~10°), blinks, eyes closing in three 8-fps steps. Swapped expression faces (calm, compassionate, raudra, dhyana). Mudras changed slowly (abhaya, varada, tarjani, namaskar, dhyana, ashirvad). Raising or setting down a held weapon. Faint breathing sway and hand tremor. Entrances: lowered in on strings, or revealed by the curtain. Emphasis comes from **light and camera**: halo laid then lit, flame aura in wrath, petal shower, slow push-in. | Hops, spins, turning the back, sitting or slumping, falls, comic squash, crash zooms on them, lip flaps |
| **2 · Major non-divine** | Ravan, kings, asuras | Weighty gestures (brandishing a weapon with a slight overshoot), slow glides and advances, heads turning or laughing, nods | Hops and spins |
| **3 · Side cast** | Sutradhar, musicians (dholak, khartal, sarangi), chamar attendants, dancers, the seated court and audience, vanaras, soldiers | Full Kathputli liveliness with string physics: hops, twirls with skirt flare, dancing, drumming on the beat, lip-synced speech (sutradhar only), reactions (gasp, cower, cheer, namaskar). Crowds ripple on the beat with neighbours on the off-beat. | Nothing specific |

These rules must be **enforced in code, not left to judgement**. Every character carries a `tier`, and the scene validator rejects a move that isn't in that tier's vocabulary.

Shared performance rules, from lemo-opuscar's Shadow Puppetry, Gilded Illumination, Ink Wash and 80s Cel Anime guides plus its DIRECTOR.md:
- **Moves:** anticipation → action (with overshoot) → follow-through on tier 2 and tier 3 moves. Blend every pose, never switch poses inside an `if`. Stillness before a decisive gesture.
- **Faces** never morph: expressions are swapped faces, and attitude is shown by head angle.
- **Rhythm:** freeze poses on a percussion accent (tiers 2 and 3). Hold every caption for at least 1.8 s. Vary the pace, and give each video at least one held breath.

## 7. System overview

```
topic ──► 1 research brief ──► 2 script + scene list ──► [OWNER APPROVAL] ──► 3 voice ──► 4 music ──► 5 render ──► 6 package
                (cited passages)     (Hindi, couplets,                         (Kokoro,      (ACE-Step    (render(t)    (MP4, SRT,
                                      scene JSON)                               word times)   cues + mix)  → frames)     description,
                                                                                                                         CREDITS)
```

Each stage writes its output into `videos/<slug>/`, so any stage can be re-run on its own. For example, you can fix one couplet and re-voice and re-render without redoing the research.

### Stage 1: Research brief (Claude, in Claude Code)
- **Input:** a topic or question, such as "Why didn't Parshuram kill Ravan?"
- **Output:** `research.md`:
  - the claims the video will make, each with a source (text, kanda/book, sarga/chapter, shloka)
  - the Sanskrit of each quoted verse
  - a translation
  - a note on whether the claim is **textual** (in the verse) or **interpretive or popular** (commentary or later retellings)
- **Sources:** public-domain originals and translations, for example the Sanskrit texts, Griffith's Valmiki Ramayana (1870s) and Ganguli's Mahabharata (1880s–90s). Modern copyrighted translations may be *read* to check, but their wording is never put on screen.
- **Rule:** a verse that can't be found in a fetched source is not used. No quoting from memory.

### Stage 2: Script and scene list
- `script.md`: Hindi narration in sections:
  - cold-open question
  - story told in small rhymed couplets
  - "popular belief" vs. "what the text says" in prose
  - verdict
  - closing couplet
- **Pronunciation:** a lexicon (`lexicon.json`) maps Sanskrit names to their spoken spelling for TTS.
- `scenes.json`: an ordered list of scenes. Each scene has:
  - `type`: `stage` or `evidence`
  - `lines` (indices into the narration)
  - `cast`, each with a character id and starting mark
  - `actions`: moves from the move library, each anchored to a narrated word (`"at": "परशुराम"`) or an offset
  - `camera`: shot type from the camera grammar
  - for evidence scenes, the verse, citation and card text
- **Validator** (`validate.mjs`):
  - every action is allowed for that character's tier
  - every on-screen citation exists in `research.md`
  - captions meet the hold time
  - no two consecutive videos reuse the same opening move
- **Approval stop:** the pipeline stops and shows the owner `script.md` plus the citations in `research.md`. It continues only on approval.

### Stage 3: Voice
- **Kokoro 82M**, Hindi voice `hm_omega` (alternatives: `hm_psi`, `hf_alpha`, `hf_beta`). Spoken one phrase at a time, splitting at commas, with set pauses after commas, lines and stanzas. This was proven in `spike/tts_kokoro.py`.
- **Word timings:** exact at phrase level, spread across words by character length. Captions, lip flaps and actions anchor to these timings.
- **Upgrade path:** if Kokoro sounds flat over a long video, swap in AI4Bharat Indic Parler-TTS (Apache-2.0, about 4 GB). The voice step's interface is the same either way: text plus lexicon → `voice.wav` + `timings.json`.

### Stage 4: Music
- **Cue library first, generation second.** ACE-Step 1.5 generates instrumental cues once, by mood, using descriptions like those in `spike/gen_music.py`:
  - story-calm
  - story-tension
  - wrath
  - evidence (quiet)
  - reveal
  - outro

  The owner picks the keepers by ear, and each video draws from that library with variations. New cues are generated only when a mood is missing.
- **Optional real accents:** CC0 dholak hits and harmonium drones from Freesound, for drum hits on actions.
- **Mix (ffmpeg):** the voice is placed at its offset, the music ducks under it (sidechain), and the result is limited and normalised to −14 LUFS. This was proven in the spike.

### Stage 5: Render
- **One scene page per scene type.** `stage.html` and `evidence.html` each expose `window.setData(scene, timings)` and `window.render(t)`, and render is deterministic: string physics is re-simulated from t=0 at a fixed 240 Hz.
- **Frames:** 1920×1080, 24 fps, JPEG → ffmpeg H.264. Each scene is rendered separately and then joined, with in-medium transitions: a bandhani cloth wipe, or the curtain falling and rising.
- **Camera grammar:**
  - audience-seat wide
  - slow push-in on a tier-1 figure
  - follow
  - close-up with backdrop blur
  - crash zoom (tiers 2 and 3 only)
  - locked wide

  Close-ups are clamped so the frame never shows black bars. Each video uses at least four camera moves.

### Stage 6: Package
For each video: `video.mp4`, `captions.srt`, `description.md` (summary plus the full source list), `CREDITS` (models, samples and fonts with their licences), and a contact sheet (`contact.jpg`, two frames per second) for a quick visual check.

## 8. Character and move library

- **`cast/<id>.js`**, one per character:
  - `tier`
  - palette
  - flat drawing functions (head with swappable expression faces, torso, skirt, arms, props)
  - a back view, for tiers 2 and 3 only
  - attachment points for held props
  - the allowed-move list, derived from the tier
- **Starter cast** (Parshuram, Ravan, sutradhar, drummer and chamar attendant already exist in `spike/motion2-part.js`):
  - Ram
  - Lakshman
  - Sita
  - a generic rishi
  - Valmiki
  - Narada
  - Vishnu (four-armed, still)
  - one dancer
  - a seated court row
  - a khartal player
- **New characters:** each new character gets one approval frame from the owner before use, the same flow as the test frames.
- **`moves/`** holds reusable move functions `(t, params) → pose` by tier. Examples:
  - tier 1: `lower-in`, `mudra(name)`, `raise-prop`, `set-down-prop`, `expression(name)`, `blink`, `close-eyes`, `halo-lit`, `aura-fire`, `petals`
  - tier 2: `glide`, `brandish`, `advance`, `laugh`, `nod`
  - tier 3: `hop-in`, `twirl`, `dance-phrase`, `drum`, `roll`, `big-hit`, `whisk`, `speak`, `gasp`, `cower`, `cheer`, `namaskar`
- **Evidence-scene parts:**
  - palm-leaf verse strip with highlighter
  - citation tag
  - translation card
  - belief and text cards with a strike-through
  - hand-drawn vermilion circle
  - a "sources" end card

## 9. Folder layout (proposed)

```
kage/
  cast/        moves/       scenes/ (stage.html, evidence.html, shared.js)
  pipeline/    (research, script, voice, music, render, package steps + validate)
  music-library/   (approved ACE-Step cues + CC0 hits, with CREDITS)
  videos/<slug>/   (research.md, script.md, scenes.json, voice.wav, timings.json, mix.wav, frames/, video.mp4 …)
  tools/ACE-Step-1.5/   (already installed)   spike/ (kept as reference, not built on directly)
  docs/superpowers/specs/  (this file)
```

## 10. Quality gates (automatic, before "done")

- The validator passes (tiers, citations, caption holds).
- No frame shows black bars in a close-up. The subject fills at least 1/3 of the frame height at marked key moments.
- Audio is −14 LUFS ±1, and narration sits clearly above the music. The builder checks this with a level measurement, since nobody listens automatically.
- A contact sheet is produced and looked at, by the agent and the owner, before the MP4 is called done.

## 11. Owner answers (2026-11-30)

1. **Length: 8–12 minutes** per long-form video. **The first real video** is the full "Why didn't Parshuram kill Ravan?" question used in the tests. Shorts are out of scope for v1.
2. **Tier-1 figures in action and battle: one gesture plus effects.**
   - A tier-1 figure makes one slow, decisive gesture (drawing the bow, raising the axe, releasing an arrow) and may glide slowly across the stage.
   - The action itself is shown through effects (an arrow of light, the bow breaking, a flash of the halo), the camera and the drums, and through opponents and the side cast reacting: tier-2 or tier-3 figures recoil and fall.
   - Add to the tier-1 move library: `glide-slow`, `draw-bow`, `release-arrow`, `effect(arrow-of-light | bow-breaks | halo-flash)`.
3. **Tier 1 also includes Sita, Lakshman, Hanuman and Bharat.** Hanuman is tier 1 even though the other vanaras are side cast (tier 3).
4. **Still open, not blocking:** the channel name and branding (end card, the sutradhar's name, any website plug). Placeholders until then.

## 11a. Calls made by the designer (the owner can overrule)

1. **Claude Code drives the pipeline.**
   - A project skill (`/make-video <topic>`) runs stages 1–2 as agent work: Claude does the research and writes `script.md` and `scenes.json`. Stages 3–6 are scripts the agent calls.
   - The approval stop is a chat pause: the agent shows the script and citations and waits.
   - The owner may hand-edit the Hindi script at approval. The agent then regenerates `scenes.json` against the edited text and re-runs the validator before voicing.
   - No headless `claude -p` and no paid API.
2. **Canonical citation editions:**
   - Valmiki Ramayana: the **Gita Press (Southern recension)** kanda/sarga/shloka numbering, which most Hindi viewers use. Where the Baroda critical edition differs, `research.md` notes its number too. Griffith's translation may be quoted in English notes only.
   - Mahabharata: Gita Press numbering, with the critical edition noted.
   - Puranas: the Gita Press edition, with the recension named in the citation.

   One canonical reference per text keeps the "citation exists" check simple.
3. **One narrator voice in v1.** The sutradhar speaks all narration, couplets and prose alike, and only he lip-syncs. Character voices are a later feature.
4. **Sanskrit verses are shown on screen, not spoken, in v1.** The narrator reads the Hindi meaning. Spoken Sanskrit needs a better TTS or a recording, so it waits.
5. **Build the cast per video.** Build only what the first video needs, plus the side cast that already exists. New characters arrive with the video that needs them, each with one approval frame.
6. **lemo-opuscar reference guides** (MIT licence) are copied into `docs/reference/lemo-opuscar/`: the Shadow Puppetry, Gilded Illumination, Ink Wash, 80s Cel Anime, Red Paper-cut, Comic History and Rhythm Game Show style guides, plus DIRECTOR.md. The full library is at https://github.com/lemomo-ai/lemo-opuscar.

## 12. Left to the builder

- HyperFrames host vs. the CDP capture script (§4).
- File formats inside `scenes.json`, function signatures, how moves compose.
- Exact Kokoro pauses and speed. Exact ACE-Step prompts per mood.
- How the research step fetches and stores sources (it must keep the fetched text it quotes from).
