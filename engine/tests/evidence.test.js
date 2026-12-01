import test from 'node:test'; import assert from 'node:assert/strict';
import { renderEvidence } from '../src/scene-evidence.js';
import { renderVideoFrame } from '../src/frame.js';
const sc = { id:'e1', type:'evidence', evidence:{ verse:'नारदं परिपप्रच्छ वाल्मीकिर्मुनिपुङ्गवम्', citation:'वाल्मीकि रामायण (गीता प्रेस) 1.1.1', translation:'…', highlight:'नारदं परिपप्रच्छ', belief:'क', text:'ख' } };
test('citation text is printed verbatim', () => assert.ok(renderEvidence(sc, { start:0, end:9 }, 8).includes('वाल्मीकि रामायण (गीता प्रेस) 1.1.1')));
test('belief card is not struck before 3.6 s, struck after', () => {
  assert.doesNotMatch(renderEvidence(sc, { start:0, end:9 }, 3.5), /data-part="strike"/);
  assert.match(renderEvidence(sc, { start:0, end:9 }, 3.7), /data-part="strike"/); });
test('highlight text must be inside the verse', () => assert.throws(() => renderEvidence({ ...sc, evidence:{ ...sc.evidence, highlight:'नहीं' } }, { start:0, end:9 }, 1), /highlight 'नहीं' is not in the verse/));
test('the frame routes evidence scenes', () => {
  const data = { scenes:[sc].map(s => ({ ...s, lines:[0] })), lines:[{ i:0, section:'evidence', text:'क' }], timings:[{ text:'क', line:0, start:1, end:1.5 }] };
  assert.ok(renderVideoFrame(data, 5).includes('वाल्मीकि रामायण (गीता प्रेस) 1.1.1')); });
