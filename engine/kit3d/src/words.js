// Captions from the voice: builds meta.words and meta.groups when scene3d.js does not write them by hand.
// Pure (no imports), so the page (main.js) and the engine (tests, validate) share it.
//   autoWords(timings, lines, { maxWords })   timings.json [{ text, start, line }] (video seconds) and lines.json
//                                              [{ i, text }] -> { words: "0.10 One|0.30 kit|…", groups: [3, 2, …] }
// A caption box holds up to maxWords words of one line and closes after a word ending in . , ? ! ; or :. A last box of
// one word joins the box before it, so no word sits alone at the end of a line.
export function autoWords(timings, lines = [], { maxWords = 3 } = {}) {
  const order = lines.length ? lines.map(l => l.i) : [...new Set(timings.map(w => w.line))];
  const words = [], groups = [];
  for (const i of order) {
    const ws = timings.filter(w => w.line === i);
    if (!ws.length) continue;
    const boxes = []; let cur = [];
    ws.forEach((w, j) => {
      cur.push(w);
      if (cur.length >= maxWords || /[.,?!;:]$/.test(w.text) || j === ws.length - 1) { boxes.push(cur); cur = []; }
    });
    if (boxes.length > 1 && boxes.at(-1).length === 1 && !/[.,?!;:]$/.test(boxes.at(-2).at(-1).text)) boxes.splice(-2, 2, [...boxes.at(-2), ...boxes.at(-1)]);
    for (const b of boxes) { groups.push(b.length); for (const w of b) words.push(`${(+w.start).toFixed(2)} ${w.text.replace(/\|/g, '')}`); }
  }
  return { words: words.join('|'), groups };
}
