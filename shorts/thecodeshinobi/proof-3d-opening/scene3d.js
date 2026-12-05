// 3D proof on kit3d: the first 12 s of @many.talks.biz's "dopamine loop" reel, rebuilt as one Three.js world.
// Render: node engine/kit3d/render.mjs proof-3d-opening [--theme indigo]
// Paper: Fiorillo, Tobler & Schultz, "Discrete coding of reward probability and uncertainty by dopamine neurons",
// Science 299(5614), 21 March 2003 (the source the reel itself shows).

const TRACK_Y = -9;

export const meta = {
  duration: 12,
  preview: 3.0,
  // whisper word starts from the reference audio
  words: `0.08 Here's|0.28 how|0.42 to|0.51 make|0.75 your|0.89 storytelling|1.46 so|1.54 addictive,|2.09 it's|2.27 scientifically|2.94 impossible|3.44 to|3.62 skip.|4.08 And|4.24 it's|4.43 called|4.83 the|4.92 dopamine|5.36 addiction|5.84 loop.|6.10 And|6.23 it's|6.39 more|6.56 important|6.95 than|7.12 you|7.27 might|7.47 think.|7.78 Because|8.17 a|8.22 study|8.53 in|8.61 science|9.02 found|9.28 dopamine|9.77 ramps|10.0 up|10.11 most|10.40 when|10.58 the|10.71 outcome|11.03 is|11.12 uncertain.`,
  groups: [4, 2, 2, 2, 1, 2, 3, 2, 2, 3, 2, 3, 3, 2, 2, 3, 3, 2],
  capsEnd: 11.75,
  titles: [
    { from: 0.0, to: 2.09, lines: [{ text: 'STORYTELLING', at: 0.0 }, { text: 'SO ADDICTIVE', at: 1.46 }], size: [96, 66, 84] },
    { from: 2.09, to: 4.08, lines: [{ text: 'SCIENTIFICALLY', at: 2.09 }, { text: 'IMPOSSIBLE TO SKIP', at: 2.94 }], size: [92, 80, 80] },
    { from: 4.83, to: 7.78, lines: [{ text: 'THE DOPAMINE', at: 4.83 }, { text: 'ADDICTION LOOP', at: 5.36 }], size: [92, 72, 84] },
    { from: 8.17, to: 11.75, lines: [{ text: 'A STUDY IN SCIENCE', at: 8.17 }, { text: 'UNCERTAINTY = DOPAMINE', at: 9.28 }], size: [70, 66, 52] },
  ],
  bar: { total: 114, name: 'THE DOPAMINE LOOP', flag: { at: 8.6, label: 'PROOF' } },
  // three shots, hard cuts at 2.967 s and 11.733 s (the reference's cut points)
  shots: [
    [[0.0, [0, 0.30, 8.9], [0, 0.45, 0]], [1.4, [0, 0.55, 8.4], [0, 0.70, 0]], [2.967, [0, 1.15, 8.8], [0, 1.0, 0]]],
    [[2.967, [0, 1.05, 6.6], [0, 0.80, 0]], [4.05, [0, 0.98, 6.3], [0, 0.76, 0]], [4.45, [0, -2.6, 7.0], [0, -3.3, 0]],
     [4.85, [0, -7.5, 7.6], [0, -8.35, 0]], [5.6, [0, -8.72, 7.9], [0, -8.95, 0]], [7.8, [0, -8.75, 7.3], [0, -8.95, 0]],
     [8.7, [0, -8.82, 7.45], [0, -8.95, 0]], [11.733, [0, -8.85, 6.8], [0, -8.95, 0]]],
    [[11.733, [0, -8.85, 8.0], [0, -8.95, 0]], [12.5, [0, -8.85, 8.5], [0, -8.95, 0]]],
  ],
};

