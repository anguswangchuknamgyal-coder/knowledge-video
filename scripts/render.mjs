#!/usr/bin/env node
// Stage 4 (render): render each scene to its own MP4 (with embedded audio) via the generic Remotion
// <Scene> composition, driven by the locked timeline. Scenes render in parallel.
//
// Usage: node scripts/render.mjs <run-dir> [--draft] [--captions] [--scene <id>] [--parallel N]
//   --draft     half-resolution / faster encode for the sync-check pass
//   --captions  burn a per-beat caption band into the render (frame-synced; default off)
//   --scene id  render only one scene (re-render after an edit)
//   --parallel  number of scenes to render concurrently (default 4; main render speed lever)

import { existsSync } from "node:fs";
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./ffutil.mjs";
import { parseArgs, mapLimit } from "./util.mjs";

const SKILL_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REMOTION_DIR = join(SKILL_ROOT, "remotion");
const REMOTION_BIN = join(REMOTION_DIR, "node_modules", ".bin", "remotion");
const ENTRY = "src/index.ts"; // relative to REMOTION_DIR (cwd)
const COMPOSITION = "Scene";

async function main() {
  const [runArg, ...rest] = process.argv.slice(2);
  if (!runArg) throw new Error("用法: node scripts/render.mjs <run目录> [--draft] [--scene id] [--parallel N]");
  const flags = parseArgs(rest);
  const runDir = resolve(runArg);
  const draft = !!flags.draft;
  const captions = !!flags.captions;
  // Scene-level parallelism is the main render speed lever (bundling is ~0.5s, not a factor). On an
  // 8-perf-core M1 Max, 4 concurrent scenes ≈ saturates without thrashing; tune with --parallel.
  const parallel = Number(flags.parallel) || 4;

  if (!existsSync(REMOTION_BIN)) {
    throw new Error(`未找到 Remotion CLI:先 npm install --prefix ${REMOTION_DIR}`);
  }
  const storyboard = JSON.parse(await readFile(join(runDir, "storyboard.json"), "utf8"));
  const timeline = JSON.parse(await readFile(join(runDir, "timeline.json"), "utf8"));

  const sceneById = new Map(storyboard.scenes.map((s) => [s.id, s]));
  const meta = { ...storyboard.meta, fps: timeline.fps ?? storyboard.meta.fps };

  let tScenes = timeline.scenes;
  if (flags.scene) tScenes = tScenes.filter((s) => s.id === flags.scene);
  if (!tScenes.length) throw new Error(flags.scene ? `时间线没有场景 ${flags.scene}` : "时间线没有场景");

  const outDir = join(runDir, "render");
  await mkdir(outDir, { recursive: true });

  console.log(`→ 渲染 ${tScenes.length} 个场景(${draft ? "草稿/半清" : "高清"}${captions ? " · 烧录字幕" : ""} · 并行 ${parallel})…`);
  const results = await mapLimit(tScenes, parallel, async (ts) => {
    const scene = sceneById.get(ts.id);
    if (!scene) throw new Error(`storyboard 缺少场景 ${ts.id}`);
    const props = { meta, scene, timeline: ts, captions };
    const propsPath = join(outDir, `${ts.id}.props.json`);
    const outPath = join(outDir, `${ts.id}.mp4`);
    await writeFile(propsPath, JSON.stringify(props));
    // Delete any prior clip first: if this render fails, no stale mp4 is left for compose to splice.
    await rm(outPath, { force: true });

    const args = [
      "render", ENTRY, COMPOSITION, outPath,
      `--props=${propsPath}`,
      `--public-dir=${runDir}`, // so staticFile("audio/<id>.mp3") resolves to the run's audio
      "--log=error",
      "--overwrite",
    ];
    if (draft) {
      args.push("--scale=0.5", "--crf=28");
    } else {
      // High-quality path only: route H.264 encoding through VideoToolbox on macOS so the CPU is
      // freed up for the next scene. `if-possible` auto-falls back to libx264 where unsupported.
      // Not added on the draft path — its --crf is incompatible with hardware encoding (would fall
      // back to libx264 anyway).
      args.push("--hardware-acceleration=if-possible");
    }

    console.log(`  ▶ 渲染 ${ts.id}(${ts.durationFrames}f)…`);
    const t0 = Date.now();
    await run(REMOTION_BIN, args, { capture: true, cwd: REMOTION_DIR });
    console.log(`  ✓ ${ts.id} → render/${ts.id}.mp4  (${((Date.now() - t0) / 1000).toFixed(1)}s, ${ts.durationFrames}f)`);
    return outPath;
  });

  console.log(`✓ 渲染完成:${results.length} 段 → ${outDir}`);
}

main().catch((e) => {
  console.error("✗", e.message);
  process.exit(1);
});
