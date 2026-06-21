import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import type { SceneProps } from "../types";
import { theme } from "../theme";
import { Reveal, SceneHeader } from "../ui";
import { beatFrame } from "../helpers";

export const ImageScene: React.FC<SceneProps> = ({ scene, timeline }) => {
  return (
    <AbsoluteFill
      style={{ padding: theme.pad, display: "flex", flexDirection: "column", minHeight: 0 }}
    >
      <SceneHeader kicker={scene.subtitle} title={scene.title} />
      <Reveal
        at={beatFrame(timeline, 0)}
        dir="up"
        style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}
      >
        <div
          style={{
            flex: 1,
            borderRadius: 20,
            overflow: "hidden",
            border: `2px solid ${theme.line}`,
            background: theme.panel,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: 0,
          }}
        >
          {scene.asset ? (
            <Img
              src={staticFile(scene.asset)}
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          ) : (
            <div
              style={{
                color: theme.muted,
                fontSize: 32,
                fontFamily: theme.font,
                padding: 48,
                textAlign: "center",
              }}
            >
              {scene.visualNotes || "(图片占位)"}
            </div>
          )}
        </div>
        {scene.caption ? (
          <div
            style={{
              color: theme.muted,
              fontSize: 30,
              fontFamily: theme.font,
              marginTop: 18,
            }}
          >
            {scene.caption}
          </div>
        ) : null}
      </Reveal>
    </AbsoluteFill>
  );
};
