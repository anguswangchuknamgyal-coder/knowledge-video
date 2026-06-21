import React from "react";
import { Composition } from "remotion";
import { SmokeTest } from "./components/SmokeTest";
import { Scene, calculateSceneMetadata } from "./Scene";
import type { SceneProps } from "./types";

// A self-contained demo so `Scene` previews in Studio without any run files (audio omitted).
const DEMO_PROPS: SceneProps = {
  meta: { fps: 30, width: 1920, height: 1080, title: "知识讲解视频", topic: "音画同步演示" },
  scene: {
    id: "s1",
    title: "三步搞懂音画同步",
    subtitle: "knowledge-video",
    layout: "bullets",
    beats: [
      { id: "s1b1", narration: "第一步,把旁白切成 beat。" },
      { id: "s1b2", narration: "第二步,每个 beat 单独配音并量真实时长。" },
      { id: "s1b3", narration: "第三步,用真实时长决定画面在第几帧出现。" },
    ],
    bullets: [
      "把旁白切成 beat(句/要点级)",
      "每个 beat 单独配音 → 量真实时长",
      "时长决定画面在第几帧出现",
    ],
  },
  timeline: {
    id: "s1",
    audio: "",
    durationSec: 6,
    durationFrames: 180,
    beats: [
      { id: "s1b1", narration: "第一步,把旁白切成 beat。", startSec: 0, durationSec: 2, startFrame: 0, durationFrames: 60, pauseFrames: 0 },
      { id: "s1b2", narration: "第二步,每个 beat 单独配音并量真实时长。", startSec: 2, durationSec: 2, startFrame: 60, durationFrames: 60, pauseFrames: 0 },
      { id: "s1b3", narration: "第三步,用真实时长决定画面在第几帧出现。", startSec: 4, durationSec: 2, startFrame: 120, durationFrames: 60, pauseFrames: 0 },
    ],
  },
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Generic per-scene composition. render.mjs targets this with each scene's --props. */}
      <Composition
        id="Scene"
        component={Scene}
        calculateMetadata={calculateSceneMetadata}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={DEMO_PROPS}
      />
      {/* Toolchain smoke test (Gate-2 objective-check template). */}
      <Composition
        id="SmokeTest"
        component={SmokeTest}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ title: "knowledge-video 工具链就绪" }}
      />
    </>
  );
};
