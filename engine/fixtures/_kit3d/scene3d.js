// kit3d test scene: a different layout, words and props from the proof, to show the kit is generic.
// Placeholder text only (not for publishing). Render: node engine/kit3d/render.mjs engine/fixtures/_kit3d --theme graphite

export const meta = {
  duration: 5,
  preview: 3.6,
  words: '0.10 One|0.30 kit|0.55 any|0.80 short|1.40 set|1.60 the|1.72 words|2.10 and|2.25 the|2.40 beats|3.00 the|3.15 rest|3.40 is|3.55 done',
  groups: [4, 3, 3, 4],
  titles: [
    { from: 0, to: 2.0, lines: [{ text: 'ONE KIT', at: 0 }, { text: 'ANY SHORT', at: .55 }], size: [110, 96, 80] },
    { from: 2.95, to: 5, lines: [{ text: 'TEST CARD', at: 3.0 }], size: [96] },
  ],
  bar: { total: 30, name: 'KIT TEST', flag: { at: 3.0, label: 'TEST' } },
  shots: [
    [[0, [0, .4, 7.4], [0, .3, 0]], [2.95, [.6, .2, 6.2], [0, .1, 0]]],
    [[2.95, [0, -4.4, 5.6], [0, -4.6, 0]], [5, [-.3, -4.5, 5.0], [0, -4.6, 0]]],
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
    feed.update(1.4 * t, 1 - prog(t, 2.6, 2.95)); room.room(t < 2.95); room.update(t);
    const k = E.back(prog(t, .2, .6));
    ph.group.scale.setScalar(Math.max(.001, k)); ph.group.rotation.y = .3 * Math.sin(t * .8);
    setGlow(ph.edgeMat, 1.5); setGlow(ph.bracketMat, 1.5 * prog(t, .4, .7)); ph.light.intensity = 4;
    ph.pill.visible = t > 1.4; ph.pill.scale.setScalar(Math.max(.001, E.back(prog(t, 1.4, 1.6))));
    ph.slash.visible = t > 2.1 && t < 2.6; ph.slash.scale.x = Math.max(.001, E.out(prog(t, 2.1, 2.25)));
    burst(t, 2.1);
    brain.position.set(0, 1.7, 0); brain.scale.setScalar(.35 * E.back(prog(t, .8, 1.2)) + .001); brain.rotation.set(.2, t * .6, 0);
    grid.fade(prog(t, 2.95, 3.4));
    card.group.rotation.y = -.25 + .15 * E.out(prog(t, 2.95, 4));
    card.draw(E.inOut(prog(t, 3.2, 4.4)), t > 4.4);
    kit.fx.brightness = 1 - .3 * prog(frameT, 4.7, 5);
  };
}
