// Ketigadu and Bangarakka. Run: node src/styles/tholu/figure-gen/jesters.mjs && node src/styles/tholu/build-figures.mjs
// Studied (not traced) from the ACM Andhra clown 1930-60, ACM Rama, Horniman Rama and Sita: see engine/docs/reference/tholu-bommalata.md.
import { Part, T, figure, dark, light, circle, C } from './lib.mjs';

const { Y, RED, CRIM, GRN, IND, BLK } = C;
const SH = [8, -124], EL = [12, -52], WR = [15, 14];  // arm drawing frame; ARM_N/ARM_F shift it to each shoulder
const ARM_N = [16, 2], ARM_F = [-62, 6];
const HIP = [14, 24], KNEE = [20, 150], ANK = [22, 276];
// arms are drawn in the SH frame, then stretched about the shoulder (long, chunky museum arms) and shifted to each shoulder
const armT = (pts, dx, dy) => pts.map(([x, y, c]) => { const q = [SH[0] + (x - SH[0]) * 1.12 + dx, SH[1] + (y - SH[1]) * 1.2 + dy]; return c ? [...q, c] : q; });
const armPins = (palm) => ({ 'upper-arm-near': armT([SH], ...ARM_N)[0], 'forearm-near': armT([EL], ...ARM_N)[0], 'hand-near': palm,
  'upper-arm-far': armT([SH], ...ARM_F)[0], 'forearm-far': armT([EL], ...ARM_F)[0] });
const jewel = [{ w: 3, c: Y, orn: 'dots' }, { w: 4.5, c: RED, orn: 'beads' }, { w: 3, c: Y, orn: 'dots' }];
const hem = [{ w: 3.5, c: Y, orn: 'dots' }, { w: 6, c: RED, orn: 'zig' }, { w: 4.5, c: Y, orn: 'petal' }];

// shared arm: upper arm (with optional sleeve), forearm with bangles and a big hand
function arm(fig, side, dx, dy, skin, o) {
  const t = (p) => armT(p, dx, dy), [[sx, sy]] = t([SH]), [[ex, ey]] = t([EL]), [[wx, wy]] = t([WR]);
  const ua = new Part(fig, `upper-arm-${side}`);
  const uaC = ua.region(t([[-8, -126], [-4, -138], [8, -142], [20, -138], [25, -126], [24, -108], [22, -86], [22, -66], [20, -50], [12, -45], [4, -49], [2, -66], [0, -88], [-6, -110]]), skin, { sw: 2.6 });
  if (o.sleeve) {
    const sl = ua.region(t([[-8, -126], [-4, -138], [8, -142], [20, -138], [25, -126], [24, -108], [23, -92], [-1, -90], [-5, -110]]), o.sleeve, { sw: 1.6, clip: uaC });
    ua.field(t([[-6, -134], [22, -134], [22, -98], [0, -98]]), { gap: 6.5, r: 0.85, m: 2, clip: sl });
    ua.border(t([[-2, -92], [24, -94]]), [{ w: 3, c: Y, orn: 'dots' }, { w: 4, c: GRN, orn: 'petal' }], uaC);
  } else {
    ua.border(t([[-5, -104], [25, -102]]), jewel, uaC);
    ua.paint(t([[4, -93], [16, -93], [10, -80]]), Y, { clip: uaC }).line(t([[4, -93], [10, -80], [16, -93]]), 1).dot(...t([[10, -88]])[0], 1.1);
    for (const y of [-74, -69, -64]) ua.hole(t([[3, y], [17, y - 1], [17, y + 1.4], [3, y + 2]]));  // vibhuti stripes
  }
  ua.row(t([[-2, -110], [2, -84], [5, -62]]), 5, 0.9).row(t([[20, -110], [19, -84], [18, -62]]), 5, 0.9);
  ua.disc(sx, sy, 16, o.sleeve ?? skin);
  const fa = new Part(fig, `forearm-${side}`);
  const faC = fa.region(t([[1, -56], [5, -63], [16, -64], [23, -56], [23, -38], [22, -16], [21, 2], [22, 17], [8, 17], [8, 2], [4, -20], [1, -40]]), skin, { sw: 2.6 });
  fa.row(t([[4, -40], [7, -16], [9, 0]]), 5, 0.9).row(t([[20, -40], [20, -16]]), 5, 0.9);
  fa.border(t([[5, -10], [23, -12]]), o.bangles, faC);
  fa.disc(ex, ey, 12, skin);
  const h = fa.hand(wx, wy + 1, -0.12, 1.3, skin, Y);
  return [ua, fa, h.palm];
}

