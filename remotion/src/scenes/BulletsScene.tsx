import React from "react";
import type { SceneProps } from "../types";
import { theme } from "../theme";
import { Reveal, SceneHeader, Stage } from "../ui";
import { beatFrame, shorten } from "../helpers";

export const BulletsScene: React.FC<SceneProps> = ({ scene, timeline }) => {
  const items =
    scene.bullets?.length
      ? scene.bullets
      : scene.beats.map((b) => b.visual || b.emphasis?.[0] || shorten(b.narration));
  // Auto-shrink so many bullets still fit the 1080p safe area.
  const fs = items.length <= 5 ? 44 : items.length <= 7 ? 38 : 32;
  const gap = items.length <= 5 ? 28 : items.length <= 7 ? 20 : 14;
  const dot = Math.round(fs * 0.4);
  return (
    <Stage>
      <SceneHeader kicker={scene.kicker ?? scene.subtitle} title={scene.title} />
      <div style={{ display: "flex", flexDirection: "column", gap }}>
        {items.map((t, i) => (
          <Reveal key={i} at={beatFrame(timeline, i)} dir="left">
            <div style={{ display: "flex", alignItems: "flex-start", gap: 22 }}>
              <div
                style={{
                  marginTop: fs * 0.35,
                  width: dot,
                  height: dot,
                  borderRadius: 5,
                  background: i % 2 ? theme.accent2 : theme.accent,
                  flex: "0 0 auto",
                }}
              />
              <div
                style={{
                  color: theme.fg,
                  fontSize: fs,
                  fontWeight: 600,
                  fontFamily: theme.font,
                  lineHeight: 1.3,
                }}
              >
                {t}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </Stage>
  );
};
