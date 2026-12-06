// Geometry and texture helpers: canvas textures, rounded outlines, textured planes.
import * as THREE from 'three';

export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

/** A canvas texture. draw(g, w, h) paints it once; keep c/g to repaint, then set tex.needsUpdate. */
export function canvasTex(w, h, draw = () => {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { tex, c, g };
}

export function roundedRectCurve(w, h, r) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return new THREE.CatmullRomCurve3(s.getSpacedPoints(240).slice(0, -1).map(p => new THREE.Vector3(p.x, p.y, 0)), true, 'centripetal');
}

/** A rounded-rectangle tube: the glowing outline of a phone, card or paper. rad is the core thickness. */
export function outline(w, h, r, rad, mat) { return new THREE.Mesh(new THREE.TubeGeometry(roundedRectCurve(w, h, r), 480, rad, 8, true), mat); }

/** An unlit plane showing a texture as drawn (no tone mapping, so print stays print). */
export function texPlane(w, h, tex, opts = {}) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, ...opts }));
}

/**
 * Text drawn into a canvas texture is invisible to the text audit, so place transparent DOM copies where it shows on
 * screen (data-text-role, measured by render/capture.mjs like 2D text). rows: [role, text, x, baselineY, fontPx, align?]
 * in the plane's logical canvas pixels (cw x ch, mapped onto the w x h plane in `group`); `on` may hide a row.
 * The copies are repositioned after every frame through kit.texts.
 */
export function textProxies(kit, group, w, h, cw, ch, rows, on = () => true) {
  let layer = document.getElementById('proxies');
  if (!layer) { layer = document.createElement('div'); layer.id = 'proxies'; layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'; document.getElementById('root').appendChild(layer); }
  const spans = rows.map(([role, text, , , px]) => {
    const s = document.createElement('span'); s.dataset.textRole = role; s.textContent = text;
    s.style.cssText = `position:absolute;white-space:pre;color:transparent;line-height:1;font-family:JB,monospace;font-size:${px}px`;
    layer.appendChild(s); return s;
  });
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), SW = 1080, SH = 1920;
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const toScreen = (v, camera) => { v.project(camera); return [(v.x + 1) / 2 * SW, (1 - v.y) / 2 * SH]; };
  kit.texts.push(camera => {
    group.updateWorldMatrix(true, false);
    const vis = shown(group);
    rows.forEach(([, , x, y, px, align], i) => {
      const s = spans[i];
      if (!vis || !on(i)) { s.style.opacity = 0; return; }
      P.set(-w / 2 + x * w / cw, h / 2 - y * h / ch, 0).applyMatrix4(group.matrixWorld);
      Q.set(-w / 2 + x * w / cw, h / 2 - (y - px) * h / ch, 0).applyMatrix4(group.matrixWorld);
      const [sx, sy] = toScreen(P, camera), [, qy] = toScreen(Q, camera), size = Math.max(1, sy - qy);
      s.style.fontSize = size.toFixed(1) + 'px'; s.style.opacity = 1; s.style.top = (sy - size * .8).toFixed(1) + 'px';
      s.style.left = (sx - (align === 'right' ? s.offsetWidth : align === 'center' ? s.offsetWidth / 2 : 0)).toFixed(1) + 'px';
    });
  });
}
