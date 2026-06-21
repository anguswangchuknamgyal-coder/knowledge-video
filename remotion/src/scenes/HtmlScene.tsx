import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../types";
import { beatFrame } from "../helpers";

// HtmlScene — render an author-written HTML/CSS body, but drive ALL motion in code (frame-deterministic).
// Motion is NEVER a CSS @keyframes (wall-clock). Every frame this component recomputes each element's
// state from the locked timeline and injects it as CSS, matched by compound attribute selectors.
//
// Authoring contract (write in the scene's `html`; style with `css`):
//   data-beat="N"      reveal at beat N's startFrame (0-based; omit → always visible)
//   data-anim="X"      entrance style (default "up"); 29 of them — see ANIMS below
//                        (up/down/left/right/fade/zoom/pop/rise/flip/flipy/swing/skew/type/glitch/blur/
//                         zoomblur/clipup/drop/bounce/rotate/unfold/slideblur/flipdown/expand/wiper/tilt/
//                         roll/skewy/draw). draw = SVG stroke draw-on (set --len = path length on the el).
//   data-delay="F"     start F frames AFTER the beat (manual stagger; kinetic char/word text uses this)
//   data-stagger="N"   on a CONTAINER → its direct children auto-reveal one-by-one starting at beat N
//   data-loop="X"      continuous ambient (no beat): float/pulse/spin/sway/glow/bob/breathe/blink/wobble/orbit
//                        (put on a wrapper/decoration, not the same element as data-beat — both write transform)
//   data-countup="N"   empty <span>: ::after counts 0→N as it reveals (pair with data-beat)
// Exposed CSS vars on .kv-root for bespoke motion: --frame (current frame) --prog (0..1 over scene),
// plus the active style's tokens (--accent --accent2 --bg --panel --muted --fg --warn --font --mono).

type AnimOut = { opacity: number; transform: string; filter?: string; clip?: string; extra?: string };
type Anim = (p: number, s: number) => AnimOut;
const off = (s: number, px: number) => (1 - s) * px;

