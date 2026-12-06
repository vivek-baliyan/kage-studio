// Reusable 3D props. main.js binds each one to the kit, so a scene calls kit.phone({...}), kit.track({...}), ….
// Every prop adds itself to the scene (or to opts.parent) and returns its parts plus small helpers;
// the scene's update(t) does the animating. Glowing parts use kit.glowMat, so they bloom.
// Greys are brand shades: tone(k) / toneHex(k) (util.js), k percent from ground to ink, so the theme grade lands them on
// the channel's mix. No fixed grey hex in this file.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { W, H, rng, tone, toneHex } from './util.js';
import { rr, canvasTex, outline, texPlane, textProxies } from './draw.js';

// ---------- card art (feed cards, phone screen) ----------
export function drawVideoCard(g, w, h, bg = tone(14), icon = tone(43), bars = tone(39)) {
  g.clearRect(0, 0, w, h); g.fillStyle = bg; rr(g, 0, 0, w, h, 34); g.fill();
  g.fillStyle = icon; g.beginPath(); g.moveTo(w * .58, h * .2); g.lineTo(w * .7, h * .27); g.lineTo(w * .58, h * .34); g.fill();
  g.beginPath(); g.arc(w * .5, h * .42, w * .1, 0, 7); g.fill();
  rr(g, w * .36, h * .53, w * .28, h * .2, w * .1); g.fill();
  g.fillStyle = bars; rr(g, w * .22, h * .78, w * .56, h * .035, 9); g.fill();
  rr(g, w * .22, h * .84, w * .38, h * .028, 8); g.fill(); rr(g, w * .22, h * .89, w * .24, h * .028, 8); g.fill();
}
export function drawTextCard(g, w, h, bg = tone(12), bars = tone(92)) {
  g.clearRect(0, 0, w, h); g.fillStyle = bg; rr(g, 0, 0, w, h, 30); g.fill();
  g.fillStyle = bars; rr(g, w * .14, h * .18, w * .64, h * .07, 14); g.fill();
  g.fillStyle = tone(53); rr(g, w * .14, h * .33, w * .42, h * .055, 12); g.fill(); rr(g, w * .14, h * .45, w * .26, h * .055, 12); g.fill();
}

// ---------- scenery: lights, floor, back wall, dust ----------
/** opts: floorY, ambient, key, spot (false to skip), wall (false to skip), dust (count, 0 to skip) */
export function scenery(kit, o = {}) {
  const { scene } = kit;
  o = { floorY: -1.45, ambient: .55, key: 1.6, spot: true, wall: true, dust: 420, floor: toneHex(13), ...o };
  scene.add(new THREE.AmbientLight(0xffffff, o.ambient));
  const key = new THREE.DirectionalLight(0xffffff, o.key); key.position.set(2.5, 4, 5); scene.add(key);
  let spot = null;
  if (o.spot) { spot = new THREE.SpotLight(0xffffff, 110, 14, 0.5, 0.75, 1.6); spot.position.set(0, o.floorY + 5.95, 3.2); spot.target.position.set(0, o.floorY, 0); scene.add(spot, spot.target); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: o.floor, roughness: .45, metalness: .15 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, o.floorY, -6); scene.add(floor);
  let wall = null;
  if (o.wall) { wall = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 40), new THREE.MeshStandardMaterial({ color: toneHex(4), roughness: .9 })); wall.position.set(0, 0, -1.6); wall.scale.x = 1.25; scene.add(wall); }
  let dust = null;
  if (o.dust) {
    const r = rng(7), n = o.dust, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - .5) * 8; pos[i * 3 + 1] = -15 + r() * 22; pos[i * 3 + 2] = -4 + r() * 6.5; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dust = new THREE.Points(g, new THREE.PointsMaterial({ color: toneHex(72), size: 2.4, sizeAttenuation: false, transparent: true, opacity: .55 })); scene.add(dust);
  }
  return {
    key, spot, floor, wall, dust,
    /** Show or hide the room (floor, wall, spot) together. */
    room(v) { floor.visible = v; if (wall) wall.visible = v; if (spot) spot.visible = v; },
    update(t) { if (dust) { dust.position.y = t * .06; dust.rotation.y = t * .01; } },
  };
}

