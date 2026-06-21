import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { TimelineScene } from "./types";
import { theme } from "./theme";
import { beatCues, type Cue } from "./cues";

// Burned-in caption band. Progressive ONE-LINE captions: each beat is split into short cues that
// reveal as they're spoken (说到啥显示啥) — one line at a time, never the whole sentence at once,
// never far ahead of the audio. Timed by the same frames as everything else → in sync. Cleared in
// pauses. (Default pipeline does NOT burn — soft track only; this path is opt-in via render --captions.)
export const Captions: React.FC<{ timeline: TimelineScene }> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const cues = React.useMemo<Cue[]>(
    () => timeline.beats.flatMap((b) => beatCues(b)),
    [timeline]
  );
  const active = cues.find((c) => frame >= c.start && frame < c.end);
  const text = active?.text?.trim();
  if (!text) return null;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        padding: 64,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: 1720,
          textAlign: "center",
          whiteSpace: "nowrap",
          background: "rgba(8,12,24,0.66)",
          color: "#ffffff",
          fontSize: 42,
          fontWeight: 600,
          fontFamily: theme.font,
          lineHeight: 1.3,
          padding: "12px 32px",
          borderRadius: 12,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};
