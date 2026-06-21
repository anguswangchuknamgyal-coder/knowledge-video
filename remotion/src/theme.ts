// Design tokens now resolve to CSS vars injected per active style (see styles.ts + Scene.tsx). Each token
// reads its injected var with a deepspace fallback, so every component restyles when meta.style changes —
// and still renders sanely outside an injected root (e.g. Studio previews), where the fallback applies.
export const theme = {
  bg: "var(--bg, #0b1020)",
  bgAccent: "var(--bg2, #131d3b)",
  panel: "var(--panel, #16213f)",
  fg: "var(--fg, #f5f7ff)",
  muted: "var(--muted, #9aa6c7)",
  accent: "var(--accent, #5b8cff)",
  accent2: "var(--accent2, #33d6a6)",
  warn: "var(--warn, #ffb454)",
  line: "var(--border, rgba(255,255,255,0.10))",
  font: "var(--font, -apple-system,'PingFang SC','Hiragino Sans GB','Heiti SC','Microsoft YaHei',sans-serif)",
  mono: "var(--mono, 'SF Mono','Menlo','Cascadia Code','Courier New',monospace)",
  pad: 96, // safe-area padding for 1080p (numeric — used in JS layout)
} as const;
