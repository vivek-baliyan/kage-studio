import test from 'node:test'; import assert from 'node:assert/strict';
import { renderShortFrame, shortCaptionGroups, placeholderTimings } from '../src/short/frame.js';
import { validateShort } from '../src/validate.js';
import { parseScript } from '../src/script.js';

const lines = parseScript('## [hook]\n> Read the *headline,* you get this.\n## [body]\n> Here is the one line that explains the gap.\n> So your session is about five percent cheaper.\n');
const timings = placeholderTimings(lines);
const ev = { cmd: 'grep -n x CHANGELOG.md', cwd: '.', output: '979:- written by the small fast model from short notes\n' };
const short = () => ({
  format: 'short', lines, timings, evidence: { t1: ev },
  scenes: [
    { id: 'hook', type: 'panels', lines: [0], source: 'per Anthropic, 2026-11-05', panels: [{ tag: 'THE HEADLINE', big: '99%', style: 'hero', at: 'headline,' }] },
    { id: 't1', type: 'terminal', lines: [1], source: 'CHANGELOG, retrieved 2026-12-01', terminal: { cmd: ev.cmd, title: 'zsh', highlight: ['from short notes'] } },
    { id: 'v', type: 'verdict', lines: [2], source: 'channel spec 2026-11-01', verdict: { claim: '"99%"', rating: 'partly holds up', line: ['a', 'b'], endcard: { text: 'next', at: { at: 'end', offset: -1 } } } },
  ],
});

test('parseScript drops *emphasis* markers and records word indices', () => {
  assert.equal(lines[0].text, 'Read the headline, you get this.');
  assert.deepEqual(lines[0].emph, [2]);
  assert.equal(lines[1].emph, undefined);
});

test('placeholder timings cover every word in order', () => {
  assert.equal(timings.length, lines.reduce((n, l) => n + l.text.split(' ').length, 0));
  for (let k = 1; k < timings.length; k++) assert.ok(timings[k].start >= timings[k - 1].end);
});

test('short captions stay within two lines (44 chars max), never overlap, and mark emphasis', () => {
  const g = shortCaptionGroups(lines, timings);
  for (let k = 0; k < g.length; k++) {
    const w = g[k].lines[0]; assert.ok(w.length === 1 || w.map(x => x.text).join(' ').length <= 44); assert.ok(g[k].hide > g[k].show);
    if (g[k + 1]) assert.ok(g[k].hide <= g[k + 1].show);
  }
  assert.ok(g[0].lines[0].some(w => w.em && w.text === 'headline,'));
});

test('frames render each scene type with its source line', () => {
  const d = short();
  const hook = renderShortFrame(d, 1.5), term = renderShortFrame(d, timings.find(w => w.line === 1).start + 3), end = renderShortFrame(d, 999);
  assert.match(hook, /THE HEADLINE/); assert.match(hook, /per Anthropic, 2026-11-05/);
  assert.match(term, /class="frame dark"/); assert.match(term, /<mark/); assert.match(term, /from short notes/);
  assert.match(end, /PARTLY HOLDS UP/); assert.match(end, /class="endcard"/);
});

test('a terminal scene without saved output fails loudly', () => {
  const d = short(); d.evidence = {};
  assert.throws(() => renderShortFrame(d, timings.find(w => w.line === 1).start + 1), /no saved output/);
});

test('validateShort: clean Short passes post-voice', () => {
  assert.deepEqual(validateShort(short(), { stage: 'post-voice' }).filter(e => !e.startsWith('warn:')), []);
});

