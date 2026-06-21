import React from "react";
import type { SceneProps } from "../types";
import { theme } from "../theme";
import { Reveal, SceneHeader, Stage } from "../ui";
import { beatFrame, shorten } from "../helpers";

export const DiagramScene: React.FC<SceneProps> = ({ scene, timeline }) => {
  const steps =
    scene.steps?.length
      ? scene.steps
      : scene.beats.map((b) => b.visual || shorten(b.narration, 22));
  const fs = steps.length <= 4 ? 34 : steps.length <= 6 ? 28 : 24;
  const pad = steps.length <= 4 ? "26px 32px" : "18px 22px";
  return (
    <Stage>
      <SceneHeader kicker={scene.kicker ?? scene.subtitle} title={scene.title} />
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18 }}>
        {steps.map((s, i) => (
          <React.Fragment key={i}>
            <Reveal at={beatFrame(timeline, i)} dir="up">
              <div
                style={{
                  background: theme.panel,
                  border: `2px solid ${theme.line}`,
                  borderRadius: 16,
                  padding: pad,
                  color: theme.fg,
                  fontSize: fs,
                  fontWeight: 700,
                  fontFamily: theme.font,
                  maxWidth: 380,
                }}
              >
                <div style={{ color: theme.accent, fontSize: 22, marginBottom: 8 }}>
                  {String(i + 1).padStart(2, "0")}
                </div>
                {s}
              </div>
            </Reveal>
            {i < steps.length - 1 ? (
              <Reveal at={beatFrame(timeline, i + 1)} dir="none">
                <div style={{ color: theme.muted, fontSize: 48 }}>→</div>
              </Reveal>
            ) : null}
          </React.Fragment>
        ))}
      </div>
    </Stage>
  );
};
