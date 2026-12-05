// 3D proof: the first 12 s of @many.talks.biz's "dopamine loop" reel rebuilt as one continuous Three.js world.
// window.render(t) draws the frame at time t (seconds) deterministically; render.mjs screenshots it per frame.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const W = 1080, H = 1920;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  inOut: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  out: k => 1 - Math.pow(1 - k, 3),
  in: k => k * k * k,
  back: k => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
};
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

// ---------- script: words (whisper timings of the reference audio) ----------
const WORDS = `0.08 Here's|0.28 how|0.42 to|0.51 make|0.75 your|0.89 storytelling|1.46 so|1.54 addictive,|2.09 it's|2.27 scientifically|2.94 impossible|3.44 to|3.62 skip.|4.08 And|4.24 it's|4.43 called|4.83 the|4.92 dopamine|5.36 addiction|5.84 loop.|6.10 And|6.23 it's|6.39 more|6.56 important|6.95 than|7.12 you|7.27 might|7.47 think.|7.78 Because|8.17 a|8.22 study|8.53 in|8.61 science|9.02 found|9.28 dopamine|9.77 ramps|10.0 up|10.11 most|10.40 when|10.58 the|10.71 outcome|11.03 is|11.12 uncertain.`
  .split('|').map(s => { const [t, w] = s.split(' '); return { t: +t, w: w.replace(/[.,]$/, '') }; });
const GROUPS = [4, 2, 2, 2, 1, 2, 3, 2, 2, 3, 2, 3, 3, 2, 2, 3, 3, 2];
const CAPS = []; { let i = 0; for (const n of GROUPS) { CAPS.push(WORDS.slice(i, i + n)); i += n; } }

const TITLES = [
  { from: 0.0, to: 2.09, lines: [{ text: 'STORYTELLING', at: 0.0 }, { text: 'SO ADDICTIVE', at: 1.46 }], size: [96, 66, 84] },
  { from: 2.09, to: 4.08, lines: [{ text: 'SCIENTIFICALLY', at: 2.09 }, { text: 'IMPOSSIBLE TO SKIP', at: 2.94 }], size: [92, 80, 80] },
  { from: 4.83, to: 7.78, lines: [{ text: 'THE DOPAMINE', at: 4.83 }, { text: 'ADDICTION LOOP', at: 5.36 }], size: [92, 72, 84] },
  { from: 8.17, to: 11.75, lines: [{ text: 'A STUDY IN SCIENCE', at: 8.17 }, { text: 'UNCERTAINTY = DOPAMINE', at: 9.28 }], size: [70, 66, 52] },
];

// ---------- renderer, post ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c0c0c);
scene.fog = new THREE.Fog(0x0c0c0c, 8.5, 17);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 100);

// Selective bloom (DIAGNOSIS 1): only materials in BLOOM glow. The bloom composer renders the scene with every
// other object swapped to black (so it still occludes), then the final composer adds that tight bloom on top.
const BLOOM = new Set();
const bloomComposer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }));
bloomComposer.renderToScreen = false;
bloomComposer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.3, 0.05, 0.0);
bloomComposer.addPass(bloom);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const mixPass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, tBloom: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform sampler2D tDiffuse, tBloom; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tDiffuse, vUv) + vec4(texture2D(tBloom, vUv).rgb, 0.); }',
});
mixPass.uniforms.tBloom.value = bloomComposer.renderTarget2.texture; // set after: ShaderPass drops render-target textures when cloning
composer.addPass(mixPass);
composer.addPass(new OutputPass());
const darkMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
const swapped = [];
function renderBloom() {
  const bg = scene.background; scene.background = null;
  scene.traverse(o => {
    if (!o.visible) return;
    if (o.isLineSegments2 || o.isLine || o.isPoints) { o.visible = false; swapped.push([o, null]); }
    else if (o.isMesh && !BLOOM.has(o.material)) { swapped.push([o, o.material]); o.material = darkMat; }
  });
  bloomComposer.render();
  for (const [o, m] of swapped) { if (m) o.material = m; else o.visible = true; }
  swapped.length = 0; scene.background = bg;
}
const grain = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime * 7.31) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - .5; d.y *= 1.25;
      c.rgb *= mix(.75, 1., smoothstep(.8, .2, length(d)));
      c.rgb += (h(floor(vUv * vec2(1080., 1920.) / 1.5)) - .5) * .025;
      gl_FragColor = c; }`,
});
composer.addPass(grain);

// ---------- channel themes (channels/thecodeshinobi/channel.md): ground, ink, accent ----------
// The scene is built in grey; this grade maps grey onto ground→ink and the orange mascot onto the accent.
const THEMES = {
  indigo:   { ground: '#0f1b2d', ink: '#dce9ee', accent: '#ed6d3d' },
  graphite: { ground: '#15171b', ink: '#e4e7eb', accent: '#ff5a36' },
  frost:    { ground: '#eef1f4', ink: '#1a1e24', accent: '#d92d5b' },
};
const THEME = THEMES[new URLSearchParams(location.search).get('theme')] ?? null;
const hex3 = h => new THREE.Vector3(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
if (THEME) {
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uG: { value: hex3(THEME.ground) }, uI: { value: hex3(THEME.ink) }, uA: { value: hex3(THEME.accent) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uG, uI, uA; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = clamp(dot(c, vec3(.2126,.7152,.0722)), 0., 1.);
        float lg = clamp((l - .045) / .955, 0., 1.);           // the scene's black ground lands exactly on uG
        vec3 base = mix(uG, uI, lg);
        float chroma = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
        float warm = smoothstep(.12, .3, chroma) * step(c.b, c.r);   // the orange mascot and its light
        vec3 acc = mix(uG, uA, clamp(l * 1.9, 0., 1.)) + max(l - .6, 0.) * (uI - uG) * .5;
        gl_FragColor = vec4(mix(base, acc, warm), 1.); }`,
  });
  composer.insertPass(grade, composer.passes.indexOf(grain));
}

