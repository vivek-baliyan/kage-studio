// kit3d test scene: the Phase 3b way to make a 3D Short. Times are word anchors (at('word')), the camera is presets aimed
// at named stations (STATIONS from kit3d/src/world-shinobi.js), and the props are TheCodeShinobi's (props-shinobi.js).
// Placeholder text only (not for publishing). The pipeline test: node engine/src/cli.mjs all _kit3d (English test voice,
// theme from scenes.json). Captions come from timings.json, one mix scene per shot (scenes.json), shot list in brief.md.

export const meta = ({ at, cam }) => ({
  duration: at('end', .4),
  preview: at('short.', .3),
  music: 'code-pulse',
  accent: 'key',
  // the opening wide on the Workbench, travel to the key, the one crash as it leaks; cut to the proof and hold it
  moves: [
    cam.wide('desk', 0, null, { push: .04 }),
    cam.travel('key', at('kit'), { dur: .7 }),
    cam.crash('key', at('short.')),
    cam.cut('evidence', at('The')),
    cam.hold('evidence', at('The'), at('end', .4), { read: 'NOT REAL DATA' }),
  ],
  sources: [{ at: at('rest'), text: 'Test card (not real data)', source: 'Kage Studio kit test', date: '2026-12-06' }],
  titles: [
    { from: 0, to: at('The', -.1), lines: [{ text: 'ONE KIT', at: 0 }, { text: 'ANY SHORT', at: at('any') }], size: [110, 96, 88] },
  ],
  bar: { total: 30, name: 'KIT TEST', flag: { at: at('The'), label: 'TEST' } },
});

export function build(kit) {
  const { E, prog, at } = kit;
  const room = kit.scenery({ dust: 120, wall: false });
  const wb = kit.workbench();
  const key = kit.key({ tag: '.env' });
  const star = kit.shuriken({ at: [2.4, .45, 1.1], size: .22 });
  const card = kit.evidence({ cmd: 'npm test', lines: ['# placeholder run', 'ok 1 kit loads', 'ok 2 card draws', 'NOT REAL DATA'],
    source: 'Kage Studio kit test, 2026-12-06' });
  const leakAt = at('short.');

  return (t, frameT) => {
    room.update(t);
    wb.light(1); wb.aim('secrets', E.inOut(prog(t, .1, .6)) * (1 - prog(t, at('kit'), at('kit') + .3))); wb.open('secrets', E.out(prog(t, .6, 1.1)));
    wb.stamp(prog(t, 0, 2.2)); wb.raise(1);
    key.group.rotation.set(.15, .35 * Math.sin(t * .6), 0); key.leak(E.out(prog(t, leakAt, leakAt + .25)));
    star.spin(t, .2);
    card.show(prog(t, at('The') - .05, at('The')));
    kit.fx.brightness = 1 - .3 * prog(frameT, at('end'), at('end', .4));
  };
}
