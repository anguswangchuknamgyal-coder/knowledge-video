import React from "react";
import type { ComparePane, SceneProps } from "../types";
import { theme } from "../theme";
import { Reveal, SceneHeader, Stage } from "../ui";
import { beatFrame } from "../helpers";

export const CompareScene: React.FC<SceneProps> = ({ scene, timeline }) => {
  const left: ComparePane = scene.left ?? { title: "A", items: [] };
  const right: ComparePane = scene.right ?? { title: "B", items: [] };
  const maxItems = Math.max(left.items?.length ?? 0, right.items?.length ?? 0);
  const itemFs = maxItems <= 5 ? 34 : maxItems <= 8 ? 28 : 24;

  // Headers appear at beat 0; items interleave L,R,L,R… across the following beats.
  const Pane: React.FC<{ pane: ComparePane; base: number; accent: string }> = ({
    pane,
    base,
    accent,
  }) => (
    <div
      style={{
        flex: 1,
        background: theme.panel,
        border: `2px solid ${theme.line}`,
        borderRadius: 20,
        padding: 40,
      }}
    >
      <Reveal at={beatFrame(timeline, 0)} dir="up">
        <div
          style={{
            color: accent,
            fontSize: 40,
            fontWeight: 800,
            fontFamily: theme.font,
            marginBottom: 24,
          }}
        >
          {pane.title}
        </div>
      </Reveal>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {(pane.items ?? []).map((it, i) => (
          <Reveal key={i} at={beatFrame(timeline, base + i * 2)} dir="left">
            <div style={{ color: theme.fg, fontSize: itemFs, fontFamily: theme.font, lineHeight: 1.3 }}>
              • {it}
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );

  return (
    <Stage>
      <SceneHeader kicker={scene.kicker ?? scene.subtitle} title={scene.title} />
      <div style={{ display: "flex", gap: 36, alignItems: "flex-start" }}>
        <Pane pane={left} base={1} accent={theme.accent} />
        <Pane pane={right} base={2} accent={theme.accent2} />
      </div>
    </Stage>
  );
};
