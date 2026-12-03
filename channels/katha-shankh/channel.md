# Katha Shankh (कथा शंख)

- Handle: [@KathaShankh](https://www.youtube.com/@KathaShankh) (channel id `UCE6-pyA_vpzRz15ryBRrGdw`, created 1 Dec 2026)
- Language: Hindi
- Niche: stories of gods and the divine from across the world, checked against the original texts. Hindu scripture first, each told in a folk-art style from a state of India; world art styles later
- Engine: kage `/make-video` skill (`.claude/skills/make-video/SKILL.md`)
- Status: pre-launch, channel created with no uploads yet. First episode `parshuram-ravan` (Kathputli) is scripted and waiting for owner approval in `films/katha-shankh/parshuram-ravan/`

## Promise to the viewer
Accuracy is the product. Every verse on screen comes from a saved, cited source, and India's own art traditions tell the story.

## Format
`[question] → [story] (rhymed couplets) → [evidence] → [verdict] → closing [story]`, 8–12 min. The full rules are in the kage pipeline design spec.

## Styles across India
The full catalogue (19 shortlisted styles plus caveats) is in `engine/docs/reference/state-art-styles.md`. Each style is a new drawing kit and stage set on the shared rigs, and each needs owner approval of a still frame before use.

| Style | State | Build | Status | Where |
|---|---|---|---|---|
| Kathputli | Rajasthan | — | in use, taste kit largely done | `engine/` on `main` |
| Tholu Bommalata | Andhra Pradesh | S | spec approved, plan written | `engine/src/styles/tholu/` on `main` |
| Pattachitra | Odisha | M | candidate | — |
| Madhubani / Mithila | Bihar | M | candidate (Ram–Sita episodes) | — |
| Phad | Rajasthan | M | candidate | — |
| Tanjore | Tamil Nadu | L | candidate (revered-figure close-ups) | — |
| Pichwai | Rajasthan | L | candidate (Krishna episodes) | — |
| Mata ni Pachedi | Gujarat | M | candidate (Devi episodes) | — |

Matching the style to the story (Madhubani for Sita, Pichwai for Krishna, Mata ni Pachedi for Devi) is a strong default.

## Motion (from the skill test, 2026-12-03; `engine/docs/reference/skill-test-2026-12-03.md`)
- **Personality: calm and weighted.** `profile('katha-shankh')` in `engine/src/kit/motion.js`: `sine` easing, durations 0.4 / 0.8 / 1.4 s, a 4 % settle on puppets and paper. No pops, no punches.
- **Draw, don't fade.** Borders, kolam lines and outlines are drawn on in the order an artist of that tradition would draw them. Puppets are lowered on strings or step in from the wings; they never fade up.
- **Each style's spec names its mark-making,** next to its palette: the medium (lampblack, natural pigment, dyed leather), the edge (double outline, dotted fill, perforations) and the stroke order. The same shapes in new colours aren't a new style.
- **Ambient layer always on:** a puppet's sway, the lamp flickering behind the screen, dust in the light, a slow camera push.
- **Open within 3 s:** the conch note and the first stroke land together. Run `node engine/src/cli.mjs review <slug>` and look at `out/review.jpg` before the owner sees a render.

## Open decisions
- Rotation pace: a new style every video, or every few videos? Redrawing the cast is the main cost, so staying on a style for a few videos spreads it.
- Does each video credit its art form and state on screen and in the description? (recommended)

## Launch checklist (`engine/docs/reference/new-channel-manual-steps.md`, step 7)
- [x] Name: Katha Shankh (chosen 1 Dec 2026). Each episode opens on a conch note, the sound logo
- [x] Handle: @KathaShankh (claimed 1 Dec 2026)
- [x] Banner and avatar: `art/banner.png` (2560×1440) and `art/avatar.png` (800×800), made by `art/pothi.py` (1 Dec 2026). The banner is a palm-leaf pothi lying on its red bandhani wrapper: the top leaf carries ॥ श्री ॥, the name in lampblack, the tagline in red ink, the conch and the Sudarshan chakra between ruled margins; older leaves and a lacquered cover show under it, and the binding cord runs from the hole onto the cloth (TV area). The avatar is the same leaf with the inked conch in a red ring. Earlier versions (odhni, many hands) are in `art/concepts/`. Upload by hand
- [ ] About page with links: draft in `about.md` (description 823 of 1,000 characters, links, keywords), awaiting owner approval. Paste by hand
- [ ] First title and thumbnail
- [ ] Pinned comment
