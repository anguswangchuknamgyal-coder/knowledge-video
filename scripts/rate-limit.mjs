// Adaptive concurrency gate (AIMD), shared across ALL TTS requests in a process so we ride just under
// the API's per-minute limit without tripping it. Key idea: failed requests ALSO burn RPM, so reacting
// per-request (retry the one call) isn't enough — the moment a rate-limit shows up we must slow the WHOLE
// pool. Additive-increase concurrency on sustained success (probe for more headroom), multiplicative-
// decrease + a brief global cooldown on any rate-limit signal (let the rolling-minute window drain).
//
//   const lim = createAdaptiveLimiter({ start: 3, max: 6 });
//   await Promise.all(items.map((it) => lim.schedule(() => withRetry(fn, { onRateLimit: lim.penalize }))));
import { sleep } from "./util.mjs";

export function createAdaptiveLimiter({
  start = 3, min = 1, max = 6, probeEvery = 8, cooldownMs = 12000, minGapMs = 120,
} = {}) {
  let limit = start;     // current concurrency ceiling (adapts)
  let active = 0;        // in-flight count
  let okStreak = 0;      // consecutive successes since last increase/penalty
  let pauseUntil = 0;    // no new starts before this timestamp (global cooldown)
  let lastStart = 0;     // for minGap pacing
  let timer = null;
  const queue = [];

  function schedulePump(delay) {
    if (timer) return;
    timer = setTimeout(() => { timer = null; pump(); }, Math.max(0, delay));
  }
  function pump() {
    while (active < limit && queue.length) {
      const now = Date.now();
      if (now < pauseUntil) return schedulePump(pauseUntil - now + 5);
      if (minGapMs && now - lastStart < minGapMs) return schedulePump(minGapMs - (now - lastStart) + 2);
      const job = queue.shift();
      active++; lastStart = Date.now();
      job();
    }
  }

  // Called by the request's retry loop the moment it sees a rate-limit (even if it later succeeds on
  // retry) → cut concurrency and pause the pool so we stop hammering a saturated window.
  function penalize() {
    okStreak = 0;
    limit = Math.max(min, Math.floor(limit / 2));
    pauseUntil = Date.now() + cooldownMs;
  }

  function onSettle() {
    active--;
    okStreak++;
    if (okStreak >= probeEvery && limit < max) { limit++; okStreak = 0; } // additive increase
    pump();
  }

  // schedule(thunk): run thunk under the gate; resolves/rejects with thunk's result. thunk should do its
  // own retry+backoff and call onRateLimit (= penalize) on each rate-limit hit.
  function schedule(thunk) {
    return new Promise((res, rej) => {
      queue.push(() => {
        Promise.resolve()
          .then(thunk)
          .then((v) => { onSettle(); res(v); })
          .catch((e) => { onSettle(); rej(e); });
      });
      pump();
    });
  }

  return { schedule, penalize, stats: () => ({ limit, active, queued: queue.length }) };
}
