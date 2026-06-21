#!/usr/bin/env node
// Stage 3 (audio half): synthesize every beat with the cloned voice, measure each clip's REAL duration,
// and emit timeline.json — the single source of truth for A/V sync. Also assembles per-scene audio.
//
// Usage: node scripts/tts-run.mjs <storyboard.json> <run-dir> [--voice <id>] [--model <id>] [--concurrency N] [--fake]
// Requires env MINIMAX_API_KEY / MINIMAX_GROUP_ID and ffmpeg/ffprobe on PATH.
//   --fake (or env KV_TTS_FAKE=1): offline mode — generate a low tone per beat (duration estimated from
//          text length) instead of calling MiniMax. Exercises the full timeline/render chain without creds.

import { existsSync, statSync } from "node:fs";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { run, probeDuration, buildSceneAudio } from "./ffutil.mjs";
import { synthesize } from "./minimax.mjs";
import { sleep, round3, parseArgs, mapLimit } from "./util.mjs";
import { createAdaptiveLimiter } from "./rate-limit.mjs";

const SKILL_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PRESET_FALLBACK = "male-qn-qingse"; // used until the user clones their own voice
const SCENE_AUDIO_CONCURRENCY = 3; // ffmpeg assembly jobs run in parallel, but modestly
// 画面先行 (visuals lead): every scene starts with this many silent frames so its visuals animate in and
// settle just-in-time before narration (tight show-then-tell). Must equal helpers.ts LEAD (20 = entrance
// 18 + 2 buffer): content is fully on screen as it's spoken (never lags) without lingering early. ≈ 0.67s.
const LEAD_FRAMES = 20;

// Offline stand-in for TTS: a quiet tone whose length mimics spoken duration (~4.5 CJK chars/sec, floor 0.8s).
function estimateSpeechSec(text) {
  const n = [...String(text).trim()].length;
  return Math.max(0.8, Math.round((n / 4.5) * 100) / 100);
}
async function fakeSynthesize(text, outPath) {
  const sec = estimateSpeechSec(text);
  await run("ffmpeg", [
    "-y", "-f", "lavfi", "-i", `sine=frequency=220:duration=${sec}`,
    "-af", "volume=0.05", "-ar", "32000", "-ac", "1", "-b:a", "128k", outPath,
  ]);
}

// Retry transient failures (rate limit / network) with exponential backoff + jitter. onRateLimit fires
// on EACH rate-limit hit (even if the call later succeeds) so a shared limiter can slow the whole pool.
async function withRetry(fn, { retries = 6, baseMs = 800, label = "", onRateLimit } = {}) {
  let attempt = 0;
  for (;;) {
    try {
      return await fn();
    } catch (e) {
      const msg = String(e?.message || e);
      const rateLimited = /\b429\b|\[1002\]|限流|rate.?limit/i.test(msg);
      const retryable = rateLimited || /ECONNRESET|ETIMEDOUT|fetch failed|socket hang up|terminated|other side closed|UND_ERR|EPIPE/i.test(msg);
      if (rateLimited && onRateLimit) onRateLimit();
      if (!retryable || attempt >= retries) throw e;
      // rate-limit waits longer (the per-minute window must drain); network errors back off normally.
      const factor = rateLimited ? 1500 : baseMs;
      const delay = Math.round(factor * 2 ** attempt * (0.7 + Math.random() * 0.6));
      attempt++;
      console.warn(`  ↻ 重试 ${label}(第 ${attempt} 次, ${delay}ms): ${msg.slice(0, 90)}`);
      await sleep(delay);
    }
  }
}

async function loadVoiceConfig(flags) {
  const path = join(SKILL_ROOT, "config", "voice.json");
  const examplePath = join(SKILL_ROOT, "config", "voice.example.json");
  let cfg = {};
  let usedExample = false;
  try {
    cfg = JSON.parse(await readFile(path, "utf8"));
  } catch {
    try {
      cfg = JSON.parse(await readFile(examplePath, "utf8"));
      usedExample = true;
    } catch {}
  }
  delete cfg._comment;
  const vs = cfg.voiceSetting || {};
  const as = cfg.audioSetting || {};

  let voiceId = flags.voice || cfg.voiceId;
  if (!voiceId || /REPLACE_WITH/i.test(voiceId)) {
    voiceId = PRESET_FALLBACK;
    console.warn(`⚠ 未配置克隆声线,回退预置声线 ${PRESET_FALLBACK}(先跑通流程,克隆后再换)。`);
  } else if (usedExample && !flags.voice) {
    console.warn(`⚠ 未找到 config/voice.json,使用示例默认设置。`);
  }

  return {
    voiceId,
    model: flags.model || cfg.model || "speech-02-hd",
    speed: vs.speed ?? 1.0,
    vol: vs.vol ?? 1.0,
    pitch: vs.pitch ?? 0,
    emotion: vs.emotion,
    format: as.format || "mp3",
    sampleRate: as.sampleRate || 32000,
    bitrate: as.bitrate || 128000,
    channel: as.channel || 1,
    concurrency: Number(flags.concurrency) || cfg.ttsConcurrency || 4,
  };
}