// ---------- materials, helpers ----------
const glowMat = (k, glow = true) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) }); if (glow) BLOOM.add(m); return m; };
function setGlow(m, k) { m.color.setScalar(k); }
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { tex, c, g };
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function roundedRectCurve(w, h, r) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return new THREE.CatmullRomCurve3(s.getSpacedPoints(240).slice(0, -1).map(p => new THREE.Vector3(p.x, p.y, 0)), true, 'centripetal');
}
function outline(w, h, r, rad, mat) { return new THREE.Mesh(new THREE.TubeGeometry(roundedRectCurve(w, h, r), 480, rad, 8, true), mat); }
function texPlane(w, h, tex, opts = {}) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, ...opts })); }

// icon drawing used on feed cards and the phone screen
function drawVideoCard(g, w, h, bg, icon, bars) {
  g.clearRect(0, 0, w, h); g.fillStyle = bg; rr(g, 0, 0, w, h, 34); g.fill();
  g.fillStyle = icon; g.beginPath(); g.moveTo(w * .58, h * .2); g.lineTo(w * .7, h * .27); g.lineTo(w * .58, h * .34); g.fill();
  g.beginPath(); g.arc(w * .5, h * .42, w * .1, 0, 7); g.fill();
  rr(g, w * .36, h * .53, w * .28, h * .2, w * .1); g.fill();
  g.fillStyle = bars; rr(g, w * .22, h * .78, w * .56, h * .035, 9); g.fill();
  rr(g, w * .22, h * .84, w * .38, h * .028, 8); g.fill(); rr(g, w * .22, h * .89, w * .24, h * .028, 8); g.fill();
}
function drawTextCard(g, w, h, bg, bars) {
  g.clearRect(0, 0, w, h); g.fillStyle = bg; rr(g, 0, 0, w, h, 30); g.fill();
  g.fillStyle = bars; rr(g, w * .14, h * .18, w * .64, h * .07, 14); g.fill();
  g.fillStyle = '#8c8c8c'; rr(g, w * .14, h * .33, w * .42, h * .055, 12); g.fill(); rr(g, w * .14, h * .45, w * .26, h * .055, 12); g.fill();
}

// ---------- lights, floor, dust ----------
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2.5, 4, 5); scene.add(key);
const spot = new THREE.SpotLight(0xffffff, 110, 14, 0.5, 0.75, 1.6); spot.position.set(0, 4.5, 3.2); spot.target.position.set(0, -1.45, 0); scene.add(spot, spot.target);
const phoneLight = new THREE.PointLight(0xffffff, 0, 5, 1.5); phoneLight.position.set(0, -0.6, 0.7); scene.add(phoneLight);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: .45, metalness: .15 }));
floor.rotation.x = -Math.PI / 2; floor.position.set(0, -1.45, -6); scene.add(floor);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 40), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: .9 }));
wall.position.set(0, 0, -1.6); wall.scale.x = 1.25; scene.add(wall);

const dust = (() => {
  const r = rng(7), n = 420, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (r() - .5) * 8; pos[i * 3 + 1] = -15 + r() * 22; pos[i * 3 + 2] = -4 + r() * 6.5; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xbbbbbb, size: 2.4, sizeAttenuation: false, transparent: true, opacity: .55 }));
  scene.add(p); return p;
})();

// ---------- section A: feed, phone, brackets, skip pill ----------
const vidTex = canvasTex(400, 380, (g, w, h) => drawVideoCard(g, w, h, '#2e2e2e', '#747474', '#6a6a6a')).tex;
const txtTex = canvasTex(400, 380, (g, w, h) => drawTextCard(g, w, h, '#282828', '#ececec')).tex;
const feed = [];
for (let i = 0; i < 12; i++) {
  const m = texPlane(1.5, 1.42, i % 3 === 1 ? txtTex : vidTex, { opacity: 1 });
  m.position.set(0, 0, -1.3); m.userData = { col: 0, i }; scene.add(m); feed.push(m);
}
for (const sx of [-1, 1]) for (let i = 0; i < 12; i++) { // depth columns either side
  const m = texPlane(1.5, 1.42, (i + (sx > 0 ? 1 : 2)) % 3 === 1 ? txtTex : vidTex, { opacity: 1 });
  m.position.set(sx * 1.85, 0, -3.0); m.userData = { col: sx, i }; scene.add(m); feed.push(m);
}
const FEED_STRIDE = 1.8, FEED_SPAN = FEED_STRIDE * 12;

