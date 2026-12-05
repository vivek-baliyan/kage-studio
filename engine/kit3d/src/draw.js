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
