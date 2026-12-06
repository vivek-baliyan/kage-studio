// kit3d test scene: a different layout, words and props from the proof, to show the kit is generic.
// Placeholder text only (not for publishing). The pipeline test: node engine/src/cli.mjs all _kit3d (English test voice,
// theme from scenes.json). Captions come from timings.json (no meta.words), one mix scene per shot (scenes.json).

export const meta = {
  duration: 4.0,
  preview: 3.0,
  music: 'code-pulse',
  accent: 'phone',
  sources: [{ at: 2.6, text: 'Test card (not real data)', source: 'Kage Studio kit test', date: '2026-12-06' }],
  titles: [
    { from: 0, to: 1.9, lines: [{ text: 'ONE KIT', at: 0 }, { text: 'ANY SHORT', at: .94 }], size: [110, 96, 88] },
    { from: 2.3, to: 4.0, lines: [{ text: 'TEST CARD', at: 2.4 }], size: [96] },
  ],
  bar: { total: 30, name: 'KIT TEST', flag: { at: 2.4, label: 'TEST' } },
  shots: [
    [[0, [0, .4, 7.4], [0, .3, 0]], [2.3, [.6, .2, 6.2], [0, .1, 0]]],
    [[2.3, [0, -4.4, 5.6], [0, -4.6, 0]], [4.0, [-.3, -4.5, 5.0], [0, -4.6, 0]]],
  ],
};

export function build(kit) {
  const { E, prog, setGlow } = kit;
  const room = kit.scenery({ dust: 200 });
  const feed = kit.feed({ columns: [{ x: -1.3, z: -2.2, opacity: .7 }, { x: 1.3, z: -2.2, opacity: .7, offset: .9, phase: 1, speed: 1.2 }] });
  const ph = kit.phone({ pill: 'NEXT' });
  const burst = kit.sparks(30, 5, ph.group);
  const brain = kit.brain({ seed: 9, lit: .25 });
  const grid = kit.grid({ y: -4.6, z: -1.5 });
  const card = kit.paper({ journal: 'Test', date: 'PLACEHOLDER', title: ['A kit test card,', 'not a real study'], authors: 'KAGE STUDIO',
    xLabel: 'INPUT', yLabel: 'OUTPUT', curve: p => p * p, tag: 'NOT REAL DATA', tagAt: .9 });
  card.group.position.set(0, -4.6, .2);

  return (t, frameT) => {
    feed.update(1.4 * t, 1 - prog(t, 2.0, 2.3)); room.room(t < 2.3); room.update(t);
    const k = E.back(prog(t, .2, .6));
    ph.group.scale.setScalar(Math.max(.001, k)); ph.group.rotation.y = .3 * Math.sin(t * .8);
    setGlow(ph.edgeMat, 1.5); setGlow(ph.bracketMat, 1.5 * prog(t, .4, .7)); ph.light.intensity = 4;
    ph.pill.visible = t > 1.16; ph.pill.scale.setScalar(Math.max(.001, E.back(prog(t, 1.16, 1.36))));
    ph.slash.visible = t > 1.7 && t < 2.2; ph.slash.scale.x = Math.max(.001, E.out(prog(t, 1.7, 1.85)));
    burst(t, 1.7);
    brain.position.set(0, 1.7, 0); brain.scale.setScalar(.35 * E.back(prog(t, .8, 1.2)) + .001); brain.rotation.set(.2, t * .6, 0);
    grid.fade(prog(t, 2.3, 2.7));
    card.group.rotation.y = -.25 + .15 * E.out(prog(t, 2.3, 3.4));
    card.draw(E.inOut(prog(t, 2.5, 3.5)), t > 3.5);
    kit.fx.brightness = 1 - .3 * prog(frameT, 3.7, 4.0);
  };
}
