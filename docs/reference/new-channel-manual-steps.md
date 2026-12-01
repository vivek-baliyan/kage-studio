# Manual steps for a new channel

Source: the two videos on the aryia.builds YouTube channel (the channel has only these two), read from transcripts on 2026-12-01.

- [I Fixed the Biggest Problem with AI Video Editing](https://www.youtube.com/watch?v=YqVDZMBs_bI) (2026-09-18): cutting, taste, effects.
- [The Death of Video Editors & the Rise of Claude](https://www.youtube.com/watch?v=AEFNyVYXIn0) (2026-11-30): training the AI, building a system around it.

Core lesson from both: "automate last". Without a hand-made taste kit and process, automation only scales slop. Do the first videos by hand, record every correction, then let the pipeline take over.

## Steps

### 1. Write the taste kit by hand before automating
- Collect a visual style reference per channel (Pinterest or Flim boards, screenshots).
- Write a short SOP per format: fonts, colors, accent text, caption placement, B-roll rules, sound effects.
- Kage state: Kathputli largely done. Coding channel: looks are still candidates and no first topic is chosen, so its taste kit is not written.

### 2. Train the editor on your own corrections
- Edit the first drafts by hand, then give the AI the diff between its version and yours.
- Repeat for several rounds. The source reports 80-95% first-pass quality only after many rounds, and says each channel needs its own training because voice, room and style differ.
- Kage state: no diff learning exists in the pipeline. Plan manual fix-up rounds on the first 5-10 videos and keep each round's diff.

### 3. Make owner approval gates real
- Approve each style, cast and look from a single test frame, then approve the script.
- Kage state: `/make-video` already has a script approval gate. The coding channel still needs its look approved from test frames.

### 4. Build a reference library by hand
- Keep approved assets (generated stills, effects, music), each with a screenshot, so later videos stay consistent.
- Test every item once before relying on it.
- Kage state: `music-library` with moods exists. An effects and B-roll library does not.

### 5. Audit audio by ear
- The source trusts the waveform over visuals, and warns that Whisper silently drops repeated lines.
- Kage generates its voice, so do a listening pass on every voiced video: pronunciation lexicon, pacing, music fit.

### 6. Set the premium bar and cut what misses it
- No stock footage (it reads as cheap). Decide the bar per channel before shipping.

### 7. Channel setup by hand (not from the videos)
- Name and handle, banner and avatar, About page with links, first title and thumbnail, pinned comment.
- Do these yourself until you have done them a few times and can write them down.

## Per channel

| Step | Kathputli | Coding channel |
|---|---|---|
| 1 Taste kit | largely done | open: pick look, write SOP |
| 2 Correction diffs | open | open |
| 3 Approval gates | script gate exists | look approval open |
| 4 Asset library | music only | music, effects, B-roll all open |
| 5 Audio audit | open | open |
| 6 Premium bar | open | open |
| 7 Channel setup | not recorded here | not recorded here |
