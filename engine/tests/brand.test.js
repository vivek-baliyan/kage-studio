// The brand (channels/thecodeshinobi/brand.json, engine/src/brand.js) and the rule that renderers take every colour and
// font from it: no hex colour, no font name and no text under the floor in the 2D Shorts CSS, hud.js, rig.js or the
// 3D kit's HUD page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BRAND, THEME_NAMES, theme, shade, cssVars, contrast } from '../src/brand.js';
import { renderV3Frame } from '../src/short/v3.js';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const css = read('../src/short/short.css'), v3css = css.slice(css.indexOf('.v3{position:relative')).replace(/\/\*[\s\S]*?\*\//g, '');
const HEX = /#[0-9a-fA-F]{3,8}\b/g;

test('every theme has ground, ink and leak, and passes contrast (ink >= 7, leak >= 4)', () => {
  assert.ok(THEME_NAMES.includes(BRAND.defaultTheme));
  for (const n of THEME_NAMES) {
    const t = theme(n);
    for (const k of ['ground', 'ink', 'leak']) assert.match(t[k], /^#[0-9a-f]{6}$/, `${n}.${k}`);
    assert.ok(contrast(t.ground, t.ink) >= 7, `${n} ink contrast ${contrast(t.ground, t.ink).toFixed(2)}`);
    assert.ok(contrast(t.ground, t.leak) >= 4, `${n} leak contrast ${contrast(t.ground, t.leak).toFixed(2)}`);
  }
  assert.equal(theme(null).name, BRAND.defaultTheme);
  assert.throws(() => theme('sepia'), /not one of/);
});

test('shades are mixes of ground and ink; Frost mix -12 is white', () => {
  const t = theme('indigo');
  assert.equal(shade(t, 0), t.ground);
  assert.equal(shade(t, 100), t.ink);
  assert.equal(shade(theme('frost'), -12), '#ffffff');
  const v = cssVars('frost');
  for (const k of ['--K:', '--L:', '--A:', '--mix-n12:#ffffff', '--mix-55:', '--fh:Inter', "--fd:'JetBrains Mono'", '--sh:#1a1e24']) assert.ok(v.includes(k), k);
  assert.ok(cssVars('indigo').includes('--sh:#000000'));
});

test('the 2D Shorts CSS, hud.js and rig.js hold no colour and no font name', () => {
  assert.deepEqual(v3css.match(HEX) ?? [], [], '.v3 rules in short.css');
  assert.doesNotMatch(v3css, /rgba?\(/, '.v3 rules use color-mix with the brand variables');
  assert.doesNotMatch(v3css, /Charter|Helvetica|DIN Condensed|Hiragino|'JetBrains Mono'|\bInter\b/, '.v3 rules use var(--fh) and var(--fd)');
  for (const f of ['../src/short/hud.js', '../src/short/rig.js']) {
    const s = read(f).replace(/^\s*\/\/.*$/gm, '');
    assert.deepEqual(s.match(HEX) ?? [], [], f);
    assert.doesNotMatch(s, /rgba?\(/, f);
  }
});

test('no text under the 28 px floor in the .v3 rules or the 3D HUD page', () => {
  const sizes = s => [...s.matchAll(/font:\s*(?:[a-z]+\s+)?\d{3}\s+(\d+)px|font-size:\s*(\d+)px/g)].map(m => +(m[1] ?? m[2]));
  const page = read('../kit3d/page.html');
  for (const [name, s] of [['short.css .v3', v3css], ['kit3d/page.html', page]]) {
    const small = sizes(s).filter(n => n < BRAND.textFloor);
    assert.deepEqual(small, [], `${name} has text under ${BRAND.textFloor} px`);
  }
  assert.deepEqual(page.match(HEX) ?? [], [], 'kit3d/page.html holds no colour');
});

test('a v3 frame carries its theme variables, and a light theme gets the class', () => {
  const scene = { id: 'p', type: 'poster', poster: { big: 'FAKE' } };
  const ctx = { scene, lines: [], words: [], start: 0, end: 2 };
  const html = (th) => renderV3Frame(scene, ctx, 1, { groups: [], source: null, theme: th });
  assert.match(html(undefined), /style="--K:#0f1b2d;[^"]*" class="v3 D t-indigo"/);
  assert.match(html('frost'), /class="v3 D t-frost light"/);
  assert.throws(() => html('sepia'), /not one of/);
});
