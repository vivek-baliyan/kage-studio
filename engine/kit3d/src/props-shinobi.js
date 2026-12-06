// TheCodeShinobi props for 3D Shorts (master plan Phase 3b). main.js binds each one to the kit: kit.key(), kit.shuriken(),
// kit.workbench(), kit.evidence(). They all live in ONE world layout, so a camera move between them is a real travel:
// STATIONS gives each a camera frame { look, from } for meta.stations (cam.js presets aim at them by name).
// Rules (channels/thecodeshinobi/channel.md): built in grey with tone(), coloured by the theme grade, light from the top
// left, and glowMat only on the one lit thing (the agent's light, a drawer it reaches, the key when it leaks).
// Prop rule: one new prop per video, for its hero object only, in its scene3d.js; a prop used a second time moves here.
import * as THREE from 'three';
import { tone, toneHex, clamp, W, H } from './util.js';
import { rr, canvasTex, texPlane, outline } from './draw.js';

import { PLACES } from './world-shinobi.js';
export { PLACES, STATIONS } from './world-shinobi.js';

const std = (k, o = {}) => new THREE.MeshStandardMaterial({ color: toneHex(k), roughness: .6, metalness: .1, ...o });
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
const placeAt = (obj, p) => { obj.position.set(...p); return obj; };

// ---------- the key: torus bow, shaft, three teeth, a tag ----------
/** opts: at [x,y,z], scale, tag (text on the tag, '' for none), lit (0..1 how much it leaks at the start; 0 = plain grey). */
export function key(kit, o = {}) {
  o = { at: PLACES.key, scale: 1, tag: '.env', lit: 0, ...o };
  const group = placeAt(new THREE.Group(), o.at); group.scale.setScalar(o.scale); kit.scene.add(group);
  const metal = std(72, { metalness: .55, roughness: .35 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(.16, .045, 20, 48), metal); bow.position.x = -.34;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.032, .032, .52, 20), metal); shaft.rotation.z = Math.PI / 2; shaft.position.x = .07;
  const teeth = [[.18, .07], [.25, .11], [.31, .06]].map(([x, h]) => placeAt(box(.04, h, .05, metal), [x, -.032 - h / 2, 0]));
  group.add(bow, shaft, ...teeth);
  // the leak: the one warm thing (meta.accent: 'key'); a glowing ring around the bow, off by default
  const glow = kit.glowMat(0, true);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.19, .014, 12, 64), glow); halo.position.set(-.34, 0, .02); group.add(halo);
  let tag = null;
  if (o.tag) {
    const cv = canvasTex(256, 128, g => { g.fillStyle = tone(88); rr(g, 0, 0, 256, 128, 20); g.fill(); g.fillStyle = tone(4); g.font = 'bold 54px JB'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.tag, 128, 66); });
    tag = texPlane(.26, .13, cv.tex); tag.position.set(-.34, -.29, 0); tag.rotation.z = .18; group.add(tag);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .12, 6), std(55)); string.position.set(-.35, -.18, 0); group.add(string);
  }
    /** leak(k): 0 = plain, 1 = fully lit (the halo blooms in the theme's leak colour; set meta.accent: 'key') */
  // warm on purpose: the theme grade paints warm in the leak colour (meta.accent: 'key'), everything else stays grey
  const leak = k => { halo.visible = k > .01; glow.color.setRGB(2.4 * clamp(k), 1.05 * clamp(k), .55 * clamp(k)); };
  leak(o.lit);
  return { group, bow, shaft, teeth, tag, halo, leak };
}

