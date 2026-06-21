import React from "react";
import { AbsoluteFill } from "remotion";
import type { SceneProps } from "../types";
import { theme } from "../theme";
import { Reveal } from "../ui";
import { beatFrame } from "../helpers";

export const QuoteScene: React.FC<SceneProps> = ({ scene, timeline }) => {
  const quote = scene.quote || scene.beats[0]?.narration || "";
  return (
    <AbsoluteFill style={{ padding: theme.pad + 40, justifyContent: "center" }}>
      <Reveal at={beatFrame(timeline, 0)} dir="up">
        <div
          style={{
            color: theme.accent,
            fontSize: 160,
            fontWeight: 900,
            fontFamily: theme.font,
            lineHeight: 0.7,
            height: 90,
          }}
        >
          “
        </div>
        <div
          style={{
            color: theme.fg,
            fontSize: 64,
            fontWeight: 700,
            fontFamily: theme.font,
            lineHeight: 1.3,
            maxWidth: 1500,
          }}
        >
          {quote}
        </div>
      </Reveal>
      {scene.attribution ? (
        <Reveal at={beatFrame(timeline, 1)} dir="left" style={{ marginTop: 30 }}>
          <div style={{ color: theme.muted, fontSize: 36, fontFamily: theme.font }}>
            — {scene.attribution}
          </div>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};
