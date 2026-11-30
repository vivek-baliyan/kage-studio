# Tholu Bommalata style: design

Status: draft for owner approval · 2026-11-30

## 1. Intent

The channel will rotate through folk-art styles from different Indian states (candidates: `docs/reference/state-art-styles.md`). Kathputli (Rajasthan) is the first. **Tholu Bommalata**, the leather shadow-puppet theatre of Andhra Pradesh, is the second. The owner wants it **as close to the real art form as possible**: its stroke style (bold black outlines), its vibrant colours, profile figures and the look of lamp light through translucent leather.

This is the first time the engine gets a second style, so the work also gives the engine a way to choose a style per video. Later styles will plug in the same way.

## 2. What the real form looks like (sources at the end)

- **Material.** Goat hide (sometimes buffalo or deer) treated until translucent and stiff, like parchment. It is painted in strong colours, and **the outlines are retouched in black** last.
- **Perforations.** Punched holes form jewellery, garment patterns and ornament. Lamp light shines through them as bright points.
- **Build.** Large figures (1.2–1.8 m) made of separate rigid parts, joined with string at the neck, shoulders, elbows, hips and knees. A central palm-stem stick runs through the torso, and two thinner sticks work the arms. One puppeteer works all three sticks.
- **Profile.** Heads are drawn in profile with one large eye, and figures face each other across the screen.
- **Stage.** A thin white cloth screen lit from behind by an oil lamp or bulb. The audience sees colour glowing through the screen.
- **Scenery.** Trees, palaces, chariots and animals are cut-out puppets too, not painted backdrops.
- **Comic pair.** Ketigadu (also called Kilikayata) and his wife Bangarakka are grotesque clowns who open the show with a short skit, greet the audience, quarrel, sing and dance.

## 3. Goals

1. A video can set `"style": "tholu"` and render its stage scenes entirely in Tholu Bommalata. Videos without `style` render in Kathputli, exactly as today.
2. Figures are authored as **rigid painted parts pinned at joints**, as real puppets are. Every part has a black outline, translucent colour fills and perforation patterns.
3. A lamp-lit cloth screen with warm hotspot, cloth weave and a slight deterministic flicker.
4. Motion with a **stick** feel: figures glide pressed against the screen, bob, and tilt on the central stick. Arms are driven by their sticks, and lower legs and forearms swing freely on their joints.
5. Ketigadu and Bangarakka take the sutradhar's role (narration, opening skit, reactions).
6. Music cues in this style's idiom (§9).
7. The owner approves stills of the screen and of each character before any video uses them.

## 4. Non-goals (v1)

- Changing the evidence (fact) scenes. They stay shared across styles.
- Converting existing Kathputli characters automatically. Each Tholu character is drawn new.
- A full cast. v1 ships the starter set in §8; more characters are added per video.
- Other states' styles. Only the per-video style switch they will reuse.

## 5. Anti-goals

These would make the work a failure even if it technically runs:

- **A clean vector look.** Smooth gradients and geometric perfection do not look like hand-cut, hand-painted leather.
- **Frontal revered figures.** The owner chose full authenticity: every figure is in profile, including tier 1.
- **Anything that looks like Kathputli in leather**, such as strings above figures, bell skirts or the arched booth.
- **3D.** No projection or rotation in depth ([[flat-style-real-motion]] still applies).
- **Undignified motion for revered figures.** The tier rules hold (§7).

## 6. Approaches considered

| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | **Characters as SVG part files plus pin rigs.** Each character is one SVG file of named parts with pivot markers; the engine rotates parts about their pins. | More drawing per character. It matches how real puppets are made: rigid painted parts, fixed faces. The art is editable in Inkscape, and stroke and perforation detail lives in the art itself. | **Chosen by the owner** |
| B | Drawing functions like Kathputli's `kit/draw.js`, called with per-character parameters | Faster to add characters, but every figure comes from the same few shapes and looks cleaner and more digital | Rejected: works against authenticity |
| C | Kathputli cast run through a shadow filter | Cheap, but would look fake | Rejected |
| — | AI-generated images | Can't be jointed; conflicts with the code-drawn cast approach and the open-source preference | Rejected |

## 7. Design

### 7.1 Style switch

- `scenes.json` takes an optional top-level `"style"`, defaulting to `"kathputli"`.
- A style registry `src/styles/index.js` maps a name to `{ CAST, renderStage, defs, overlay, transition, unsupportedMoves }`:
  - `defs` are the style's SVG filters and gradients.
  - `overlay` replaces the Kathputli `#spot` vignette.
  - `transition` replaces the bandhani cloth wipe.
