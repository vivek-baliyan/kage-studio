# Tholu Bommalata: references and observed conventions

Reference for drawing Tholu figures (`src/styles/tholu/figures/*.svg`). Links only: no images are copied into the repo, and figures are drawn by hand from these conventions, never traced.

## Sources

Spec sources (§12 of `docs/superpowers/specs/2026-11-30-tholu-bommalata-style-design.md`):

- Sahapedia, *Tholu Bommalata: Telugu Shadow Puppet Theatre*: https://www.sahapedia.org/tholu-bommalata-telugu-shadow-puppet-theatre
- Sahapedia, *Comedy Skits and Jester Puppets in Tholu Bommalata*: https://www.sahapedia.org/comedy-skits-and-jester-puppets-tholu-bommalata
- Wikipedia, *Tholu bommalata*: https://en.wikipedia.org/wiki/Tholu_bommalata
- UNIMA World Encyclopedia of Puppetry Arts: https://wepa.unima.org/en/?p=3276 (blocks automated fetches; read in a browser)
- Incredible India, *Leather puppetry*: https://www.incredibleindia.gov.in/en/andhra-pradesh/amaravati/leather-puppetry

Museum records and photos (look at these when drawing):

- Sarmaya Arts Foundation via Google Arts & Culture, *Bangarakka* (1970, Sindhe Chithambara Rao, Dharmavaram; 103 x 37 cm; vegetable and poster colours on hide): https://artsandculture.google.com/asset/bangarakka/zgGSDDzRaooEYg
- Asian Civilisations Museum, Singapore, *Shadow puppet, clown* (Andhra Pradesh, 1930-1960, acc. 1996-00490): https://www.roots.gov.sg/Collection-Landing/listing/1109916
- National Gallery of Victoria, shadow puppets: https://ngv.vic.gov.au/explore/collection/work/133185 and https://www.ngv.vic.gov.au/explore/collection/work/133432
- National Crafts Museum, New Delhi, *Puppet of a Demon* and *Leather Puppet*: https://nationalcraftsmuseum.nic.in/artifacts-detail/26306 and https://www.nationalcraftsmuseum.nic.in/artifacts-detail/26311
- Britannica, *Tholu bommalata*: https://www.britannica.com/art/tholu-bommalata
- ThePrint, excerpt on Andhra shadow puppets: https://theprint.in/pageturner/excerpt/telling-mythological-tales-with-shadow-puppets-andhra-pradeshs-tholu-bommalata/1859414
- Wikipedia, *Togalu gombeyaata* (the Karnataka sister form, with the same clown couple, Killekyata and Bangarakka): https://en.wikipedia.org/wiki/Togalu_gombeyaata

## Observed conventions

**Material and light.** Goat hide for most figures, deer or antelope for gods and heroes, buffalo for demons. The hide is scraped, soaked and beaten until it is translucent like parchment, then painted. Each figure uses two or three skins (Ravan four or more). Lit from behind, the colours glow through a white cloth screen, and bare unpainted leather reads as a warm amber.

**Outline.** Shapes are traced in charcoal, cut out with a knife, painted, and the outlines are retouched in black last. The black line is bold and slightly uneven: it follows a knife cut, not a ruler or compass.

**Profile.** Faces are in profile, with one large eye drawn almost frontally (an almond with a big dark pupil) on the side of the face. The only exception is Ravan's central head, which is frontal. Torsos are often drawn between profile and frontal (the ACM clown is "a combination of profile and frontal views"): broad chest, both shoulders, head and legs in profile. The face is carved last, "since the face gives the character life".

**Crowns.** Tall stepped or conical kiritas for gods and kings, layered tiers of perforated bands ending in a point or a fan of spikes; flaring side wings behind the ear. Jesters wear no crown: Ketigadu is bald with a tuft of hair.

**Perforation.** Small holes punched with chisels of different shapes (round dots, crescents, teardrops, small diamonds) form jewellery, garment borders and all-over textile patterns. Holes run in rows along borders and as rosettes inside fields. The perforations on headdress and shoulder ornaments also let a puppet be pinned to the screen with date-palm thorns.

**Colour.** Strong flat colours: vermilion red, green, yellow, black, with indigo or blue for Ram and Krishna. Female characters are mostly yellow or orange-skinned. Natural dyes traditionally, premixed paints now; colours run lighter today so electric light does not wash them out.

**Build and joints.** Rigid parts tied with string at the neck, shoulders, elbows, hips and knees (some sources add wrists and waist; legs are often one free piece). A central palm-stem stick runs up through the torso; two thinner sticks, pegged into holes in the hands, work the arms. Legs dangle and swing. Speech is shown by moving the arms with their sticks.

**Size and stage.** Figures 1.2-1.8 m, sometimes near 2 m. White cloth screen, 3-4 m wide today (up to 8 m once), lower part masked with black cloth; lit by castor-oil lamps, now bulbs.

