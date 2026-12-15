# Research: consistent-hashing (read 2026-12-13)

Both papers were read in full text (PDFs converted with pdftotext). Copies: `assets/sources/`.

## Sources
1. **Karger, Lehman, Leighton, Levine, Lewin, Panigrahy**, "Consistent Hashing and Random Trees: Distributed Caching Protocols for Relieving Hot Spots on the World Wide Web". Proceedings of the 29th Annual ACM Symposium on Theory of Computing, **STOC '97**, El Paso, Texas, **May 4-6, 1997**, pp. 654-663.
   - Read from: https://www.cs.princeton.edu/courses/archive/fall09/cos518/papers/chash.pdf (this copy has no venue header).
   - Venue confirmed from Dynamo's reference [10] (below), which gives the full citation above. The ACM page (dl.acm.org/doi/10.1145/258533.258660) refused automated fetch (403).
2. **DeCandia, Hastorun, Jampani, Kakulapati, Lakshman, Pilchin, Sivasubramanian, Vosshall, Vogels**, "Dynamo: Amazon's Highly Available Key-value Store". **SOSP '07**, Stevenson, Washington, **October 14-17, 2007**.
   - Blog post: https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html (Werner Vogels, 2007-10-02). PDF: https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf
3. **Our own run**: `assets/measure.py`, output in `assets/measure-output.txt` (2026-12-13). 100,000 keys `user:0` … `user:99999`, MD5, deterministic.

## Facts
### Why `hash % N` breaks (Karger 1997, section introducing consistent hashing)
- With a classical hash such as `ax + b (mod p)`, "When the range of the hash function (p in the example) changed, almost every item would be hashed to a new location."
- Consequence in the paper: "Suddenly, all cached data is useless because clients are looking for it in a different location."
- Abstract: "a consistent hash function is one which changes minimally as the range of the function changes."
- "Smoothness": when a machine is added or removed, "the expected fraction of objects that must be moved to a new cache is the minimum needed to maintain a balanced load".

### The ring (Dynamo 2007, section 4.2)
- "the output range of a hash function is treated as a fixed circular space or 'ring' (i.e. the largest hash value wraps around to the smallest hash value)."
- Each node gets "a random value within this space which represents its 'position' on the ring."
- A key is hashed to a position, "and then walking the ring clockwise to find the first node with a position larger than the item's position."
- "The principle advantage of consistent hashing is that departure or arrival of a node only affects its immediate neighbors and other nodes remain unaffected." (paper's spelling: "principle")
- Problem with one point per node: "the random position assignment of each node on the ring leads to non-uniform data and load distribution."
- Fix: "each node gets assigned to multiple points in the ring", called "virtual nodes" (positions are "tokens").
- Dynamo cites consistent hashing as [10] = Karger et al., STOC '97.
- Used by: "best seller lists, shopping carts, customer preferences, session management, sales rank, and product catalog" (intro).

### Karger's own construction (section 4.2)
- Buckets (caches) and items are mapped at random to the **unit interval**; an item goes to the bucket "closest" to it.
- "we actually need to have more than one point in the unit interval associated with each bucket" (about κ·log C points per bucket): the virtual-node idea is already in the 1997 paper.

### Our measurement (2026-12-13, `assets/measure-output.txt`)
| scheme, 4 → 5 servers | keys that changed server |
|---|---|
| `hash % N` | 79,942 of 100,000 = **79.94%** |
| ring, 1 point per server | 19,731 = 19.73% |
| ring, 100 points per server | 19,406 = **19.41%** |
| ideal (new server's fair share, 1/5) | 20% |

- On the ring every key that moved went to the new server (asserted in the script). Nothing reshuffled between the old four.
- Why 80% for mod: a key stays only if `h % 4 == h % 5`, i.e. `h mod 20` is 0-3, so 4 in 20 stay and 16 in 20 (80%) move. The run matches.
- Load after adding the 5th (fair = 20,000): mod 19,876-20,100; ring with 1 point 3,920-34,408 (badly uneven); ring with 100 points 16,828-23,341. This is Dynamo's "non-uniform" point, shown with real numbers.
- Ring with 1 point got 19.73% here by luck of positions; with one point per server the share the new server takes depends on where it lands. Use the 100-point number on screen.

## Disagreements and cautions
- **Circle vs. interval, clockwise vs. closest.** Karger 1997 uses the unit interval and the *closest* bucket point. The clockwise ring is how Dynamo (and Chord, Dynamo's [20]) describe it. The script draws a ring and says "clockwise", so it credits that picture to Dynamo, not to Karger.
- **"Almost every item"** (Karger) is about a generic linear hash whose range changes. Our 4 → 5 run gives 80%, so the hook says "four out of five", not "almost every".
- "Wrong server" in the hook means the key now maps to a server that does not hold it: a cache miss. The keys are not lost; Karger's word is "useless" for the cached data.
- The pitch's "cache goes cold / hits the database" is not in either paper. Left out of the script.

## UNVERIFIED (kept off screen)
- Which current systems (Cassandra, Riak, memcached clients, CDNs) use consistent hashing today. Not read.
- Any claim that Akamai was founded on this paper. Not read.

## Reference study for script v3 (2026-12-13)
Sandcastles global search is blocked on the Starter plan, so this uses the watchlist and a yt-dlp YouTube search.
- **techie007.dev**, "How to prevent double booking in tatkal", Instagram DeJK36fMxuk, 2026-10-06: 1,057,874 views, 11.5× outlier (Sandcastles, read 2026-12-13). Form: a scenario with a scarce resource and one question to the viewer, then the naive code and why it fails, the fix, the fix's limit and the refined fix, and a one-line summary. 49 s.
- **aibutsimple**, looped transformer, Instagram DfKQVjzCUid, 2026-10-31: 100,373 views (Sandcastles, read 2026-12-13). Form: a build-up chain ("if you X you get Y. But Z, so W"), each step fixing the last, with the name given at the end.
- **The stat-led angle is crowded and weak** (yt-dlp, 2026-12-13): "Consistent Hashing: 1 New Server Broke 80% of Cache" (The Design Doc, 2026-10-29, 25 views); "Why Adding Servers Breaks Your Cache" (Scale in 60 sec, 2026-11-29, 13 views); "Add a Server, Move 20% Not 80%" (Learning IT by Example, 2026-12-11, 0 views). The top result for the topic is ByteByteGo's 8-minute video (UF9Iqmg94tk, 443,460 views): long-form, not a Short.
- What they miss and we have: none of them measured anything. Our run gives the "one in five" answer and the 34,408 vs. 3,920 load gap.

## Reference study for script v5 (yt-dlp, 2026-12-13)
Shorts tabs of ByteByteGo, Fireship, NeetCode, gkcs, hnasr, sudoCODE listed with yt-dlp (about 500 Shorts), view counts read 2026-12-13. Top explainers transcribed with whisper (small) into `assets/refs/<id>.txt`, with `<id>.info.json` (videos deleted after transcription):
- Fireship s9F8pu5KfyM "Why do computers suck at math?" 2021-06-15, 8,783,141 views
- Fireship B1t4Fjlomi8 "Why do computers use RGB for colors, and not RBY?" 2021-07-13, 3,633,894 views
- Fireship WbF2bLbAUik "Big O explained with a deck of cards" 2024-08-14, 1,574,751 views
- ByteByteGo x8lcdDbKZto "Why is Redis so FAST" 2024-03-11, 1,355,447 views
- Fireship K7iRfOs-aUw "Database Sharting Explained" 2022-12-20, 927,451 views
Patterns and how v5 uses them: `script.md`, "Method". No sentences reused.
