import test from 'node:test'; import assert from 'node:assert/strict';
import { toSrt, buildDescription } from '../src/package.mjs';
test('srt timestamps and numbering', () => assert.equal(
  toSrt([{ show:2.6, hide:4.4, lines:[[{ text:'सुनो' }, { text:'सुनो,' }]] }]),
  '1\n00:00:02,600 --> 00:00:04,400\nसुनो सुनो,\n'));
test('two-line groups become two srt lines', () => assert.equal(
  toSrt([{ show:61.25, hide:65, lines:[[{ text:'क' }], [{ text:'ख' }]] }]), '1\n00:01:01,250 --> 00:01:05,000\nक\nख\n'));
test('description carries the sources section verbatim', () =>
  assert.match(buildDescription('# x\n## Sources\n- [[वाल्मीकि रामायण (गीता प्रेस) 1.1.1]]\n', 'T'), /## Sources\n- \[\[वाल्मीकि रामायण \(गीता प्रेस\) 1\.1\.1\]\]/));
test('description without a Sources section is an error', () => assert.throws(() => buildDescription('# x\n', 'T'), /research\.md has no '## Sources' section/));