- Kathputli is registered by pointing at today's modules **without moving them**. Only `frame.js`, `scene-stage.js` call sites, `validate.js` and `tierOf` change, to look things up through the chosen style.
- Tholu Bommalata code lives in `src/styles/tholu/`.
- `validate.js` gains checks that every cast id exists in the video's style and that no action uses a move that style lists as unsupported.

### 7.2 Character files and rig

- One file per character: `src/styles/tholu/figures/<id>.svg`, authored by hand (by Claude), from study of reference photos. Never traced from photos.
- Parts are top-level `<g>` groups with fixed ids: `torso`, `head`, `upper-arm-near`, `forearm-near`, `upper-arm-far`, `forearm-far`, `thigh-near`, `shin-near`, `thigh-far`, `shin-far`. Optional extras: `prop`, `tail`, `crown`.
- **Head variants:** `head` (calm) is required. `head-raudra`, `head-dhyana` (eyes closed) and so on are optional, and a missing one falls back to `head`. Faces are fixed in real puppets, so expressions swap whole heads, as `expression` already does.
- **Hands** belong to the forearm, as on real puppets. Mudras change where the hand points, not its shape. A figure that needs a specific mudra shape provides `forearm-near-<mudra>`, which is swapped in at the same point as Kathputli's mudra kind change.
- **Pins** are small circles with id `pin-<child>` (for example `pin-head`, `pin-forearm-near`), placed at the joint in the shared coordinates of the file as drawn at rest. The loader hides them. They are visible in Inkscape, so an artist can move them.
- **Sticks** are drawn by the renderer, not in the art: a thin dark central stick from the torso down and out of frame, and an arm stick from each hand, as real performances show.
- **Loader:** `src/styles/tholu/rig.js` parses the SVG once (Node: a small regex or XML parse of the top-level groups; no new dependency unless the parse proves fragile), builds the parent tree (torso → head, arms, legs; parent is implied by the part name) and part lengths from pin distances. It throws a clear error on a missing required part or pin.
- **Facing:** each cast entry in a scene takes `"face": "left" | "right"` (default: toward the stage centre). Facing left mirrors the whole figure, just as a translucent puppet flipped over shows the same painting reversed.

### 7.3 Pose to drawing