// ---------- a scrolling feed: columns of video and text cards ----------
/**
 * opts: count per column, stride, cardW, cardH, y0 (wrap start), focusY, falloff,
 *       columns [{ x, z, opacity, speed, offset, phase }] (a card is a text card when (i + phase) % 3 === 1)
 * update(scroll, vis): scroll in world units, vis 0..1 fades everything.
 */
export function feed(kit, o = {}) {
  o = { count: 12, stride: 1.8, cardW: 1.5, cardH: 1.42, y0: -9.5, focusY: .3, falloff: 8.5,
    columns: [{ x: 0, z: -1.3 }, { x: -1.85, z: -3.0, opacity: .55, speed: .82, offset: 1.2, phase: 2 }, { x: 1.85, z: -3.0, opacity: .55, speed: .82, offset: .6, phase: 1 }], ...o };
  const vid = canvasTex(400, 380, (g, w, h) => drawVideoCard(g, w, h)).tex;
  const txt = canvasTex(400, 380, (g, w, h) => drawTextCard(g, w, h)).tex;
  const span = o.stride * o.count, cards = [];
  for (const c of o.columns) {
    const col = { opacity: 1, speed: 1, offset: 0, phase: 0, ...c };
    for (let i = 0; i < o.count; i++) {
      const m = texPlane(o.cardW, o.cardH, (i + col.phase) % 3 === 1 ? txt : vid, { opacity: 1 });
      m.position.set(col.x, 0, col.z); m.userData = { col, i }; kit.scene.add(m); cards.push(m);
    }
  }
  return {
    cards,
    update(scroll, vis = 1) {
      for (const m of cards) {
        const { col, i } = m.userData, sc = scroll * col.speed + col.offset;
        const y = ((i * o.stride + sc) % span) + o.y0; m.position.y = y;
        m.material.opacity = vis * col.opacity * Math.min(1, Math.max(0, 1 - Math.abs(y - o.focusY) / o.falloff)); m.visible = m.material.opacity > .01;
      }
    },
  };
}

// ---------- phone: screen, glowing edge, corner brackets, a pill button, a slash ----------
/** opts: w, h, pill (text, '' for none), screen (draw fn), light (point light under it) */
export function phone(kit, o = {}) {
  o = { w: 1.1, h: 1.85, pill: 'SKIP', light: true, ...o };
  const group = new THREE.Group(); kit.scene.add(group);
  const screen = canvasTex(440, 740, o.screen ?? ((g, w, h) => {
    g.fillStyle = tone(7) + 'eb'; rr(g, 0, 0, w, h, 48); g.fill();
    g.fillStyle = tone(45); g.beginPath(); g.moveTo(w * .58, h * .25); g.lineTo(w * .7, h * .3); g.lineTo(w * .58, h * .35); g.fill();
    g.beginPath(); g.arc(w * .5, h * .43, w * .11, 0, 7); g.fill(); rr(g, w * .34, h * .52, w * .32, h * .16, w * .12); g.fill();
    g.fillStyle = tone(84); rr(g, w * .14, h * .77, w * .68, 18, 9); g.fill();
    g.fillStyle = tone(59); rr(g, w * .14, h * .82, w * .4, 15, 8); g.fill(); rr(g, w * .14, h * .86, w * .26, 15, 8); g.fill();
  })).tex;
  const body = texPlane(o.w, o.h, screen); group.add(body);
  const edgeMat = kit.glowMat(1.5); const edge = outline(o.w, o.h, 0.13, 0.009, edgeMat); group.add(edge);
  const brackets = new THREE.Group(); group.add(brackets);
  const bracketMat = kit.glowMat(1.5);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const bw = o.w + .4, bh = o.h + .4, arm = 0.26, th = 0.02;
    const a = new THREE.Mesh(new THREE.BoxGeometry(arm, th, th), bracketMat); a.position.set(sx * (bw / 2 - arm / 2), sy * bh / 2, 0);
    const b = new THREE.Mesh(new THREE.BoxGeometry(th, arm, th), bracketMat); b.position.set(sx * bw / 2, sy * (bh / 2 - arm / 2), 0);
    brackets.add(a, b);
  }
  let pill = null;
  if (o.pill) {
    const tex = canvasTex(380, 120, (g, w, h) => {
      g.fillStyle = tone(1) + 'f2'; rr(g, 6, 6, w - 12, h - 12, 54); g.fill();
      g.strokeStyle = tone(100); g.lineWidth = 6; rr(g, 6, 6, w - 12, h - 12, 54); g.stroke();
      g.fillStyle = tone(100); g.font = '700 54px JB'; g.textBaseline = 'middle'; g.fillText(o.pill, 46, h / 2 + 3); g.fillText('››', 262, h / 2 + 1);
    }).tex;
    pill = texPlane(0.78, 0.25, tex); pill.position.set(0.22, 0.28, 0.05); group.add(pill);
  }
  const slash = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.014, 0.014), kit.glowMat(3)); slash.rotation.z = -1.05; slash.position.set(0, 0, 0.1); slash.visible = false; group.add(slash);
  let light = null;
  if (o.light) { light = new THREE.PointLight(0xffffff, 0, 5, 1.5); light.position.set(0, -0.6, 0.7); kit.scene.add(light); }
  return { group, body, edge, edgeMat, brackets, bracketMat, pill, slash, light };
}

