// Kinetic-text helpers for html-layout scenes. They split text into per-unit <span>s that stagger via
// data-delay, so the HtmlScene engine animates each char/word in sequence (typewriter, char rise, etc.).
// Import in a storyboard build script:  import { chars, words, typewriter } from "<skill>/scripts/kinetic.mjs"
// Remember in the scene css:  .kc,.kw{display:inline-block}  .kt{display:inline-block}
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Per-character reveal. step = frames between consecutive chars; start = extra lead-in frames.
export function chars(text, { beat = 0, anim = "up", step = 2, start = 0, cls = "kc" } = {}) {
  return [...String(text)]
    .map((ch, i) => {
      const c = ch === " " ? "&nbsp;" : esc(ch);
      return `<span class="${cls}" data-beat="${beat}" data-anim="${anim}" data-delay="${start + i * step}">${c}</span>`;
    })
    .join("");
}

// Per-word reveal (split on spaces by default).
export function words(text, { beat = 0, anim = "up", step = 3, start = 0, cls = "kw" } = {}) {
  return String(text)
    .split(" ")
    .map((w, i) => `<span class="${cls}" data-beat="${beat}" data-anim="${anim}" data-delay="${start + i * step}">${esc(w)}</span>`)
    .join("&nbsp;");
}

// Typewriter wipe — single element revealed left-to-right via the "type" anim.
export function typewriter(text, { beat = 0, cls = "kt" } = {}) {
  return `<span class="${cls}" data-beat="${beat}" data-anim="type">${esc(text)}</span>`;
}
