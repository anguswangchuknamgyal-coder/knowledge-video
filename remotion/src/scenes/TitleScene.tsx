import React from "react";
import { AbsoluteFill } from "remotion";
import type { SceneProps } from "../types";
import { theme } from "../theme";
import { Reveal } from "../ui";
import { beatFrame } from "../helpers";

export const TitleScene: React.FC<SceneProps> = ({ scene, timeline, meta }) => {
  const title = scene.title || meta.title || "";
  const subtitle = scene.subtitle || meta.topic || "";
  return (
    <AbsoluteFill
      style={{
        padding: theme.pad,
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
      }}
    >
      <Reveal at={beatFrame(timeline, 0)} dir="up">
        <div
          style={{
            color: theme.fg,
            fontSize: 96,
            fontWeight: 900,
            fontFamily: theme.font,
            lineHeight: 1.08,
            maxWidth: 1500,
          }}
        >
          {title}
        </div>
      </Reveal>
      <Reveal at={beatFrame(timeline, 0)} dir="none" style={{ marginTop: 40 }}>
        <div style={{ width: 120, height: 6, borderRadius: 3, background: theme.accent }} />
      </Reveal>
      {subtitle ? (
        <Reveal at={beatFrame(timeline, 1)} dir="up" style={{ marginTop: 36 }}>
          <div
            style={{
              color: theme.muted,
              fontSize: 40,
              fontFamily: theme.font,
              maxWidth: 1300,
            }}
          >
            {subtitle}
          </div>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};