function ketigadu() {
  const F = 'ketigadu', SK = '#a03a16', SKF = dark(SK, 0.3), PATE = '#4f1e0c', TONGUE = '#e2475e';
  const head = new Part(F, 'head', '0 -12');
  const hc = head.region([[-12, -130], [-16, -150], [-24, -166], [-36, -186], [-44, -212], [-42, -238], [-30, -260], [-8, -274], [16, -277], [38, -268], [52, -252], [58, -234],
    [62, -218, 'c'], [66, -210], [80, -204], [96, -199], [110, -194], [118, -186], [116, -176], [108, -171], [96, -172], [88, -171, 'c'], [86, -164], [92, -160, 'c'], [104, -154],
    [112, -146], [110, -138], [102, -136], [92, -142, 'c'], [88, -138], [84, -128], [72, -120], [54, -121], [38, -128], [28, -130], [24, -124], [16, -122], [0, -122], [-10, -126]], SK, { sw: 3 });
  // bald brown pate, cropped hair at the nape, clown-red nose, lolling tongue
  const pc = head.region([[-44, -212], [-42, -238], [-30, -260], [-8, -274], [16, -277], [38, -268], [52, -252], [57, -238], [42, -244], [22, -248], [2, -244], [-14, -234], [-26, -220], [-36, -208]], PATE, { sw: 1.4, clip: hc });
  const hair = head.region([[-44, -212], [-36, -208], [-28, -196], [-24, -178], [-26, -160], [-36, -184]], BLK, { sw: 1.2, wash: false, clip: hc });
  head.field([[-44, -212], [-36, -208], [-28, -196], [-24, -178], [-26, -160], [-36, -184]], { gap: 4.5, r: 0.7, m: 1.5, clip: hair });
  head.row([[-38, -226], [-24, -244], [0, -258], [26, -258], [46, -248]], 5, 0.9, { clip: pc });
  for (const [y, w] of [[-252, 0], [-259, 2], [-266, 4]]) head.hole([[2 - w, y], [40 + w, y - 2], [40 + w, y + 1.6], [2 - w, y + 2.2]], { clip: pc });  // vibhuti
  head.paint(circle(22, -244, 2.6, 8), RED, { clip: pc });
  const nc = head.region([[62, -216], [66, -210], [80, -204], [96, -199], [110, -194], [118, -186], [116, -176], [108, -171], [96, -172], [88, -171], [80, -178], [70, -192], [62, -206]], RED, { sw: 1.6, clip: hc });
  head.row([[68, -204], [84, -198], [100, -193], [110, -188]], 4.5, 0.9, { clip: nc }).line([[104, -180], [98, -176], [101, -172]], 1.3);
  head.region([[86, -164], [92, -160], [104, -154], [112, -146], [110, -138], [102, -136], [92, -142], [86, -150]], TONGUE, { sw: 1.6 });
  head.line([[92, -156], [102, -148], [106, -140]], 0.9);
  head.solid([[84, -167], [92, -161], [97, -156], [91, -150], [88, -143], [84, -146], [80, -156]]);
  head.hole([[84, -166], [89, -164], [88, -160], [84, -161]], { layer: 'top' }).hole([[89, -163], [93, -160], [91, -157], [88, -159]], { layer: 'top' });
  // moustache sweeping back and curling up; stubble perforation on cheek and chin
  head.solid([[92, -170], [80, -166], [66, -166], [54, -172], [46, -184], [48, -196], [56, -199], [54, -190], [58, -180], [70, -174], [88, -175]], { amp: 0.8 });
  head.hole([[60, -173], [70, -170], [64, -168]], { layer: 'top' });
  const beard = head.region([[30, -190], [44, -178], [58, -164], [76, -150], [86, -136], [80, -124], [60, -120], [40, -127], [26, -140], [22, -166]], dark(SK, 0.35), { sw: 1, ink: false, clip: hc });
  head.field([[30, -190], [44, -178], [58, -164], [76, -150], [86, -136], [80, -124], [60, -120], [40, -127], [26, -140], [22, -166]], { gap: 4.6, r: 0.7, m: 2, clip: beard, jit: 0.25 });
  head.line([[66, -196], [60, -178], [64, -160]], 1.4).line([[80, -132], [70, -126]], 1.1);
  // long almond eye with kohl flick, bushy brow, forehead lines
  const eye = [[30, -214, 'c'], [38, -222], [50, -225], [60, -218, 'c'], [50, -210], [38, -209]];
  head.hole(eye, { layer: 'holes' });
  head.solid(circle(48, -217, 4.6, 10), { layer: 'top', amp: 0.2, step: 1 }).dot(49.5, -218.5, 1.2, 'top');
  head.line([[31, -214], [38, -223], [50, -226], [61, -218]], 2.2, false, 'top').line([[31, -213], [40, -208.5], [50, -209.5], [60, -217]], 1.2, false, 'top');
  head.line([[31, -214], [22, -211], [14, -208]], 1.8, false, 'top');
  head.solid([[22, -226], [34, -237], [52, -240], [66, -231], [58, -230], [48, -233], [36, -231], [26, -222]], { amp: 0.5 });
  head.row([[32, -233], [44, -235.5], [56, -233]], 4, 0.8, { layer: 'top' });
  head.line([[10, -234], [26, -238], [44, -240]], 0.9).line([[14, -228], [26, -231]], 0.8);
  // ear with gold hoop
  head.region([[0, -212], [-12, -212], [-20, -200], [-16, -186], [-6, -180], [2, -190]], SK, { sw: 1.8 });
  head.line([[-4, -206], [-12, -200], [-10, -190], [-4, -188]], 1.1);
  head.beads(circle(-10, -170, 8, 18).concat([[-2, -170]]), 3.6, 1.8, Y, { layer: 'top' });
  head.row([[-34, -232], [-38, -206], [-30, -176]], 5, 0.9, { clip: hc });
  // shikha tuft with a flower knot
  head.solid([[-18, -268], [-30, -282], [-46, -292], [-62, -290], [-68, -280], [-60, -272], [-54, -282], [-44, -283], [-32, -273], [-22, -262]], { amp: 0.7 });
  head.row([[-28, -278], [-44, -287], [-58, -285]], 4.5, 0.8, { layer: 'top' });
  head.flower(-18, -268, 4.5, Y);
  head.disc(6, -146, 5, SK, { ring: false });  // neck knot

  const torso = new Part(F, 'torso');
  const tc = torso.region([[-16, -146], [20, -146], [28, -138], [42, -122], [56, -104], [76, -86], [100, -62], [118, -36], [124, -10], [116, 8], [98, 14], [60, 8], [20, 2],
    [-20, -4], [-54, -10], [-58, -40], [-52, -80], [-52, -110], [-44, -132], [-30, -142]], SK, { sw: 3 });
  torso.row([[34, -130], [50, -110], [72, -90], [96, -66], [112, -40], [116, -14]], 5, 1).row([[40, -128], [56, -108], [78, -88], [101, -62]], 5, 0.8);
  torso.row([[-44, -124], [-46, -90], [-50, -50], [-50, -18]], 5, 1);
  torso.row([[-28, -104], [-8, -92], [12, -96]], 4.5, 0.9).row([[44, -60], [66, -36], [86, -14]], 5, 0.9);  // chest and belly folds
  // punched rib arcs and a rosette vine down the back, so no skin field stays plain
  for (const y of [-52, -38, -24]) torso.row([[-44, y - 6], [-28, y], [-8, y - 2], [10, y - 10]], 4.2, 0.85, { clip: tc });
  for (const [x, y] of [[-36, -112], [-40, -82], [-30, -66], [-12, -40], [20, -50], [30, -80]]) torso.rosette(x, y, 4.6, 6, 'holes', tc);
  torso.line([[56, -44], [80, -24], [104, 0]], 1.2);
  // belly medallion around the navel, punched sacred thread, mock namam on the chest
  torso.line([[82, -24], [86, -27], [88, -22], [84, -19]], 1.1);
  torso.row(circle(85, -23, 9, 20), 3.5, 0.9, { closed: true }).row(circle(85, -23, 16, 30), 5, 1.1, { closed: true });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI; torso.rosette(85 + 23 * Math.cos(a), -23 + 23 * Math.sin(a), 3.6, 5, 'holes', tc); }
  torso.row([[-38, -136], [0, -100], [40, -66], [80, -36], [116, -14]], 3.4, 1, { clip: tc }).row([[-35, -139], [3, -103], [43, -69], [83, -39], [118, -17]], 3.4, 0.8, { clip: tc });
  torso.row([[-14, -74], [-12, -60], [-4, -54], [4, -60], [6, -74]], 3.5, 1.1);
  torso.paint([[-6, -72], [-2, -72], [-3, -58], [-5, -58]], RED);
  // necklaces: jewelled collar, rudraksha mala with a pendant
  torso.border([[-38, -134], [-26, -114], [-8, -104], [10, -107], [24, -124], [30, -138]], jewel, tc);
  torso.beads([[-42, -126], [-34, -96], [-14, -80], [8, -82], [24, -100], [34, -124]], 5.2, 2.5, '#5c1a0c', { clip: tc });
  torso.region([[-12, -92], [-4, -92], [0, -84], [-8, -74], [-16, -84]], Y, { sw: 1.2 });
  torso.rosette(-8, -85, 4.5, 5, 'top');
  // indigo dhoti with red checks, painted flowers, perforated field, a three-band hem and a green waist sash
  const dh = [[-58, -12], [-20, -6], [20, 0], [60, 6], [98, 12], [110, 16], [108, 34], [80, 40], [46, 46], [10, 48], [-24, 48], [-50, 42], [-64, 24], [-62, 4]];
  const dc = torso.region(dh, IND, { sw: 2.6 });
  let chk = '';
  for (let k = -120; k < 200; k += 13) chk += `M${k} -20L${k + 70} 60M${k + 70} -20L${k} 60`;
  torso.put('dye', `<path class="fill" fill="none" stroke="${RED}" stroke-width="1.6" d="${chk}"/>`, dc);
  for (const [x, y] of [[-40, 22], [-14, 30], [12, 24], [38, 32], [64, 26], [88, 28], [-28, 8], [24, 12], [76, 18]]) torso.flower(x, y, 4, Y, dc);
  torso.field(dh, { gap: 6.5, r: 0.85, m: 3, clip: dc });
  torso.border([[108, 32], [80, 38], [46, 44], [10, 46], [-24, 46], [-52, 40], [-64, 24]], hem, dc);
  torso.border([[-62, -12], [-20, -6], [20, 0], [60, 6], [100, 12], [112, 14]], [{ w: 3, c: Y, orn: 'dots' }, { w: 7, c: GRN, orn: 'petal' }, { w: 3, c: Y, orn: 'dots' }], dc);
  const sash = torso.region([[96, 12], [110, 14], [114, 34], [112, 56], [104, 62], [98, 50], [100, 30]], GRN, { sw: 1.8 });
  torso.band([[112, 52], [100, 56]], 4, Y, { clip: sash, orn: 'dots', gap: 3.5 }).row([[104, 20], [106, 46]], 4, 0.9, { clip: sash });

  const [uaN, faN, palm] = arm(F, 'near', ...ARM_N, SK, { bangles: [{ w: 3, c: Y, orn: 'dots' }, { w: 3, c: RED, orn: 'tick' }, { w: 3, c: GRN, orn: 'dots' }, { w: 3, c: Y, orn: 'tick' }] });
  const [uaF, faF] = arm(F, 'far', ...ARM_F, SKF, { bangles: [{ w: 3, c: Y, orn: 'dots' }, { w: 3, c: RED, orn: 'tick' }, { w: 3, c: GRN, orn: 'dots' }] });

  const leg = (side, dx, skin, cloth) => {
    const t = (p) => T(p, dx);
    const th = new Part(F, `thigh-${side}`);
    const bare = th.region(t([[6, 90], [34, 92], [36, 120], [36, 146], [28, 162], [10, 162], [4, 130]]), skin, { sw: 2.6 });
    th.row(t([[8, 104], [8, 150]]), 5, 0.9, { clip: bare }).row(t([[32, 104], [32, 146]]), 5, 0.9, { clip: bare });
    const flap = t([[-12, 14], [36, 16], [44, 40], [46, 70], [46, 96], [28, 102], [2, 100], [-8, 80], [-10, 48]]);
    const fc = th.region(flap, cloth, { sw: 2.6 });
    let chk = '';
    for (let k = -60; k < 80; k += 13) chk += `M${k + dx} 10L${k + dx + 70} 110M${k + dx + 70} 10L${k + dx} 110`;
    th.put('dye', `<path class="fill" fill="none" stroke="${RED}" stroke-width="1.6" d="${chk}"/>`, fc);
    for (const [x, y] of [[4, 40], [30, 36], [18, 62], [34, 82], [-2, 74]]) th.flower(x + dx, y, 4, Y, fc);
    th.field(flap, { gap: 6.5, r: 0.85, m: 3, clip: fc });
    th.border(t([[48, 92], [28, 100], [2, 98], [-10, 82]]), hem, fc);
    th.disc(HIP[0] + dx, HIP[1], 14, cloth);
    const sh = new Part(F, `shin-${side}`);
    const sc = sh.region(t([[8, 140], [32, 140], [36, 160], [34, 200], [30, 236], [31, 256], [48, 262], [70, 268], [84, 275], [88, 283], [82, 290], [40, 292], [10, 290],
      [4, 278], [8, 258], [6, 236], [-1, 200], [2, 166]]), skin, { sw: 2.6 });
    sh.row(t([[4, 170], [3, 204], [8, 232]]), 5, 0.9, { clip: sc }).row(t([[31, 170], [30, 204], [27, 230]]), 5, 0.9, { clip: sc });
    sh.border(t([[5, 238], [32, 236]]), jewel, sc).beads(t([[8, 254], [31, 253]]), 4.2, 2, Y);
    for (const x of [58, 66, 74]) sh.line(t([[x, 291], [x + 4, 284]]), 0.9);
    sh.line(t([[80, 282], [84, 286]]), 0.8).band(t([[66, 279], [72, 285]]), 2.4, Y, { clip: sc, orn: 'dots', gap: 3, sw: 0.7 });
    sh.disc(KNEE[0] + dx, KNEE[1], 11, skin);
    return [th, sh];
  };
  const [thN, shN] = leg('near', 0, SK, IND), [thF, shF] = leg('far', -18, SKF, dark(IND, 0.25));
  figure('ketigadu.svg', 'Ketigadu', [torso, head, uaN, faN, uaF, faF, thN, shN, thF, shF], {
    torso: [0, 0], head: [6, -158], ...armPins(palm),
    'thigh-near': HIP, 'shin-near': KNEE, 'foot-near': ANK, 'thigh-far': [HIP[0] - 18, HIP[1]], 'shin-far': [KNEE[0] - 18, KNEE[1]],
  });
}

