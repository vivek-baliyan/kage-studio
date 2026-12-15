// The regex from nodejs.org "Don't Block the Event Loop" (REDOS example), on N slashes + a newline.
// A timer is due in 10 ms; it can only run once the regex lets go of the loop.
// Usage: node stall.mjs 40
const n = Number(process.argv[2] ?? 40);
const re = /(\/.+)+$/;
const t0 = performance.now();
setTimeout(() => console.log(`timer due at 10 ms ran at ${(performance.now() - t0).toFixed(0)} ms`), 10);
const t = performance.now();
re.test('/'.repeat(n) + '\n');
console.log(`${n} slashes: regex held the loop ${(performance.now() - t).toFixed(0)} ms`);