// ---------- sparks: short glowing dashes bursting out from a point ----------
/** Returns burst(t, t0, cx, cy): call every frame; the burst plays from t0. */
export function sparks(kit, n = 26, seed = 11, parent = kit.scene) {
  const geo = new THREE.BoxGeometry(0.1, 0.01, 0.01);
  const r = rng(seed), items = [], mat = kit.glowMat(2);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, mat); m.visible = false; const a = r() * Math.PI * 2;
    items.push({ m, a, sp: 0.6 + r() * 1.6, r0: 0.5 + r() * 0.5, z: (r() - .5) * .5, life: 0.5 + r() * 0.5 }); parent.add(m);
  }
  return (t, t0, cx = 0, cy = 0) => {
    for (const s of items) {
      const dt = t - t0, k = dt / s.life;
      if (dt < 0 || k > 1) { s.m.visible = false; continue; }
      s.m.visible = true; const d = s.r0 + s.sp * dt * (1 - k * .4);
      s.m.position.set(cx + Math.cos(s.a) * d, cy + Math.sin(s.a) * d * 1.3, s.z); s.m.rotation.z = s.a; s.m.scale.setScalar(1 - k);
    }
  };
}

// ---------- brain: two hemispheres of dark quad facets with thin crisp edges (no glow) ----------
export function brain(kit, o = {}) {
  o = { seed: 3, lat: 9, lon: 14, lit: .13, edge: .85, ...o };
  const group = new THREE.Group(); kit.scene.add(group);
  const r = rng(o.seed), pos = [], col = [], seg = [];
  for (const side of [-1, 1]) {
    const P = [];
    for (let i = 0; i <= o.lat; i++) {
      const row = [], th = Math.PI * i / o.lat;
      for (let j = 0; j < o.lon; j++) {
        const ph = 2 * Math.PI * j / o.lon;
        const v = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
        v.multiplyScalar(1 + .08 * Math.sin(3.3 * v.y + 4 * v.z + side) + .06 * Math.cos(5.1 * v.z + 2.2 * v.x));
        if (v.x * side < 0) v.x *= .35; // flat medial wall, so the groove reads
        v.set(side * .5 + v.x * .6, v.y * .78 - .08 * v.z, v.z);
        row.push(v);
      }
      P.push(row);
    }
    for (let i = 0; i < o.lat; i++) for (let j = 0; j < o.lon; j++) {
      const a = P[i][j], b = P[i][(j + 1) % o.lon], c = P[i + 1][(j + 1) % o.lon], d = P[i + 1][j];
      const k = r() < o.lit ? .07 + r() * .1 : .008 + r() * .014;
      for (const p of [a, d, b, b, d, c]) { pos.push(p.x, p.y, p.z); col.push(k, k, k); }
      seg.push(a.x, a.y, a.z, b.x, b.y, b.z, a.x, a.y, a.z, d.x, d.y, d.z);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })));
  const lm = new LineMaterial({ color: 0xffffff, linewidth: 1.5 }); lm.resolution.set(W, H); lm.color.setScalar(o.edge);
  group.add(new LineSegments2(new LineSegmentsGeometry().setPositions(seg), lm));
  return group;
}