function bangarakka() {
  const F = 'bangarakka', SK = '#e48d2a', SKF = dark(SK, 0.22), SAR = '#1e8a48', SARF = dark(SAR, 0.25), BL = CRIM;
  const head = new Part(F, 'head', '0 -12');
  const hc = head.region([[-14, -126], [-18, -150], [-26, -176], [-32, -206], [-28, -236], [-14, -258], [8, -270], [32, -266], [48, -252], [56, -234], [60, -220, 'c'],
    [66, -210], [78, -196], [92, -180], [100, -166], [98, -154], [88, -150], [80, -156, 'c'], [78, -150], [83, -145], [80, -138], [72, -134], [75, -126], [66, -116],
    [52, -112], [40, -116], [30, -122], [26, -118], [20, -114], [4, -114], [-10, -118]], SK, { sw: 3 });
  head.rosette(36, -176, 5, 6, 'holes', hc);
  // hair: crown, bun with jasmine and a flower, plait down the back; strands punched as lace
  const hair = [[-14, -258], [8, -270], [32, -266], [48, -252], [55, -240], [40, -247], [24, -249], [8, -242], [-2, -228], [-4, -208], [-10, -190], [-12, -168], [-17, -150], [-26, -176], [-32, -206], [-28, -236]];
  const hcl = head.region(hair, BLK, { sw: 1.6, wash: false });
  for (let k = 0; k < 4; k++) head.row([[-24 + k * 4, -236 + k * 6], [-6 + k * 5, -256 + k * 4], [20, -262 + k * 4], [44, -252 + k * 2]], 4.2, 0.8, { clip: hcl });
  head.row([[-26, -212], [-14, -214], [-6, -196]], 4.2, 0.8, { clip: hcl }).row([[-28, -190], [-16, -186], [-14, -166]], 4.2, 0.8, { clip: hcl });
  const bun = head.region([[-22, -216], [-40, -226], [-58, -218], [-66, -198], [-58, -178], [-40, -172], [-24, -182]], BLK, { sw: 1.8, wash: false });
  head.row(circle(-43, -198, 16, 18), 3.6, 1.3, { closed: true, clip: bun }).row(circle(-43, -198, 10, 14), 4, 0.8, { closed: true, clip: bun });
  head.flower(-43, -198, 6, RED);
  const pl = head.region([[-50, -176], [-34, -176], [-30, -150], [-30, -120], [-34, -96], [-42, -90], [-50, -96], [-52, -124], [-52, -150]], BLK, { sw: 1.8, wash: false });
  for (let y = -170; y < -96; y += 9) head.row([[-49, y], [-41, y + 6], [-32, y]], 3.2, 0.8, { clip: pl });
  head.region([[-46, -92], [-38, -92], [-34, -70], [-42, -62], [-50, -70]], RED, { sw: 1.4 });
  head.band([[-48, -84], [-36, -84]], 3, Y, { orn: 'dots', gap: 3, sw: 0.7 });
  // parting ornament and forehead pendant
  head.beads([[-20, -252], [0, -264], [24, -262], [44, -250]], 4.2, 1.7, Y);
  head.region([[46, -248], [52, -248], [53, -240], [49, -236], [45, -240]], Y, { sw: 1 });
  head.dot(49, -242, 1.1, 'top');
  // face: long kohl eye, arched brow, bindi, drooping nose with a huge nath, buck teeth, sagging chin
  const eye = [[30, -212, 'c'], [38, -220], [50, -222], [59, -214, 'c'], [49, -207], [38, -206]];
  head.hole(eye);
  head.solid(circle(47, -214, 4.3, 10), { layer: 'top', amp: 0.2, step: 1 }).dot(48.5, -215.5, 1.1, 'top');
  head.line([[31, -212], [38, -221], [50, -223], [60, -214]], 2, false, 'top').line([[31, -211], [40, -206], [50, -207], [59, -213]], 1.1, false, 'top');
  head.line([[31, -212], [22, -209], [12, -207]], 1.7, false, 'top');
  head.line([[22, -226], [40, -235], [58, -229]], 1.9);
  head.paint(circle(55, -238, 2.6, 8), RED).row(circle(55, -238, 4.6, 10), 2.8, 0.6, { closed: true });
  head.line([[66, -206], [80, -190], [90, -176]], 1).line([[84, -160], [90, -156], [86, -152]], 1.2);
  head.line([[62, -186], [58, -168], [66, -150]], 1.2).line([[74, -128], [62, -122], [52, -124]], 1).line([[70, -138], [64, -136]], 0.9);
  head.paint([[76, -153], [84, -150], [83, -146], [77, -148]], RED);
  head.hole([[79, -149], [83, -147.5], [82.5, -142], [79, -143]], { layer: 'top' }).hole([[83.5, -147], [86, -145], [85, -141], [83, -141.5]], { layer: 'top' });
  head.paint([[76, -140], [81, -139], [79, -135], [74, -136]], RED);
  head.beads(circle(86, -150, 13, 30).slice(4, 28), 4.2, 1.9, Y, { layer: 'top' });
  head.beads([[82, -163], [60, -172], [36, -182], [10, -186]], 4.4, 1.1, Y, { layer: 'top' });
  head.dot(86, -134, 2.2, 'top');
  // ear with a jhumka
  head.region([[2, -210], [-10, -210], [-16, -198], [-12, -184], [-2, -180], [4, -190]], SK, { sw: 1.8 });
  head.line([[-2, -204], [-10, -198], [-8, -188]], 1);
  head.flower(-4, -180, 3.2, Y);
  const jh = head.region([[-8, -176], [0, -176], [8, -160], [4, -154], [-12, -154], [-16, -160]], Y, { sw: 1.4 });
  head.row([[-12, -158], [-4, -158], [4, -158]], 3.4, 0.9, { clip: jh }).row([[-4, -171], [-4, -164]], 3, 0.8, { clip: jh });
  head.beads([[-14, -150], [-4, -149], [6, -150]], 4, 1.4, '#f4e6c4', { layer: 'top' });
  head.row([[20, -150], [34, -132], [54, -118], [68, -120]], 4, 0.8, { clip: hc }).row([[14, -190], [8, -170], [12, -150]], 4.2, 0.8, { clip: hc });
  head.disc(6, -140, 5, SK, { ring: false });  // neck knot

  const torso = new Part(F, 'torso');
  const tc = torso.region([[-16, -146], [20, -146], [30, -136], [48, -122], [66, -108], [80, -88], [84, -62], [96, -30], [102, 0], [92, 10], [60, 6], [20, 0], [-20, -4],
    [-52, -8], [-54, -40], [-50, -76], [-48, -104], [-42, -128], [-30, -140]], SK, { sw: 3 });
  torso.row([[72, -56], [90, -30], [96, -8]], 5, 1).row([[-46, -64], [-50, -34], [-48, -14]], 5, 1);
  torso.line([[60, -38], [78, -24], [90, -6]], 1.1).line([[74, -26], [77, -29], [79, -24]], 1);
  torso.row(circle(76, -26, 7, 14), 3.4, 0.8, { closed: true });
  torso.row(circle(76, -26, 13, 26), 4.4, 1, { closed: true });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI; torso.rosette(76 + 19 * Math.cos(a), -26 + 19 * Math.sin(a), 3.4, 5, 'holes', tc); }
  for (const y of [-46, -32, -18]) torso.row([[-46, y - 4], [-24, y + 2], [0, y], [30, y - 4], [50, y - 12]], 4.2, 0.85, { clip: tc });
  const blouse = [[-42, -128], [-30, -138], [-18, -134], [-6, -120], [6, -114], [18, -122], [26, -136], [40, -126], [60, -112], [78, -92], [80, -72], [66, -60], [40, -58], [10, -62], [-30, -68], [-48, -72], [-48, -104]];
  const bc = torso.region(blouse, BL, { sw: 2.6 });
  for (const [x, y] of [[-34, -110], [-12, -96], [14, -100], [40, -104], [60, -88], [-28, -84], [2, -78], [32, -80], [-44, -94]]) torso.flower(x, y, 3.6, Y, bc);
  torso.field(blouse, { gap: 6.5, r: 0.85, m: 3, clip: bc });
  torso.border([[-30, -137], [-16, -129], [-4, -117], [8, -111], [20, -121], [27, -134]], [{ w: 3, c: Y, orn: 'dots' }, { w: 4, c: GRN, orn: 'petal' }], bc);
  torso.border([[80, -72], [66, -60], [40, -58], [10, -62], [-30, -68], [-48, -72]], [{ w: 3, c: Y, orn: 'dots' }, { w: 5, c: GRN, orn: 'petal' }, { w: 3, c: Y, orn: 'tick' }], bc);
  torso.beads([[-24, -140], [-12, -126], [4, -120], [18, -128], [24, -140]], 4.4, 2.2, Y, { clip: tc });
  torso.beads([[-32, -132], [-18, -108], [4, -100], [22, -112], [30, -130]], 5, 2.4, RED, { clip: tc });
  torso.region([[0, -100], [8, -100], [10, -90], [4, -82], [-2, -90]], Y, { sw: 1.2 });
  torso.dot(4, -92, 1.4, 'top');
  torso.beads([[-50, -10], [-20, -6], [20, -1], [60, 4], [94, 8]], 4.4, 1.8, Y);
  // pallu over the shoulder and down the back: dotted green with a broad three-band border
  const pallu = [[-34, -142], [-6, -138], [-12, -112], [-26, -66], [-38, -16], [-52, 30], [-82, 36], [-84, 6], [-70, -56], [-54, -112]];
  const pc = torso.region(pallu, SAR, { sw: 2.6 });
  torso.field(pallu, { gap: 6, r: 0.85, m: 3, ros: 22, rosR: 4.2, clip: pc });
  torso.border([[-82, 36], [-84, 6], [-70, -56], [-54, -112], [-38, -142]], hem, pc).border([[-52, 30], [-84, 36]], hem, pc);
  // hip wrap: dotted saree, waist band, tucked pleats
  const hip = [[-52, -8], [-20, -4], [20, 0], [60, 6], [92, 10], [98, 24], [84, 40], [50, 48], [10, 50], [-30, 48], [-58, 36], [-66, 16]];
  const sc = torso.region(hip, SAR, { sw: 2.6 });
  torso.field(hip, { gap: 6, r: 0.85, m: 3, ros: 22, rosR: 4.2, clip: sc });
  torso.border([[-56, -8], [-20, -4], [20, 0], [60, 6], [96, 10]], [{ w: 3, c: Y, orn: 'dots' }, { w: 5, c: RED, orn: 'zig' }], sc);
  for (let x = 62; x < 96; x += 8) torso.band([[x, 8], [x + 3, 46]], 4, x % 16 ? Y : IND, { clip: sc, orn: 'dots', gap: 4, sw: 0.8 });
  torso.border([[96, 36], [50, 46], [10, 48], [-30, 46], [-60, 34]], [{ w: 3, c: Y, orn: 'dots' }, { w: 4, c: RED, orn: 'petal' }], sc);

  const bang = [{ w: 2.6, c: RED, orn: 'dots' }, { w: 2.6, c: GRN, orn: 'tick' }, { w: 2.6, c: Y, orn: 'dots' }, { w: 2.6, c: RED, orn: 'tick' }, { w: 2.6, c: Y, orn: 'dots' }];
  const [uaN, faN, palm] = arm(F, 'near', ...ARM_N, SK, { sleeve: BL, bangles: bang });
  const [uaF, faF] = arm(F, 'far', ...ARM_F, SKF, { sleeve: dark(BL, 0.25), bangles: bang.slice(0, 4) });

  const leg = (side, dx, skin, sar) => {
    const t = (p) => T(p, dx);
    const th = new Part(F, `thigh-${side}`);
    const panel = t([[-16, 14], [40, 16], [54, 60], [64, 110], [70, 162], [40, 168], [10, 168], [-16, 164], [-18, 110], [-16, 60]]);
    const pc2 = th.region(panel, sar, { sw: 2.6 });
    th.field(panel, { gap: 6, r: 0.85, m: 3, ros: 22, rosR: 4.2, clip: pc2 });
    th.line(t([[12, 30], [8, 164]]), 1).line(t([[30, 30], [38, 164]]), 1).line(t([[44, 44], [58, 162]]), 1);
    th.border(t([[48, 20], [60, 70], [68, 120], [72, 164]]), [{ w: 3, c: Y, orn: 'dots' }, { w: 5, c: RED, orn: 'zig' }], pc2);
    th.disc(HIP[0] + dx, HIP[1] + 2, 14, sar);
    const sh = new Part(F, `shin-${side}`);
    const fc = sh.region(t([[10, 222], [38, 222], [40, 244], [56, 252], [76, 262], [82, 271], [74, 280], [36, 280], [8, 278], [4, 262], [8, 244]]), skin, { sw: 2.6 });
    sh.border(t([[7, 238], [40, 238]]), [{ w: 3, c: Y, orn: 'dots' }, { w: 3, c: RED, orn: 'tick' }], fc).beads(t([[9, 248], [40, 248]]), 4, 1.8, Y);
    for (const x of [54, 62, 70]) sh.line(t([[x, 279], [x + 4, 272]]), 0.9);
    sh.band(t([[60, 266], [66, 272]]), 2.4, Y, { clip: fc, orn: 'dots', gap: 3, sw: 0.7 });
    const low = t([[-16, 150], [10, 146], [40, 146], [68, 150], [74, 190], [80, 224], [54, 232], [14, 234], [-18, 230], [-20, 190]]);
    const lc = sh.region(low, sar, { sw: 2.6 });
    sh.field(low, { gap: 6, r: 0.85, m: 3, ros: 22, rosR: 4.2, clip: lc });
    sh.line(t([[8, 152], [4, 206]]), 1).line(t([[38, 152], [44, 206]]), 1).line(t([[60, 154], [70, 204]]), 1);
    sh.border(t([[82, 226], [54, 232], [14, 234], [-20, 230]]), [{ w: 3, c: Y, orn: 'dots' }, { w: 6, c: RED, orn: 'zig' }, { w: 4.5, c: Y, orn: 'petal' }, { w: 3, c: IND, orn: 'dots' }], lc);
    sh.disc(KNEE[0] + dx, KNEE[1], 10, sar);
    return [th, sh];
  };
  const [thN, shN] = leg('near', 0, SK, SAR), [thF, shF] = leg('far', -18, SKF, SARF);
  figure('bangarakka.svg', 'Bangarakka', [torso, head, uaN, faN, uaF, faF, thN, shN, thF, shF], {
    torso: [0, 0], head: [6, -152], ...armPins(palm),
    'thigh-near': [HIP[0], HIP[1] + 2], 'shin-near': KNEE, 'foot-near': [24, 266], 'thigh-far': [HIP[0] - 18, HIP[1] + 2], 'shin-far': [KNEE[0] - 18, KNEE[1]],
  });
}

ketigadu(); bangarakka();
