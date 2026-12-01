// Tholu figure loader: one hand-authored SVG per character -> named rigid parts + pin positions.
// Pure string work, no node: imports, so it runs in Node and in the render page.
const REQ = ['torso', 'head', 'upper-arm-near', 'forearm-near', 'upper-arm-far', 'forearm-far', 'thigh-near', 'shin-near', 'thigh-far', 'shin-far'];
const LIMB = REQ.slice(2);
const NEEDS_OWN_PIN = /^(jaw|tail|crown|prop-[a-z0-9-]+)$/;  // other optional parts (variants) fall back to their base part's pin
const known = (p) => REQ.includes(p) || /^(jaw|tail|crown|prop-[a-z0-9-]+|head-[a-z0-9-]+|forearm-(near|far)-[a-z0-9-]+)$/.test(p);
const parentOf = (p) => {
  if (p === 'torso') return null;
  if (p === 'jaw' || p === 'crown') return 'head';
  if (p.startsWith('prop-')) return 'forearm-far';
  let m = p.match(/^forearm-(near|far)/); if (m) return `upper-arm-${m[1]}`;
  m = p.match(/^shin-(near|far)/); if (m) return `thigh-${m[1]}`;
  return 'torso'; // head, head-*, tail, upper-arm-*, thigh-*
};
const baseOf = (p) => p.replace(/^(head)-.+/, '$1').replace(/^(forearm-(?:near|far))-.+/, '$1');
const ATTR = (s, n) => (s.match(new RegExp(`(?:^|\\s)${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`)) || [])[1] ?? (s.match(new RegExp(`(?:^|\\s)${n}\\s*=\\s*'([^']*)'`)) || [])[1];
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const I = [1, 0, 0, 1, 0, 0];
const nums = (s) => s.trim().split(/[\s,]+/).map(Number);

function transformOf(s, id) {
  const t = ATTR(s, 'transform');
  if (!t) return I;
  let m = I, rest = t;
  rest = rest.replace(/\s*(translate|matrix)\(([^)]*)\)\s*,?/g, (_, k, a) => {
    const n = nums(a);
    if (k === 'translate') m = mul(m, [1, 0, 0, 1, n[0], n[1] || 0]);
    else if (n.length === 6) m = mul(m, n);
    else return _;
    return '';
  });
  if (rest.trim() || m.some(Number.isNaN)) throw new Error(`figure '${id}': unsupported transform`);
  return m;
}

const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);

export function parseFigure(svgText, id) {
  const fail = (msg) => { throw new Error(`figure '${id}': ${msg}`); };
  const scenery = ATTR((svgText.match(/<svg\b[^>]*>/) || [''])[0], 'data-kind') === 'set';
  const raw = {}, pins = {};
  const stack = [];  // {m, part, start}
  let inPart = 0;
  const TAG = /<(\/?)g\b((?:[^>"']|"[^"]*"|'[^']*')*)>|<circle\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  for (let t; (t = TAG.exec(svgText));) {
    if (t[3] !== undefined) {
      const pid = ATTR(t[3], 'id');
      if (pid && pid.startsWith('pin-')) {
        const top = stack.length ? stack[stack.length - 1].m : I;
        if (!top) fail('unsupported transform'); // pin sits under a nested group we could not fold
        const m = mul(top, transformOf(t[3], id));
        pins[pid] = at(m, +ATTR(t[3], 'cx'), +ATTR(t[3], 'cy'));
      }
    } else if (t[1]) {
      const e = stack.pop();
      if (e && e.part) { raw[e.part] = { m: e.m, inner: svgText.slice(e.start, t.index) }; inPart--; }
    } else {
      const self = t[2].trimEnd().endsWith('/');
      const top = stack.length ? stack[stack.length - 1].m : I;
      let m = null;  // null = unfoldable; only a part or pin whose accumulated matrix is null throws
      try { m = top && mul(top, transformOf(t[2], id)); } catch {}
      const gid = ATTR(t[2], 'id');
      const part = !inPart && gid && known(gid) && !raw[gid] ? gid : null;
      if (part && !m) fail('unsupported transform');
      if (self) { if (part) raw[part] = { m, inner: '' }; continue; }
      if (part) inPart++;
      stack.push({ m, part, start: TAG.lastIndex });
    }
  }
  for (const p of scenery ? ['torso'] : REQ) if (!raw[p]) fail(`missing part '${p}'`);
  const parts = {};
  for (const [p, { m, inner }] of Object.entries(raw)) {
    const own = pins[`pin-${p}`] || (scenery ? null : pins[`pin-${baseOf(p)}`]) || null;
    if (!scenery && !own || (!scenery && NEEDS_OWN_PIN.test(p) && !pins[`pin-${p}`])) fail(`missing pin 'pin-${p}'`);
    const body = inner.replace(/<circle\b(?:[^>"']|"[^"]*"|'[^']*')*\bid\s*=\s*["']pin-[^"']*["'](?:[^>"']|"[^"]*"|'[^']*')*>(?:\s*<\/circle>)?/g, '');
    parts[p] = { svg: `<g transform="matrix(${m.join(' ')})">${body}</g>`, pin: own, parent: parentOf(p) };
  }
  const len = { upperArm: 0, forearm: 0, thigh: 0, shin: 0 }, rest = {};
  if (!scenery) {
    for (const p of ['pin-hand-near', 'pin-foot-near']) if (!pins[p]) fail(`missing pin '${p}'`);
    const P = (p) => parts[p].pin;
    len.upperArm = dist(P('upper-arm-near'), P('forearm-near'));
    len.forearm = dist(P('forearm-near'), pins['pin-hand-near']);
    len.thigh = dist(P('thigh-near'), P('shin-near'));
    len.shin = dist(P('shin-near'), pins['pin-foot-near']);
    for (const s of ['near', 'far']) {
      rest[`upper-arm-${s}`] = ang(P(`upper-arm-${s}`), P(`forearm-${s}`));
      rest[`thigh-${s}`] = ang(P(`thigh-${s}`), P(`shin-${s}`));
    }
    // ponytail: no far wrist/ankle markers, so far forearm/shin rest angle mirrors the near one
    rest['forearm-near'] = ang(P('forearm-near'), pins['pin-hand-near']);
    rest['forearm-far'] = rest['forearm-near'];
    rest['shin-near'] = ang(P('shin-near'), pins['pin-foot-near']);
    rest['shin-far'] = rest['shin-near'];
  }
  return { id, parts, len, rest };
}
