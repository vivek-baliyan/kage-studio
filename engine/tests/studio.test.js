import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addNote, closeNote, openNotes, loadNotes, formatNote, startStudio } from '../src/studio.mjs';

const dir = mkdtempSync(join(tmpdir(), 'notes-')), file = join(dir, 'notes.json');
test('notes are numbered, clamped and listed while open', () => {
  const a = addNote(file, { t: 3.456, x: 1.4, y: .5, text: ' make it bigger ', scene: 'bars' }), b = addNote(file, { t: 9, x: .1, y: .2, text: 'slower' });
  assert.deepEqual([a.n, b.n, a.t, a.x, a.text], [1, 2, 3.46, 1, 'make it bigger']);
  assert.equal(openNotes(file).length, 2);
});
test('an empty note is refused', () => assert.throws(() => addNote(file, { t: 1, x: 0, y: 0, text: '  ' }), /needs text/));
test('closing a note keeps it with its reply and drops it from the open list', () => {
  closeNote(file, 1, 'font 66 px now');
  assert.deepEqual(openNotes(file).map(n => n.n), [2]); assert.equal(loadNotes(file)[0].reply, 'font 66 px now');
  assert.throws(() => closeNote(file, 9), /no note 9/);
});
test('a note reads as one line', () => assert.match(formatNote(loadNotes(file)[1]), /^#2 @9\.00s at 10%,20%: slower/));
test('the page serves state and takes a note over http', async () => {
  const f2 = join(dir, 'n2.json'), server = await startStudio({ slug: 's', videoFile: join(dir, 'none.mp4'), notesFile: f2, framesDir: join(dir, 'fr'), scenes: [{ id: 'a', start: 0, end: 5 }], duration: 5 });
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const r = await fetch(base + '/api/note', { method: 'POST', body: JSON.stringify({ t: 1, x: .5, y: .5, text: 'hi', scene: 'a' }) });
    assert.equal(r.status, 200);
    const st = await (await fetch(base + '/api/state')).json();
    assert.equal(st.notes.length, 1); assert.equal(st.scenes[0].id, 'a');
    assert.match(await (await fetch(base + '/')).text(), /Kage studio/);
  } finally { server.close(); }
});