// Validate a storyboard's scenes and return its flat beat list (ids must be unique → audio filenames).
function flattenBeats(scenes, tag = "") {
  const beats = [];
  const sceneIds = new Set();
  const beatIds = new Set();
  for (const sc of scenes) {
    if (!sc.id || !String(sc.id).trim()) throw new Error(`${tag}存在缺少 id 的场景`);
    if (sceneIds.has(sc.id)) throw new Error(`${tag}重复的场景 id: ${sc.id}`);
    sceneIds.add(sc.id);
    const bs = sc.beats || [];
    if (!bs.length) throw new Error(`${tag}场景 ${sc.id} 没有 beats`);
    for (const b of bs) {
      if (!b.id || !String(b.id).trim()) throw new Error(`${tag}场景 ${sc.id} 存在缺少 id 的 beat`);
      if (beatIds.has(b.id)) throw new Error(`${tag}重复的 beat id: ${b.id}`);
      beatIds.add(b.id);
      if (!b.narration || !String(b.narration).trim()) throw new Error(`${tag}beat ${b.id} narration 为空`);
      beats.push(b);
    }
  }
  return beats;
}

// Parse positional args into TTS jobs. Back-compat single form: `<storyboard.json> <run-dir>`. Batch
// form (one shared rate-limiter across all of them): `<run-dir> [<run-dir> ...]` (storyboard auto-found).
function parseJobs(positional) {
  if (positional.length === 2 && /\.json$/i.test(positional[0])) {
    return [{ storyboardPath: resolve(positional[0]), runDir: resolve(positional[1]) }];
  }
  return positional.map((p) => ({ runDir: resolve(p), storyboardPath: join(resolve(p), "storyboard.json") }));
}

// Per-job: timeline math (the serial sync point) + per-scene audio assembly. Beats already have _durationSec.
async function writeTimeline(job, fps, ext, placeholder) {
  const { scenes, runDir } = job;
  const audioDir = join(runDir, "audio");
  const outScenes = [];
  const sceneBuildJobs = [];
  let totalFrames = 0;
  for (const sc of scenes) {
    let cursor = LEAD_FRAMES; // 画面先行: silent lead-in; narration of beat 0 starts here, not 0
    const tbeats = [];
    const slotInputs = [];
    for (const b of sc.beats) {
      const durationFrames = Math.ceil(b._durationSec * fps); // ceil → slot ≥ real clip (never clip speech)
      const pauseFrames = Math.max(0, Math.round(((b.pauseAfterMs || 0) / 1000) * fps));
      const slotFrames = durationFrames + pauseFrames;
      tbeats.push({
        id: b.id,
        audio: placeholder ? "" : `audio/${b.id}.${ext}`,
        narration: b.narration,
        visual: b.visual ?? "",
        emphasis: b.emphasis ?? [],
        startSec: round3(cursor / fps),
        durationSec: round3(b._durationSec),
        startFrame: cursor,
        durationFrames,
        pauseFrames,
      });
      slotInputs.push({ path: join(audioDir, `${b.id}.${ext}`), slotSec: slotFrames / fps });
      cursor += slotFrames;
    }
    totalFrames += cursor;
    const sceneAudioRel = `audio/${sc.id}.mp3`;
    outScenes.push({
      id: sc.id, audio: placeholder ? "" : sceneAudioRel,
      durationSec: round3(cursor / fps), durationFrames: cursor, beats: tbeats,
    });
    sceneBuildJobs.push({ inputs: slotInputs, outPath: join(runDir, sceneAudioRel), leadSec: LEAD_FRAMES / fps });
  }
  if (!placeholder) {
    await mapLimit(sceneBuildJobs, SCENE_AUDIO_CONCURRENCY, (j) =>
      buildSceneAudio({ inputs: j.inputs, outPath: j.outPath, leadSec: j.leadSec })
    );
  }
  const timeline = { fps, scenes: outScenes, totalSec: round3(totalFrames / fps), totalFrames };
  await writeFile(join(runDir, "timeline.json"), JSON.stringify(timeline, null, 2));
  console.log(`✓ 时间线 → ${runDir.split("/").pop()}/timeline.json  (${timeline.totalSec}s / ${totalFrames} 帧, ${outScenes.length} 场景)`);
}

