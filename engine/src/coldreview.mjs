// Cold review (master plan Phase 7). After `review` passes, a fresh subagent sees only the packet this builds and
// writes out/cold-review.md; it does not get the conversation or the reasons behind choices.
//   coldreview <slug>          builds out/cold-review/ (the brief, review sheets, review.json, sources) and PROMPT.md
//   coldreview <slug> --check  out/cold-review.md must name the SHA-256 of the current out/video.mp4 and have no P0
// Findings are one line each: "- P0 @12.4s: text" (P0 broken or wrong, P1 hurts attention, P2 polish).
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

export const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex');
export const PACKET = ['brief.md', 'research.md'];   // from the video folder
export const OUT_FILES = ['review.json', 'review.jpg', 'cuts.jpg', 'sound.jpg', 'captions.srt'];   // from out/

/** Reads a cold-review.md: { sha, P0, P1, P2 } (counts of "- P0" style lines; sha from the "video-sha256:" line). */
export function parseReview(text) {
  const sha = /^video-sha256:\s*([0-9a-f]{64})\s*$/mi.exec(text)?.[1] ?? null;
  const n = p => (text.match(new RegExp(`^\\s*[-*]\\s*\\**${p}\\b`, 'gim')) ?? []).length;
  return { sha, P0: n('P0'), P1: n('P1'), P2: n('P2') };
}

/** { ok, why }: the review exists, is of this render, and has no P0. */
export function checkReview(reviewFile, videoFile) {
  if (!existsSync(reviewFile)) return { ok: false, why: 'out/cold-review.md does not exist; run coldreview, then give the subagent out/cold-review/PROMPT.md' };
  const r = parseReview(readFileSync(reviewFile, 'utf8'));
  if (!r.sha) return { ok: false, why: 'out/cold-review.md has no "video-sha256: <64 hex>" line' };
  if (existsSync(videoFile) && r.sha !== sha256(videoFile)) return { ok: false, why: 'out/cold-review.md was written for another render (the SHA does not match out/video.mp4); review again' };
  if (r.P0) return { ok: false, why: `${r.P0} P0 finding(s): fix them and render again`, ...r };
  return { ok: true, why: `no P0; ${r.P1} P1, ${r.P2} P2 for the owner`, ...r };
}

export const promptFor = (slug, sha) => `You are a cold reviewer of a finished video. You have not seen the script's reasoning, the conversation, or earlier drafts; judge only what is in this folder.

Video: ${slug}   video-sha256: ${sha}

Read, in this folder: brief.md (what the video promises, its rhythm and look), review.jpg (frames across the video), cuts.jpg (two frames either side of every cut), sound.jpg if present, review.json (the engine's own measurements; do not repeat them), research.md (the sources) and captions.srt.

Answer, each with a timestamp:
1. Where attention drops, and where the video goes flat.
2. What is unclear to a viewer who knows nothing of the topic.
3. Any text you could not read, or that sits where a phone's buttons would cover it.
4. Any claim on screen with no dated source in research.md.
5. Does the picture match the brief's Look and Rhythm sections?

Write your report to ../cold-review.md (one folder up, the video's out/ folder). First line: "video-sha256: ${sha}". Then one line per finding, ranked:
- P0 @12.4s: broken or wrong (unreadable text, a claim with no source, a wrong number, a frame that is empty or glitched)
- P1 @30s: hurts attention (a flat stretch, an unclear beat, a late hook)
- P2 @50s: polish
No finding is a line "No P0." Keep each line to one sentence. Do not rewrite the script.`;

/** Builds out/cold-review/ for a video folder; returns { dir, sha, missing }. */
export function buildPacket(videoDir, outDir, slug) {
  const dir = join(outDir, 'cold-review'); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const sha = sha256(join(outDir, 'video.mp4')), missing = [];
  for (const f of PACKET) existsSync(join(videoDir, f)) ? copyFileSync(join(videoDir, f), join(dir, f)) : missing.push(f);
  for (const f of OUT_FILES) existsSync(join(outDir, f)) ? copyFileSync(join(outDir, f), join(dir, f)) : (f !== 'sound.jpg' && missing.push(`out/${f}`));
  writeFileSync(join(dir, 'PROMPT.md'), promptFor(slug, sha));
  return { dir, sha, missing };
}