const ANIMS: Record<string, Anim> = {
  up: (p, s) => ({ opacity: p, transform: `translateY(${off(s, 44)}px)` }),
  down: (p, s) => ({ opacity: p, transform: `translateY(${-off(s, 44)}px)` }),
  left: (p, s) => ({ opacity: p, transform: `translateX(${off(s, 52)}px)` }),
  right: (p, s) => ({ opacity: p, transform: `translateX(${-off(s, 52)}px)` }),
  fade: (p) => ({ opacity: p, transform: "none" }),
  zoom: (p, s) => ({ opacity: p, transform: `scale(${0.72 + s * 0.28})` }),
  pop: (p, s) => ({ opacity: p, transform: `scale(${0.4 + s * 0.6})` }), // spring overshoot = bounce
  rise: (p, s) => ({ opacity: p, transform: `translateY(${off(s, 90)}px) scale(${0.96 + s * 0.04})` }),
  flip: (p, s) => ({ opacity: p, transform: `perspective(900px) rotateX(${off(s, 84)}deg)` }),
  swing: (p, s) => ({ opacity: p, transform: `rotate(${off(s, 9)}deg) translateY(${off(s, 24)}px)` }),
  skew: (p, s) => ({ opacity: p, transform: `skewX(${off(s, 14)}deg) translateX(${off(s, 36)}px)` }),
  type: (p) => ({ opacity: 1, transform: "none", clip: `inset(0 ${(1 - p) * 100}% 0 0)` }), // typewriter wipe
  glitch: (p, s) => ({ opacity: p, transform: `translate(${off(s, 10)}px, ${off(s, -6)}px) skewX(${off(s, 18)}deg)` }),
  blur: (p) => ({ opacity: p, transform: "none", filter: `blur(${(1 - p) * 8}px)` }), // small + transient only
  flipy: (p, s) => ({ opacity: p, transform: `perspective(900px) rotateY(${off(s, 82)}deg)` }),
  drop: (p, s) => ({ opacity: p, transform: `translateY(${off(s, -140)}px)` }), // spring overshoot = bounce
  zoomblur: (p, s) => ({ opacity: p, transform: `scale(${0.6 + s * 0.4})`, filter: `blur(${(1 - p) * 7}px)` }),
  clipup: (p) => ({ opacity: 1, transform: "none", clip: `inset(${(1 - p) * 100}% 0 0 0)` }), // mask up
  bounce: (p, s) => ({ opacity: p, transform: `translateY(${off(s, 80)}px)` }), // from below, spring overshoot
  rotate: (p, s) => ({ opacity: p, transform: `rotate(${off(s, 200)}deg) scale(${0.6 + s * 0.4})` }),
  unfold: (p, s) => ({ opacity: p, transform: `scaleY(${Math.max(0.04, s)})` }),
  slideblur: (p, s) => ({ opacity: p, transform: `translateX(${off(s, 64)}px)`, filter: `blur(${(1 - p) * 6}px)` }),
  flipdown: (p, s) => ({ opacity: p, transform: `perspective(900px) rotateX(${-off(s, 84)}deg)` }),
  expand: (p) => ({ opacity: 1, transform: "none", clip: `inset(0 ${(1 - p) * 50}% 0 ${(1 - p) * 50}%)` }), // center-out
  wiper: (p) => ({ opacity: 1, transform: "none", clip: `inset(0 0 0 ${(1 - p) * 100}%)` }), // reveal from right
  tilt: (p, s) => ({ opacity: p, transform: `rotate(${off(s, 12)}deg) translateY(${off(s, 30)}px) scale(${0.92 + s * 0.08})` }),
  roll: (p, s) => ({ opacity: p, transform: `translateX(${off(s, 90)}px) rotate(${off(s, 200)}deg)` }),
  skewy: (p, s) => ({ opacity: p, transform: `skewY(${off(s, 10)}deg) translateY(${off(s, 32)}px)` }),
  // SVG stroke draw-on: set --len to the path length on the element (stroke-dasharray follows).
  draw: (p) => ({ opacity: 1, transform: "none", extra: `stroke-dasharray:var(--len,1000);stroke-dashoffset:calc(var(--len,1000) * ${(1 - p).toFixed(3)})` }),
  growx: (p) => ({ opacity: 1, transform: `scaleX(${Math.max(0.001, p).toFixed(4)})` }), // bars: set transform-origin:left
  growy: (p) => ({ opacity: 1, transform: `scaleY(${Math.max(0.001, p).toFixed(4)})` }), // columns: set transform-origin:bottom
  barrel: (p, s) => ({ opacity: p, transform: `perspective(900px) rotateY(${off(s, 140)}deg) scale(${0.7 + s * 0.3})` }),
  slingshot: (p, s) => ({ opacity: p, transform: `translateX(${off(s, 260)}px)` }), // big slide + spring overshoot
};

const REVEAL = 18; // entrance frames
const COUNT = 34; // count-up frames
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
// 画面先行 (visuals lead): the per-element reveal frame already leads the narration — beatFrame() in
// helpers.ts subtracts the lead, and tts-run.mjs gives each scene a matching silent lead-in. So here we
// just read beatFrame() and don't add any offset.

