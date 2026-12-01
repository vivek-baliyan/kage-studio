# Hindi scripture channel

- Handle: TBD (the name and branding are still an open question in the kage spec)
- Language: Hindi
- Niche: Hindu scripture stories and claims, checked against the original texts, each told in a folk-art style from a state of India
- Engine: kage `/make-video` skill (`.claude/skills/make-video/SKILL.md`)
- Status: pre-launch. First episode `parshuram-ravan` (Kathputli) is scripted and waiting for owner approval in `films/hindi-scripture/parshuram-ravan/`

## Promise to the viewer
Accuracy is the product. Every verse on screen comes from a saved, cited source, and India's own art traditions tell the story.

## Format
`[question] → [story] (rhymed couplets) → [evidence] → [verdict] → closing [story]`, 8–12 min. The full rules are in the kage pipeline design spec.

## Styles across India
The full catalogue (19 shortlisted styles plus caveats) is in `engine/docs/reference/state-art-styles.md`. Each style is a new drawing kit and stage set on the shared rigs, and each needs owner approval of a still frame before use.

| Style | State | Build | Status | Where |
|---|---|---|---|---|
| Kathputli | Rajasthan | — | in use, taste kit largely done | `kage` (branch `kathputli-pipeline`) |
| Tholu Bommalata | Andhra Pradesh | S | spec approved, plan written | `kage-tholu` (branch `tholu-style`) |
| Pattachitra | Odisha | M | candidate | — |
| Madhubani / Mithila | Bihar | M | candidate (Ram–Sita episodes) | — |
| Phad | Rajasthan | M | candidate | — |
| Tanjore | Tamil Nadu | L | candidate (revered-figure close-ups) | — |
| Pichwai | Rajasthan | L | candidate (Krishna episodes) | — |
| Mata ni Pachedi | Gujarat | M | candidate (Devi episodes) | — |

Matching the style to the story (Madhubani for Sita, Pichwai for Krishna, Mata ni Pachedi for Devi) is a strong default.

## Open decisions
- Rotation pace: a new style every video, or every few videos? Redrawing the cast is the main cost, so staying on a style for a few videos spreads it.
- Does each video credit its art form and state on screen and in the description? (recommended)

## Launch checklist (`engine/docs/reference/new-channel-manual-steps.md`, step 7)
- [ ] Name and handle (should cover many styles, not just "Kathputli")
- [ ] Banner and avatar
- [ ] About page with links
- [ ] First title and thumbnail
- [ ] Pinned comment