const phone = new THREE.Group(); scene.add(phone);
const screenTex = canvasTex(440, 740, (g, w, h) => {
  g.fillStyle = 'rgba(30,30,30,.92)'; rr(g, 0, 0, w, h, 48); g.fill();
  g.fillStyle = '#7a7a7a'; g.beginPath(); g.moveTo(w * .58, h * .25); g.lineTo(w * .7, h * .3); g.lineTo(w * .58, h * .35); g.fill();
  g.beginPath(); g.arc(w * .5, h * .43, w * .11, 0, 7); g.fill(); rr(g, w * .34, h * .52, w * .32, h * .16, w * .12); g.fill();
  g.fillStyle = '#d9d9d9'; rr(g, w * .14, h * .77, w * .68, 18, 9); g.fill();
  g.fillStyle = '#9a9a9a'; rr(g, w * .14, h * .82, w * .4, 15, 8); g.fill(); rr(g, w * .14, h * .86, w * .26, 15, 8); g.fill();
}).tex;
const phoneBody = texPlane(1.1, 1.85, screenTex); phone.add(phoneBody);
const phoneEdgeMat = glowMat(1.5); const phoneEdge = outline(1.1, 1.85, 0.13, 0.009, phoneEdgeMat); phone.add(phoneEdge);
const brackets = new THREE.Group(); phone.add(brackets);
const brMat = glowMat(1.5);
for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
  const bw = 1.5, bh = 2.25, arm = 0.26, th = 0.02;
  const a = new THREE.Mesh(new THREE.BoxGeometry(arm, th, th), brMat); a.position.set(sx * (bw / 2 - arm / 2), sy * bh / 2, 0);
  const b = new THREE.Mesh(new THREE.BoxGeometry(th, arm, th), brMat); b.position.set(sx * bw / 2, sy * (bh / 2 - arm / 2), 0);
  brackets.add(a, b);
}
const pillTex = canvasTex(380, 120, (g, w, h) => {
  g.fillStyle = 'rgba(14,14,14,.95)'; rr(g, 6, 6, w - 12, h - 12, 54); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 6; rr(g, 6, 6, w - 12, h - 12, 54); g.stroke();
  g.fillStyle = '#fff'; g.font = '700 54px JB'; g.textBaseline = 'middle'; g.fillText('SKIP', 46, h / 2 + 3); g.fillText('››', 262, h / 2 + 1);
}).tex;
const pill = texPlane(0.78, 0.25, pillTex); pill.position.set(0.22, 0.28, 0.05); phone.add(pill);
const slash = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.014, 0.014), glowMat(3)); slash.rotation.z = -1.05; slash.position.set(0, 0, 0.1); phone.add(slash);

// ---------- sparks ----------
const sparkGeo = new THREE.BoxGeometry(0.1, 0.01, 0.01);
function sparks(n, seed, parent) {
  const r = rng(seed), items = [], mat = glowMat(2);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(sparkGeo, mat); const a = r() * Math.PI * 2;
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
const sparkA = sparks(26, 11, phone), sparkB = sparks(34, 23, phone);

// ---------- brain: two hemispheres of quad facets (DIAGNOSIS 6) ----------
const brain = new THREE.Group(); scene.add(brain);
{
  const r = rng(3), LAT = 9, LON = 14, pos = [], col = [], seg = [];
  for (const side of [-1, 1]) {
    const P = [];
    for (let i = 0; i <= LAT; i++) {
      const row = [], th = Math.PI * i / LAT;
      for (let j = 0; j < LON; j++) {
        const ph = 2 * Math.PI * j / LON;
        const v = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
        const n = 1 + .08 * Math.sin(3.3 * v.y + 4 * v.z + side) + .06 * Math.cos(5.1 * v.z + 2.2 * v.x);
        v.multiplyScalar(n);
        if (v.x * side < 0) v.x *= .35;                     // flat medial wall, so the groove reads
        v.set(side * .5 + v.x * .6, v.y * .78 - .08 * v.z, v.z * 1.0);
        row.push(v);
      }
      P.push(row);
    }
    for (let i = 0; i < LAT; i++) for (let j = 0; j < LON; j++) {
      const a = P[i][j], b = P[i][(j + 1) % LON], c = P[i + 1][(j + 1) % LON], d = P[i + 1][j];
      const k = r() < .13 ? .07 + r() * .1 : .008 + r() * .014;
      for (const q of [a, d, b, b, d, c]) { pos.push(q.x, q.y, q.z); col.push(k, k, k); }
      seg.push(a.x, a.y, a.z, b.x, b.y, b.z, a.x, a.y, a.z, d.x, d.y, d.z);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  brain.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })));
  const edges = new LineSegmentsGeometry().setPositions(seg);
  const lm = new LineMaterial({ color: 0xffffff, linewidth: 1.5 }); lm.resolution.set(W, H); lm.color.setScalar(.85);
  brain.add(new LineSegments2(edges, lm));
}

