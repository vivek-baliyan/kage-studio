// Word anchors -> absolute times; scene spans across the video.
const ms = x => Math.round(x * 1000) / 1000;
const wordsOf = (scene, timings) => timings.filter(w => scene.lines.includes(w.line));

export function sceneSpans(data, timings) {
  const tail = data.tail ?? 1.5, sc = data.scenes;
  const firstStart = s => { const w = wordsOf(s, timings); return w.length ? w[0].start : null; };
  return sc.map((s, k) => {
    const start = k === 0 ? 0 : ms(firstStart(s) - 0.4);
    let end;
    if (k < sc.length - 1) end = ms(firstStart(sc[k + 1]) - 0.4);
    else { const w = wordsOf(s, timings); end = ms(w[w.length - 1].end + tail); }
    return { id: s.id, start, end };
  });
}

// at: "word", "word#n" (nth occurrence, 1-based), "start" or "end" (needs spans).
export function resolveAnchor(at, scene, timings, spans) {
  if (at === 'start' || at === 'end') {
    const sp = spans?.find(s => s.id === scene.id);
    if (!sp) throw new Error(`scene ${scene.id}: anchor '${at}' needs scene spans`);
    return at === 'start' ? sp.start : sp.end;
  }
  const [word, nth] = at.split('#');
  const hits = wordsOf(scene, timings).filter(w => w.text === word);
  const hit = hits[(nth ? Number(nth) : 1) - 1];
  if (!hit) throw new Error(`scene ${scene.id}: anchor '${at}' not found in its lines`);
  return hit.start;
}

export function resolveActions(scene, timings, spans) {
  return (scene.actions ?? []).map(a => ({
    who: a.who, move: a.move, args: a.args ?? {},
    t0: ms(resolveAnchor(a.at, scene, timings, spans) + (a.offset ?? 0)), dur: a.dur ?? 0.6,
  })).sort((a, b) => a.t0 - b.t0);
}
