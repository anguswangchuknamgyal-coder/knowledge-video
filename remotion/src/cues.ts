// Progressive one-line caption cues. Splits a beat's narration into short single-line pieces and
// distributes the beat's spoken window across them by per-char speaking weight, so a caption reveals
// as it's spoken (说到啥显示啥), one line at a time, never far ahead, never the whole sentence at once.
// ⚠️ MIRROR of scripts/compose.mjs (buildSrt/splitCues/charWeight) — keep the two in sync.

const CUE_MAX = 20; // max chars per one-line cue
const CUE_MIN = 5; // a fragment shorter than this merges into a neighbor (when it still fits one line)
const PUNCT = /[，。！？、；：,.!?;:…—]/;
const STRONG = /[。！？!?…]/; // sentence ends — never merge a fragment across these

const clen = (s: string): number => [...s].length;

function charWeight(ch: string): number {
  if (/\s/.test(ch)) return 0;
  if (/[一-鿿㐀-䶿]/.test(ch)) return 1; // CJK ideograph
  if (/[a-zA-Z0-9]/.test(ch)) return 0.5; // latin / digit (often grouped / faster)
  if (PUNCT.test(ch)) return 0.2; // punctuation = brief pause
  return 0.3;
}
const textWeight = (s: string): number => [...s].reduce((w, c) => w + charWeight(c), 0);

export function splitCues(text: string): string[] {
  const raw: { t: string; strong: boolean }[] = [];
  let cur = "";
  for (const ch of text.trim()) {
    cur += ch;
    if (PUNCT.test(ch)) {
      if (cur.trim()) raw.push({ t: cur, strong: STRONG.test(ch) });
      cur = "";
    }
  }
  if (cur.trim()) raw.push({ t: cur, strong: true });
  const wrapped: { t: string; strong: boolean }[] = [];
  for (const { t, strong } of raw) {
    let seg = t.replace(/[，。！？、；：,.!?;:…—]+$/g, "").trim();
    if (!seg) continue;
    const pieces: string[] = [];
    while (clen(seg) > CUE_MAX) {
      const arr = [...seg];
      let cut = CUE_MAX;
      const sp = seg.lastIndexOf(" ", CUE_MAX);
      if (sp >= CUE_MIN) cut = sp;
      pieces.push(arr.slice(0, cut).join("").trim());
      seg = arr.slice(cut).join("").trim();
    }
    if (seg) pieces.push(seg);
    pieces.forEach((p, i) => wrapped.push({ t: p, strong: strong && i === pieces.length - 1 }));
  }
  const merged: { t: string; strong: boolean }[] = [];
  for (const w of wrapped) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      !prev.strong &&
      (clen(w.t) < CUE_MIN || clen(prev.t) < CUE_MIN) &&
      clen(prev.t) + clen(w.t) + 1 <= CUE_MAX
    ) {
      prev.t = `${prev.t} ${w.t}`.trim();
      prev.strong = w.strong;
    } else {
      merged.push({ ...w });
    }
  }
  return merged.map((m) => m.t).filter(Boolean);
}

export type Cue = { text: string; start: number; end: number }; // frames, scene-relative

// One beat → its timed cues (frames are scene-relative, matching useCurrentFrame inside a Scene).
export function beatCues(beat: {
  narration?: string;
  startFrame: number;
  durationFrames: number;
}): Cue[] {
  const text = (beat.narration || "").trim();
  const cues = text ? splitCues(text) : [];
  if (!cues.length) return [];
  const weights = cues.map(textWeight);
  const total = weights.reduce((a, c) => a + c, 0) || 1;
  const res: Cue[] = [];
  let acc = 0;
  for (let i = 0; i < cues.length; i++) {
    const s = beat.startFrame + Math.round((beat.durationFrames * acc) / total);
    acc += weights[i];
    const e = beat.startFrame + Math.round((beat.durationFrames * acc) / total);
    res.push({ text: cues[i], start: s, end: Math.max(e, s + 1) });
  }
  return res;
}