- The shared pose from `composePose` (x, y, tilt, expr, lid, R/L hand targets and kinds, prop, halo, fire, effects…) drives the rig. **R maps to the near arm and L to the far arm**, mirrored with facing.
- Arms: two-bone IK from the shoulder pin to the hand target, reusing `ik` from `kit/ease.js`, with the elbow bending forward of the body.
- `MUDRA_AT` targets are in Kathputli's frontal space. Tholu may supply its own table through the registry, because profile reach differs. Tuning happens with the stills.
- Head: `tilt` rotates the head about `pin-head`. `lid` has no effect (puppet eyes don't close) except that `lid` at 1 swaps in `head-dhyana` if the figure has one.
- Legs, and the forearms of tier 2–3 figures between moves, are damped 2D pendulums on their pins, driven by the figure's motion. They use deterministic fixed-step stepping like `physics.js` (seek back resets). Gliding makes the legs swing; that is how real puppets "walk".
- Tier 1: legs swing at most a few degrees, and arms only move to targets set by moves (no free swing).

### 7.4 Rendering the leather and screen

- **Screen:** the whole frame is the cloth. Warm off-white with a lamp hotspot (radial gradient centred a little above frame centre), fine weave texture (SVG turbulence at low contrast), darker edges, and brightness flicker of a few percent from a deterministic noise of `t`.
- **Figures:**
  - Painted fills render semi-translucent and saturated, as if lit from behind. They are multiplied over the lit screen, plus a soft glow filter so colour bleeds slightly into the cloth.
  - Black outlines are drawn opaque.
  - Perforations are authored as small shapes with class `hole`, rendered in a near-white warm light colour brighter than the screen around them.
  - A subtle leather texture (turbulence filter) sits inside fills.
  - Outline paths are hand-drawn with irregular, slightly wobbly edges, as if cut with a knife and painted with a brush. No filter fakes this; it is in the art.
- **Render cost** (Claude's call): the static parts of the screen (weave, hotspot, edge darkening) are baked once into a cached image, and the leather grain is a pattern image rather than a live turbulence filter per figure. Live filters remain only for depth blur, the soft glow and the flicker (an opacity change on a dark overlay). That keeps an 8–12 minute video's render time near Kathputli's.
- **Distance from the screen**, a pose value `depth` (0 = pressed flat): as depth rises, the figure blurs, grows slightly and turns into a soft grey shadow. This is how real puppets enter and leave, and it is a natural reveal.
- **Scenery** (trees, palace, Lanka gate) are figure files with only a `torso` part, placed via a scene `set` list. They render the same way.
- **Scene transition:** the lamp dims to near-dark over about 0.2 s and comes back up on the new scene. This is Claude's call; check it against footage.
- **Camera:** shared `camera.js`. Close-ups on a profile head work as they do today.

### 7.5 Moves

The move registry stays shared. Tholu adds:

- `press-in` (all tiers, `pre`): enter from depth 1 to 0, the dignified entrance for tier 1, replacing `lower-in`.
- `pull-away` (all tiers): the reverse, to exit.
- `flip` (tiers 2–3): an on-screen turn that changes facing, done by squeezing the figure's width to zero and back. Tier-1 figures change facing only between scenes.

Unsupported in Tholu: `lower-in` (strings), `twirl` and `turn-back` (use `flip`), and `sit` (no sitting pose in v1).
Allowed for the jesters: `hop`, `hop-in`, `dance-phrase`, `speak`, `gasp`, `cower`, `cheer` and `namaskar-bow`, all expressed through the stick: the whole figure lifts and drops, and arms swing via their sticks.

The tier rules from the Kathputli design (§6 there) are unchanged, except that "always face the viewer" is replaced by "profile; a large eye toward the viewer in close-ups".

### 7.6 Jesters as narrator

Ketigadu and Bangarakka are tier 3 with `layer: 'front'`, placed at the screen's lower corners.

**Owner's decision:** Ketigadu speaks all narration in the existing single narrator voice, so there are no pipeline, voice or `lines.json` changes. While narration plays, his jaw part (`jaw`, pinned to the head) flaps at 8 fps, the same timing as the sutradhar's mouth. Claude's call: confirm that the real puppets have a jointed jaw, or else use a nodding head instead.

Bangarakka never speaks. She reacts: nods, gasps, laughs, dances and cheers. The opening skit beat is Ketigadu's greeting, with her reacting.

## 8. Starter set (v1)

Claude's call: Ketigadu and Bangarakka (tier 3), Ram (tier 1, bow), Ravan (tier 2, ten heads, the classic Tholu showpiece), and scenery: one tree and one palace. That is enough for a full test scene with a narrator, a revered figure, an opponent and a set. Characters for the next real video are added when that video is scripted.

## 9. Music

Today's cue prompts (`music-library/moods.json`) name Rajasthani instruments. A Tholu video needs its own: Telugu folk puppet-theatre music with harmonium, mridangam or dholak, talam cymbals and a drone, acoustic and with no vocals, matching the moods we have (story-calm, story-tension, wrath, evidence…). `moods.json` becomes keyed by style, with the current entries under `kathputli`. Cues are generated with the existing ACE-Step pipeline, and the owner approves by ear as before.

Claude's calls on cue selection:

- Each cue in `cues.json` gets a `style` tag. Existing cues are tagged `kathputli`, except `evidence` and `outro`, which are tagged `shared` (tanpura and harmonium fit both styles).
- `pickCues` in `src/audio.mjs` picks cues of the video's style plus `shared` ones.
- **No fallback** to another style's story cues: a missing approved cue for a mood fails validation, so a Tholu video never plays Rajasthani music.
- The `videos/_tholu/` test scene uses Tholu cues, so the music gets heard and approved along with the visuals.

## 10. Testing and approval

- Unit tests:
  - the rig loader: parts, pins, missing-part errors;
  - IK reach in profile;
  - the style switch: default Kathputli output unchanged and byte-identical on an existing test video's frame;
  - the validator: unknown cast or unsupported move in a style.
- Approval stills via `render.mjs` frame capture: the empty screen; each starter character at rest and in a key pose; then one short test scene (`videos/_tholu/`) with the jesters, Ram, Ravan, the tree, a `press-in` and a `flip`.
- The owner approves stills before the test scene, and the test scene before any real video uses the style.

## 11. Left to the builder

- The exact palette values, filter strengths and flicker curve, tuned against the stills.
- The pendulum damping constants.
- Whether `defs` and `overlay` are separate registry fields or merged.
- File naming for scenery.

## 12. Sources

- Sahapedia, *Tholu Bommalata: Telugu Shadow Puppet Theatre*: https://www.sahapedia.org/tholu-bommalata-telugu-shadow-puppet-theatre
- Sahapedia, *Comedy Skits and Jester Puppets in Tholu Bommalata*: https://www.sahapedia.org/comedy-skits-and-jester-puppets-tholu-bommalata
- Wikipedia, *Tholu bommalata*: https://en.wikipedia.org/wiki/Tholu_bommalata
- UNIMA World Encyclopedia of Puppetry Arts: https://wepa.unima.org/en/?p=3276
- Incredible India, *Leather puppetry*: https://www.incredibleindia.gov.in/en/andhra-pradesh/amaravati/leather-puppetry
