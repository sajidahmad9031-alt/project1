import { performance } from "node:perf_hooks";

const targetUrl = process.env.TARGET_URL ?? "http://localhost:3000/api/products";
const total = Math.max(0, Number(process.env.REQUESTS ?? 1000));
const concurrency = Math.max(1, Number(process.env.WORKERS ?? 20));

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let index = 0;

  async function run() {
    while (index < items.length) {
      const i = index++;
      results[i] = await worker(items[i], i);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => run())
  );
  return results;
}

const times = [];
let errors = 0;
let rateLimited = 0;

const start = performance.now();
await mapLimit(Array.from({ length: total }), concurrency, async () => {
  const t0 = performance.now();
  try {
    const res = await fetch(targetUrl, { signal: AbortSignal.timeout(5000) });
    if (res.status === 429) rateLimited += 1;
    else if (!res.ok) errors += 1;
    await res.arrayBuffer();
  } catch {
    errors += 1;
  } finally {
    times.push(performance.now() - t0);
  }
});
const elapsedSec = Math.max((performance.now() - start) / 1000, 1e-6);

times.sort((a, b) => a - b);
const mid = Math.floor(times.length / 2);
const median =
  times.length === 0
    ? 0
    : times.length % 2 === 0
      ? (times[mid - 1] + times[mid]) / 2
      : times[mid];
const p95 =
  times.length === 0
    ? 0
    : times[Math.min(times.length - 1, Math.floor(times.length * 0.95))];
const slowest = times[times.length - 1] ?? 0;
const rps = (total / elapsedSec).toFixed(1);

console.log(`${total} requests with ${concurrency} workers: ${rps} per second`);
console.log(
  `half are faster than ${median.toFixed(1)} ms, 95% faster than ${p95.toFixed(1)} ms, the slowest ${slowest.toFixed(1)} ms`
);
console.log(`errors: ${errors}, 429s: ${rateLimited}`);