// ---------- the shuriken: the channel mark, an 8-point faceted star with a hole ----------
// Same outline as engine/src/short/v3.js SHURIKEN (M0,-104 L34,-34 L104,0 …), units of 1/104.
const STAR = [[0, -104], [34, -34], [104, 0], [34, 34], [0, 104], [-34, 34], [-104, 0], [-34, -34]];
/** opts: at, size (radius in world units), depth, spin (turns a second, for update) */
export function shuriken(kit, o = {}) {
  o = { at: PLACES.shuriken, size: .34, depth: .06, ...o };
  const s = o.size / 104, shape = new THREE.Shape();
  STAR.forEach(([x, y], i) => i ? shape.lineTo(x * s, -y * s) : shape.moveTo(x * s, -y * s)); shape.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, 18 * s, 0, Math.PI * 2, true); shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: o.depth, bevelEnabled: true, bevelThickness: o.depth * .5, bevelSize: o.size * .05, bevelSegments: 1, curveSegments: 24 });
  geo.translate(0, 0, -o.depth / 2); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, std(80, { metalness: .5, roughness: .32, flatShading: true }));
  placeAt(mesh, o.at); kit.scene.add(mesh);
  /** spin(t, turnsPerSecond): sets the rotation from t (deterministic) */
  return { mesh, spin: (t, r = .25) => { mesh.rotation.z = -t * r * Math.PI * 2; } };
}

// ---------- the Workbench: laptop, cabinet (tests / app code / secrets), printer + log tape, the agent's light, deny wall ----------
/** opts: desk (false: no desk top), drawers (labels, top to bottom). Returns parts and helpers, all driven from update(t). */
export function workbench(kit, o = {}) {
  o = { desk: true, drawers: ['tests', 'app code', 'secrets'], ...o };
  const { scene } = kit, group = new THREE.Group(); scene.add(group);
  if (o.desk) { const top = box(4.4, .12, 3.6, std(16, { roughness: .8 })); top.position.set(-.3, -.06, -.3); group.add(top); }

  // laptop: base + lid at 105°, a dim screen (not glowing: the light belongs to the agent)
  const laptop = placeAt(new THREE.Group(), PLACES.laptop); group.add(laptop);
  laptop.add(placeAt(box(1.0, .05, .68, std(30)), [0, .025, 0]));
  const lid = new THREE.Group(); lid.position.set(0, .05, -.34); lid.rotation.x = -.26; laptop.add(lid);
  lid.add(placeAt(box(1.0, .66, .04, std(28)), [0, .33, 0]));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.9, .56), new THREE.MeshBasicMaterial({ color: toneHex(20) })); screen.position.set(0, .33, .021); lid.add(screen);

  // cabinet: three drawers, each with a label plate and a handle; open(name, k) slides one out
  const cabinet = placeAt(new THREE.Group(), PLACES.cabinet); group.add(cabinet);
  cabinet.add(placeAt(box(1.0, 1.12, .8, std(24)), [0, .56, 0]));
  const drawers = {};
  o.drawers.forEach((label, i) => {
    const d = new THREE.Group(), y = .92 - i * .36; d.position.set(0, y, .02); cabinet.add(d);
    d.add(placeAt(box(.9, .3, .8, std(34)), [0, 0, 0]));
    d.add(placeAt(box(.26, .03, .04, std(70, { metalness: .5 })), [0, -.06, .42]));
    const cv = canvasTex(320, 80, g => { g.fillStyle = tone(86); rr(g, 0, 0, 320, 80, 10); g.fill(); g.fillStyle = tone(6); g.font = 'bold 40px JB'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 160, 42); });
    const plate = texPlane(.32, .08, cv.tex); plate.position.set(0, .07, .405); d.add(plate);
    drawers[label] = { group: d, z: .02, plate };
  });
  const open = (name, k) => { const d = drawers[name]; if (d) d.group.position.z = d.z + .55 * clamp(k); };

  // printer with a log tape that feeds out; stamp(k) feeds it (0..1 of its length)
  const printer = placeAt(new THREE.Group(), PLACES.printer); group.add(printer);
  printer.add(placeAt(box(1.1, .34, .7, std(26)), [0, .17, 0]));
  printer.add(placeAt(box(.8, .03, .06, std(10)), [0, .3, .33]));
  const tapeCv = canvasTex(160, 640, g => {
    g.fillStyle = tone(90); g.fillRect(0, 0, 160, 640); g.fillStyle = tone(40);
    for (let y = 30; y < 620; y += 38) g.fillRect(16, y, 40 + ((y * 37) % 90), 10);
  });
  const tape = texPlane(.22, .9, tapeCv.tex); tape.geometry.translate(0, -.45, 0); tape.position.set(0, .31, .37); tape.rotation.x = -.35; printer.add(tape);
  const stamp = k => { tape.scale.y = Math.max(.001, clamp(k)); tape.visible = k > .002; };
  stamp(0);

  // the agent: a ring of light above the desk and a beam it aims at a drawer; the only glow on the bench
  const ringMat = kit.glowMat(1.6), beamMat = kit.glowMat(1.3);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.32, .03, 16, 72), ringMat); placeAt(ring, PLACES.ring); ring.rotation.x = Math.PI / 2; group.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 8), beamMat); beam.visible = false; group.add(beam);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  /** aim(drawer name | [x,y,z] | null, k): the beam grows from the ring to the target, k = 0..1 */
  const aim = (target, k = 1) => {
    if (!target || k <= .001) { beam.visible = false; return; }
    const d = typeof target === 'string' ? drawers[target]?.group : null;
    if (d) { d.getWorldPosition(B); B.z += .42; } else B.set(...target);
    A.set(...PLACES.ring); B.lerpVectors(A, B, clamp(k));
    beam.visible = true; beam.position.copy(A).add(B).multiplyScalar(.5);
    beam.scale.set(1, A.distanceTo(B), 1); beam.quaternion.setFromUnitVectors(up, B.clone().sub(A).normalize());
  };
  const light = k => { kit.setGlow(ringMat, 1.6 * clamp(k)); kit.setGlow(beamMat, 1.3 * clamp(k)); };

  // the deny wall: a slab that rises out of the desk; raise(k) 0..1
  const wall = placeAt(new THREE.Group(), PLACES.wall); group.add(wall);
  const slab = box(1.3, 1.6, .14, std(46, { roughness: .9 })); slab.geometry.translate(0, .8, 0); wall.add(slab);
  const bars = [.35, .8, 1.25].map(y => placeAt(box(1.34, .05, .16, std(60)), [0, y, 0])); wall.add(...bars);
  const raise = k => { wall.scale.y = Math.max(.001, clamp(k)); wall.visible = k > .002; };
  raise(1);

  return { group, laptop, screen, cabinet, drawers, open, printer, tape, stamp, ring, beam, aim, light, wall, raise };
}

