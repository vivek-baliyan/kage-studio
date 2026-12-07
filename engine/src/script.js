// script.md -> narration lines. Sections are "## [story]" etc.; each narration line starts with "> ".
export function parseScript(md) {
  const out = []; let section = null;
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    const h = line.match(/^##\s*\[(\w+)\]/);
    if (h) { section = h[1]; continue; }
    if (line.startsWith('> ')) {
      if (!section) throw new Error(`script.md: narration line before any "## [section]": ${line}`);
      // *word* marks a caption emphasis: the asterisks are dropped from the spoken text, word indices go in emph
      const words = splitWords(line.slice(2)), emph = [];
      words.forEach((w, j) => { if (/^\*.+\*\W*$/.test(w)) emph.push(j); });
      const text = words.map(w => w.replace(/^\*(.+)\*(\W*)$/, '$1$2')).join(' ');
      out.push({ i: out.length, section, text, ...(emph.length ? { emph } : {}) });
    }
  }
  return out;
}
// Words split on whitespace only, so punctuation (। , ?) stays attached: the same rule TTS timings and captions use.
export const splitWords = text => text.trim().split(/\s+/).filter(Boolean);

// The "## Gate" checklist at the top of script.md (from engine/templates/script.md). Returns the unticked items.
export const scriptGate = md => {
  const m = md.match(/^## Gate\b[^\n]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m);
  return m ? [...m[1].matchAll(/^- \[ \] (.+)$/gm)].map(x => x[1].trim()) : [];
};
