# Prompt study: community Opus 5.5 videos (2026-12-05)

Source: github.com/mailes/awesome-claude-5-5-videos (`data/opus-5-5.json`, cloned 2026-12-05), which mirrors the Skillry/WorkSkill gallery from tip 4 of Ian Tang's reel. 507 videos, 489 with prompts: motion 298, interactive 75, explainer 62, 3D 58.

**Limits.** The data has no views or likes, so "viral" here means someone posted it, not that it performed. Long prompts are cut off at about 700 characters in both the repo and the site; the full text is only in the X posts. Read as patterns, not as proven winners.

## Numbers
- Median prompt length is 184 characters (90th percentile 601). Most are one-liners.
- The most reused prompt (56 copies) is a one-line "15-second motion graphics showreel, go all out". Its popularity comes from the model being new, not from the prompt.
- Median length 30 s. Only 77 of 507 are vertical.
- Tech tags: canvas 336, svg 193, three.js 143, shader 101, GSAP 81, audio 36, particles 26, physics 9.

## Patterns worth taking
1. **Every frame is a function of time.** The best structured prompt (@verbove) sets rules: one HTML file, one `draw(t)`, no CSS transitions, no timers, no state between frames. @ParkerRex: "every frame a pure function of time so my renderer can screenshot it." This is already how our engine works.
2. **Cut on the beat.** @verbove sets a "120 BPM grid, something happens on every beat". @arthurkatcher ("how a coding agent works in 40 seconds") and @iniyanai (mechanical keyboard) both say the cuts landed on the beat, and @iniyanai used real switch recordings as the percussion. Three of the strongest explainers make this point, and our engine doesn't do it yet.
3. **Labelled prompt sections.** inputs / rules / structure (@verbove); LOOK / WORLDS / extras (@koldo2k). A named look block plus an ordered list of scenes. This matches our `channel.md` fingerprint and `scenes.json`.
4. **One continuous shot.** "One shape, never cut", with every state being the same element changing (@verbove). Powers-of-ten zooms: desk → CPU → atom with a scale ruler (@Acoramaa), phone → atoms (@irinatoxi), hillside → observable universe (@kgonia7), infinite collage zoom (@koldo2k). This is a recurring format.
5. **Give the subject a personality.** A storybook photon with a character (@AstroTheWizard). The kathputli cast already does this; CodeShinobi could give the agent one.
6. **Fill the screen with visuals.** "35–50 moments, at least 2 per chapter… fill empty talking-head time, create visual hooks" (@stokebuilder).
7. **Real data, no placeholders** (@verbove). Matches our sourcing rule.
8. **Review in rounds.** @Voxyz_ai ran 3 rounds of two reviewer agents ranking issues P0/P1/P2, with a third agent fixing them. @NathanWilbanks_ says the model critiqued its own renders about 40 times. Our `review` command checks motion only.
9. **"Build one you can take apart."** Exploded, interactive explainers: rocket engine, fusion reactor, engine, camera lens (@konstantinsaifo, @StefanoStraus, @chudry223). As a video this becomes an exploded view of the mechanism.
10. **Sound from the subject.** Sound generated in code, or recorded from the thing being explained (@iniyanai, @NathanWilbanks_, @Rakhsh_Tech).

## For Kage Studio
- **Beat timing (pattern 2):** analyse beats in approved cues, start loops on a downbeat, let scenes anchor moves to beats. See the music finding in `effect-libraries-2026-12-05.md`.
- **CodeShinobi formats:** a powers-of-ten zoom into an agent (prompt → tokens → model → tool call), and an exploded view of an agent loop. Both suit the "visual explanations with depth, no code on screen" direction.
- **Review:** add a ranked P0/P1/P2 reviewer pass on `out/review.jpg` before showing a render.
