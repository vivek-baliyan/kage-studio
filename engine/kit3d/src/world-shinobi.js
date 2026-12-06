// TheCodeShinobi world layout for 3D Shorts: where each prop of props-shinobi.js stands (PLACES) and a camera frame for
// each (STATIONS, { look, from } for the cam.js presets). Pure, so the engine (validate) and the page compile the same
// plan. A scene3d.js meta function gets these as `stations`; meta.stations adds or overrides frames.
// The world: the Workbench sits on a desk top at y = 0, centred on the origin, the camera looks from +z. It is packed
// narrow (about 3.7 units wide) because the frame is vertical. Close frames put their object at about 60 % of the width
// (fov 40: the frame is 0.41 × distance wide).
export const PLACES = {
  laptop: [-.95, 0, .5], cabinet: [.95, 0, -.3], printer: [0, 0, -1.3], wall: [-1.6, 0, -1.6],
  key: [0, .62, 1.45], shuriken: [0, .7, 1.45], ring: [0, 1.9, -.1], evidence: [3.9, .95, .4],
};
const add = (a, b) => a.map((v, i) => +(v + b[i]).toFixed(3));
/** Camera frames for meta.stations: spread them in (stations: { ...STATIONS, mine: {...} }) or pick a few. */
export const STATIONS = {
  desk: { look: [0, .55, -.3], from: [0, 3.4, 9.6] },
  laptop: { look: add(PLACES.laptop, [0, .4, 0]), from: add(PLACES.laptop, [.4, 1.4, 3.8]) },
  cabinet: { look: add(PLACES.cabinet, [0, .56, 0]), from: add(PLACES.cabinet, [-.4, 1.2, 4.0]) },
  tests: { look: add(PLACES.cabinet, [0, .92, .3]), from: add(PLACES.cabinet, [-.3, 1.5, 3.3]) },
  app: { look: add(PLACES.cabinet, [0, .56, .3]), from: add(PLACES.cabinet, [-.3, 1.1, 3.3]) },
  secrets: { look: add(PLACES.cabinet, [0, .2, .3]), from: add(PLACES.cabinet, [-.3, .8, 3.3]) },
  printer: { look: add(PLACES.printer, [0, .45, .3]), from: add(PLACES.printer, [.3, 1.5, 4.3]) },
  wall: { look: add(PLACES.wall, [0, .9, 0]), from: add(PLACES.wall, [.9, 1.5, 5.0]) },
  key: { look: PLACES.key, from: add(PLACES.key, [0, .3, 3.4]) },
  shuriken: { look: PLACES.shuriken, from: add(PLACES.shuriken, [0, .15, 2.0]) },
  ring: { look: add(PLACES.ring, [0, -.7, 0]), from: add(PLACES.ring, [.3, .1, 5.2]) },
  // the evidence card fills the safe box width from here (kit.evidence places itself at PLACES.evidence)
  evidence: { look: PLACES.evidence, from: add(PLACES.evidence, [0, 0, 2.55]) },
};
