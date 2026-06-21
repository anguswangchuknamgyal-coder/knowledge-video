// Shared types for the generic <Scene> composition. Props mirror references/schemas.md (§3 scene props).
// NOTE: these are `type` aliases (not interfaces) on purpose — Remotion's Composition requires props to
// satisfy `Record<string, unknown>`, and TypeScript only grants implicit index signatures to type aliases.

export type Layout =
  | "title"
  | "bullets"
  | "diagram"
  | "image"
  | "code"
  | "quote"
  | "compare"
  | "html";

export type Meta = {
  fps: number;
  width: number;
  height: number;
  title?: string;
  topic?: string;
  lang?: string;
  style?: string; // visual style preset id (see styles.ts); one style per video
};

export type StoryBeat = {
  id: string;
  narration: string;
  visual?: string;
  emphasis?: string[];
  pauseAfterMs?: number;
};

export type ComparePane = {
  title?: string;
  items?: string[];
};

export type StoryScene = {
  id: string;
  title?: string;
  subtitle?: string;
  kicker?: string; // small header eyebrow on content layouts (falls back to subtitle)
  layout: Layout;
  visualNotes?: string;
  beats: StoryBeat[];
  // Optional on-screen content (per layout); components fall back to beat-derived content.
  bullets?: string[];
  steps?: string[];
  code?: string;
  lang?: string;
  highlights?: number[][];
  quote?: string;
  attribution?: string;
  asset?: string;
  caption?: string;
  left?: ComparePane;
  right?: ComparePane;
  // html layout: author-written body + optional scene-scoped CSS. Motion is driven in code by
  // HtmlScene via the data-beat / data-anim contract (see scenes/HtmlScene.tsx).
  html?: string;
  css?: string;
};

export type TimelineBeat = {
  id: string;
  audio?: string;
  narration?: string;
  visual?: string;
  emphasis?: string[];
  startSec: number;
  durationSec: number;
  startFrame: number;
  durationFrames: number;
  pauseFrames: number;
};

export type TimelineScene = {
  id: string;
  audio: string;
  durationSec: number;
  durationFrames: number;
  beats: TimelineBeat[];
};

export type SceneProps = {
  meta: Meta;
  scene: StoryScene;
  timeline: TimelineScene;
  // When true, burn a bottom caption band (per-beat narration) into the render. Default off.
  captions?: boolean;
};
