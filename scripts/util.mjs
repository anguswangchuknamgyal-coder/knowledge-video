// Tiny shared helpers used across the pipeline scripts. No external deps.

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const round3 = (n) => Math.round(n * 1000) / 1000;

// Parse "--key value", "--key=value", and "--flag" forms into a plain object.
export function parseArgs(rest) {
  const a = {};
  for (let i = 0; i < rest.length; i++) {
    const t = rest[i];
    if (!t.startsWith("--")) continue;
    const eq = t.indexOf("=");
    if (eq !== -1) { a[t.slice(2, eq)] = t.slice(eq + 1); continue; } // --key=value
    const k = t.slice(2);
    const n = rest[i + 1];
    if (n === undefined || n.startsWith("--")) a[k] = true;
    else { a[k] = n; i++; }
  }
  return a;
}

// Bounded-concurrency map: at most `limit` workers in flight, results keep input order.
export async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  // Sanitize: NaN/0/negative → 1 worker (never spawn zero, which would silently do nothing).
  const workers = Math.max(1, Math.min(Math.floor(Number(limit)) || 1, items.length || 1));
  async function runner() {
    for (;;) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await worker(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: workers }, runner));
  return results;
}