// ---------- mascot: a pixel sprite of boxes, with a headlight and a dive trail ----------
/**
 * rows: strings, '#' body, 'o' eye, '.' empty; rows from shadeFrom down use the shade colour.
 * Grey by default (brand shades), like every prop. leak: true paints it warm, so the theme grade turns it the leak
 * colour: only when the mascot IS the leak (then set meta.accent: 'mascot').
 */
export function mascot(kit, o = {}) {
  const paint = o.leak ? { color: 0xe07f5f, shade: 0xc66a4d } : { color: toneHex(86), shade: toneHex(64) };
  o = { rows: ['.#########.', '.#o#####o#.', '.#o#####o#.', '###########', '.#########.', '.#.#...#.#.'], px: .04, ...paint, eye: toneHex(4), shadeFrom: 4, ...o };
  const group = new THREE.Group(); kit.scene.add(group);
  const box = new THREE.BoxGeometry(o.px, o.px, o.px * 1.6);
  const mats = { body: new THREE.MeshBasicMaterial({ color: o.color, toneMapped: false }), shade: new THREE.MeshBasicMaterial({ color: o.shade, toneMapped: false }), eye: new THREE.MeshBasicMaterial({ color: o.eye, toneMapped: false }) };
  const cx = (o.rows[0].length - 1) / 2, cy = (o.rows.length - 1) / 2;
  o.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const m = new THREE.Mesh(box, ch === 'o' ? mats.eye : y >= o.shadeFrom ? mats.shade : mats.body);
    m.position.set((x - cx) * o.px, (cy - y) * o.px, 0); group.add(m);
  }));
  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), kit.glowMat(4)); kit.scene.add(headlight);
  const trail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 1, 0.018), kit.glowMat(2.2)); trail.visible = false; kit.scene.add(trail);
  const tmp = new THREE.Vector3();
  return {
    group, headlight, trail,
    /** Place it. s: { p, tg (travel direction, flips the sprite), ride (on a track), dive (0..1 trail length) }. */
    pose(t, s) {
      group.position.copy(s.p); group.position.y += s.ride ? Math.abs(Math.sin(t * 22)) * .012 : Math.abs(Math.sin(t * 5)) * .015;
      group.scale.x = s.tg && s.tg.x > 0 ? -1 : 1;
      if (s.ride) headlight.position.copy(s.p).addScaledVector(s.tg, .22).add(tmp.set(0, -.04, .05));
      else headlight.position.copy(s.p).add(tmp.set(0, -.18, .05));
      trail.visible = !!s.dive && s.dive > .08;
      if (trail.visible) { trail.scale.y = 5.5 * s.dive; trail.position.copy(s.p).add(tmp.set(0, 2.75 * s.dive + .08, -.05)); }
    },
  };
}

