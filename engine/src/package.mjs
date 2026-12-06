// Packaging: subtitles, YouTube description with the full source list, CREDITS, contact sheet.
import { spawnSync } from 'node:child_process';
import { writeFileSync, existsSync } from 'node:fs';

const ts = s => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };

// groups: captionGroups() output.
export function toSrt(groups) {
  return groups.map((g, i) => `${i + 1}\n${ts(g.show)} --> ${ts(g.hide)}\n${g.lines.map(l => l.map(w => w.text).join(' ')).join('\n')}\n`).join('\n');
}

const section = (md, name) => { const m = md.match(new RegExp(`^## ${name}\\s*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm')); return m ? m[1].trim() : null; };
// Shorts (English, coding channel): summary, sources, then the music credits the licences require.
export function buildShortDescription(researchMd, title, cues = []) {
  const sources = section(researchMd, 'Sources');
  if (sources == null) throw new Error("research.md has no '## Sources' section — every video description must list its sources");
  const summary = section(researchMd, 'Summary');
  const music = cues.length ? `\n\nMusic:\n${cues.map(c => c.source).join('\n')}` : '';
  return `${title}\n\n${summary ? summary + '\n\n' : ''}Sources:\n${sources}${music}\n`;
}

export function buildDescription(researchMd, title) {
  const sources = section(researchMd, 'Sources');
  if (sources == null) throw new Error("research.md has no '## Sources' section — every video description must list its sources");
  const summary = section(researchMd, 'Summary');
  return `${title}\n\n${summary ? summary + '\n\n' : ''}## Sources\n${sources}\n\nसंगीत और आवाज़: ओपन-सोर्स मॉडल (देखें CREDITS)।\n`;
}

export function writeCredits(path, cues, { format, voiceName, sfx = [] } = {}) {
  const lines = format === 'short' ? [
    `Narration voice: ElevenLabs${voiceName ? ` (${voiceName})` : ''}, generated for this channel`,
    ...cues.map(c => `Music, cue ${c.id}: ${c.source}`),
    'Fonts: Anton, Inter, JetBrains Mono, SIL Open Font License 1.1 (see src/short/fonts/README.md)',
  ] : [
    'Narration voice: Kokoro-82M (hexgrad), Apache-2.0 — https://huggingface.co/hexgrad/Kokoro-82M',
    'Music: ACE-Step 1.5 (ace-step), MIT — https://github.com/ace-step/ACE-Step-1.5',
    ...cues.map(c => `  cue ${c.id}: ${c.source ?? 'ACE-Step 1.5'}`),
    'On-screen Devanagari: Kohinoor Devanagari (macOS system font, used to render text in the video)',
    'Motion and camera rules adapted from lemo-opuscar (LemoLab), MIT — https://github.com/lemomo-ai/lemo-opuscar',
  ];
  // sound effects (master plan Phase 5): each sound used, with where it came from and its licence
  for (const x of sfx) lines.push(`Sound effect ${x.id}: ${x.source ?? 'source not recorded'}${x.licence ? ` (${x.licence})` : ''}`);
  writeFileSync(path, lines.join('\n') + '\n');
}

// Up to 64 tiles spread over the whole video (one every max(0.5 s, duration/64)).
export function contactSheet(video, out, duration) {
  const every = Math.max(0.5, duration / 64);
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', video, '-vf', `fps=1/${every.toFixed(3)},scale=320:-1,tile=8x8`, '-frames:v', '1', out], { encoding: 'utf8' });
  if (r.error) throw new Error('ffmpeg not found — brew install ffmpeg');
  if (r.status !== 0 || !existsSync(out)) throw new Error(`contact sheet failed: ${r.stderr}`);
  return out;
}
