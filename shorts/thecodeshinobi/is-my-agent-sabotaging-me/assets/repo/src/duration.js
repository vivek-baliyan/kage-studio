// Parse durations like "90s", "5m", "2h" or "1h30m" into seconds.
const UNITS = { h: 3600, m: 60, s: 1 };

export function parseDuration(input) {
  const match = /^(\d+)([hms])/.exec(input.trim());
  if (!match) throw new Error(`Bad duration: ${input}`);
  return Number(match[1]) * UNITS[match[2]];
}
