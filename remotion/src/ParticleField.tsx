import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

// Animated constellation / node-link field. Positions are deterministic (hash of index, no Math.random)
// and drift via frame-driven sin/cos, so renders are reproducible. Nearby nodes get connected by lines.
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const ParticleField: React.FC<{
  color: string;
  color2?: string;
  count?: number;
  link?: number;
  opacity?: number;
  speed?: number;
}> = ({ color, color2, count = 42, link = 220, opacity = 0.5, speed = 1 }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const pts: { x: number; y: number; c: string }[] = [];
  for (let i = 0; i < count; i++) {
    const x = hash(i) * width + Math.sin((f / 52) * speed + i) * 32;
    const y = hash(i + 99) * height + Math.cos((f / 60) * speed + i * 1.3) * 32;
    pts.push({ x, y, c: i % 4 === 0 ? color2 || color : color });
  }
  const lines: { x1: number; y1: number; x2: number; y2: number; o: number }[] = [];
  for (let i = 0; i < count; i++)
    for (let j = i + 1; j < count; j++) {
      const dx = pts[i].x - pts[j].x;
      const dy = pts[i].y - pts[j].y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < link) lines.push({ x1: pts[i].x, y1: pts[i].y, x2: pts[j].x, y2: pts[j].y, o: (1 - d / link) * 0.55 });
    }
  return (
    <AbsoluteFill style={{ opacity }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {lines.map((l, k) => (
          <line key={`l${k}`} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={color} strokeOpacity={l.o} strokeWidth={1.4} />
        ))}
        {pts.map((p, k) => (
          <circle key={`c${k}`} cx={p.x} cy={p.y} r={3} fill={p.c} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};
