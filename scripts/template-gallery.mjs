#!/usr/bin/env node
// Render a still preview of EVERY html template (sample data, one style), then montage into one image.
// Usage: node scripts/template-gallery.mjs [style]   (default deepspace) → references/template-gallery/
import { mkdir, writeFile, rm, cp } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./ffutil.mjs";
import * as T from "./templates.mjs";

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REMOTION = join(SKILL, "remotion");
const BIN = join(REMOTION, "node_modules", ".bin", "remotion");
const OUT = join(SKILL, "references", "template-gallery");
const STYLE = process.argv[2] || "deepspace";

// timeline: 4 beats spaced out so reveals + stagger + count-up all settle by the still frame
const timeline = {
  id: "g", audio: "", durationSec: 6.7, durationFrames: 200,
  beats: [0, 40, 80, 120].map((f, i) => ({ id: `gb${i}`, narration: ".", startSec: f / 30, durationSec: 1.3, startFrame: f, durationFrames: 40, pauseFrames: 0 })),
};
const STILL_FRAME = 185;

// sample data per template (order = montage order, row-major)
const SAMPLES = [
  ["hero", T.hero({ kicker: "第 3 章", title: "hero 大标题", subtitle: "开场 / 转场" })],
  ["statement", T.statement({ pre: "它不是", highlight: "更高级的玩具", post: "而是生产力" })],
  ["quoteHero", T.quoteHero({ quote: "把复杂的事，讲简单。", attribution: "quoteHero" })],
  ["definition", T.definition({ term: "智能体", en: "agent", def: "能自主感知、决策并行动的 AI 系统。" })],
  ["bigStat", T.bigStat({ kicker: "关键指标", value: 87, unit: "%", label: "任务完成率" })],
  ["kpiRow", T.kpiRow({ title: "三项指标", stats: [{ value: 99, unit: "%", label: "可用性" }, { value: 240, unit: "ms", label: "延迟" }, { value: 5, unit: "x", label: "提速" }] })],
  ["barChart", T.barChart({ title: "各项得分", bars: [{ label: "准确率", value: 92 }, { label: "速度", value: 78 }, { label: "成本", value: 64 }, { label: "覆盖", value: 85 }] })],
  ["donut", T.donut({ value: 73, label: "完成度", sub: "donut 环形" })],
  ["progress", T.progress({ title: "进度", items: [{ label: "设计", pct: 100 }, { label: "开发", pct: 72 }, { label: "测试", pct: 40 }] })],
  ["steps", T.steps({ kicker: "三步走", title: "steps 流程", steps: [{ title: "下指令", desc: "用大白话" }, { title: "自己干", desc: "读写跑查" }, { title: "交结果", desc: "做完交付" }] })],
  ["timeline", T.timeline({ title: "发展时间线", items: [{ time: "2021", title: "起步", desc: "第一版" }, { time: "2023", title: "成长", desc: "规模化" }, { time: "2025", title: "成熟", desc: "全面落地" }] })],
  ["pyramid", T.pyramid({ title: "金字塔", levels: [{ label: "愿景" }, { label: "策略" }, { label: "执行" }, { label: "基础" }] })],
  ["quadrant", T.quadrant({ title: "象限矩阵", xLabel: "影响力", yLabel: "难度", cells: ["快赢", "重点", "顺手", "暂缓"] })],
  ["compareAB", T.compareAB({ left: { title: "网页版", items: ["只能聊", "你复制", "你验证"] }, right: { title: "Claude Code", items: ["能动手", "自己写", "自己跑"] } })],
  ["cards", T.cards({ kicker: "三大能力", title: "cards 卡片", cards: [{ icon: "bolt", title: "快速", desc: "秒级响应" }, { icon: "shield", title: "可靠", desc: "稳定安全" }, { icon: "rocket", title: "强大", desc: "复杂任务" }] })],
  ["iconGrid", T.iconGrid({ title: "功能网格", items: [{ icon: "cpu", label: "模型" }, { icon: "term", label: "终端" }, { icon: "doc", label: "文件" }, { icon: "gear", label: "工具" }, { icon: "chart", label: "分析" }, { icon: "clock", label: "定时" }, { icon: "user", label: "协作" }, { icon: "bulb", label: "创意" }] })],
  ["bulletList", T.bulletList({ kicker: "要点", title: "bulletList", items: ["第一条要点", "第二条要点", "第三条要点", "第四条要点"] })],
  ["checklist", T.checklist({ title: "检查清单", items: ["读懂笔记", "切分 beat", "配音对齐", "渲染合成"] })],
  ["terminal", T.terminal({ title: "claude — zsh", lines: [{ prompt: true, text: "claude '修个 bug'" }, { text: "→ 读取 src/auth.js" }, { text: "→ 定位第 42 行" }, { prompt: true, text: "npm test" }, { text: "✓ 6 个用例通过" }] })],
  ["codeWindow", T.codeWindow({ title: "math.test.js", lang: "js", code: "test('add', () => {\n  expect(add(1, 2)).toBe(3);\n});" })],
  ["imageCard", T.imageCard({ title: "imageCard 图片配文", caption: "无图时自动占位" })],
];

async function main() {
  if (!existsSync(BIN)) throw new Error(`未找到 Remotion CLI:先 npm install --prefix ${REMOTION}`);
  await mkdir(OUT, { recursive: true });
  const tmp = join(OUT, "_props");
  const num = join(OUT, "_num");
  await mkdir(tmp, { recursive: true });
  await mkdir(num, { recursive: true });
  console.log(`→ 渲染 ${SAMPLES.length} 个模板(style=${STYLE})…`);
  for (let i = 0; i < SAMPLES.length; i++) {
    const [name, tpl] = SAMPLES[i];
    const props = {
      meta: { fps: 30, width: 1920, height: 1080, style: STYLE, title: name },
      scene: { id: "g", layout: "html", css: tpl.css, html: tpl.html, beats: timeline.beats },
      timeline,
    };
    const pp = join(tmp, `${name}.json`);
    const out = join(OUT, `${name}.png`);
    await writeFile(pp, JSON.stringify(props));
    await run(BIN, ["still", "src/index.ts", "Scene", out, `--props=${pp}`, `--frame=${STILL_FRAME}`, "--scale=0.33", "--log=error"], { capture: true, cwd: REMOTION });
    await cp(out, join(num, `${String(i).padStart(2, "0")}.png`));
    console.log(`  ✓ ${String(i + 1).padStart(2)}/${SAMPLES.length}  ${name}`);
  }
  const montage = join(OUT, "gallery.png");
  await run("ffmpeg", ["-y", "-framerate", "1", "-i", join(num, "%02d.png"), "-vf", "tile=3x7:padding=8:color=0x0b1020", "-frames:v", "1", montage], { capture: true });
  await rm(tmp, { recursive: true, force: true });
  await rm(num, { recursive: true, force: true });
  console.log(`\n✓ 模板画廊 → ${montage}`);
  console.log(`  顺序(行优先,3列):\n  ` + SAMPLES.map(([n], i) => `${i + 1}.${n}`).join("  "));
}
main().catch((e) => { console.error("✗", e.message); process.exit(1); });
