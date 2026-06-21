#!/usr/bin/env node
// Objective gate checks. Each subcommand validates one artifact and prints a structured verdict
// (and exits non-zero on fail) so it can be run by a human OR consumed by a reviewer subagent.
//
// Usage:
//   node scripts/checks.mjs storyboard <storyboard.json>   # Gate 1 objective: schema/ids/layout
//   node scripts/checks.mjs timeline   <run-dir>            # Gate 3 objective: sync invariants + audio
//   node scripts/checks.mjs final      <run-dir>            # Gate 4 objective: resolution/codec/duration

import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { run, probeDuration, probeResolution } from "./ffutil.mjs";
import { scanStoryboard } from "./banned-words.mjs";

const LAYOUTS = ["title", "bullets", "diagram", "image", "code", "quote", "compare", "html"];
const STYLE_IDS = [
  "deepspace", "neon", "clean", "editorial", "glass", "gradientpop", "terminal", "handnote",
  "blueprint", "kraft", "mint", "carbon", "ink", "sunset", "royal",
  "forest", "coral", "arctic", "vapor", "mono",
  "swiss", "brutalist", "clay", "luxury", "riso", "organic", "industrial",
];

function verdict(gate, checks) {
  const issues = checks.filter((c) => !c.ok);
  const v = { gate, verdict: issues.length ? "fail" : "pass", checks, issues };
  for (const c of checks) console.log(`  ${c.ok ? "✓" : "✗"} ${c.name}${c.detail ? " — " + c.detail : ""}`);
  console.log(`\n${v.verdict === "pass" ? "✅" : "❌"} [${gate}] ${v.verdict.toUpperCase()}`);
  console.log("JSON " + JSON.stringify(v));
  return v;
}

async function checkStoryboard(file) {
  const sb = JSON.parse(await readFile(resolve(file), "utf8"));
  const checks = [];
  const add = (name, ok, detail = "") => checks.push({ name, ok, detail });

  const m = sb.meta || {};
  add("meta.fps/width/height 为正数", m.fps > 0 && m.width > 0 && m.height > 0, `${m.width}x${m.height}@${m.fps}`);
  add("meta.style 合法(或缺省)", !m.style || STYLE_IDS.includes(m.style), m.style ? `${m.style}${STYLE_IDS.includes(m.style) ? "" : " 未知"}` : "默认 deepspace");
  const scenes = sb.scenes || [];
  add("至少 1 个场景", scenes.length > 0, `${scenes.length} 个`);

  const sids = new Set();
  const bids = new Set();
  let dupS = [], dupB = [], badLayout = [], emptyNarr = [], negPause = [], noBeats = [], emptyHtml = [];
  for (const sc of scenes) {
    if (!sc.id || sids.has(sc.id)) dupS.push(sc.id || "(空)");
    sids.add(sc.id);
    if (!LAYOUTS.includes(sc.layout)) badLayout.push(`${sc.id}:${sc.layout}`);
    if (sc.layout === "html" && !(sc.html && String(sc.html).trim())) emptyHtml.push(sc.id);
    const bs = sc.beats || [];
    if (!bs.length) noBeats.push(sc.id);
    for (const b of bs) {
      if (!b.id || bids.has(b.id)) dupB.push(b.id || "(空)");
      bids.add(b.id);
      if (!b.narration || !String(b.narration).trim()) emptyNarr.push(b.id);
      if (typeof b.pauseAfterMs === "number" && b.pauseAfterMs < 0) negPause.push(b.id);
    }
  }
  add("场景 id 唯一且非空", dupS.length === 0, dupS.join(","));
  add("beat id 唯一且非空", dupB.length === 0, dupB.join(","));
  add("layout 合法", badLayout.length === 0, badLayout.join(","));
  add("html 场景有非空 html 字段", emptyHtml.length === 0, emptyHtml.join(","));
  add("每个场景有 beats", noBeats.length === 0, noBeats.join(","));
  add("每个 beat 有非空 narration", emptyNarr.length === 0, emptyNarr.join(","));
  add("pauseAfterMs 非负", negPause.length === 0, negPause.join(","));

  // 抖音违规词规避（广告法绝对化/营销导流/技术违规）——源头就清掉
  const banReport = scanStoryboard(sb);
  const banHits = banReport.flatMap((r) => r.hits.map((h) => `${r.where}:「${h.term}」${h.replacement ? "→" + h.replacement : "(人工)"}`));
  add("无抖音违规词(广告法绝对化/导流/翻墙破解等)", banHits.length === 0, banHits.slice(0, 12).join(" · ") + (banHits.length > 12 ? ` …共${banHits.length}处` : ""));

  return verdict("storyboard", checks);
}

