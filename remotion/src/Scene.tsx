import React from "react";
import { AbsoluteFill, Audio, staticFile, type CalculateMetadataFunction } from "remotion";
import type { Layout, SceneProps } from "./types";
import { getStyle } from "./styles";
import { StyleBackdrop } from "./StyleBackdrop";
import { Captions } from "./Captions";
import { TitleScene } from "./scenes/TitleScene";
import { BulletsScene } from "./scenes/BulletsScene";
import { DiagramScene } from "./scenes/DiagramScene";
import { ImageScene } from "./scenes/ImageScene";
import { CodeScene } from "./scenes/CodeScene";
import { QuoteScene } from "./scenes/QuoteScene";
import { CompareScene } from "./scenes/CompareScene";
import { HtmlScene } from "./scenes/HtmlScene";

const LAYOUTS: Record<Layout, React.FC<SceneProps>> = {
  title: TitleScene,
  bullets: BulletsScene,
  diagram: DiagramScene,
  image: ImageScene,
  code: CodeScene,
  quote: QuoteScene,
  compare: CompareScene,
  html: HtmlScene,
};

export const Scene: React.FC<SceneProps> = (props) => {
  const Layout = LAYOUTS[props.scene.layout] ?? BulletsScene;
  const style = getStyle(props.meta.style);
  // Inject the active style's tokens as CSS vars on the root → every descendant (templates + html) restyles.
  const rootStyle = {
    ...style.vars,
    backgroundColor: "var(--bg)",
    fontFamily: "var(--font)",
  } as React.CSSProperties;
  return (
    <AbsoluteFill style={rootStyle}>
      <StyleBackdrop def={style} />
      <Layout {...props} />
      {props.captions ? <Captions timeline={props.timeline} /> : null}
      {props.timeline?.audio ? <Audio src={staticFile(props.timeline.audio)} /> : null}
    </AbsoluteFill>
  );
};

// Duration/format come from the locked timeline — never hard-coded in components.
export const calculateSceneMetadata: CalculateMetadataFunction<SceneProps> = ({ props }) => ({
  durationInFrames: Math.max(1, props.timeline.durationFrames),
  fps: props.meta.fps,
  width: props.meta.width,
  height: props.meta.height,
});
