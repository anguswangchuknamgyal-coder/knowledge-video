import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { StyleDef } from "./styles";
import { ParticleField } from "./ParticleField";

// Per-style animated backdrop. Frame-driven (deterministic), blur-free (filter:blur() stalls the headless
// renderer — use soft gradients instead). Each style has a STRUCTURALLY-UNIQUE, clearly-visible signature
// (three distinctness audits drove out faint/degenerate + same-pattern look-alikes): constellation,
// neon-bars, dot+ring, magazine masthead, glass panes, colour blobs, CRT, ruled paper, blueprint drawing,
// kraft grain, ink wash, carbon weave, vapor grid, sunburst rays, forest shafts, mint waves, coral bokeh,
// arctic hexes, mono geo, sunset horizon. Keep both the motif AND its contrast strong.

const layer = (style: React.CSSProperties): React.CSSProperties => ({ position: "absolute", inset: 0, ...style });
const box = (style: React.CSSProperties): React.CSSProperties => ({ position: "absolute", ...style }); // no inset:0

export const StyleBackdrop: React.FC<{ def: StyleDef }> = ({ def }) => {
  const f = useCurrentFrame();
  const sin = (k: number, a: number) => Math.sin(f / k) * a;
  const cos = (k: number, a: number) => Math.cos(f / k) * a;
  const base = def.vars["--bg"];
  const b2 = def.vars["--bg2"];
  const a1 = def.vars["--accent"];
  const a2 = def.vars["--accent2"];
  const fg = def.vars["--fg"];
  const tint = (pct: number) => `color-mix(in srgb, ${fg} ${pct}%, transparent)`;

  const blob = (color: string, size: number, x: number, y: number, op: number): React.CSSProperties =>
    layer({ width: size, height: size, left: `${x}%`, top: `${y}%`, borderRadius: "50%",
      background: `radial-gradient(circle, ${color} 0%, transparent 62%)`, opacity: op });
  const grid = (c: string, gap: number, op: number): React.CSSProperties =>
    layer({ backgroundImage: `linear-gradient(${c} 1px, transparent 1px), linear-gradient(90deg, ${c} 1px, transparent 1px)`,
      backgroundSize: `${gap}px ${gap}px`, opacity: op });
  const scan = (c: string, gap: number, op: number, shift = 0): React.CSSProperties =>
    layer({ backgroundImage: `repeating-linear-gradient(0deg, ${c} 0 1px, transparent 1px ${gap}px)`, backgroundPositionY: shift, opacity: op });

  switch (def.backdrop) {
    case "aurora": // deepspace — constellation starfield + drifting glows
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1300px 760px at 20% 8%, ${b2} 0%, ${base} 60%)` }}>
          <div style={{ ...blob(a1, 820, 2 + cos(40, 2), 0 + sin(34, 3), 0.3), transform: `translateY(${sin(22, 22)}px)` }} />
          <div style={{ ...blob(a2, 720, 62 + sin(46, 2), 38 + cos(38, 3), 0.22), transform: `translateY(${cos(19, 24)}px)` }} />
          <div style={grid("rgba(255,255,255,.04)", 64, 0.5)} />
          <ParticleField color={a1} color2={a2} count={40} link={200} opacity={0.32} />
        </AbsoluteFill>
      );
    case "neon": // moving horizontal neon sweep bars + glows + grid + scanlines
      return (
        <AbsoluteFill style={{ background: `linear-gradient(160deg, ${base}, ${b2})` }}>
          <div style={{ ...blob(a1, 900, 4 + sin(30, 4), -8 + cos(30, 3), 0.3), transform: `translateX(${sin(26, 30)}px)` }} />
          <div style={{ ...blob(a2, 780, 58 + cos(28, 4), 44 + sin(33, 3), 0.26), transform: `translateX(${cos(24, 30)}px)` }} />
          <div style={layer({ backgroundImage: `repeating-linear-gradient(0deg, transparent 0 38px, ${a2}26 38px 41px, transparent 41px 80px)`, backgroundPositionY: `${(f * 2.2) % 80}px`, opacity: 0.6 })} />
          <div style={grid(`${a1}14`, 60, 0.6)} />
          <div style={scan("rgba(0,0,0,.3)", 4, 0.5, f % 4)} />
        </AbsoluteFill>
      );
    case "paper": // clean — crisp dotted graph-paper (fine dots + sparse accent dots) + one soft glow
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1300px 820px at 78% -6%, ${b2} 0%, ${base} 72%)` }}>
          <div style={blob(a1, 820, -8 + sin(40, 4), -12 + cos(36, 4), 0.1)} />
          <div style={layer({ backgroundImage: `radial-gradient(${tint(20)} 2px, transparent 2.4px)`, backgroundSize: "40px 40px", opacity: 0.85, transform: `translate(${sin(70, 6)}px, ${cos(66, 6)}px)` })} />
          <div style={layer({ backgroundImage: `radial-gradient(${a1}1f 3px, transparent 3.4px)`, backgroundSize: "200px 200px", backgroundPosition: "20px 20px", opacity: 0.85, transform: `translate(${sin(70, 6)}px, ${cos(66, 6)}px)` })} />
        </AbsoluteFill>
      );
    case "editorial": // 杂志:实色报头 + 巨号衬线引号 + 单条竖栏线(无横线网格 → ≠ handnote)
      return (
        <AbsoluteFill style={{ background: base, overflow: "hidden" }}>
          <div style={box({ left: "62%", top: "4%", color: `${a1}1a`, fontSize: 700, fontFamily: "Georgia, serif", fontWeight: 900, lineHeight: 1, transform: `translateY(${sin(60, 10)}px)` })}>”</div>
          <div style={layer({ top: 0, height: 16, background: a1, opacity: 0.92 })} />
          <div style={layer({ borderTop: `2px solid ${tint(22)}`, top: 66, height: 0 })} />
          <div style={layer({ borderLeft: `1px solid ${tint(16)}`, left: "60%", width: 0 })} />
          <div style={blob(a1, 520, 4, 76, 0.05)} />
        </AbsoluteFill>
      );
    case "mesh": // glass — overlapping tilted FROSTED GLASS PANES (≠ blueprint / blobs)
      return (
        <AbsoluteFill style={{ background: `linear-gradient(150deg, ${base}, ${b2})` }}>
          <div style={blob(a1, 900, 10 + sin(40, 5), -6 + cos(34, 5), 0.4)} />
          <div style={blob(a2, 800, 60 + cos(40, 5), 48 + sin(34, 5), 0.36)} />
          <div style={box({ left: "12%", top: "16%", width: 560, height: 720, borderRadius: 34, background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.24)", transform: `rotate(-14deg) translateY(${sin(50, 12)}px)`, boxShadow: "inset 0 3px 0 rgba(255,255,255,.28)" })} />
          <div style={box({ left: "50%", top: "28%", width: 640, height: 800, borderRadius: 38, background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.18)", transform: `rotate(-14deg) translateY(${cos(46, 12)}px)`, boxShadow: "inset 0 3px 0 rgba(255,255,255,.2)" })} />
        </AbsoluteFill>
      );
    case "popblocks": // gradientpop — bold rotating saturated colour blobs (NO stripes → ≠ forest shafts)
      return (
        <AbsoluteFill style={{ background: `linear-gradient(150deg, ${base}, ${b2})` }}>
          <div style={{ ...blob(a1, 940, 2 + sin(30, 8), 4 + cos(26, 7), 0.55), transform: `rotate(${sin(70, 8)}deg)` }} />
          <div style={{ ...blob(a2, 880, 62 + cos(34, 8), 56 + sin(30, 7), 0.48), transform: `rotate(${cos(64, 8)}deg)` }} />
          <div style={{ ...blob(def.vars["--warn"], 720, 38 + sin(40, 6), 16 + cos(36, 6), 0.4), transform: `rotate(${sin(58, 7)}deg)` }} />
          <div style={{ ...blob(a1, 520, 80 + sin(50, 5), 78 + cos(44, 5), 0.34) }} />
        </AbsoluteFill>
      );
    case "crt": // terminal — bright green grid (full screen) + sweeping scan band + green scanlines
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1400px 900px at 50% 50%, ${b2} 0%, ${base} 82%)` }}>
          <div style={grid(`${a1}24`, 40, 0.85)} />
          <div style={layer({ height: 260, top: ((f * 3) % 1340) - 260, background: `linear-gradient(180deg, transparent, ${a1}2e, transparent)`, opacity: 0.55 })} />
          <div style={scan(`${a1}10`, 4, 0.6, f % 4)} />
          <div style={scan("rgba(0,0,0,.45)", 3, 0.5, f % 3)} />
          <div style={layer({ boxShadow: "inset 0 0 300px rgba(0,0,0,.7)", opacity: 0.7 })} />
          <div style={layer({ background: a1, opacity: 0.03 + Math.abs(Math.sin(f / 6)) * 0.03 })} />
        </AbsoluteFill>
      );
    case "ruled": // handnote — full-page ruled lines + red margin + 3-hole punch
      return (
        <AbsoluteFill style={{ background: base }}>
          <div style={layer({ backgroundImage: `repeating-linear-gradient(0deg, transparent 0 63px, rgba(43,127,255,.2) 63px 64px)`, opacity: 0.9 })} />
          <div style={layer({ borderLeft: `2px solid rgba(239,91,140,.42)`, left: 150, width: 0 })} />
          {[210, 540, 870].map((y) => (
            <div key={y} style={box({ left: 74, top: y, width: 26, height: 26, borderRadius: "50%", background: tint(16) })} />
          ))}
          <div style={blob(a2, 520, 74, 66, 0.05)} />
        </AbsoluteFill>
      );
    case "blueprint": // 蓝图:醒目网格 + 旋转的技术制图(同心圆 + 十字标尺)+ 移动量线
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1300px 820px at 50% -4%, ${b2} 0%, ${base} 72%)` }}>
          <div style={grid(`${a1}20`, 30, 1)} />
          <div style={grid(`${a1}3a`, 150, 1)} />
          <svg width="100%" height="100%" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, opacity: 0.5 }}>
            <g stroke={a2} strokeWidth="2" fill="none" transform={`rotate(${(f * 0.1).toFixed(2)} 1480 760)`}>
              <circle cx="1480" cy="760" r="230" />
              <circle cx="1480" cy="760" r="140" strokeDasharray="8 10" />
              <line x1="1170" y1="760" x2="1790" y2="760" />
              <line x1="1480" y1="450" x2="1480" y2="1070" />
            </g>
          </svg>
          <div style={layer({ height: 2, top: (f * 1.6) % 1080, background: a2, opacity: 0.5 })} />
        </AbsoluteFill>
      );
    case "kraft": // 牛皮纸:醒目纸纹颗粒 + 双向纤维交叉(满版纹理,轻暗角 → ≠ editorial 框线)
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1300px 840px at 50% -10%, ${b2} 0%, ${base} 84%)` }}>
          <div style={layer({ backgroundImage: `radial-gradient(${tint(20)} 1.5px, transparent 1.8px)`, backgroundSize: "18px 18px", opacity: 0.65 })} />
          <div style={layer({ backgroundImage: `repeating-linear-gradient(94deg, ${tint(10)} 0 2px, transparent 2px 6px), repeating-linear-gradient(4deg, ${tint(7)} 0 1px, transparent 1px 8px)`, opacity: 0.75 })} />
          <div style={blob(a1, 520, 80, 70, 0.06)} />
          <div style={layer({ boxShadow: "inset 0 0 220px rgba(70,50,25,.32)", opacity: 0.7 })} />
        </AbsoluteFill>
      );
    case "ink": // 水墨:浓淡墨晕从角落晕开(留白)+ 醒目朱砂印章 + 米纸纹
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1300px 900px at 50% -6%, ${b2} 0%, ${base} 78%)` }}>
          <div style={{ ...blob(tint(44), 1320, 54 + sin(60, 2), -30 + cos(54, 2), 1), transform: `translateY(${sin(46, 12)}px)` }} />
          <div style={{ ...blob(tint(32), 1060, -26 + cos(58, 2), 50 + sin(50, 2), 1), transform: `translateX(${cos(44, 12)}px)` }} />
          <div style={blob(tint(20), 760, 24, 82, 1)} />
          <div style={box({ left: "6%", top: "10%", width: 172, height: 172, background: a1, opacity: 0.36, borderRadius: 12, transform: "rotate(-4deg)", boxShadow: `0 0 0 6px ${a1}4a` })} />
          <div style={layer({ backgroundImage: `radial-gradient(${tint(7)} 1.1px, transparent 1.3px)`, backgroundSize: "26px 26px", opacity: 0.5 })} />
        </AbsoluteFill>
      );
    case "carbon": // 碳纤:醒目交织斜纹 + 冷蓝光晕(左上,错开 sunset 暖橙)+ 暗角
      return (
        <AbsoluteFill style={{ background: `linear-gradient(160deg, ${b2}, ${base})` }}>
          <div style={layer({ backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,.13) 0 2px, transparent 2px 8px), repeating-linear-gradient(-45deg, rgba(255,255,255,.085) 0 2px, transparent 2px 8px)", opacity: 0.9 })} />
          <div style={layer({ background: `linear-gradient(118deg, transparent 32%, ${a2}1f 48%, transparent 62%)`, backgroundSize: "320% 100%", backgroundPositionX: `${((f * 1.3) % 320) - 110}%` })} />
          <div style={blob(a2, 700, 14 + sin(36, 4), 16 + cos(30, 4), 0.14)} />
          <div style={{ ...blob(a1, 480, 82 + cos(40, 4), 76 + sin(34, 4), 0.1), transform: `translateY(${sin(24, 16)}px)` }} />
          <div style={layer({ boxShadow: "inset 0 0 320px rgba(0,0,0,.7)" })} />
        </AbsoluteFill>
      );
    case "vapor": // 蒸汽波:落日(压暗)+ 透视网格地面 + 粒子
      return (
        <AbsoluteFill style={{ background: `linear-gradient(180deg, ${base} 0%, ${b2} 52%, ${base} 100%)` }}>
          <div style={box({ width: 520, height: 520, left: "50%", top: "16%", marginLeft: -260, borderRadius: "50%", background: `radial-gradient(circle, ${a1} 0%, transparent 68%)`, opacity: 0.4 })} />
          <div style={layer({ top: "56%", backgroundImage: `repeating-linear-gradient(0deg, ${a2}66 0 2px, transparent 2px 58px), repeating-linear-gradient(90deg, ${a2}3a 0 2px, transparent 2px 92px)`, opacity: 0.5, transform: "perspective(520px) rotateX(62deg)", transformOrigin: "top center" })} />
          <ParticleField color={a1} color2={a2} count={24} link={220} opacity={0.28} />
        </AbsoluteFill>
      );
    case "sunburst": // royal — 醒目金色放射射线(高对比)+ 让出中部文字区(≠ sunset 软日落)
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1300px 900px at 50% 0%, ${b2} 0%, ${base} 72%)` }}>
          <div style={layer({ background: `repeating-conic-gradient(from ${(f * 0.18).toFixed(2)}deg at 50% 8%, ${a1}2e 0deg 3.5deg, transparent 3.5deg 13deg)`, opacity: 0.75 })} />
          <div style={layer({ background: `linear-gradient(180deg, transparent 0%, ${base}d9 40%, ${base}d9 72%, transparent 100%)`, opacity: 0.55 })} />
          <div style={blob(a1, 480, 50, 4, 0.16)} />
          <ParticleField color={a1} color2={a2} count={26} link={210} opacity={0.26} />
        </AbsoluteFill>
      );
    case "canopy": // forest — 斜射光束(115°)+ 林间斑驳光斑 + 粒子
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1200px 820px at 30% -6%, ${b2} 0%, ${base} 72%)` }}>
          <div style={layer({ backgroundImage: `repeating-linear-gradient(115deg, ${a1}14 0 56px, transparent 56px 200px)`, opacity: 0.6, transform: `translateX(${sin(50, 30)}px)` })} />
          <div style={blob(a2, 360, 18 + sin(38, 4), 24 + cos(34, 4), 0.2)} />
          <div style={blob(a1, 300, 64 + cos(42, 4), 60 + sin(36, 4), 0.18)} />
          <div style={blob(a2, 240, 44 + sin(46, 5), 76 + cos(40, 4), 0.15)} />
          <ParticleField color={a1} color2={a2} count={26} link={180} opacity={0.3} />
        </AbsoluteFill>
      );
    case "waves": // mint — 多层正弦波延展至整屏 + 浮泡
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1200px 700px at 70% 0%, ${b2} 0%, ${base} 72%)` }}>
          <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="none" style={{ position: "absolute", inset: 0 }}>
            {[0, 1, 2, 3, 4].map((k) => {
              const yo = 360 + k * 115 + Math.sin(f / 20 + k) * 30;
              return (
                <path key={k} d={`M0 ${yo.toFixed(0)} C 480 ${(yo - 110).toFixed(0)} 960 ${(yo + 100).toFixed(0)} 1440 ${(yo - 70).toFixed(0)} C 1680 ${(yo - 90).toFixed(0)} 1920 ${(yo + 18).toFixed(0)} 1920 ${(yo + 18).toFixed(0)} L1920 1080 L0 1080 Z`} fill={k % 2 ? a2 : a1} opacity={0.16 + k * 0.05} />
              );
            })}
          </svg>
          <div style={blob(a1, 230, 18 + sin(40, 4), 22 + cos(36, 4), 0.14)} />
          <div style={blob(a2, 170, 72 + cos(44, 4), 16 + sin(40, 4), 0.14)} />
        </AbsoluteFill>
      );
    case "bokeh": { // coral — 暖色焦外光斑(加深加密)
      const circles: [number, number, number, string, number][] = [
        [240, 16, 68, a1, 0.18], [160, 72, 22, a2, 0.18], [120, 40, 52, a1, 0.15],
        [190, 84, 64, a2, 0.15], [100, 26, 16, a1, 0.18], [140, 56, 84, a2, 0.14], [80, 50, 38, a1, 0.16],
      ];
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1200px 760px at 60% -8%, ${b2} 0%, ${base} 80%)` }}>
          {circles.map(([sz, x, y, c, op], k) => (
            <div key={k} style={blob(c, sz, x + sin(30 + k * 4, 3), y + cos(28 + k * 3, 4), op)} />
          ))}
        </AbsoluteFill>
      );
    }
    case "frost": { // arctic — 冷色径向 + 较密旋转冰晶(扩散到中部)+ 细雪
      const hexes: [number, number, number][] = [
        [300, 240, 84], [1600, 800, 104], [1500, 200, 60], [900, 540, 96], [560, 820, 74], [1240, 360, 58],
      ];
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1200px 720px at 50% -6%, ${b2} 0%, ${base} 76%)` }}>
          <div style={blob(a1, 520, 8, 6, 0.08)} />
          <div style={blob(a2, 460, 74, 70, 0.07)} />
          <svg width="100%" height="100%" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, opacity: 0.3 }}>
            {hexes.map(([cx, cy, r], k) => {
              const pts = Array.from({ length: 6 }, (_, j) => {
                const a = (Math.PI / 3) * j + f / 120 + k;
                return `${(cx + Math.cos(a) * r).toFixed(0)},${(cy + Math.sin(a) * r).toFixed(0)}`;
              }).join(" ");
              return <polygon key={k} points={pts} fill="none" stroke={a1} strokeWidth={2.5} />;
            })}
          </svg>
          <ParticleField color={a1} color2={a2} count={54} link={170} opacity={0.4} speed={0.6} />
        </AbsoluteFill>
      );
    }
    case "geo": // mono — 加粗大几何线框(黑)+ 一个红色方块强调(≠ clean 纯柔 / arctic 冰晶)
      return (
        <AbsoluteFill style={{ background: base }}>
          <svg width="100%" height="100%" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
            <g transform={`rotate(${(f * 0.18).toFixed(2)} 1440 280)`}>
              <circle cx="1440" cy="280" r="380" fill="none" stroke={fg} strokeWidth="6" opacity="0.14" />
              <circle cx="1440" cy="280" r="250" fill="none" stroke={fg} strokeWidth="6" opacity="0.14" />
              <rect x="1240" y="80" width="400" height="400" fill="none" stroke={fg} strokeWidth="6" opacity="0.1" transform="rotate(12 1440 280)" />
            </g>
            <g transform={`rotate(${(-f * 0.13).toFixed(2)} 260 900)`}>
              <circle cx="260" cy="900" r="320" fill="none" stroke={fg} strokeWidth="6" opacity="0.1" />
            </g>
            <rect x="120" y="120" width="68" height="68" fill={a2} opacity="0.9" />
          </svg>
        </AbsoluteFill>
      );
    case "horizon": // sunset — 清晰地平线 + 半轮落日坐在线上 + 天空横带(结构 ≠ royal 放射)
      return (
        <AbsoluteFill style={{ background: `linear-gradient(180deg, ${b2} 0%, ${base} 56%, ${base} 100%)` }}>
          <div style={layer({ height: "56%", backgroundImage: `repeating-linear-gradient(0deg, ${a1}1c 0 4px, transparent 4px 40px)`, opacity: 0.55, transform: `translateY(${sin(40, 5)}px)` })} />
          <div style={box({ left: "50%", top: "30%", width: 560, height: 560, marginLeft: -280, borderRadius: "50%", background: `radial-gradient(circle, ${a2} 0%, ${a1}66 46%, transparent 72%)`, opacity: 0.72 })} />
          <div style={layer({ top: "56%", background: base })} />
          <div style={box({ left: 0, top: "55.7%", width: "100%", height: 3, background: `${a1}99` })} />
          <div style={box({ left: 0, top: "47%", width: "100%", height: "9%", background: `linear-gradient(180deg, transparent, ${a1}2a)` })} />
          <ParticleField color={a2} color2={a1} count={16} link={220} opacity={0.16} />
        </AbsoluteFill>
      );
    case "swissgrid": // swiss — 严格模块网格 + 竖栏线 + 粗红横杠 + 红方块(国际主义版式)
      return (
        <AbsoluteFill style={{ background: base }}>
          <div style={grid(tint(12), 96, 0.9)} />
          {["16%", "50%", "84%"].map((x) => (
            <div key={x} style={box({ left: x, top: 0, width: 2, height: "100%", background: tint(10) })} />
          ))}
          <div style={box({ left: 0, top: "20%", width: "100%", height: 16, background: a1, opacity: 0.92, transform: `translateX(${sin(80, 6)}px)` })} />
          <div style={box({ left: "84%", top: "64%", width: 150, height: 150, background: a1, opacity: 0.9 })} />
        </AbsoluteFill>
      );
    case "brutal": // brutalist — 粗黑边框 + 原色硬块退到右侧/角落(让出左上+中部文字区)+ 硬投影
      return (
        <AbsoluteFill style={{ background: base, overflow: "hidden" }}>
          <div style={grid("rgba(0,0,0,.9)", 130, 0.08)} />
          <div style={layer({ border: "9px solid #000" })} />
          <div style={{ ...box({ right: "-3%", top: "-5%", width: 240, height: 240, background: a1, border: "5px solid #000", boxShadow: "-12px 12px 0 #000" }), transform: `rotate(6deg) translateY(${sin(50, 7)}px)` }} />
          <div style={{ ...box({ right: "-3%", bottom: "-6%", width: 250, height: 200, background: a2, border: "5px solid #000", boxShadow: "-12px -12px 0 #000" }), transform: `rotate(-5deg) translateY(${cos(46, 7)}px)` }} />
          <div style={box({ left: "3%", bottom: "5%", width: 96, height: 96, background: def.vars["--warn"], border: "5px solid #000", transform: "rotate(-4deg)" })} />
        </AbsoluteFill>
      );
    case "clay": { // claymorphism — 柔和粉彩 + 蓬松圆角块 + 柔软双阴影(无硬边)
      const puff = (x: string, y: string, s: number, c: string, drift: number): React.CSSProperties =>
        box({ left: x, top: y, width: s, height: s, borderRadius: s * 0.28, background: c, opacity: 0.5,
          boxShadow: "18px 18px 40px rgba(120,110,160,.4), -12px -12px 30px rgba(255,255,255,.75)", transform: `translateY(${drift}px)` });
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1200px 820px at 30% 8%, ${b2} 0%, ${base} 82%)` }}>
          <div style={puff("9%", "18%", 320, a1, sin(40, 14))} />
          <div style={puff("64%", "24%", 260, a2, cos(36, 14))} />
          <div style={puff("44%", "60%", 200, def.vars["--warn"], sin(46, 12))} />
        </AbsoluteFill>
      );
    }
    case "lux": // luxury — 暗金:细金竖纹 + 双金线边框 + 顶部柔光 + 金粉粒子(≠ royal 亮放射)
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1300px 920px at 50% -10%, ${b2} 0%, ${base} 76%)` }}>
          <div style={layer({ backgroundImage: `repeating-linear-gradient(90deg, ${a1}12 0 1px, transparent 1px 66px)`, opacity: 0.5 })} />
          <div style={box({ left: "7%", top: "9%", right: "7%", bottom: "9%", border: `1px solid ${a1}55` })} />
          <div style={box({ left: "8.4%", top: "10.6%", right: "8.4%", bottom: "10.6%", border: `1px solid ${a1}22` })} />
          <div style={{ ...blob(a1, 760, 50, -10, 0.12), transform: `translateY(${sin(50, 8)}px)` }} />
          <ParticleField color={a1} color2={a2} count={20} link={200} opacity={0.22} />
        </AbsoluteFill>
      );
    case "riso": // lo-fi 油印 — 半调网点 + 双色套印错位(misregistration)+ 旋转有机块
      return (
        <AbsoluteFill style={{ background: base, overflow: "hidden" }}>
          <div style={layer({ backgroundImage: `radial-gradient(${a1}55 4px, transparent 5px)`, backgroundSize: "22px 22px", opacity: 0.38 })} />
          <div style={box({ left: "12%", top: "20%", width: 360, height: 360, borderRadius: "46% 54% 60% 40%", background: a1, opacity: 0.3, transform: `rotate(-8deg) translate(${6 + sin(60, 3)}px, 4px)` })} />
          <div style={box({ left: "12%", top: "20%", width: 360, height: 360, borderRadius: "46% 54% 60% 40%", background: a2, opacity: 0.26, transform: `rotate(-8deg) translate(${-6 + cos(60, 3)}px, -4px)` })} />
          <div style={box({ left: "58%", top: "50%", width: 320, height: 320, borderRadius: "58% 42% 48% 52%", background: a2, opacity: 0.24, transform: `rotate(${10 + sin(70, 4)}deg)` })} />
        </AbsoluteFill>
      );
    case "organic": // organic — 大地色有机鹅卵石块(陶土/鼠尾草/赭石)+ 细颗粒(≠ coral 焦外圆斑)
      return (
        <AbsoluteFill style={{ background: `radial-gradient(1200px 840px at 28% -6%, ${b2} 0%, ${base} 82%)` }}>
          <div style={box({ left: "4%", top: "42%", width: 540, height: 460, borderRadius: "60% 40% 55% 45% / 55% 50% 50% 45%", background: a2, opacity: 0.22, transform: `translateY(${sin(48, 12)}px)` })} />
          <div style={box({ left: "56%", top: "6%", width: 480, height: 520, borderRadius: "50% 50% 46% 54% / 48% 42% 58% 52%", background: a1, opacity: 0.2, transform: `translateY(${cos(44, 12)}px)` })} />
          <div style={box({ left: "40%", top: "58%", width: 300, height: 280, borderRadius: "55% 45% 50% 50%", background: def.vars["--warn"], opacity: 0.16 })} />
          <div style={layer({ backgroundImage: `radial-gradient(${tint(8)} 1.2px, transparent 1.4px)`, backgroundSize: "26px 26px", opacity: 0.5 })} />
        </AbsoluteFill>
      );
    case "industrial": // industrial — 纯黑 + 单信号色:等宽细网格 + 滚动警示斜纹带 + 旋转方环 + 暗角
      return (
        <AbsoluteFill style={{ background: `linear-gradient(180deg, ${b2}, ${base})` }}>
          <div style={grid("rgba(255,255,255,.05)", 48, 0.9)} />
          <div style={box({ left: 0, top: "16%", width: "100%", height: 50, backgroundImage: `repeating-linear-gradient(135deg, ${a1} 0 24px, #0a0a0a 24px 48px)`, backgroundPositionX: `${(f * 1.3) % 68}px`, opacity: 0.42 })} />
          <div style={box({ left: "70%", top: "58%", width: 280, height: 280, border: `3px solid ${a1}`, opacity: 0.16, transform: `rotate(${(f * 0.2).toFixed(2)}deg)` })} />
          <div style={layer({ boxShadow: "inset 0 0 300px rgba(0,0,0,.6)" })} />
        </AbsoluteFill>
      );
    default:
      return <AbsoluteFill style={{ background: base }} />;
  }
};