// ---------- track: a figure-eight road with glowing edges and centre dashes ----------
/** opts: y, tilt, size, ys (vertical stretch), half (road half-width), dashes. reveal(k) draws it in; at(u) is a point on it (u in laps). */
export function track(kit, o = {}) {
  o = { y: -9, tilt: -.32, size: 1.05, ys: 1.35, half: .15, n: 720, start: Math.PI * 1.25, dashes: 44, ...o };
  const N = o.n, group = new THREE.Group(); group.position.set(0, o.y, 0); group.rotation.x = o.tilt; kit.scene.add(group);
  const lem = s => { const d = 1 + Math.sin(s) ** 2; return new THREE.Vector3(o.size * Math.cos(s) / d, o.ys * o.size * Math.sin(s) * Math.cos(s) / d, 0.08 * Math.sin(s)); };
  const sAt = u => o.start - u * Math.PI * 2;
  const center = [], left = [], right = [], tang = [];
  for (let i = 0; i <= N; i++) {
    const s = sAt(i / N), p = lem(s), tg = lem(s - 0.001).sub(p).normalize();
    const nrm = new THREE.Vector3(-tg.y, tg.x, 0).normalize();
    center.push(p); tang.push(tg); left.push(p.clone().addScaledVector(nrm, o.half)); right.push(p.clone().addScaledVector(nrm, -o.half));
  }
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) pos.push(...left[i].toArray(), ...right[i].toArray());
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals();
  const road = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: toneHex(6), roughness: .7, side: THREE.DoubleSide })); group.add(road);
  const edgeMat = kit.glowMat(1.4);
  const edges = [left, right].map(pts => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, N), true), N, 0.0075, 6, true), edgeMat); group.add(m); return m; });
  const dashes = [];
  for (let k = 0; k < o.dashes; k++) {
    const u = (k + .5) / o.dashes, i = Math.round(u * N), m = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.01, 0.006), kit.glowMat(1.2));
    m.position.copy(center[i]).setZ(center[i].z + 0.005); m.rotation.z = Math.atan2(tang[i].y, tang[i].x); m.userData.u = u; group.add(m); dashes.push(m);
  }
  return {
    group, road, edges, edgeMat, dashes,
    reveal(k) {
      road.geometry.setDrawRange(0, Math.floor(k * N) * 6);
      for (const m of edges) m.geometry.setDrawRange(0, Math.floor(k * N) * 6 * 6);
      for (const d of dashes) d.visible = d.userData.u < k;
    },
    /** World position and direction at u laps along (call group.updateMatrixWorld() first when it moved). */
    at(u) {
      const f = ((u % 1) + 1) % 1, i = Math.floor(f * N);
      const p = center[i].clone().setZ(center[i].z + 0.12); group.localToWorld(p);
      return { p, tg: tang[i].clone().transformDirection(group.matrixWorld) };
    },
  };
}

// ---------- a faint background grid ----------
export function grid(kit, o = {}) {
  o = { y: 0, z: -2.2, size: 40, div: 22, opacity: .06, ...o };
  const g = new THREE.GridHelper(o.size, o.div, 0xffffff, 0xffffff);
  g.material.vertexColors = false; g.material.transparent = true; g.material.opacity = o.opacity; g.material.depthWrite = false;
  g.rotation.x = Math.PI / 2; g.position.set(0, o.y, o.z); kit.scene.add(g);
  return { mesh: g, fade(k) { g.visible = k > 0; g.material.opacity = o.opacity * k; } };
}

// ---------- paper: a journal page with a chart that draws itself ----------
/**
 * opts: journal, date, title [lines], authors, xLabel, yLabel, xTicks [[pos, text]], curve p→y (both 0..1),
 *       tag (label pinned at the curve's top), tagAt (x of the tag, 0..1), w, h
 * Every claim on a paper needs a dated source in the video's research.md.
 * draw(k, showTag): k is how much of the curve is drawn.
 */
