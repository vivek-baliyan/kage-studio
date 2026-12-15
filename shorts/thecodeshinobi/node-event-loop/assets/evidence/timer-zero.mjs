// A timer set to 0 ms, then a loop that keeps the thread busy for 3 seconds.
// The timer can only run once the loop lets go of the thread.
const start = Date.now();
setTimeout(() => console.log(`timer set to 0 ms ran at ${Date.now() - start} ms`), 0);
while (Date.now() - start < 3000) {}
console.log(`busy loop ended at ${Date.now() - start} ms`);
