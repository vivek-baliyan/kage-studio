import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFigure } from '../src/styles/tholu/rig.js';
import { buildFigures } from '../src/styles/tholu/build-figures.mjs';
import { FIGURES } from '../src/styles/tholu/figures.gen.js';

const svg = readFileSync(new URL('./fixtures/tholu-inkscape.svg', import.meta.url), 'utf8');
const near = (a, b) => assert.ok(Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6, `${a} != ${b}`);

test('parses an Inkscape-saved figure', () => {
  const f = parseFigure(svg, 'fx');
  near(f.parts.head.pin, [2 * 50 + 10, 2 * 40 - 30 + 20]);  // layer translate + head matrix
  near(f.parts['forearm-near'].pin, [65, 120]);
  near(f.parts.torso.pin, [60, 80]);
  assert.deepEqual(f.len, { upperArm: 30, forearm: 30, thigh: 40, shin: 40 });
  assert.ok(Math.abs(f.rest['forearm-near'] - Math.PI / 2) < 1e-9);
  assert.match(f.parts.head.svg, /^<g transform="matrix\(2 0 0 2 10 -10\)">/);
});

test('parent tree', () => {
  const p = parseFigure(svg, 'fx').parts;
  assert.equal(p['forearm-near'].parent, 'upper-arm-near');
  assert.equal(p['shin-far'].parent, 'thigh-far');
  assert.equal(p.head.parent, 'torso');
  assert.equal(p.torso.parent, null);
});

test('missing pin is named', () => {
  assert.throws(() => parseFigure(svg.replace(/<circle id="pin-head"[^>]*>/, ''), 'fx'), /figure 'fx': missing pin 'pin-head'/);
  assert.throws(() => parseFigure(svg.replace(/<g id="shin-far">.*?<\/g>/, ''), 'fx'), /missing part 'shin-far'/);
});

test('unsupported transform throws', () => {
  assert.throws(() => parseFigure(svg.replace('id="upper-arm-near"', 'id="upper-arm-near" transform="rotate(5)"'), 'fx'), /unsupported transform/);
});

test('scenery needs only a torso', () => {
  const set = '<svg data-kind="set"><g id="torso"><path d="M0 0"/></g></svg>';
  const f = parseFigure(set, 'tree');
  assert.deepEqual(Object.keys(f.parts), ['torso']);
  assert.equal(f.parts.torso.pin, null);
  assert.throws(() => parseFigure('<svg data-kind="set"><g id="head"/></svg>', 'x'), /missing part 'torso'/);
});

test('optional parts: props, variants, jaw', () => {
  const extra = '<g id="prop-bow"><path d="M0 0"/></g><g id="head-raudra"><path d="M1 1"/></g><g id="jaw"><path d="M2 2"/></g>';
  const pins = '<circle id="pin-prop-bow" cx="1" cy="2" r="1"/><circle id="pin-jaw" cx="3" cy="4" r="1"/>';
  const p = parseFigure(svg.replace('<g id="pins"', extra + '<g id="pins"').replace('</g>\n</svg>', pins + '</g>\n</svg>'), 'fx').parts;
  assert.equal(p['prop-bow'].parent, 'forearm-far');
  assert.equal(p.jaw.parent, 'head');
  near(p['head-raudra'].pin, p.head.pin);  // variant falls back to the base pin
  assert.throws(() => parseFigure(svg.replace('<g id="pins"', '<g id="tail"><path/></g><g id="pins"'), 'fx'), /missing pin 'pin-tail'/);
});

test('pin markers are not drawn', () => {
  const f = parseFigure(svg, 'fx');
  for (const p of Object.values(f.parts)) assert.ok(!p.svg.includes('id="pin-'));
});

test('figures.gen.js is in sync', () => {
  assert.deepEqual(buildFigures(), FIGURES);
});

test('nested art with rotate/scale passes through untouched', () => {
  const art = '<g transform="rotate(30)"><path d="M1 1"/></g><g transform="scale(-1,1)"><path d="M2 2"/></g>';
  const src = svg.replace('<path d="M55 70h5v30h-5z"/>', art + '<path d="M55 70h5v30h-5z"/>');
  const f = parseFigure(src, 'fx');
  assert.ok(f.parts['upper-arm-near'].svg.includes(art));
  assert.deepEqual(f.parts['upper-arm-near'].pin, parseFigure(svg, 'fx').parts['upper-arm-near'].pin);
  assert.throws(() => parseFigure(svg.replace('id="upper-arm-near"', 'id="upper-arm-near" transform="scale(-1,1)"'), 'fx'), /unsupported transform/);
});

test('decorative top-level group with rotate is ignored', () => {
  const f = parseFigure(svg.replace('<g id="pins"', '<g id="deco" transform="rotate(20)"><path d="M0 0"/></g><g id="pins"'), 'fx');
  assert.ok(f.parts.head);
  assert.throws(() => parseFigure(svg.replace('inkscape:groupmode="layer"', 'inkscape:groupmode="layer" ').replace('id="layer1" transform="translate(10,20)"', 'id="layer1" transform="rotate(5)"'), 'fx'), /unsupported transform/);
});