// ---------- mascot ----------
const mascot = new THREE.Group(); scene.add(mascot);
{
  const rows = ['.#########.', '.#o#####o#.', '.#o#####o#.', '###########', '.#########.', '.#.#...#.#.'];
  const px = 0.04, box = new THREE.BoxGeometry(px, px, px * 1.6);
  const orange = new THREE.MeshBasicMaterial({ color: 0xe07f5f, toneMapped: false });
  const shade = new THREE.MeshBasicMaterial({ color: 0xc66a4d, toneMapped: false });
  const eye = new THREE.MeshBasicMaterial({ color: 0x161616, toneMapped: false });
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const m = new THREE.Mesh(box, ch === 'o' ? eye : (y >= 4 ? shade : orange));
    m.position.set((x - 5) * px, (2.5 - y) * px, 0); mascot.add(m);
  }));
}
const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), glowMat(4)); scene.add(headlight);
const trail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 1, 0.018), glowMat(2.2)); scene.add(trail);

// ---------- section B: infinity track ----------
const TRACK_Y = -9, A = 1.05, YS = 1.35, HALF = 0.15, N = 720, S0 = Math.PI * 1.25;
const track = new THREE.Group(); track.position.set(0, TRACK_Y, 0); track.rotation.x = -0.32; scene.add(track);
function lem(s) { const d = 1 + Math.sin(s) ** 2; return new THREE.Vector3(A * Math.cos(s) / d, YS * A * Math.sin(s) * Math.cos(s) / d, 0.08 * Math.sin(s)); }
const sAt = u => S0 - u * Math.PI * 2; // travel direction: up-left lobe first
const center = [], left = [], right = [], tang = [];
for (let i = 0; i <= N; i++) {
  const s = sAt(i / N), p = lem(s), q = lem(s - 0.001), tg = q.clone().sub(p).normalize();
  const nrm = new THREE.Vector3(-tg.y, tg.x, 0).normalize();
  center.push(p); tang.push(tg); left.push(p.clone().addScaledVector(nrm, HALF)); right.push(p.clone().addScaledVector(nrm, -HALF));
}
const road = (() => {
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) pos.push(...left[i].toArray(), ...right[i].toArray());
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .7, side: THREE.DoubleSide })); track.add(m); return m;
})();
const edgeMat = glowMat(1.4);
const edgeTubes = [left, right].map(pts => {
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, N), true), N, 0.0075, 6, true), edgeMat); track.add(m); return m;
});
const dashes = [];
for (let k = 0; k < 44; k++) {
  const u = (k + .5) / 44, i = Math.round(u * N), m = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.01, 0.006), glowMat(1.2));
  m.position.copy(center[i]).setZ(center[i].z + 0.005); m.rotation.z = Math.atan2(tang[i].y, tang[i].x); m.userData.u = u; track.add(m); dashes.push(m);
}
function trackReveal(k) {
  road.geometry.setDrawRange(0, Math.floor(k * N) * 6);
  for (const m of edgeTubes) m.geometry.setDrawRange(0, Math.floor(k * N) * 6 * 6);
  for (const d of dashes) d.visible = d.userData.u < k;
}
function trackWorld(u) {
  const f = ((u % 1) + 1) % 1, i = Math.floor(f * N);
  const p = center[i].clone().setZ(center[i].z + 0.12); track.localToWorld(p);
  const tg = tang[i].clone().transformDirection(track.matrixWorld); return { p, tg };
}

const grid = new THREE.GridHelper(40, 22, 0xffffff, 0xffffff);
grid.material.vertexColors = false; grid.material.transparent = true; grid.material.opacity = .06; grid.material.depthWrite = false;
grid.rotation.x = Math.PI / 2; grid.position.set(0, TRACK_Y, -2.2); scene.add(grid);