async function checkTimeline(runDir) {
  const root = resolve(runDir);
  const tl = JSON.parse(await readFile(join(root, "timeline.json"), "utf8"));
  const fps = tl.fps;
  const checks = [];
  const add = (name, ok, detail = "") => checks.push({ name, ok, detail });
  add("fps 为正数", fps > 0, String(fps));

  let total = 0;
  let structOk = true, structDetail = "";
  for (const sc of tl.scenes || []) {
    let cursor = 0;
    for (let i = 0; i < sc.beats.length; i++) {
      const b = sc.beats[i];
      if (b.startFrame !== cursor) { structOk = false; structDetail = `${b.id} startFrame ${b.startFrame}≠${cursor}`; }
      if (!(b.durationFrames >= 1) || b.pauseFrames < 0) { structOk = false; structDetail = `${b.id} 帧值非法`; }
      if (!b.narration || !String(b.narration).trim()) { structOk = false; structDetail = `${b.id} narration 空`; }
      cursor += b.durationFrames + b.pauseFrames;
    }
    if (sc.durationFrames !== cursor) { structOk = false; structDetail = `${sc.id} durationFrames≠Σbeat(${cursor})`; }
    total += sc.durationFrames;
  }
  add("beat 排期连续(首0/无缝/无重叠)且帧值合法", structOk, structDetail);
  add("totalFrames == Σ 分镜", total === tl.totalFrames, `${tl.totalFrames} vs ${total}`);

  // Audio↔frame alignment (skipped in placeholder timelines where scene.audio == "").
  const audioScenes = (tl.scenes || []).filter((s) => s.audio);
  if (audioScenes.length) {
    let aOk = true, aDetail = "";
    for (const sc of audioScenes) {
      const p = join(root, sc.audio);
      if (!existsSync(p)) { aOk = false; aDetail = `缺音频 ${sc.audio}`; continue; }
      const dur = await probeDuration(p);
      const expect = sc.durationFrames / fps;
      if (Math.abs(dur - expect) > 1 / fps) { aOk = false; aDetail = `${sc.id} 音频 ${dur.toFixed(3)}≠${expect.toFixed(3)}`; }
    }
    add("分镜音频时长 ≈ durationFrames/fps(<1帧)", aOk, aDetail);
  } else {
    add("(占位时间线:跳过音频对齐检查)", true, "placeholder");
  }
  return verdict("timeline", checks);
}

// Return the list of stream codec types ("video","audio","subtitle"). We query codec_type alone
// because ffprobe's csv emits multi-field rows in its own internal order, not the requested order.
async function probeStreamTypes(path) {
  const { out } = await run("ffprobe", [
    "-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", path,
  ]);
  return out.trim().split("\n").map((l) => l.replace(/,+$/, "").trim()).filter(Boolean);
}

async function checkFinal(runDir) {
  const root = resolve(runDir);
  const tl = JSON.parse(await readFile(join(root, "timeline.json"), "utf8"));
  let meta = {};
  try { meta = (JSON.parse(await readFile(join(root, "storyboard.json"), "utf8"))).meta || {}; } catch {}
  const finalPath = join(root, "final.mp4");
  const checks = [];
  const add = (name, ok, detail = "") => checks.push({ name, ok, detail });

  if (!existsSync(finalPath)) return verdict("final", [{ name: "final.mp4 存在", ok: false, detail: "未找到(先跑 compose.mjs)" }]);

  const { width, height } = await probeResolution(finalPath);
  add("分辨率匹配 storyboard", !meta.width || (width === meta.width && height === meta.height), `${width}x${height} vs ${meta.width}x${meta.height}`);

  const types = await probeStreamTypes(finalPath);
  add("含视频轨", types.includes("video"), types.join("+"));
  add("含音频轨", types.includes("audio"), types.join("+"));

  const dur = await probeDuration(finalPath);
  const expect = tl.totalFrames / tl.fps;
  add("时长 ≈ 时间线总长(<0.3s)", Math.abs(dur - expect) <= 0.3, `${dur.toFixed(3)} vs ${expect.toFixed(3)}`);
  return verdict("final", checks);
}

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  let v;
  if (cmd === "storyboard" && arg) v = await checkStoryboard(arg);
  else if (cmd === "timeline" && arg) v = await checkTimeline(arg);
  else if (cmd === "final" && arg) v = await checkFinal(arg);
  else {
    console.log("用法: node scripts/checks.mjs <storyboard|timeline|final> <文件或run目录>");
    process.exit(2);
  }
  process.exit(v.verdict === "pass" ? 0 : 1);
}

main().catch((e) => {
  console.error("✗", e.message);
  process.exit(1);
});
