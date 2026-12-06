// Rhythm checks, made at plan time from scenes.json (master plan Phase 7; Huashu's rhythm sheet).
//   energy   scenes.json "energy": 0-10 per scene, copied from the brief's Rhythm section
//   density  visual events (scene starts and every anchored move) must not leave a gap over 3 s in a Short
// Both return warning strings (prefixed "warn:") for validate; nothing here fails a video.
const sd = xs => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); };

export const FLAT_SD = 1.5, MAX_GAP = 3, DIP = 2;   // DIP: how far below the peak the scene before it must be

/** Energy curve warnings: a flat curve, a peak with no dip right before it, three scenes in a row of one type. */
export function energyWarnings(scenes) {
  const out = [], e = scenes.map(s => s.energy);
  const given = e.filter(x => x != null);
  for (const s of scenes) if (s.energy != null && !(s.energy >= 0 && s.energy <= 10)) out.push(`warn: ${s.id}: energy ${s.energy} is outside 0-10`);
  if (given.length && given.length < scenes.length) out.push(`warn: energy is set on ${given.length} of ${scenes.length} scenes; set it on all or none (brief, Rhythm)`);
  if (given.length === scenes.length && scenes.length >= 3) {
    if (sd(e) < FLAT_SD) out.push(`warn: energy curve is flat (spread ${sd(e).toFixed(1)}, want ${FLAT_SD}+): the video has no peak to build to`);
    const top = e.indexOf(Math.max(...e));
    if (top > 0 && e[top] - e[top - 1] < DIP) out.push(`warn: ${scenes[top].id} is the highest scene (${e[top]}) but ${scenes[top - 1].id} right before it is ${e[top - 1]}: drop at least ${DIP} points, or add a silence, before the biggest hit`);
  }
  for (let i = 2; i < scenes.length; i++)
    if (scenes[i].type === scenes[i - 1].type && scenes[i].type === scenes[i - 2].type) { out.push(`warn: scenes ${scenes[i - 2].id}, ${scenes[i - 1].id} and ${scenes[i].id} are all '${scenes[i].type}': change the type or the move`); break; }
  return out;
}

/** Visual density: gaps over `max` s between visual events. events: sorted-or-not times (scene starts, anchored moves); total: video length. */
export function densityWarnings(events, total, max = MAX_GAP) {
  const ts = [0, ...events.filter(t => t > 0 && t < total), total].sort((a, b) => a - b), out = [];
  for (let i = 1; i < ts.length; i++) if (ts[i] - ts[i - 1] > max + 1e-9) out.push(`warn: nothing moves from ${ts[i - 1].toFixed(1)} s to ${ts[i].toFixed(1)} s (${(ts[i] - ts[i - 1]).toFixed(1)} s, limit ${max} s): add a beat, pop or action`);
  return out;
}