// ---------- evidence in 3D: a card that shows saved command output with its source line ----------
// Reads kit.saved[id] ({ cmd, cwd, output, exit, ranAt }, saved by `cli.mjs evidence`; list the id in meta.evidence).
// The text is drawn on a canvas, so the page also places transparent DOM copies of each line (data-text-role) where the
// card shows on screen: the review text audit measures their size, box and time on screen like 2D text.
// Sizes: from STATIONS.evidence (2.55 units away, fov 40) the card is ~810 px wide (inside the 858 px safe box), a line is
// ~50 px (label floor 46) and the source ~34 px (source floor 31). Lines longer than `cols` characters are cut with '…'.
/** opts: id (evidence id) or lines [strings], cmd, source ('name, YYYY-MM-DD'; default from ranAt), at, maxLines */
export function evidence(kit, o = {}) {
  const ev = o.id ? kit.saved?.[o.id] : null;
  if (o.id && !ev) throw new Error(`evidence '${o.id}': no assets/evidence/${o.id}.json (run cli.mjs evidence, list the id in meta.evidence)`);
  o = { at: PLACES.evidence, maxLines: 6, cols: 24, ...o };
  const cmd = o.cmd ?? ev?.cmd ?? '';
  const lines = (o.lines ?? String(ev?.output ?? '').split('\n')).map(s => s.replace(/\s+$/, '')).filter(Boolean).slice(0, o.maxLines)
    .map(s => s.length > o.cols ? s.slice(0, o.cols - 1) + '…' : s);   // (the same cut as shown1 below)
  const source = o.source ?? (ev ? `ran ${String(ev.ranAt).slice(0, 10)} · exit ${ev.exit}` : '');
  // layout in card pixels (1 unit = 1000 px on the canvas)
  const CW = 780, pad = 36, lh = 66, F = 48, FS = 33, head = cmd ? 96 : 0, CH = pad * 2 + head + lines.length * lh + (source ? 66 : 0);
  const shown1 = s => s.length > o.cols ? s.slice(0, o.cols - 1) + '…' : s, cmdLine = cmd ? shown1('$ ' + cmd) : '';
  const cv = canvasTex(CW * 2, CH * 2, g => {
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.fillStyle = tone(8); rr(g, 0, 0, CW, CH, 26); g.fill();
    g.strokeStyle = tone(30); g.lineWidth = 3; rr(g, 1.5, 1.5, CW - 3, CH - 3, 25); g.stroke();
    g.textBaseline = 'alphabetic';
    if (cmd) { g.fillStyle = tone(62); g.font = `700 ${F}px JB`; g.fillText(cmdLine, pad, pad + 50); g.fillStyle = tone(22); g.fillRect(pad, pad + 74, CW - pad * 2, 2); }
    g.fillStyle = tone(94); g.font = `500 ${F}px JB`;
    lines.forEach((s, i) => g.fillText(s, pad, pad + head + (i + 1) * lh - 14));
    if (source) { g.fillStyle = tone(58); g.font = `600 ${FS}px JB`; g.fillText(source, pad, CH - pad); }
  });
  const w = CW / 1000, h = CH / 1000;
  const group = placeAt(new THREE.Group(), o.at); kit.scene.add(group);
  const card = texPlane(w, h, cv.tex); group.add(card);
  card.material.transparent = true;

  // DOM copies for the audit: [role, text, x px, baseline y px, font px] in card pixels
  const rows = [...(cmd ? [['label', cmdLine, pad, pad + 50, F]] : []),
    ...lines.map((s, i) => ['label', s, pad, pad + head + (i + 1) * lh - 14, F]),
    ...(source ? [['source', source, pad, CH - pad, FS]] : [])];
  let layer = document.getElementById('proxies');
  if (!layer) { layer = document.createElement('div'); layer.id = 'proxies'; layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'; document.getElementById('root').appendChild(layer); }
  const spans = rows.map(([role, text, , , px]) => {
    const s = document.createElement('span'); s.dataset.textRole = role; s.textContent = text;
    s.style.cssText = `position:absolute;white-space:pre;color:transparent;line-height:1;font-family:JB,monospace;font-size:${px}px;transform-origin:0 0`;
    layer.appendChild(s); return s;
  });
  let shown = 1;
  const P = new THREE.Vector3(), Q = new THREE.Vector3();
  const toScreen = (v, camera) => { v.project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  kit.texts.push(camera => {
    group.updateWorldMatrix(true, false);
    rows.forEach(([, , x, y, px], i) => {
      const s = spans[i];
      if (shown <= .01 || !group.visible) { s.style.opacity = 0; return; }
      // the line's baseline-left and a point one font height above it, card pixels -> world -> screen
      P.set(-w / 2 + x / 1000, h / 2 - y / 1000, 0).applyMatrix4(group.matrixWorld);
      Q.set(-w / 2 + x / 1000, h / 2 - (y - px) / 1000, 0).applyMatrix4(group.matrixWorld);
      const [sx, sy] = toScreen(P, camera), [, qy] = toScreen(Q, camera), size = Math.max(1, sy - qy);
      s.style.fontSize = size.toFixed(1) + 'px'; s.style.left = sx.toFixed(1) + 'px'; s.style.top = (sy - size * .8).toFixed(1) + 'px';
      s.style.opacity = shown.toFixed(2);
    });
  });
  /** show(k): fade in/out 0..1 (the audit's copies follow) */
  const show = k => { shown = clamp(k); card.material.opacity = shown; group.visible = shown > .01; };
  return { group, card, show, lines, source, w, h };
}
