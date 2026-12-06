// Word anchors for 3D scenes: times come from the voice, so a new take re-times the whole scene.
// Pure (no imports), shared by the page (main.js) and the engine (validate, tests).
//   makeCue(timings, lines, { intro, wpm })  -> cue
//     cue.at('leaked')       start of the first "leaked" in the voice (case and punctuation ignored)
//     cue.at('leaked#2', .2) start of the second "leaked", plus 0.2 s
//     cue.at('end')          the end of the voice; a number passes through as seconds
//     cue.end('leaked')      end of that word
//     cue.span('the', 'leaked')  [start of 'the', end of 'leaked']
//     cue.estimated          true when there is no timings.json yet: times are guessed from lines.json at wpm
//                            words a minute (160, about the TTS pace; a draft to preview before the voice; validate warns)
const norm = s => String(s).toLowerCase().replace(/[^\p{L}\p{N}']/gu, '');

/** Guessed word timings from the script lines, for a preview before the voice exists. */
export function estimateTimings(lines = [], { intro = 0.1, wpm = 160, gap = 0.35 } = {}) {
  const per = 60 / wpm, out = []; let t = intro;
  for (const l of lines) {
    for (const w of String(l.text ?? '').split(/\s+/).filter(Boolean)) { out.push({ text: w, start: +t.toFixed(3), end: +(t + per).toFixed(3), line: l.i }); t += per; }
    t += gap;
  }
  return out;
}

export function makeCue(timings, lines = [], o = {}) {
  const estimated = !timings?.length, words = estimated ? estimateTimings(lines, o) : timings;
  const voiceEnd = words.length ? Math.max(...words.map(w => w.end)) : 0;
  const find = spec => {
    const [word, nth] = String(spec).split('#'), key = norm(word);
    const hits = words.filter(w => norm(w.text) === key), hit = hits[(nth ? +nth : 1) - 1];
    if (!hit) throw new Error(`anchor '${spec}' is not a word in the voice${hits.length ? ` (it has ${hits.length})` : ''}`);
    return hit;
  };
  const r3 = x => Math.round(x * 1000) / 1000;
  const at = (spec, offset = 0) => r3((typeof spec === 'number' ? spec : spec === 'end' ? voiceEnd : spec === 'start' ? 0 : find(spec).start) + offset);
  const end = (spec, offset = 0) => r3((typeof spec === 'number' ? spec : spec === 'end' ? voiceEnd : find(spec).end) + offset);
  return { at, end, span: (a, b) => [at(a), end(b ?? a)], voiceEnd, estimated, words };
}