// ---------- section B: the paper ----------
const PW = 1.38, PH = 1.78;
const paper = new THREE.Group(); paper.position.set(0, TRACK_Y, 0.75); paper.scale.setScalar(1.08); scene.add(paper);
const PAPER_Y = TRACK_Y + 0.32;
const paperCv = canvasTex(1240, 1600, () => {});
const paperMesh = texPlane(PW, PH, paperCv.tex); paper.add(paperMesh);
paper.add(outline(PW + 0.03, PH + 0.03, 0.08, 0.006, glowMat(1.3)));
let paperDrawn = -1;
function drawPaper(curve, tag) {
  const key = Math.round(curve * 200) + (tag ? 1000 : 0); if (key === paperDrawn) return; paperDrawn = key;
  const g = paperCv.g, w = 620, h = 800; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1240, 1600); g.setTransform(2, 0, 0, 2, 0, 0);
  g.fillStyle = '#e6e6e1'; rr(g, 0, 0, w, h, 26); g.fill();
  g.fillStyle = '#111'; g.font = 'bold 56px Georgia'; g.textBaseline = 'alphabetic'; g.fillText('Science', 40, 84);
  g.fillStyle = '#555'; g.font = 'bold 17px JB'; g.textAlign = 'right'; g.fillText('21 MARCH 2003', w - 40, 76); g.textAlign = 'left';
  g.fillStyle = '#9a9a9a'; g.fillRect(40, 102, w - 80, 2.5);
  g.fillStyle = '#111'; g.font = 'bold 33px Georgia';
  ['Discrete coding of reward', 'probability and uncertainty', 'by dopamine neurons'].forEach((s, i) => g.fillText(s, 40, 152 + i * 40));
  g.fillStyle = '#555'; g.font = 'bold 16px JB'; g.fillText('FIORILLO, TOBLER & SCHULTZ', 40, 290);
  const x0 = 84, x1 = 560, y0 = 700, y1 = 330;
  g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y1 - 20); g.lineTo(x0, y0); g.lineTo(x1, y0); g.stroke();
  g.fillStyle = '#555'; g.font = 'bold 15px JB'; g.textAlign = 'center';
  [[0, '0'], [.5, '0.5'], [1, '1']].forEach(([p, s]) => { g.fillText(s, x0 + p * (x1 - x0), y0 + 24); g.fillRect(x0 + p * (x1 - x0) - 1, y0, 2, 8); });
  g.fillText('REWARD PROBABILITY', (x0 + x1) / 2, y0 + 56);
  g.save(); g.translate(48, (y0 + y1) / 2); g.rotate(-Math.PI / 2); g.fillText('DOPAMINE', 0, 0); g.restore(); g.textAlign = 'left';
  if (curve > 0) {
    g.strokeStyle = '#111'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i <= 100 * curve; i++) { const p = i / 100, y = 4 * p * (1 - p); const X = x0 + 10 + p * (x1 - x0 - 20), Y = y0 - 10 - y * (y0 - y1 - 40); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
    g.stroke();
  }
  if (tag) {
    const X = (x0 + x1) / 2, Y = y1 + 30;
    g.fillStyle = '#111'; g.beginPath(); g.arc(X, Y, 9, 0, 7); g.fill();
    rr(g, X - 110, Y - 62, 220, 40, 20); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 18px JB'; g.textAlign = 'center'; g.fillText('MOST UNCERTAIN', X, Y - 34); g.textAlign = 'left';
  }
  paperCv.tex.needsUpdate = true;
}

// ---------- camera: three shots, hard cuts at 2.967 s and 11.733 s (the reference's cut points) ----------
const SHOTS = [
  [[0.0, [0, 0.30, 8.9], [0, 0.45, 0]], [1.4, [0, 0.55, 8.4], [0, 0.70, 0]], [2.967, [0, 1.15, 8.8], [0, 1.0, 0]]],
  [[2.967, [0, 1.05, 6.6], [0, 0.80, 0]], [4.05, [0, 0.98, 6.3], [0, 0.76, 0]], [4.45, [0, -2.6, 7.0], [0, -3.3, 0]],
   [4.85, [0, -7.5, 7.6], [0, -8.35, 0]], [5.6, [0, -8.72, 7.9], [0, -8.95, 0]], [7.8, [0, -8.75, 7.3], [0, -8.95, 0]],
   [8.7, [0, -8.82, 7.45], [0, -8.95, 0]], [11.733, [0, -8.85, 6.8], [0, -8.95, 0]]],
  [[11.733, [0, -8.85, 8.0], [0, -8.95, 0]], [12.5, [0, -8.85, 8.5], [0, -8.95, 0]]],
].map(K => ({ K, pos: new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(...k[1])), false, 'centripetal'),
  look: new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(...k[2])), false, 'centripetal') }));
function shotAt(t) {
  const S = t < 2.967 ? SHOTS[0] : t < 11.733 ? SHOTS[1] : SHOTS[2], K = S.K;
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const u = (i + clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0]))) / (K.length - 1);
  return { p: S.pos.getPoint(u), l: S.look.getPoint(u) };
}

// ---------- HUD ----------
const $ = id => document.getElementById(id);
const hud = { l1: $('l1'), l2: $('l2'), title: $('title'), rule: document.querySelector('#rule i'), cap: $('cap'),
  fill: document.querySelector('#bar .fill'), knob: document.querySelector('#bar .knob'), flag: document.querySelector('#bar .flag'), time: document.querySelector('#bar .time') };
