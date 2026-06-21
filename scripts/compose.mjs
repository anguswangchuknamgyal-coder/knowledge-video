#!/usr/bin/env node
// Stage 4 (compose): build subtitles.srt from the timeline, concat the per-scene clips in order,
// and mux subtitles into final.mp4. Each scene clip already carries its own (synced) audio.
//
// Usage: node scripts/compose.mjs <run-dir> [--no-subs]
//   --no-subs   skip the soft subtitle track entirely
// (Burned-in captions are produced at render time via `render.mjs --captions`, not here.)

import { existsSync } from "node:fs";
import { readFile, writeFile, rm, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { run, buildSceneAudio, probeResolution } from "./ffutil.mjs";
import { parseArgs } from "./util.mjs";

function srtTime(frame, fps) {
  const totalMs = Math.round((frame / fps) * 1000);
  const p2 = (n) => String(n).padStart(2, "0");
  const ms = totalMs % 1000;
  const s = Math.floor(totalMs / 1000) % 60;
  const m = Math.floor(totalMs / 60000) % 60;
  const h = Math.floor(totalMs / 3600000);
  return `${p2(h)}:${p2(m)}:${p2(s)},${String(ms).padStart(3, "0")}`;
}

// Progressive captions: split each beat's narration into short ONE-LINE cues and time each cue
// proportionally within the beat's spoken window — the caption reveals as it's spoken (说到啥显示啥),
// one line at a time, never running far ahead of the audio, never the whole sentence at once.
// (TTS gives no word-level timing, so we allocate the beat's duration by per-char speaking weight:
// CJK≈1, latin/digit≈0.5, punctuation≈brief pause.)
const CUE_MAX = 20; // max chars per one-line cue
const CUE_MIN = 5;  // a fragment shorter than this gets merged into a neighbor (when it still fits one line)
const PUNCT = /[，。！？、；：,.!?;:…—]/; // ，。！？、；：,.!?;:…—

function charWeight(ch) {
  if (/\s/.test(ch)) return 0;
  if (/[一-鿿㐀-䶿]/.test(ch)) return 1; // CJK ideograph
  if (/[a-zA-Z0-9]/.test(ch)) return 0.5;                // latin / digit (often grouped / faster)
  if (PUNCT.test(ch)) return 0.2;                        // punctuation = brief pause
  return 0.3;
}
const clen = (s) => [...s].length;
const textWeight = (s) => [...s].reduce((w, c) => w + charWeight(c), 0);

// narration → array of one-line cue strings (break at punctuation → hard-wrap long runs → merge tiny
// fragments, but NEVER merge across a sentence end 。！？ so cues don't span two sentences).
const STRONG = /[。！？!?…]/;
function splitCues(text) {
  const raw = [];
  let cur = "";
  for (const ch of text.trim()) {
    cur += ch;
    if (PUNCT.test(ch)) { if (cur.trim()) raw.push({ t: cur, strong: STRONG.test(ch) }); cur = ""; }
  }
  if (cur.trim()) raw.push({ t: cur, strong: true });
  const wrapped = [];
  for (const { t, strong } of raw) {
    let seg = t.replace(/[，。！？、；：,.!?;:…—]+$/g, "").trim(); // drop trailing punct for display
    if (!seg) continue;
    const pieces = [];
    while (clen(seg) > CUE_MAX) {
      const arr = [...seg];
      let cut = CUE_MAX;
      const sp = seg.lastIndexOf(" ", CUE_MAX);
      if (sp >= CUE_MIN) cut = sp;
      pieces.push(arr.slice(0, cut).join("").trim());
      seg = arr.slice(cut).join("").trim();
    }
    if (seg) pieces.push(seg);
    pieces.forEach((p, i) => wrapped.push({ t: p, strong: strong && i === pieces.length - 1 }));
  }
  const merged = [];
  for (const w of wrapped) {
    const prev = merged[merged.length - 1];
    if (prev && !prev.strong && (clen(w.t) < CUE_MIN || clen(prev.t) < CUE_MIN)
        && clen(prev.t) + clen(w.t) + 1 <= CUE_MAX) {
      prev.t = `${prev.t} ${w.t}`.trim();
      prev.strong = w.strong;
    } else {
      merged.push({ ...w });
    }
  }
  return merged.map((m) => m.t).filter(Boolean);
}

function buildSrt(timeline) {
  const fps = timeline.fps;
  const out = [];
  let idx = 1;
  let offset = 0; // cumulative scene frames → global timeline frames
  for (const scene of timeline.scenes) {
    for (const b of scene.beats) {
      const text = (b.narration || "").trim();
      const cues = text ? splitCues(text) : [];
      if (cues.length) {
        const beatStart = offset + b.startFrame;
        const beatFrames = b.durationFrames; // spoken window (pause excluded → caption clears in silence)
        const weights = cues.map(textWeight);
        const total = weights.reduce((a, c) => a + c, 0) || 1;
        let acc = 0;
        for (let i = 0; i < cues.length; i++) {
          const s = beatStart + Math.round((beatFrames * acc) / total);
          acc += weights[i];
          const e = beatStart + Math.round((beatFrames * acc) / total);
          out.push(String(idx++));
          out.push(`${srtTime(s, fps)} --> ${srtTime(Math.max(e, s + 1), fps)}`);
          out.push(cues[i]);
          out.push("");
        }
      }
    }
    offset += scene.durationFrames;
  }
  return out.join("\n");
}

async function main() {
  const [runArg, ...rest] = process.argv.slice(2);
  if (!runArg) throw new Error("用法: node scripts/compose.mjs <run目录> [--no-subs] [--crf N] [--preset p]");
  const flags = parseArgs(rest);
  const runDir = resolve(runArg);

  const timeline = JSON.parse(await readFile(join(runDir, "timeline.json"), "utf8"));
  const fps = timeline.fps;
  if (!timeline.scenes?.length) throw new Error("时间线没有场景");

  // Per-scene clips must exist (run render.mjs first), in timeline order.
  const clips = timeline.scenes.map((s) => ({ id: s.id, path: join(runDir, "render", `${s.id}.mp4`) }));
  const missing = clips.filter((c) => !existsSync(c.path)).map((c) => c.id);
  if (missing.length) throw new Error(`缺少渲染片段: ${missing.join(", ")}(先跑 render.mjs)`);

  // Guard 1: every clip must be newer than the current timeline — else it's stale (rendered against an
  // older timeline) and would splice out-of-sync footage into the final cut.
  const tlMtime = (await stat(join(runDir, "timeline.json"))).mtimeMs;
  const stale = [];
  for (const c of clips) if ((await stat(c.path)).mtimeMs < tlMtime) stale.push(c.id);
  if (stale.length) throw new Error(`这些片段比 timeline.json 旧(疑似过期): ${stale.join(", ")} — 请重渲后再合成`);

  // Guard 2: all clips must share one resolution (the concat filter requires it). Mixing a full-res
  // re-render with leftover draft (--scale=0.5) clips would otherwise fail or warp silently.
  const resos = await Promise.all(clips.map((c) => probeResolution(c.path)));
  const r0 = resos[0];
  const mixed = resos
    .map((r, i) => ({ r, id: clips[i].id }))
    .filter(({ r }) => r.width !== r0.width || r.height !== r0.height);
  if (mixed.length) {
    const list = mixed.map(({ id, r }) => `${id}(${r.width}x${r.height})`).join(", ");
    throw new Error(`片段分辨率不一致(首个 ${r0.width}x${r0.height}):${list} — 请用同一 --draft/全清设置重渲整个 run`);
  }

  // Optional scene transitions (opt-in). Crossfade video (xfade) AND audio (acrossfade) by the SAME
  // overlap, so A/V stay locked together — the per-scene boundaries overlap by --xdur frames (a narration
  // tail briefly bleeds into the next scene). Default path below stays exact-cut / zero-drift. Soft subs
  // are skipped here (the overlap shrinks the timeline; SRT cues would no longer line up).
  if (flags.transition && clips.length >= 2) {
    const T = flags.transition === true ? "fade" : String(flags.transition);
    const ALLOWED = ["fade", "fadeblack", "fadewhite", "dissolve", "wipeleft", "wiperight", "wipeup", "wipedown", "slideleft", "slideright", "slideup", "slidedown", "circleopen", "circleclose", "radial", "smoothleft", "smoothright", "pixelize"];
    if (!ALLOWED.includes(T)) throw new Error(`未知转场 ${T}。可选: ${ALLOWED.join(", ")}`);
    const xt = (Number(flags.xdur) || 12) / fps;
    const durs = timeline.scenes.map((s) => s.durationFrames / fps);
    if (durs.some((d) => d <= xt + 0.05)) throw new Error(`转场 ${xt.toFixed(2)}s 太长(超过某分镜时长),请减小 --xdur`);
    const n = clips.length;
    const args = ["-y", ...clips.flatMap((c) => ["-i", c.path]), ...timeline.scenes.flatMap((s) => ["-i", join(runDir, s.audio)])];
    const vparts = [];
    let vlab = "0:v", running = durs[0];
    for (let k = 1; k < n; k++) {
      const offset = running - xt;
      vparts.push(`[${vlab}][${k}:v]xfade=transition=${T}:duration=${xt.toFixed(4)}:offset=${offset.toFixed(4)}[vx${k}]`);
      vlab = `vx${k}`;
      running = running + durs[k] - xt;
    }
    const aparts = [];
    let alab = `${n}:a`;
    for (let k = 1; k < n; k++) {
      aparts.push(`[${alab}][${n + k}:a]acrossfade=d=${xt.toFixed(4)}:c1=tri:c2=tri[ax${k}]`);
      alab = `ax${k}`;
    }
    const crf = Number(flags.crf) || 18;
    const preset = flags.preset || "medium";
    const finalPath = join(runDir, "final.mp4");
    args.push("-filter_complex", [...vparts, ...aparts].join(";"), "-map", `[${vlab}]`, "-map", `[${alab}]`,
      "-r", String(fps), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", String(crf), "-preset", preset,
      "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", finalPath);
    console.log(`→ 合成成片(转场 ${T} · 重叠 ${xt.toFixed(2)}s · ${n} 场景)…`);
    await run("ffmpeg", args);
    console.log(`✓ 成片 → ${finalPath}  (转场 ${T}, ${n} 场景, 软字幕:无)`);
    return;
  }

  // Subtitles
  const subsEnabled = !flags["no-subs"];
  const srtPath = join(runDir, "subtitles.srt");
  if (subsEnabled) {
    await writeFile(srtPath, buildSrt(timeline));
    console.log(`→ 字幕 → ${srtPath}`);
  }

  // Audio source of truth = a single master track built from the per-scene mp3s (each already exactly
  // durationFrames/fps), concatenated sample-accurately. We deliberately do NOT reuse the clips' embedded
  // audio: its AAC priming makes each clip's decoded audio ~tens of ms longer than its video, which would
  // accumulate as inter-scene drift. One PCM master of exactly totalFrames/fps removes that entirely.
  const masterWav = join(runDir, "render", "_master.wav");
  await buildSceneAudio({
    inputs: timeline.scenes.map((s) => ({ path: join(runDir, s.audio), slotSec: s.durationFrames / fps })),
    outPath: masterWav,
  });

  // Video = the clips concatenated (re-encoded once); audio = the master track; subtitles = soft mov_text.
  const crf = Number(flags.crf) || 18;
  const preset = flags.preset || "medium";
  const finalPath = join(runDir, "final.mp4");
  const audioIdx = clips.length; // master is the input right after the N clips
  const vstreams = clips.map((_, i) => `[${i}:v]`).join("");
  const filter = `${vstreams}concat=n=${clips.length}:v=1:a=0[v]`;

  const args = ["-y", ...clips.flatMap((c) => ["-i", c.path]), "-i", masterWav];
  if (subsEnabled) args.push("-i", srtPath);
  args.push("-filter_complex", filter, "-map", "[v]", "-map", `${audioIdx}:a`);
  if (subsEnabled) args.push("-map", `${audioIdx + 1}`);
  args.push(
    "-r", String(fps),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", String(crf), "-preset", preset,
    "-c:a", "aac", "-b:a", "192k"
  );
  if (subsEnabled) args.push("-c:s", "mov_text");
  args.push("-movflags", "+faststart", finalPath);

  console.log(`→ 合成成片(视频 concat 重编码 + 主音轨 · crf ${crf})…`);
  await run("ffmpeg", args);

  await rm(masterWav, { force: true });
  console.log(`✓ 成片 → ${finalPath}  (${timeline.totalSec ?? "?"}s, ${clips.length} 场景, 软字幕:${subsEnabled ? "有" : "无"})`);
}

main().catch((e) => {
  console.error("✗", e.message);
  process.exit(1);
});
