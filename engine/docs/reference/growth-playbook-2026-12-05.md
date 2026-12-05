# Growth playbook: how to find and pick a video idea (2026-12-05)

What Kallaway, Paddy Galloway and vidIQ teach, merged into one process for this repo. Works for any channel; the examples are TheCodeShinobi.

## The process
1. **Pain first.** Run `/last30days` on the niche's frustrations and turn the result into a pain map: problems, frustrations, desires, questions, mistakes, objections, emotions, the audience's exact words. Example: `channels/thecodeshinobi/research/audience-pain-map-2026-12-05.md`.
2. **Proof it wins.** Find outliers: videos that beat their channel's usual views. vidIQ's filter: channels under 20K subscribers, last 6 months, 2x or more.
   - Reels and TikTok: Sandcastles MCP (top_topics, top_hooks, watchlist). May spend credits; check `get_credit_usage` first.
   - YouTube: `engine/bin/outliers.py` (free, views divided by channel median). Finds very few Shorts.
3. **Break the winner into parts** (Kallaway): topic, angle, hook (spoken, on-screen text, visual), story structure, visual format, key visuals, audio. Keep the parts that won, change the rest to fit our pain.
4. **Filter hard** (Galloway): write many ideas, cut with criteria set in advance. Ours:
   - Is the pain real (in the pain map)?
   - Is there a proven hook pattern?
   - Can it be shown without code on screen (TheCodeShinobi)?
   - Can we run it for real and source every claim with a date?
   - Does it work for core, casual and new viewers?
5. **Title and thumbnail (or text hook) first, then a proof list** (vidIQ): write down everything the video must show to keep the promise. Plan before filming, so you find out early if the promise can't be kept.
6. **Make it, then two numbers, one change** (vidIQ): about a week after posting, log two numbers per video in a sheet (columns for 24 h, 7 days, 1 month). Long-form: click-through and % still watching at 30 s. Shorts and Reels (our adaptation, not vidIQ's): swipe-away rate and average % viewed. Change one thing in the next video, for example only the hook.
7. **Comments are the next idea list.** Keep requests separate from praise. Change the content, keep the format that worked.

## Sources and what each adds
- **Kallaway** (Sandcastles founder): outlier score, the parts breakdown above, remix. From third-party summaries of his videos, not his own write-up: https://recapio.com/digest/the-science-based-method-to-create-irresistible-ideas-by-kallaway
- **Paddy Galloway**: ~100 ideas cut to ~10 then 1; elimination criteria; adjacent niches are often better than your own; core/casual/new viewer check; packaging decides reach. Secondary sources: https://podcast.creatorscience.com/paddy-galloway-2/, https://www.colinandsamir.com/resources/the-new-rules-of-youtube-from-paddy-galloway
- **vidIQ YouTube channel** (their own videos, not the product). Read from transcripts:
  - "If I Started a YouTube Channel in 2027, I'd Do This", 2026-11-30, https://www.youtube.com/watch?v=bF5R7EEydmA: viewer before topic; borrow a working format; title and thumbnail before the script, then a proof list; vidIQ looked at ~5,500 English long-form channels launched the same week, and those with 80+ uploads were ~3x more likely to reach 1,000 subscribers than those with 10 or fewer (an average, not a guarantee); two numbers, one change; comments as ideas; keep the format.
  - "Your Small Channel Has an Unfair Advantage", 2026-08-26, https://www.youtube.com/watch?v=puYxwyNf3GU: YouTube tests each video on a small group of interested strangers, so subscriber count doesn't matter; speed (every upload is an experiment, change one thing each time); narrow and odd is easier to place; the moat is how you cover it; party test (can you talk about it through 100 conversations?) plus "can you name the exact person and their need".
  - From chapters and descriptions only (transcripts not pulled yet):
    - "I Found the Pattern Behind Every Viral Video", 2026-08-24, https://www.youtube.com/watch?v=EyHJupH4Dr0: recognition wins, open a loop, topics don't win subscribers, answer why.
    - "The YouTube Advice That's Hurting Your Channel", 2026-10-30, https://www.youtube.com/watch?v=kIVXD5855SM: tags barely matter, valued watch time and satisfaction replaced raw watch time, consistency isn't a rule of the recommender; think "audience", not "algorithm".
    - "Why Your Videos Die After 48 Hours", 2026-08-03, https://www.youtube.com/watch?v=x5i6KdBSPOA: the 48-hour test is a myth; warm vs cold audiences; four stall patterns (Graduation, Shallow Pool, Stranger Scroll, Broken Promise).
    - "Your Video Flopped? It's Not Over Yet", 2026-11-27, https://www.youtube.com/watch?v=y434byQD4Zw: don't delete; diagnose; change the title (their case: 3 to 1,000+ views an hour).
    - "100 to 100,000 views in 3 steps", 2026-10-09, https://www.youtube.com/watch?v=NV-Omr8jnGQ: a hook that makes people watch, stop recounting history, make it easier to follow.
    - "How to Escape EVERY YouTube Shorts View Jail", 2026-10-02, https://www.youtube.com/watch?v=fEeZhVkvywI: plateaus at 0, 1K, 10K and 30K views. Fixes not read yet.

## Pulling YouTube transcripts
- `yt-dlp --skip-download --ignore-no-formats-error --write-auto-subs --sub-langs en --sub-format vtt -o "%(id)s" <url>`
- YouTube rate-limits caption downloads (HTTP 429) after a few videos. Wait and retry with pauses (`--sleep-requests 5`, a pause between videos). Don't use `--impersonate`: it gets around bot detection and is not allowed here.
- yt-dlp is a Homebrew install: `brew upgrade yt-dlp` (2026.11.23 as of 2026-12-05).
