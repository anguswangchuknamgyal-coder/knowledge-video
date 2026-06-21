import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { theme } from "./theme";

// Cohesive background shared by every scene.
export const Background: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(1200px 720px at 18% 10%, ${theme.bgAccent} 0%, ${theme.bg} 58%)`,
    }}
  />
);

// Padded content area with vertical centering (the default content stage).
export const Stage: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({
  style,
  children,
}) => (
  <AbsoluteFill
    style={{
      padding: theme.pad,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      overflow: "hidden", // safety net: never let overflowing content bleed off-frame
      ...style,
    }}
  >
    {children}
  </AbsoluteFill>
);

// Fade + slide a child in, starting at frame `at`. Before `at` the child is fully hidden.
export const Reveal: React.FC<{
  at: number;
  dir?: "up" | "left" | "none";
  durationInFrames?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ at, dir = "up", durationInFrames = 16, style, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - at;
  const p = spring({ frame: local, fps, durationInFrames, config: { damping: 200 } });
  const opacity = interpolate(local, [0, durationInFrames * 0.7], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const dist = (1 - p) * 36;
  const transform =
    dir === "up" ? `translateY(${dist}px)` : dir === "left" ? `translateX(${dist}px)` : "none";
  return <div style={{ opacity, transform, ...style }}>{children}</div>;
};

// Kicker + title header used by content layouts.
export const SceneHeader: React.FC<{ kicker?: string; title?: string; at?: number }> = ({
  kicker,
  title,
  at = 0,
}) => {
  if (!title && !kicker) return null;
  return (
    <Reveal at={at} dir="left" style={{ marginBottom: 40 }}>
      {kicker ? (
        <div
          style={{
            color: theme.accent,
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: 2,
            marginBottom: 12,
            fontFamily: theme.font,
          }}
        >
          {kicker}
        </div>
      ) : null}
      {title ? (
        <div
          style={{
            color: theme.fg,
            fontSize: 60,
            fontWeight: 800,
            fontFamily: theme.font,
            lineHeight: 1.12,
          }}
        >
          {title}
        </div>
      ) : null}
    </Reveal>
  );
};