let lastTitleKey = '', lastCapKey = '';
function letters(el, text, k) {
  const n = text.length, on = Math.floor(k * n + 0.001);
  el.innerHTML = [...text].map((c, i) => `<span class="${i < on ? 'on' : ''}">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
}
function updateHud(t) {
  const T = TITLES.find(x => t >= x.from && t < x.to);
  if (!T) { hud.title.style.opacity = 0; lastTitleKey = ''; }
  else {
    const has2 = t >= T.lines[1].at, k1 = prog(t, T.lines[0].at, T.lines[0].at + .3), k2 = prog(t, T.lines[1].at, T.lines[1].at + .38);
    const key = `${T.from}|${Math.floor(k1 * 40)}|${has2}|${Math.floor(k2 * 40)}`;
    if (key !== lastTitleKey) {
      lastTitleKey = key;
      hud.l1.style.fontSize = (has2 ? T.size[1] : T.size[0]) + 'px'; letters(hud.l1, T.lines[0].text, k1);
      hud.l2.style.display = has2 ? 'block' : 'none'; hud.l2.style.fontSize = T.size[2] + 'px'; if (has2) letters(hud.l2, T.lines[1].text, k2);
    }
    const out = prog(t, T.to - .12, T.to), inn = E.out(prog(t, T.from, T.from + .2));
    hud.title.style.opacity = Math.min(inn, 1 - out); hud.title.style.transform = `translateY(${(1 - inn) * 16}px)`;
    hud.rule.style.width = (140 + 120 * prog(t, T.from, T.to)) + 'px';
  }
  // captions
  let gi = CAPS.findIndex((g, i) => t >= g[0].t && (i === CAPS.length - 1 || t < CAPS[i + 1][0].t));
  if (t >= 11.75) gi = -1;
  if (gi < 0) { if (lastCapKey) { hud.cap.innerHTML = ''; lastCapKey = ''; } }
  else {
    const g = CAPS[gi]; let wi = 0; g.forEach((w, i) => { if (t >= w.t) wi = i; });
    const key = gi + ':' + wi;
    if (key !== lastCapKey) { lastCapKey = key; hud.cap.innerHTML = g.map((w, i) => `<span class="w ${i === wi ? 'now' : i > wi ? 'next' : ''}">${w.w}</span>`).join(''); }
    const now = hud.cap.querySelector('.now'); if (now) { const k = E.back(prog(t, g[wi].t, g[wi].t + .14)); now.style.transform = `scale(${lerp(.86, 1, k)})`; }
  }
  // progress bar: same pacing as the full 1:54 piece
  const TOTAL = 114, f = t / TOTAL;
  hud.fill.style.width = (f * 100) + '%'; hud.knob.style.left = (f * 100) + '%';
  hud.flag.style.display = t >= 8.6 ? 'block' : 'none'; hud.flag.style.left = (8.6 / TOTAL * 100) + '%';
  const s = Math.floor(t); hud.time.textContent = `0:${String(s).padStart(2, '0')} / 1:54`;
}

// ---------- per-frame state ----------
const tmp = new THREE.Vector3();
function mascotAt(t) {
  const PHONE_TOP = new THREE.Vector3(-0.18, 1.06, 0.12);
  const SIDE = new THREE.Vector3(-0.78, 0.35, -0.9), UNDER_BRAIN = new THREE.Vector3(-0.32, 1.06, 0.15);
  const PAPER_TOP = new THREE.Vector3(0, TRACK_Y + 0.32 + PH * 1.08 / 2 + 0.12, 0.8);
  const hop = (a, b, k, hgt = .35) => a.clone().lerp(b, E.inOut(k)).add(new THREE.Vector3(0, Math.sin(Math.PI * k) * hgt, 0));
  if (t < 0.45) return { p: PHONE_TOP.clone() };
  if (t < 0.75) return { p: hop(PHONE_TOP, SIDE, prog(t, .45, .75)) };
  if (t < 1.5) return { p: SIDE.clone() };
  if (t < 1.85) return { p: hop(SIDE, UNDER_BRAIN, prog(t, 1.5, 1.85)) };
  if (t < 2.85) return { p: UNDER_BRAIN.clone() };
  if (t < 3.05) return { p: hop(UNDER_BRAIN, PHONE_TOP, prog(t, 2.85, 3.05), .2) };
  if (t < 4.1) return { p: PHONE_TOP.clone() };
  const RIDE0 = 4.85, LAP = 1.85;
  if (t < RIDE0) { // dive down to the track start
    const k = E.inOut(prog(t, 4.1, RIDE0)), end = trackWorld(0).p;
    return { p: PHONE_TOP.clone().lerp(end, k).add(new THREE.Vector3(Math.sin(k * Math.PI) * -0.4, 0, 0)), dive: Math.sin(k * Math.PI) };
  }
  const uEnd = (7.85 - RIDE0) / LAP;
  if (t < 7.85) { const u = (t - RIDE0) / LAP, w = trackWorld(u); return { p: w.p, tg: w.tg, ride: true, u }; }
  if (t < 8.25) return { p: hop(trackWorld(uEnd).p, PAPER_TOP, prog(t, 7.85, 8.25), .5) };
  const off = E.in(prog(t, 11.733, 12.1));
  return { p: PAPER_TOP.clone().add(new THREE.Vector3(off * 2.2, off * 1.6, off * 1.5)) };
}

function renderScene(t) {
  // camera
  const C = shotAt(t);
  camera.position.copy(C.p).add(tmp.set(.05 * Math.sin(t * .7), .035 * Math.sin(t * .93 + 1), 0));
  camera.lookAt(C.l);

  // feed scroll, fades as we leave section A
  const scroll = 1.1 * t + 0.9 * E.inOut(prog(t, .45, 1.6)) * 1.5;
  const feedVis = 1 - prog(t, 4.2, 4.6);
  feed.forEach(m => {
    const { col, i } = m.userData, sc = col ? scroll * .82 + (col > 0 ? .6 : 1.2) : scroll;
    const y = ((i * FEED_STRIDE + sc) % FEED_SPAN) - 9.5; m.position.y = y;
    m.material.opacity = feedVis * (col ? .55 : 1) * clamp(1 - Math.abs(y - .3) / 8.5); m.visible = m.material.opacity > .01;
  });
  wall.visible = t < 4.7; floor.visible = t < 4.7; spot.visible = t < 4.7;

  // phone, brackets, pill, slash
  const glowOn = Math.max(1 - prog(t, .35, .55), prog(t, 2.8, 3.0));
  const drop = E.in(prog(t, 4.1, 4.55));
  phone.position.set(0, -drop * 2.5, 0); phone.rotation.z = drop * .35;
  phone.visible = t < 4.6;
  setGlow(phoneEdgeMat, 1.5 * glowOn); phoneEdge.visible = glowOn > .02;
  phoneBody.material.opacity = .35 + .65 * glowOn;
  const brIn = E.back(prog(t, 2.85, 3.1));
  brackets.visible = t < .5 || t > 2.85; brackets.scale.setScalar(t < .5 ? 1 + .4 * E.in(prog(t, .3, .5)) : lerp(1.35, 1, brIn));
  setGlow(brMat, 1.5 * (t < .5 ? 1 - prog(t, .3, .5) : brIn));
  phoneLight.intensity = 6 * glowOn * (1 - drop);
  const pk = E.back(prog(t, 2.94, 3.12)); pill.visible = t > 2.94 && t < 3.75;
  pill.scale.setScalar(Math.max(.001, pk)); pill.position.y = .28 + E.in(prog(t, 3.46, 3.75)) * -1.0; pill.rotation.z = -prog(t, 3.46, 3.75) * .6;
  pill.material.opacity = 1 - prog(t, 3.55, 3.75);
  const sk = prog(t, 3.44, 3.56); slash.visible = t > 3.44 && t < 3.95; slash.scale.x = Math.max(.001, E.out(sk)); setGlow(slash.material, 3 * (1 - prog(t, 3.6, 3.95)));
  sparkA(t, 2.94); sparkB(t, 3.48, .1, .1);

  // brain: pops in, then flies down to sit at the top of section B
  const bIn = E.back(prog(t, 1.46, 1.85)), bMove = E.inOut(prog(t, 4.15, 5.0));
  brain.visible = t > 1.46;
  brain.position.set(0, lerp(1.78, TRACK_Y + 2.25, bMove), lerp(0.1, -0.4, bMove));
  brain.scale.setScalar(Math.max(.001, bIn * lerp(.45, .3, bMove)));
  brain.rotation.set(.25 + .05 * Math.sin(t), t * .45, 0);

  // track
  trackReveal(E.out(prog(t, 4.85, 6.0)));
  grid.visible = t > 4.3; grid.material.opacity = .06 * prog(t, 4.3, 5.2);
  track.updateMatrixWorld();

  // paper
  const pr = E.inOut(prog(t, 7.85, 8.4)); paper.visible = t > 7.85;
  paper.position.y = PAPER_Y - 3.2 * (1 - pr); paper.rotation.x = -1.1 * (1 - pr);
  const blurOut = prog(t, 11.65, 12.0), spin = E.in(prog(t, 11.733, 12.1));
  paper.position.z = .75 + spin * 2.4; paper.position.x = spin * .9; paper.rotation.z = -spin * 2.6; paper.rotation.y = spin * .8;
  drawPaper(E.inOut(prog(t, 9.02, 11.05)), t > 11.12);

  // mascot, headlight, dive trail
  const M = mascotAt(t);
  mascot.position.copy(M.p); mascot.position.y += M.ride ? Math.abs(Math.sin(t * 22)) * .012 : Math.abs(Math.sin(t * 5)) * .015;
  mascot.scale.x = M.tg && M.tg.x > 0 ? -1 : 1;
  headlight.visible = !!M.ride || (t > 4.4 && t < 4.85);
  if (M.ride) headlight.position.copy(M.p).addScaledVector(M.tg, .22).add(tmp.set(0, -.04, .05));
  else headlight.position.copy(M.p).add(tmp.set(0, -.18, .05));
  trail.visible = !!M.dive && M.dive > .08; if (trail.visible) { trail.scale.y = 5.5 * M.dive; trail.position.copy(M.p).add(tmp.set(0, 2.75 * M.dive + .08, -.05)); }

  // dust, grain
  dust.position.y = t * .06; dust.rotation.y = t * .01;
  grain.uniforms.uTime.value = Math.floor(t * 30) * .137;

  renderBloom();
  composer.render();
}

// Sub-frame motion blur (DIAGNOSIS 8): average n renders spread over half a frame (180 degree shutter at 30 fps).
const acc = document.createElement('canvas'); acc.width = W; acc.height = H; document.getElementById('stage').appendChild(acc);
const accG = acc.getContext('2d');
function renderFrame(t, n = 1) {
  for (let i = 0; i < n; i++) {
    const ts = n > 1 ? t + (i / (n - 1) - .5) * (.5 / 30) : t;
    renderScene(ts);
    accG.globalAlpha = 1 / (i + 1); accG.drawImage(renderer.domElement, 0, 0);
  }
  accG.globalAlpha = 1;
  const blurOut = prog(t, 11.65, 12.0);
  document.getElementById('stage').style.filter = `brightness(${(1 - blurOut * .35).toFixed(3)})`;
  document.getElementById('hud').style.filter = `blur(${(blurOut * 10).toFixed(2)}px)`;
  updateHud(t);
}

async function init() {
  for (const [fam, url, weight] of [['Montserrat', 'assets/montserrat-800.woff2', '800'], ['Montserrat', 'assets/montserrat-900.woff2', '900'], ['JB', 'assets/jetbrains-mono.woff2', '100 900']]) {
    const f = new FontFace(fam, `url(${url})`, { weight }); await f.load(); document.fonts.add(f);
  }
  // redraw text textures now that fonts exist
  const pc = pillTex.image.getContext('2d'); pc.clearRect(0, 0, 380, 120);
  pc.fillStyle = 'rgba(14,14,14,.95)'; rr(pc, 6, 6, 368, 108, 54); pc.fill(); pc.strokeStyle = '#fff'; pc.lineWidth = 6; rr(pc, 6, 6, 368, 108, 54); pc.stroke();
  pc.fillStyle = '#fff'; pc.font = '700 54px JB'; pc.textBaseline = 'middle'; pc.fillText('SKIP', 46, 63); pc.fillText('››', 262, 61); pillTex.needsUpdate = true;
  if (THEME) { // HUD in the theme: ink for lit text, ink at lower strength for dim, ground for text on the pill
    const r = document.getElementById('root').style, mixc = a => `color-mix(in srgb, ${THEME.ink} ${a}%, ${THEME.ground})`;
    r.setProperty('--ink', THEME.ink); r.setProperty('--ground', THEME.ground);
    document.body.style.background = THEME.ground;
    const st = document.createElement('style'); st.textContent = `
      #hud, #cap .w { color: var(--ink) }
      #title .ln { text-shadow: 0 0 18px color-mix(in srgb, var(--ink) 30%, transparent), 0 4px 18px color-mix(in srgb, var(--ground) 80%, transparent) }
      #title .ln span { color: ${mixc(42)} } #title .ln span.on { color: var(--ink) }
      #cap .w { text-shadow: 0 3px 14px color-mix(in srgb, var(--ground) 90%, transparent) } #cap .w.next { color: ${mixc(55)} }
      #cap .w.now { background: var(--ink); color: var(--ground); box-shadow: 0 0 18px color-mix(in srgb, var(--ink) 28%, transparent) }
      #cap { background: color-mix(in srgb, var(--ground) 88%, black 12%) }
      #rule { background: ${mixc(16)} } #rule i, #bar .fill, #bar .flag, #bar .flag::after { background: var(--ink); box-shadow: none }
      #bar .flag { color: var(--ground) } #bar .track { background: ${mixc(18)} }
      #bar .knob { border-color: var(--ink); background: var(--ground) }
      #bar .ticks { background: repeating-linear-gradient(90deg, ${mixc(30)} 0 2px, transparent 2px 86px) }
      #bar .time { color: ${mixc(58)} } #bar .name { color: ${mixc(75)} }`;
    document.head.appendChild(st);
  }
  const q = new URLSearchParams(location.search);
  const MB = +(q.get('mb') ?? (q.has('render') ? 5 : 1));
  const render = t => renderFrame(t, MB);
  window.render = render;
  if (q.has('t')) render(+q.get('t'));
  else if (q.has('play')) { const t0 = performance.now(); const loop = () => { render(((performance.now() - t0) / 1000) % 12); requestAnimationFrame(loop); }; loop(); }
  else { // preview: scale the 1080x1920 frame to fit the window
    const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H); document.getElementById('root').style.transform = `scale(${s})`; };
    fit(); addEventListener('resize', fit); render(3.0);
  }
  if (!q.has('render')) { const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H); document.getElementById('root').style.transform = `scale(${s})`; }; fit(); addEventListener('resize', fit); }
  window.ready = true;
}
init();