export function build(kit) {
  const { THREE, E, prog, lerp, setGlow, fx } = kit;

  const room = kit.scenery();
  const feed = kit.feed();
  const ph = kit.phone({ pill: 'SKIP' });
  const sparkA = kit.sparks(26, 11, ph.group), sparkB = kit.sparks(34, 23, ph.group);
  const brain = kit.brain();
  const bot = kit.mascot();
  const track = kit.track({ y: TRACK_Y });
  const grid = kit.grid({ y: TRACK_Y });
  const paper = kit.paper({
    journal: 'Science', date: '21 MARCH 2003',
    title: ['Discrete coding of reward', 'probability and uncertainty', 'by dopamine neurons'],
    authors: 'FIORILLO, TOBLER & SCHULTZ', xLabel: 'REWARD PROBABILITY', yLabel: 'DOPAMINE',
    tag: 'MOST UNCERTAIN',
  });
  paper.group.position.set(0, TRACK_Y, 0.75); paper.group.scale.setScalar(1.08);
  const PAPER_Y = TRACK_Y + 0.32;

  // the mascot's path through the piece
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const PHONE_TOP = V(-0.18, 1.06, 0.12), SIDE = V(-0.78, 0.35, -0.9), UNDER_BRAIN = V(-0.32, 1.06, 0.15);
  const PAPER_TOP = V(0, PAPER_Y + paper.h * 1.08 / 2 + 0.12, 0.8);
  const hop = (a, b, k, hgt = .35) => a.clone().lerp(b, E.inOut(k)).add(V(0, Math.sin(Math.PI * k) * hgt, 0));
  const RIDE0 = 4.85, LAP = 1.85, uEnd = (7.85 - RIDE0) / LAP;
  function botAt(t) {
    if (t < 0.45) return { p: PHONE_TOP.clone() };
    if (t < 0.75) return { p: hop(PHONE_TOP, SIDE, prog(t, .45, .75)) };
    if (t < 1.5) return { p: SIDE.clone() };
    if (t < 1.85) return { p: hop(SIDE, UNDER_BRAIN, prog(t, 1.5, 1.85)) };
    if (t < 2.85) return { p: UNDER_BRAIN.clone() };
    if (t < 3.05) return { p: hop(UNDER_BRAIN, PHONE_TOP, prog(t, 2.85, 3.05), .2) };
    if (t < 4.1) return { p: PHONE_TOP.clone() };
    if (t < RIDE0) { // dive to the start of the track
      const k = E.inOut(prog(t, 4.1, RIDE0));
      return { p: PHONE_TOP.clone().lerp(track.at(0).p, k).add(V(Math.sin(k * Math.PI) * -0.4, 0, 0)), dive: Math.sin(k * Math.PI) };
    }
    if (t < 7.85) { const w = track.at((t - RIDE0) / LAP); return { p: w.p, tg: w.tg, ride: true }; }
    if (t < 8.25) return { p: hop(track.at(uEnd).p, PAPER_TOP, prog(t, 7.85, 8.25), .5) };
    const off = E.in(prog(t, 11.733, 12.1));
    return { p: PAPER_TOP.clone().add(V(off * 2.2, off * 1.6, off * 1.5)) };
  }

  return (t, frameT) => {
    // A: feed, phone, SKIP, slash
    feed.update(1.1 * t + 0.9 * E.inOut(prog(t, .45, 1.6)) * 1.5, 1 - prog(t, 4.2, 4.6));
    room.room(t < 4.7); room.update(t);

    const glowOn = Math.max(1 - prog(t, .35, .55), prog(t, 2.8, 3.0));
    const drop = E.in(prog(t, 4.1, 4.55));
    ph.group.position.set(0, -drop * 2.5, 0); ph.group.rotation.z = drop * .35; ph.group.visible = t < 4.6;
    setGlow(ph.edgeMat, 1.5 * glowOn); ph.edge.visible = glowOn > .02;
    ph.body.material.opacity = .35 + .65 * glowOn;
    const brIn = E.back(prog(t, 2.85, 3.1));
    ph.brackets.visible = t < .5 || t > 2.85; ph.brackets.scale.setScalar(t < .5 ? 1 + .4 * E.in(prog(t, .3, .5)) : lerp(1.35, 1, brIn));
    setGlow(ph.bracketMat, 1.5 * (t < .5 ? 1 - prog(t, .3, .5) : brIn));
    ph.light.intensity = 6 * glowOn * (1 - drop);
    const pk = E.back(prog(t, 2.94, 3.12)); ph.pill.visible = t > 2.94 && t < 3.75;
    ph.pill.scale.setScalar(Math.max(.001, pk)); ph.pill.position.y = .28 + E.in(prog(t, 3.46, 3.75)) * -1.0; ph.pill.rotation.z = -prog(t, 3.46, 3.75) * .6;
    ph.pill.material.opacity = 1 - prog(t, 3.55, 3.75);
    ph.slash.visible = t > 3.44 && t < 3.95; ph.slash.scale.x = Math.max(.001, E.out(prog(t, 3.44, 3.56))); setGlow(ph.slash.material, 3 * (1 - prog(t, 3.6, 3.95)));
    sparkA(t, 2.94); sparkB(t, 3.48, .1, .1);

    // brain pops in, then flies down to sit above the loop
    const bIn = E.back(prog(t, 1.46, 1.85)), bMove = E.inOut(prog(t, 4.15, 5.0));
    brain.visible = t > 1.46;
    brain.position.set(0, lerp(1.78, TRACK_Y + 2.25, bMove), lerp(0.1, -0.4, bMove));
    brain.scale.setScalar(Math.max(.001, bIn * lerp(.45, .3, bMove)));
    brain.rotation.set(.25 + .05 * Math.sin(t), t * .45, 0);

    // B: the loop draws in, then the paper rises and its chart draws
    track.reveal(E.out(prog(t, 4.85, 6.0))); track.group.updateMatrixWorld();
    grid.fade(t > 4.3 ? prog(t, 4.3, 5.2) : 0);
    const pr = E.inOut(prog(t, 7.85, 8.4)), spin = E.in(prog(t, 11.733, 12.1)), P = paper.group;
    P.visible = t > 7.85;
    P.position.set(spin * .9, PAPER_Y - 3.2 * (1 - pr), .75 + spin * 2.4);
    P.rotation.set(-1.1 * (1 - pr), spin * .8, -spin * 2.6);
    paper.draw(E.inOut(prog(t, 9.02, 11.05)), t > 11.12);

    const M = botAt(t); bot.pose(t, M);
    bot.headlight.visible = !!M.ride || (t > 4.4 && t < 4.85);

    // the out: stage dims, HUD blurs
    const out = prog(frameT, 11.65, 12.0);
    fx.brightness = 1 - out * .35; fx.hudBlur = out * 10;
  };
}