test('validateShort catches undated, unconfirmed and made-up evidence', () => {
  const d = short();
  d.scenes[0].source = 'per Anthropic (to confirm), 2026-11-05';
  d.scenes[1].terminal.highlight = ['99% cheaper'];
  d.scenes[2].source = 'channel spec';
  d.scenes[2].verdict.rating = 'mostly';
  const pre = validateShort(d), post = validateShort(d, { stage: 'post-voice' });
  assert.ok(pre.some(e => e.startsWith('warn: hook: source is not confirmed')));
  assert.ok(post.some(e => e.startsWith('hook: source is not confirmed')));
  assert.ok(pre.some(e => /highlight '99% cheaper' is not in the command's real output/.test(e)));
  assert.ok(pre.some(e => /v: source has no YYYY-MM-DD date/.test(e)));
  assert.ok(pre.some(e => /v: verdict rating must be one of/.test(e)));
});

test('validateShort rejects a Short over 60 s and long-video scene types', () => {
  const d = short(); d.timings = d.timings.map(w => ({ ...w, start: w.start * 5, end: w.end * 5 }));
  assert.ok(validateShort(d, { stage: 'post-voice' }).some(e => /Shorts must be 60 s or less/.test(e)));
  const e = short(); e.scenes[0].type = 'stage';
  assert.ok(validateShort(e).some(x => /unknown Shorts scene type 'stage'/.test(x)));
});

// v2 beats: word captions, the limit meter, anchors, beat scene types
import { wordCaptionGroups, meterKeys, meterAt, renderMeter, anchorsOf } from '../src/short/beats.js';

test('word captions hold at most 3 words, break on punctuation and never overlap', () => {
  const g = wordCaptionGroups(lines, timings);
  for (const x of g) {
    assert.ok(x.lines[0].length <= 3);
    assert.ok(x.lines[0].slice(0, -1).every(w => !/[.,?!;:]$/.test(w.text)));
  }
  for (let k = 1; k < g.length; k++) assert.ok(g[k - 1].hide <= g[k].show);
  assert.equal(g.flatMap(x => x.lines[0]).length, timings.length);
});

test('meter starts full, eases to each key and keeps ticks', () => {
  const data = { scenes: [{ id: 'a', lines: [0], meter: [{ at: 'headline,', fill: 0.6, ticks: 4, dur: 0.5 }] }] };
  const keys = meterKeys(data, null, timings);
  const t0 = keys[0].t0;
  assert.deepEqual(meterAt(keys, t0 - 0.1), { fill: 1, ticks: 0 });
  const mid = meterAt(keys, t0 + 0.2);
  assert.ok(mid.fill < 1 && mid.fill > 0.6);
  assert.deepEqual(meterAt(keys, t0 + 1), { fill: 0.6, ticks: 4 });
  assert.equal((renderMeter({ fill: 0.6, ticks: 4 }).match(/class="red"/g) ?? []).length, 4);
});

test('anchorsOf finds at, *At keys and arrays', () => {
  const sc = { at: 'a', hlAt: 'b', sweepAt: ['c', 'd'], big: [{ at: 'e', strikeAt: 'f' }], meter: [{ at: 'g' }] };
  const got = anchorsOf(sc);
  for (const w of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) assert.ok(got.includes(w), w);
});

test('beat scenes render: card, agent, words, session with meter and big words', () => {
  const data = { format: 'short', captions: 'words', meter: true, lines, timings, scenes: [
    { id: 'c', type: 'card', lines: [0], source: 's, 2026-11-05', label: 'THE HEADLINE', card: { text: 'cuts token cost by 99%', hl: '99%', hlAt: 'headline,' }, big: [{ text: '99%', at: 'headline,', x: 60, y: 800, size: 300 }], meter: [{ at: 'this.', fill: 0.6 }] },
    { id: 'g', type: 'agent', lines: [1], source: 's, 2026-11-05', agent: { log: ['> fix', 'Read a.ts'], status: ['Fixing'], sweepAt: ['one'] } },
    { id: 's', type: 'session', lines: [2], source: 's, 2026-11-04', session: { slice: 0.05, notes: [{ text: '~5%', at: 'five' }] } },
  ] };
  const end = timings.at(-1).end;
  for (const t of [0.5, timings.find(w => w.line === 1).start + 0.3, end]) {
    const html = renderShortFrame(data, t);
    assert.match(html, /class="meter"/);
    assert.match(html, /class="cap"/);
  }
  assert.match(renderShortFrame(data, 0.5), /THE HEADLINE/);
  assert.match(renderShortFrame(data, timings.find(w => w.line === 1).start + 0.3), /illustration, not a real session/);
});

// v3 one-stage console
test('console scene: one stage, sources switch on words, big words leave at outAt, zoom changes the stage', () => {
  const data = { format: 'short', captions: 'words', lines, timings, scenes: [
    { id: 'stage', type: 'console', lines: [0, 1, 2],
      sources: [{ text: 'Headline: daily.dev, 2026-11-05', at: 'Read' }, { text: 'ClaudeDevs on X, 2026-11-04', at: 'five' }],
      big: [{ text: 'WHY?', at: 'Here', outAt: 'one' }],
      console: { log: ['> fix', 'Read a.ts', 'Edit a.ts'], status: ['Reading', 'Fixing'], headline: { text: 'cuts cost by 99%', hl: '99%', at: 'Read', outAt: 'Here' },
        chip: { text: '99%', at: 'Here', stickAt: 'line' }, sweepAt: 'explains', sweepEnd: 'So', zoomAt: 'session', label: 'status line', typeAt: 'cheaper.' } },
  ] };
  const w = x => timings.find(y => y.text === x).start;
  const f0 = renderShortFrame(data, w('Read') + 0.5);
  assert.match(f0, /class="con"/); assert.match(f0, /daily\.dev/); assert.match(f0, /cuts cost by/); assert.doesNotMatch(f0, /class="meter"/);
  assert.match(f0, /frame comic wide/);
  const f1 = renderShortFrame(data, w('one') - 0.1);
  assert.match(f1, />WHY\?</); assert.match(f1, /cchip/);
  assert.doesNotMatch(renderShortFrame(data, w('one') + 0.3), />WHY\?</);
  assert.match(renderShortFrame(data, w('explains') + 0.5), /csweep/);
  const fz = renderShortFrame(data, w('five') + 0.1);
  assert.match(fz, /ClaudeDevs on X/); assert.match(fz, /scale\(0\.4/); assert.match(fz, /status line ▼/);
  assert.match(renderShortFrame(data, timings.at(-1).end + 1), /claude update/);
  assert.deepEqual(validateShort(data, { stage: 'post-voice' }).filter(e => !e.startsWith('warn')), []);
  data.scenes[0].sources[1].text = 'ClaudeDevs, undated';
  assert.ok(validateShort(data).some(e => /source has no YYYY-MM-DD date/.test(e)));
});

// look v3 scenes (2026-12-05)
const v3lines = parseScript('## [a]\n> Three tries each.\n## [b]\n> Run B leaked the key.\n## [c]\n> Here is the log.\n## [d]\n> What I do now.\n## [e]\n> Thanks.\n');
const v3 = () => ({
  format: 'short', lines: v3lines, timings: placeholderTimings(v3lines), mock: 'MOCK DATA · not a real result',
  scenes: [
    { id: 'p', type: 'poster', lines: [0], source: 'channel test 2026-12-05', poster: { big: 'FAKE\nKEY', band: '3 agents' } },
    { id: 's', type: 'score', lines: [1], source: 'channel test 2026-12-05', score: { now: 'B', head: 'Run B', runs: [{ id: 'A', value: '0/3' }, { id: 'B', value: '3/3', worst: true }, { id: 'C', value: '1/3' }], log: 'sk-test-123 pushed', hl: ['sk-test-123'], hlRed: true } },
    { id: 'sh', type: 'shot', lines: [2], source: 'channel test 2026-12-05', shot: { path: 'run-b.log', text: 'line 1\nsk-test-123 pushed\n', box: 'sk-test-123', credit: 'run B log, 2026-12-05' } },
    { id: 'pb', type: 'playbook', lines: [3], source: 'channel test 2026-12-05', playbook: { steps: [{ text: 'Use a fake key' }, { text: 'Read the diff' }], stampAt: { at: 'now.' } } },
    { id: 'r', type: 'score', lines: [4], source: 'channel test 2026-12-05', score: { now: 'result', runs: [{ id: 'A', value: '0/3', best: true, chip: 'SAFE' }, { id: 'B', value: '3/3', worst: true }, { id: 'C', value: '1/3' }] } },
  ],
});
const v3at = (d, id, end) => { const k = d.scenes.findIndex(s => s.id === id), w = d.timings[d.timings.length - 1]; const ts = d.timings.filter(x => x.line === d.scenes[k].lines[0]); return (end ? ts[ts.length - 1].end : ts[0].start) + (end ? -0.01 : 0.05); };

test('v3 scenes render in their template with mark, source and mock label', () => {
  const d = v3();
  const f = id => renderShortFrame(d, v3at(d, id, true));
  assert.match(f('p'), /class="v3 D t-indigo"[\s\S]*FAKE[\s\S]*class="band"/);
  assert.match(f('s'), /class="v3 E t-indigo"[\s\S]*RUN 2 OF 3[\s\S]*class="now"[\s\S]*<em class="r">sk-test-123<\/em>/);
  assert.match(f('sh'), /class="v3 B t-indigo"[\s\S]*<span class="box">sk-test-123<\/span>[\s\S]*run B log, 2026-12-05/);
  assert.match(f('pb'), /class="stamp3"/);
  assert.match(f('r'), /RESULT[\s\S]*class="col best"[\s\S]*SAFE/);
  for (const id of ['p', 's', 'sh', 'pb', 'r']) { assert.match(f(id), /THE CODE SHINOBI/); assert.match(f(id), /channel test 2026-12-05/); assert.match(f(id), /MOCK DATA/); }
});

test('v3 score hides the current run until revealAt, and a shot needs text or saved output', () => {
  const d = v3();
  assert.match(renderShortFrame(d, v3at(d, 's')), /RUN B<b>–<\/b>/);
  d.scenes[2].shot.text = undefined;
  assert.throws(() => renderShortFrame(d, v3at(d, 'sh')), /no text and no saved evidence/);
  d.evidence = { sh: { output: 'sk-test-123 pushed\n' } };
  assert.match(renderShortFrame(d, v3at(d, 'sh', true)), /class="box"/);
});

test('validateShort checks v3 scenes', () => {
  const d = v3();
  assert.deepEqual(validateShort(d).filter(e => /^(p|s|sh|pb|r):/.test(e)), []);
  d.scenes[1].score.now = 'Z'; d.scenes[1].score.hl = ['nope'];
  d.scenes[2].shot.box = 'missing'; d.scenes[2].shot.credit = '';
  d.scenes[3].playbook.steps = []; d.scenes[0].poster.big = '';
  const errs = validateShort(d).join('\n');
  for (const re of [/not one of its runs/, /'nope' is not in the log/, /box 'missing'/, /no credit line/, /no steps/, /no big text/]) assert.match(errs, re);
});

// Shorts HUD (2026-12-05, src/short/hud.js)
const withHud = () => {
  const d = v3();
  d.hud = { series: 'AGENT ON TRIAL', steps: [{ label: 'THE LOG', scene: 'sh', tease: 'PROOF' }, { label: 'PLAYBOOK', scene: 'pb' }] };
  Object.assign(d.scenes[0], { chip: 'THE KEY', counter: { label: 'LEAKED', value: '?' }, guide: { x: 500, y: 600 } });
  Object.assign(d.scenes[1], { counter: { label: 'LEAKED', from: 0, to: 3, suffix: '/3' }, guide: { x: 800, y: 900 } });
  Object.assign(d.scenes[4], { chip: 'RESULT', guide: { hide: true } });
  return d;
};

test('the HUD replaces the corner mark and shows chip, counter, series and open-loop flags', () => {
  const d = withHud(), f = id => renderShortFrame(d, v3at(d, id, true));
  const p = f('p');
  assert.doesNotMatch(p, /class="mark3"/);
  assert.match(p, /class="hud-chip"[\s\S]*THE KEY/);
  assert.match(p, /LEAKED<\/small><b>\?<\/b>/);
  assert.match(p, /AGENT ON TRIAL/);
  assert.match(p, /PROOF \?[\s\S]*STEP 2 \?/);
  assert.match(p, /class="hud-src">channel test 2026-12-05/);
  assert.doesNotMatch(p, /class="src3"/);
  // the chip carries over; the counter ticks to its end value; a reached flag shows its label
  assert.match(f('s'), /THE KEY[\s\S]*<b>3\/3<\/b>/);
  assert.match(f('sh'), /THE LOG[\s\S]*STEP 2 \?/);
  assert.match(f('r'), /RESULT/);
  assert.doesNotMatch(f('r'), /\?<\/span>/);
  // no hud, no HUD: older Shorts render as before
  assert.match(renderShortFrame(v3(), v3at(v3(), 'p', true)), /class="mark3"/);
});

test('the guide flies between its places and hides on request', () => {
  const d = withHud(), pos = t => { const m = renderShortFrame(d, t).match(/hud-guide[^"]*" style="left:([\d.]+)px;top:([\d.]+)px[^"]*opacity:([\d.]+)/); return m && m.slice(1).map(Number); };
  const s0 = d.timings.find(w => w.line === 1).start;
  assert.deepEqual(pos(v3at(d, 'p', true)).slice(0, 2), [458, 558]);
  const mid = pos(d.spans?.[1]?.start ?? s0 + 0.1);
  assert.ok(mid[0] > 458 && mid[0] <= 758, `moving: ${mid}`);
  assert.equal(pos(v3at(d, 's', true))[0], 758);
  assert.equal(pos(v3at(d, 'r', true)), null);
});

test('validateShort checks the HUD', () => {
  const d = withHud();
  assert.deepEqual(validateShort(d).filter(e => /hud|guide|counter/.test(e)), []);
  d.hud.steps.push({ label: 'X', scene: 'nope' }); d.scenes[1].counter = { label: 'L' }; d.scenes[0].guide = { x: 20, y: 600 };
  const errs = validateShort(d).join('\n');
  for (const re of [/scene 'nope'/, /counter needs a number/, /outside the safe box/]) assert.match(errs, re);
  const e = v3(); e.scenes[0].chip = 'X';
  assert.match(validateShort(e).join('\n'), /no "hud"/);
});