export const HtmlScene: React.FC<SceneProps> = ({ scene, timeline }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nBeats = Math.max(timeline.beats.length, 1);
  const html = scene.html || "";

  // Bound the rule matrix to what the author actually uses.
  const grab = (re: RegExp) => {
    const set = new Set<string>();
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) set.add(m[1]);
    return [...set];
  };
  const delays = grab(/data-delay="(\d+)"/g).map(Number);
  const counts = grab(/data-countup="(\d+)"/g).map(Number);
  const loops = grab(/data-loop="([a-z]+)"/g);
  const staggers = grab(/data-stagger="(\d+)"/g).map(Number);

  const decl = (a: AnimOut) =>
    `opacity:${a.opacity};transform:${a.transform};` +
    (a.filter ? `filter:${a.filter};` : "") +
    (a.clip ? `clip-path:${a.clip};` : "") +
    (a.extra ? `${a.extra};` : "");

  const progAt = (i: number, d: number) => {
    const local = frame - beatFrame(timeline, i) - d; // beatFrame already leads the narration (画面先行)
    const s = spring({ frame: local, fps, durationInFrames: REVEAL, config: { damping: 18, mass: 0.7 } });
    const p = interpolate(local, [0, REVEAL * 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return { p, s, local };
  };

  let rules = "";
  for (let i = 0; i < nBeats; i++) {
    // emit a reveal family for a given delay-selector + computed progress
    const emit = (delaySel: string, p: number, s: number) => {
      for (const name in ANIMS) rules += `[data-beat="${i}"][data-anim="${name}"]${delaySel}{${decl(ANIMS[name](p, s))}}`;
      rules += `[data-beat="${i}"]:not([data-anim])${delaySel}{${decl(ANIMS.up(p, s))}}`;
    };
    const z = progAt(i, 0);
    emit(":not([data-delay])", z.p, z.s); // elements with no data-delay
    for (const d of delays) {
      const g = progAt(i, d);
      emit(`[data-delay="${d}"]`, g.p, g.s);
    }
    // count-up: ::after shows round(N * progress); progress uses a longer COUNT window
    for (const N of counts) {
      const countP = (d: number) => clamp01((frame - beatFrame(timeline, i) - d) / COUNT);
      rules += `[data-countup="${N}"][data-beat="${i}"]:not([data-delay])::after{counter-reset:kvc ${Math.round(N * countP(0))};content:counter(kvc)}`;
      for (const d of delays)
        rules += `[data-countup="${N}"][data-beat="${i}"][data-delay="${d}"]::after{counter-reset:kvc ${Math.round(N * countP(d))};content:counter(kvc)}`;
    }
  }

  // data-stagger="N" on a container → its direct children reveal in sequence starting at beat N
  // (auto-delay; no per-child data-delay needed). The container itself is a static layout box.
  const STAGGER_STEP = 4, STAGGER_MAX = 16;
  for (const N of staggers) {
    for (let k = 1; k <= STAGGER_MAX; k++) {
      const g = progAt(N, (k - 1) * STAGGER_STEP);
      rules += `[data-stagger="${N}"] > *:nth-child(${k}){${decl(ANIMS.up(g.p, g.s))}}`;
    }
  }

  // Continuous ambient loops (frame-driven, deterministic). Put data-loop on decorative elements or
  // wrappers — NOT on the same element as data-beat (both write transform → they'd fight).
  for (const name of loops) {
    let d = "";
    if (name === "float") d = `transform:translateY(${(Math.sin(frame / 18) * 9).toFixed(2)}px)`;
    else if (name === "pulse") d = `transform:scale(${(1 + Math.sin(frame / 12) * 0.045).toFixed(4)})`;
    else if (name === "spin") d = `transform:rotate(${((frame * 2) % 360).toFixed(1)}deg)`;
    else if (name === "sway") d = `transform:rotate(${(Math.sin(frame / 20) * 3).toFixed(2)}deg)`;
    else if (name === "glow") d = `filter:drop-shadow(0 0 ${(10 + Math.abs(Math.sin(frame / 10)) * 16).toFixed(1)}px var(--accent))`;
    else if (name === "bob") d = `transform:translateY(${(Math.sin(frame / 13) * 6).toFixed(2)}px)`;
    else if (name === "breathe") d = `opacity:${(0.72 + Math.abs(Math.sin(frame / 22)) * 0.28).toFixed(3)}`;
    else if (name === "blink") d = `opacity:${Math.floor(frame / 16) % 2 ? 0.25 : 1}`;
    else if (name === "wobble") d = `transform:rotate(${(Math.sin(frame / 9) * 4).toFixed(2)}deg)`;
    else if (name === "orbit") d = `transform:translate(${(Math.cos(frame / 26) * 10).toFixed(2)}px,${(Math.sin(frame / 26) * 10).toFixed(2)}px)`;
    else if (name === "wave") d = `transform:translateY(${(Math.sin(frame / 8) * 7).toFixed(2)}px)`;
    else if (name === "shimmer") d = `background-position:${((frame * 2) % 200).toFixed(1)}% 0`; // 元素需:渐变文字 + background-size:200%
    if (d) rules += `[data-loop="${name}"]{${d}}`;
  }

  const prog = interpolate(frame, [0, Math.max(1, timeline.durationFrames)], [0, 1], { extrapolateRight: "clamp" });
  const baseCss =
    `.kv-root{position:absolute;inset:0;font-family:var(--font);color:var(--fg);--prog:${prog.toFixed(4)};--frame:${frame}}` +
    `.kv-root *{box-sizing:border-box}`;

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <style dangerouslySetInnerHTML={{ __html: baseCss + rules + (scene.css || "") }} />
      <div className="kv-root" dangerouslySetInnerHTML={{ __html: html }} />
    </AbsoluteFill>
  );
};
