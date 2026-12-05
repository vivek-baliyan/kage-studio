// The stage: renderer, scene, camera and the finish that makes the look.
//   selective bloom   only materials made with glowMat() glow, with a tight rim (no haze over the frame)
//   theme grade       the scene is built in grey; ?theme= maps grey onto ground→ink and warm pixels onto the accent
//   grain, vignette   light
//   motion blur       each output frame averages n renders over half a frame (a 180° shutter at 30 fps)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { W, H } from './util.js';
import { THEME_NAMES, theme as brandTheme } from '/engine/src/brand.js';

// Channel themes from the brand (channels/thecodeshinobi/brand.json via engine/src/brand.js): ground, ink, and the
// leak colour as accent (warm pixels in the grey scene map onto it). Never write a colour here.
export const THEMES = Object.fromEntries(THEME_NAMES.map(n => { const t = brandTheme(n); return [n, { ground: t.ground, ink: t.ink, accent: t.leak, light: t.light }]; }));

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }';
const hex3 = h => new THREE.Vector3(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

/**
 * opts: theme (a THEMES entry or null), background, fog [near, far], fov, exposure,
 *       bloom { strength, radius }, grain, vignette
 */
export function createStage(opts = {}) {
  const o = { background: 0x0c0c0c, fog: [8.5, 17], fov: 40, exposure: 1.05, bloom: { strength: .3, radius: .05 }, grain: .025, vignette: .75, ...opts };
  const mount = document.getElementById('stage');
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposure;
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(o.background);
  if (o.fog) scene.fog = new THREE.Fog(o.background, o.fog[0], o.fog[1]);
  const camera = new THREE.PerspectiveCamera(o.fov, W / H, 0.1, 100);

  // --- selective bloom: render the glow set alone (everything else black, so it still hides what is behind it)
  const BLOOM = new Set();
  const bloomComposer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }));
  bloomComposer.renderToScreen = false;
  bloomComposer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), o.bloom.strength, o.bloom.radius, 0.0);
  bloomComposer.addPass(bloom);

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const mix = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tBloom: { value: null } }, vertexShader: VERT,
    fragmentShader: 'uniform sampler2D tDiffuse, tBloom; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tDiffuse, vUv) + vec4(texture2D(tBloom, vUv).rgb, 0.); }',
  });
  mix.uniforms.tBloom.value = bloomComposer.renderTarget2.texture; // after construction: ShaderPass drops render-target textures when it clones uniforms
  composer.addPass(mix);
  composer.addPass(new OutputPass());
  if (o.theme) {
    composer.addPass(new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uG: { value: hex3(o.theme.ground) }, uI: { value: hex3(o.theme.ink) }, uA: { value: hex3(o.theme.accent) } },
      vertexShader: VERT,
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uG, uI, uA; varying vec2 vUv;
        void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
          float l = clamp(dot(c, vec3(.2126,.7152,.0722)), 0., 1.);
          vec3 base = mix(uG, uI, clamp((l - .045) / .955, 0., 1.));
          float chroma = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
          float warm = smoothstep(.12, .3, chroma) * step(c.b, c.r);
          vec3 acc = mix(uG, uA, clamp(l * 1.9, 0., 1.)) + max(l - .6, 0.) * (uI - uG) * .5;
          gl_FragColor = vec4(mix(base, acc, warm), 1.); }`,
    }));
  }
  const grain = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: o.grain }, uVig: { value: o.vignette } }, vertexShader: VERT,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uGrain, uVig; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime * 7.31) * 43758.5453); }
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - .5; d.y *= 1.25;
        c.rgb *= mix(uVig, 1., smoothstep(.8, .2, length(d)));
        c.rgb += (h(floor(vUv * vec2(1080., 1920.) / 1.5)) - .5) * uGrain;
        gl_FragColor = c; }`,
  });
  composer.addPass(grain);

  const darkMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const swapped = [];
  function renderBloom() {
    const bg = scene.background; scene.background = null;
    scene.traverse(x => {
      if (!x.visible) return;
      if (x.isLineSegments2 || x.isLine || x.isPoints) { x.visible = false; swapped.push([x, null]); }
      else if (x.isMesh && !BLOOM.has(x.material)) { swapped.push([x, x.material]); x.material = darkMat; }
    });
    bloomComposer.render();
    for (const [x, m] of swapped) { if (m) x.material = m; else x.visible = true; }
    swapped.length = 0; scene.background = bg;
  }

  // --- motion blur: running average of sub-frames on a 2D canvas laid over the WebGL one
  const acc = document.createElement('canvas'); acc.width = W; acc.height = H; mount.appendChild(acc);
  const accG = acc.getContext('2d');

  /** Frame-level effects a scene may set from its update: dims the stage, blurs the HUD. */
  const fx = { brightness: 1, hudBlur: 0 };

  return {
    THREE, scene, camera, renderer, BLOOM, fx, bloom,
    /** A flat colour that glows when k > 1. glow=false keeps it out of the bloom (crisp, no rim). */
    glowMat(k, glow = true) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) }); if (glow) BLOOM.add(m); return m; },
    setGlow(m, k) { m.color.setScalar(k); },
    /** Draw output frame t: update(ts) poses the world for each sub-frame time ts. */
    frame(t, update, samples = 1) {
      for (let i = 0; i < samples; i++) {
        const ts = samples > 1 ? t + (i / (samples - 1) - .5) * (.5 / 30) : t;
        grain.uniforms.uTime.value = Math.floor(ts * 30) * .137; // per sample: averaging seeds keeps the grain fine
        update(ts);
        renderBloom(); composer.render();
        accG.globalAlpha = 1 / (i + 1); accG.drawImage(renderer.domElement, 0, 0);
      }
      accG.globalAlpha = 1;
      mount.style.filter = fx.brightness === 1 ? '' : `brightness(${fx.brightness.toFixed(3)})`;
      document.getElementById('hud').style.filter = fx.hudBlur ? `blur(${fx.hudBlur.toFixed(2)}px)` : '';
    },
  };
}