export function paper(kit, o = {}) {
  o = { journal: 'Journal', date: '', title: [], authors: '', xLabel: '', yLabel: '', xTicks: [[0, '0'], [.5, '0.5'], [1, '1']],
    curve: p => 4 * p * (1 - p), tag: '', tagAt: .5, w: 1.38, h: 1.78, outline: 1.3, ...o };
  const group = new THREE.Group(); kit.scene.add(group);
  const cv = canvasTex(1240, 1600);
  group.add(texPlane(o.w, o.h, cv.tex));
  if (o.outline) group.add(outline(o.w + .03, o.h + .03, .08, .006, kit.glowMat(o.outline)));
  let drawn = -1, tagShown = false;
  // text audit: the printed text on the paper (logical canvas 620 x 800); the tag only while it is drawn
  const printed = [
    ['label', o.journal, 40, 84, 56], ['source', o.date, 620 - 40, 76, 17, 'right'],
    ...o.title.map((s, i) => ['label', s, 40, 152 + i * 40, 33]), ['source', o.authors, 40, 290, 16],
    ...o.xTicks.map(([p, s]) => ['ui', s, 84 + p * 476, 724, 15, 'center']), ['source', o.xLabel, 322, 756, 15, 'center'],
  ].filter(r => r[1]);
  const tagRow = o.tag ? [['label', o.tag, 84 + 10 + o.tagAt * 456, 700 - 10 - o.curve(o.tagAt) * (700 - 330 - 40) - 34, 18, 'center']] : [];
  textProxies(kit, group, o.w, o.h, 620, 800, [...printed, ...tagRow], i => i < printed.length || tagShown);
  function draw(k, showTag) {
    tagShown = !!showTag;
    const key = Math.round(k * 200) + (showTag ? 1000 : 0); if (key === drawn) return; drawn = key;
    const g = cv.g, w = 620, h = 800; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1240, 1600); g.setTransform(2, 0, 0, 2, 0, 0);
    g.fillStyle = tone(90); rr(g, 0, 0, w, h, 26); g.fill();
    g.fillStyle = tone(2); g.font = 'bold 56px Georgia'; g.textBaseline = 'alphabetic'; g.fillText(o.journal, 40, 84);
    g.fillStyle = tone(30); g.font = 'bold 17px JB'; g.textAlign = 'right'; g.fillText(o.date, w - 40, 76); g.textAlign = 'left';
    g.fillStyle = tone(59); g.fillRect(40, 102, w - 80, 2.5);
    g.fillStyle = tone(2); g.font = 'bold 33px Georgia';
    o.title.forEach((s, i) => g.fillText(s, 40, 152 + i * 40));
    g.fillStyle = tone(30); g.font = 'bold 16px JB'; g.fillText(o.authors, 40, 290);
    const x0 = 84, x1 = 560, y0 = 700, y1 = 330;
    g.strokeStyle = tone(9); g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y1 - 20); g.lineTo(x0, y0); g.lineTo(x1, y0); g.stroke();
    g.fillStyle = tone(30); g.font = 'bold 15px JB'; g.textAlign = 'center';
    o.xTicks.forEach(([p, s]) => { g.fillText(s, x0 + p * (x1 - x0), y0 + 24); g.fillRect(x0 + p * (x1 - x0) - 1, y0, 2, 8); });
    g.fillText(o.xLabel, (x0 + x1) / 2, y0 + 56);
    g.save(); g.translate(48, (y0 + y1) / 2); g.rotate(-Math.PI / 2); g.fillText(o.yLabel, 0, 0); g.restore(); g.textAlign = 'left';
    if (k > 0) {
      g.strokeStyle = tone(2); g.lineWidth = 10; g.lineCap = 'round'; g.beginPath();
      for (let i = 0; i <= 100 * k; i++) { const p = i / 100, y = o.curve(p); const X = x0 + 10 + p * (x1 - x0 - 20), Y = y0 - 10 - y * (y0 - y1 - 40); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
      g.stroke();
    }
    if (showTag && o.tag) {
      const X = x0 + 10 + o.tagAt * (x1 - x0 - 20), Y = y0 - 10 - o.curve(o.tagAt) * (y0 - y1 - 40); // on the curve
      g.fillStyle = tone(2); g.beginPath(); g.arc(X, Y, 9, 0, 7); g.fill();
      g.font = 'bold 18px JB'; const tw = Math.max(220, g.measureText(o.tag).width + 40);
      rr(g, X - tw / 2, Y - 62, tw, 40, 20); g.fill(); g.fillStyle = tone(100); g.textAlign = 'center'; g.fillText(o.tag, X, Y - 34); g.textAlign = 'left';
    }
    cv.tex.needsUpdate = true;
  }
  draw(0, false);
  return { group, draw, w: o.w, h: o.h };
}
