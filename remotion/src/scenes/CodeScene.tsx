import React from "react";
import { useCurrentFrame } from "remotion";
import type { SceneProps } from "../types";
import { theme } from "../theme";
import { Reveal, SceneHeader, Stage } from "../ui";
import { activeBeatIndex, beatFrame } from "../helpers";

export const CodeScene: React.FC<SceneProps> = ({ scene, timeline }) => {
  const frame = useCurrentFrame();
  const code =
    scene.code ||
    scene.beats.map((b) => b.visual).filter(Boolean).join("\n") ||
    "// no code";
  const lines = code.replace(/\n+$/, "").split("\n");
  const activeBeat = activeBeatIndex(timeline, frame);
  const active = new Set<number>(scene.highlights?.[activeBeat] ?? []);
  // Auto-fit: shrink by both line count (vertical) and longest line (horizontal) so big snippets stay on-frame.
  const maxLen = lines.reduce((m, l) => Math.max(m, l.length), 1);
  const fs = Math.max(14, Math.min(30, Math.floor(820 / Math.max(lines.length, 1)), Math.floor(1640 / (maxLen * 0.62))));
  return (
    <Stage>
      <SceneHeader kicker={scene.lang || "code"} title={scene.title} />
      <Reveal at={beatFrame(timeline, 0)} dir="up">
        <div
          style={{
            background: "#0a1228",
            border: `2px solid ${theme.line}`,
            borderRadius: 16,
            padding: "28px 32px",
            fontFamily: theme.mono,
          }}
        >
          {lines.map((ln, i) => {
            const on = active.has(i + 1);
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: 24,
                  background: on ? "rgba(91,140,255,0.16)" : "transparent",
                  borderRadius: 6,
                  padding: "2px 8px",
                }}
              >
                <span
                  style={{
                    color: theme.muted,
                    fontSize: Math.round(fs * 0.85),
                    width: 42,
                    textAlign: "right",
                    userSelect: "none",
                  }}
                >
                  {i + 1}
                </span>
                <span style={{ color: on ? theme.fg : "#cdd6f4", fontSize: fs, whiteSpace: "pre" }}>
                  {ln || " "}
                </span>
              </div>
            );
          })}
        </div>
      </Reveal>
    </Stage>
  );
};