## Jesters

- **Ketigadu** (Kilikayata in Karnataka): short, very dark-complexioned, monkey-like in look and movement, with a tuft of hair on the head and religious marks on the body (mocking Brahmins). Old figures had a string-raised phallus; today's do not. He quarrels with his wife, sings, dances, and greets patrons and audience in the opening skit.
- **Bangarakka**: his wife, gossiping and scandalous. Since the early 1980s drawn ugly and deformed, with a huge nose ring and revealing clothes (a breast sometimes shows, for grotesque rather than sexual effect). Before that she was a pretty dancing figure.
- A third clown, Juttupoligadu, sometimes joins them. Not needed for v1.

## The jaw question (spec §7.6)

**Not confirmed. Ketigadu gets no `jaw` part.** None of the sources above, nor the museum records, describe a jointed jaw or moving mouth on Ketigadu, Bangarakka or the Karnataka Killekyata. They list the articulated parts (neck, shoulders, elbows, hips, knees, sometimes wrists and waist; dancers' detachable swivelling heads), and Wikipedia states that speech is conveyed by moving the arms and hands with their sticks. Drawing a flapping jaw would add a mechanism the form does not have. Per the spec, a speaking figure should instead nod its head (or gesture with its arm stick) while narration plays; that needs engine support, since `puppet.js` only animates a `jaw` part.

## Drawing checklist

- Profile head, one large frontal eye, bold irregular black outline.
- Flat saturated fills (`class="fill"`), outlines (`class="ink"` with `stroke`), punched holes (`class="hole"`).
- Rows of holes on every garment border and jewellery piece; rosettes or dot fields inside large fabric areas.
- Garments that hang over a limb are painted on that limb's own part.
- About 620 px tall; `pin-torso` at the waist, head pin about 160 px above it.

## Quality bar (owner review, 2026-11-30: first jester still "looks very cheap")

Studied against museum photos: Horniman HC.1999.1439 (Rama) and HC.1999.1437 (Sita/dancer), https://www.horniman.ac.uk/object/HC.1999.1439 and /HC.1999.1437; Asian Civilisations Museum 1996-00492 (Rama, 1930–60) and 1996-00490 (clown, 1930–60), https://www.roots.gov.sg/Collection-Landing/listing/1107578 and /1109916; Sarmaya performance still (backlit), https://sarmaya.in/spotlight/tholu-bommalaata/.

What made the first draft look cheap, and what the real puppets do instead:

| First draft | Real puppets |
|---|---|
| Thick, even, marker-like black outline (clip-art look) | Thin black line, roughly 1/300 of figure height, with slight brush variation; heavier only at the silhouette edge |
| Flat, opaque, single-tone fills | Dye washes on hide: mottled, streaky, uneven saturation, darker pooling at edges, pale worn patches; bare hide reads amber |
| Sparse ornament, large empty areas | Nearly every surface carries pattern: multi-band borders (dot row + zigzag + petal band), bead strings, rosettes, floral armbands, patterned trousers and shoes |
| Few tiny holes | Dense perforation: rows of round dots along every border and jewel, rosette clusters, lace-like when backlit (Sarmaya still: white dot lace over red and black) |
| Stubby cartoon body, small hands | Tall elegant proportions (head about 1/7 of height, Rama); broad frontal chest with profile head; long arms; large hands with drawn fingers and rings; shoes/anklets detailed |
| Joints invisible | Separate overlapping leather plates; round joint discs at shoulder, elbow, hip and knee, with a visible knot or rivet dot at each pin |
| Simple cartoon face | Refined profile: long almond eye with kohl flick, arched brow, nose line, tilak, moustache curl; jesters keep this craft even when grotesque (ACM clown: long red nose, lolling tongue, bald brown head, but mottled crimson hide and perforated dot fields) |
| Small figures pushed to the frame edges | Puppets dominate the screen: 1.2–1.8 m real; on our screen about 70% of frame height, kept within the camera-safe area |

Rules for every figure from now on:
1. Outline: black `ink` strokes 2–3 px at 700 px figure height; silhouette edge up to 4 px; never one uniform weight.
2. Fill: each `fill` region has a base dye plus 2–4 overlapping irregular wash shapes in a slightly darker/lighter tone of the same hue, and some bare-hide (amber) showing at worn edges; leather grain via `#tleather`.
3. Ornament density: no plain area larger than about 1/6 of a part; every garment edge gets at least a two-band border; every jewel gets a dot row.
4. Perforation: `hole` dots along every border and jewel, rosettes inside fabric fields; dots 2–4 px; dense enough to read as lace when lit.
5. Joints: draw a round overlap disc at each pin with a small knot dot.
6. Proportion and face as in the table above; jesters grotesque in shape, refined in craft.
