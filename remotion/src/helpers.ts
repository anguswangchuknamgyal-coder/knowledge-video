// Pure (non-JSX) helpers that map beats → reveal frames. Components stay timing-agnostic by reading these.
import type { TimelineScene } from "./types";

// 画面先行 (visuals lead): elements reveal LEAD frames BEFORE their beat's narration. Tuned so the
// entrance JUST finishes as the narration starts — tight "show-then-tell":
//   • LEAD ≥ entrance length (HtmlScene REVEAL=18) ⇒ never lags the voice (content is settled when narrated).
//   • LEAD only ~2 frames over REVEAL ⇒ no long "sits there waiting" period (not too early).
// So the visual slides in over the ~0.6s before the voice and is fully on screen exactly as it's spoken.
// Each scene gets a matching silent lead-in from tts-run.mjs (LEAD_FRAMES). Keep LEAD == LEAD_FRAMES.
export const LEAD = 20; // entrance(18)+2 buffer ⇒ content settles ~0.07s before its narration, no early lingering

// Reveal frame for the i-th on-screen element = the i-th beat's startFrame, pulled earlier by LEAD so the
// visual appears before its narration (clamped to last beat, and never negative).
export function beatFrame(timeline: TimelineScene, i: number): number {
  const beats = timeline.beats;
  if (!beats.length) return 0;
  return Math.max(0, beats[Math.min(Math.max(i, 0), beats.length - 1)].startFrame - LEAD);
}

// Index of the beat active at `frame` (last beat whose startFrame <= frame).
export function activeBeatIndex(timeline: TimelineScene, frame: number): number {
  const beats = timeline.beats;
  let idx = 0;
  for (let i = 0; i < beats.length; i++) {
    if (frame >= beats[i].startFrame) idx = i;
    else break;
  }
  return idx;
}

export function shorten(s: string, max = 42): string {
  const t = (s || "").trim();
  return t.length <= max ? t : t.slice(0, max - 1) + "…";
}