async function main() {
  const positional = [];
  const rest = [];
  for (const a of process.argv.slice(2)) (a.startsWith("--") ? rest : positional).push(a);
  if (!positional.length) {
    throw new Error("用法: node scripts/tts-run.mjs <storyboard.json> <run目录> | <run目录...> [--placeholder|--fake|--resume] [--concurrency N]");
  }
  const flags = parseArgs(rest);
  const jobs = parseJobs(positional);

  const cfg = await loadVoiceConfig(flags);
  const fake = !!flags.fake || process.env.KV_TTS_FAKE === "1";
  const placeholder = !!flags.placeholder; // estimate durations only, no synthesis (Gate-2 preview)
  const resume = !!flags.resume;            // skip beats whose audio already exists (re-probe instead)
  const ext = fake ? "mp3" : cfg.format || "mp3";

  // Load + validate every job; collect all beats into ONE global list so the limiter spans the whole batch.
  const all = [];
  let fps = 30;
  for (const job of jobs) {
    if (!existsSync(job.storyboardPath)) throw new Error(`找不到 storyboard: ${job.storyboardPath}`);
    const sb = JSON.parse(await readFile(job.storyboardPath, "utf8"));
    fps = sb?.meta?.fps || 30;
    job.scenes = sb?.scenes || [];
    if (!job.scenes.length) throw new Error(`${job.runDir}: storyboard 没有 scenes`);
    const tag = jobs.length > 1 ? `${job.runDir.split("/").pop()}: ` : "";
    const beats = flattenBeats(job.scenes, tag);
    const audioDir = join(job.runDir, "audio");
    if (!placeholder) await mkdir(audioDir, { recursive: true });
    for (const b of beats) all.push({ b, audioDir, tag: tag ? `${job.runDir.split("/").pop()}/` : "" });
  }

  // 1) Per-beat audio.
  if (placeholder) {
    console.log(`→ 占位时间线(--placeholder · 估算时长,不合成音频)· ${jobs.length} 个 run · ${all.length} beat`);
    for (const { b } of all) b._durationSec = estimateSpeechSec(b.narration);
  } else {
    const voiceLabel = fake ? "离线假声(--fake)" : `声线 ${cfg.voiceId} · 模型 ${cfg.model}`;
    // ONE adaptive limiter shared across every beat of every run: AIMD concurrency that rides just under
    // the API's RPM (grows on success, halves + cools down on any 429). Pre-existing audio is skipped, so
    // failed requests never count against us twice. cfg.concurrency seeds the ceiling.
    const seed = Math.max(2, Math.min(cfg.concurrency || 4, 5));
    const limiter = createAdaptiveLimiter({ start: seed, max: Math.max(seed, 6) });
    let done = 0;
    console.log(`→ 合成 ${all.length} 个 beat(${jobs.length} 个 run · 自适应限流 起步并发${seed} · ${voiceLabel})…`);
    await Promise.all(all.map(({ b, audioDir, tag }) =>
      limiter.schedule(async () => {
        const out = join(audioDir, `${b.id}.${ext}`);
        if (resume && existsSync(out) && statSync(out).size > 0) {
          b._durationSec = await probeDuration(out);
          process.stdout.write(`  ⤿ ${tag}${b.id} ${b._durationSec.toFixed(2)}s (已存在,跳过)\n`);
          return;
        }
        await withRetry(
          () => fake ? fakeSynthesize(b.narration, out) : synthesize({
            text: b.narration, voiceId: cfg.voiceId, outPath: out, model: cfg.model,
            speed: cfg.speed, vol: cfg.vol, pitch: cfg.pitch, emotion: cfg.emotion,
            format: cfg.format, sampleRate: cfg.sampleRate, bitrate: cfg.bitrate, channel: cfg.channel,
          }),
          { label: `${tag}${b.id}`, onRateLimit: limiter.penalize }
        );
        b._durationSec = await probeDuration(out);
        done++;
        const st = limiter.stats();
        process.stdout.write(`  ✓ ${tag}${b.id} ${b._durationSec.toFixed(2)}s  [${done}/${all.length} · 并发${st.limit}]\n`);
      })
    ));
  }

  // 2) + 3) Timeline math + scene audio, per run.
  for (const job of jobs) await writeTimeline(job, fps, ext, placeholder);
}

main().catch((e) => {
  console.error("✗", e.message);
  process.exit(1);
});
