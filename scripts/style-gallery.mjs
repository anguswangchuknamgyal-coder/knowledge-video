#!/usr/bin/env node
// Render a still preview of EVERY style preset (same sample content, different meta.style), then montage
// them into one gallery image. Used at the "pick a style" step so the user sees example images.
// Usage: node scripts/style-gallery.mjs   → references/style-gallery/<id>.png + gallery.png
import { mkdir, writeFile, rm, cp } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./ffutil.mjs";

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REMOTION = join(SKILL, "remotion");
const BIN = join(REMOTION, "node_modules", ".bin", "remotion");
const OUT = join(SKILL, "references", "style-gallery");

const STYLES = [
  ["deepspace", "深空科技"], ["neon", "赛博霓虹"], ["clean", "明亮极简"], ["editorial", "杂志编辑"],
  ["glass", "玻璃拟态"], ["gradientpop", "渐变活力"], ["terminal", "终端极客"], ["handnote", "手绘便签"],
  ["blueprint", "工程蓝图"], ["kraft", "牛皮纸复古"], ["mint", "薄荷清新"], ["carbon", "碳纤工业"],
  ["ink", "水墨国风"], ["sunset", "日落暖霓"], ["royal", "午夜紫金"],
  ["forest", "森林深绿"], ["coral", "蜜桃珊瑚"], ["arctic", "极地冰蓝"], ["vapor", "蒸汽波"], ["mono", "极简黑白"],
  ["swiss", "瑞士国际"], ["brutalist", "野兽派"], ["clay", "黏土软萌"], ["luxury", "奢华金调"],
  ["riso", "油印复古"], ["organic", "有机自然"], ["industrial", "工业信号"],
];

const css = `
.g{position:absolute;inset:0;padding:74px 86px;display:flex;flex-direction:column;justify-content:center}
.g-ey{color:var(--accent);font-size:26px;font-weight:800;letter-spacing:4px;margin-bottom:14px;font-family:var(--mono)}
.g-t{font-size:100px;font-weight:900;color:var(--fg);font-family:var(--font-display);line-height:1.04;margin-bottom:12px}
.g-s{font-size:32px;color:var(--muted);margin-bottom:46px}
.g-row{display:flex;gap:22px}
.g-c{flex:1;background:var(--panel);border:1px solid var(--border);border-radius:var(--radius);padding:30px;box-shadow:var(--shadow)}
.g-ic{width:60px;height:60px;border-radius:14px;background:var(--panel2);border:1px solid var(--accent);display:flex;align-items:center;justify-content:center;color:var(--accent);font-size:30px;font-weight:900;margin-bottom:16px}
.g-c.hot{border-color:var(--accent2)}
.g-c.hot .g-ic{color:var(--accent2);border-color:var(--accent2)}
.g-ct{font-size:31px;font-weight:800;color:var(--fg)}
.g-cd{font-size:22px;color:var(--muted);margin-top:8px}
.g-chip{display:inline-block;margin-top:34px;padding:11px 22px;border-radius:999px;background:var(--accent);color:var(--bg);font-weight:800;font-size:27px}`;

const htmlFor = (name) => `
<div class="g">
  <div class="g-ey">KNOWLEDGE VIDEO · 风格预览</div>
  <div class="g-t">${name}</div>
  <div class="g-s">同一套内容 · 一键换风格 · 一支视频锁定一种</div>
  <div class="g-row">
    <div class="g-c"><div class="g-ic">Aa</div><div class="g-ct">标题与正文</div><div class="g-cd">字体 / 配色随风格</div></div>
    <div class="g-c"><div class="g-ic">▤</div><div class="g-ct">面板卡片</div><div class="g-cd">圆角 / 阴影 / 边框</div></div>
    <div class="g-c hot"><div class="g-ic">★</div><div class="g-ct">强调色</div><div class="g-cd">accent2 高亮关键</div></div>
  </div>
  <div><span class="g-chip">agentic</span></div>
</div>`;

const timeline = { id: "g", audio: "", durationSec: 3, durationFrames: 90, beats: [{ id: "gb1", narration: ".", startSec: 0, durationSec: 3, startFrame: 0, durationFrames: 90, pauseFrames: 0 }] };

async function main() {
  if (!existsSync(BIN)) throw new Error(`未找到 Remotion CLI:先 npm install --prefix ${REMOTION}`);
  await mkdir(OUT, { recursive: true });
  const tmp = join(OUT, "_props");
  await mkdir(tmp, { recursive: true });
  const pngs = [];
  for (const [id, name] of STYLES) {
    const props = {
      meta: { fps: 30, width: 1920, height: 1080, style: id, title: name },
      scene: { id: "g", layout: "html", title: name, html: htmlFor(name), css, beats: timeline.beats },
      timeline,
    };
    const propsPath = join(tmp, `${id}.json`);
    const out = join(OUT, `${id}.png`);
    await writeFile(propsPath, JSON.stringify(props));
    console.log(`  ▶ 渲染风格 ${id} (${name})…`);
    await run(BIN, ["still", "src/index.ts", "Scene", out, `--props=${propsPath}`, "--frame=80", "--scale=0.5", "--log=error"], { capture: true, cwd: REMOTION });
    pngs.push(out);
  }
  // montage: dynamic grid, 4 columns × ceil(N/4) rows (tile filter over a numbered sequence)
  const montage = join(OUT, "gallery.png");
  const num = join(OUT, "_num");
  await mkdir(num, { recursive: true });
  for (let i = 0; i < pngs.length; i++) await cp(pngs[i], join(num, `${String(i).padStart(2, "0")}.png`));
  const cols = 4, rows = Math.ceil(pngs.length / cols);
  await run("ffmpeg", ["-y", "-framerate", "1", "-i", join(num, "%02d.png"),
    "-vf", `tile=${cols}x${rows}:padding=8:color=0x0b1020`, "-frames:v", "1", montage], { capture: true });
  await rm(tmp, { recursive: true, force: true });
  await rm(num, { recursive: true, force: true });
  console.log(`\n✓ 风格画廊 → ${montage}`);
  console.log(`  单图 → ${OUT}/<风格id>.png`);
}
main().catch((e) => { console.error("✗", e.message); process.exit(1); });
