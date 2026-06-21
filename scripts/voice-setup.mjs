#!/usr/bin/env node
// One-time voice setup: regularize a reference recording -> upload -> clone -> save voiceId to config/voice.json.
// Usage: node scripts/voice-setup.mjs <reference-audio>
// Requires env MINIMAX_API_KEY / MINIMAX_GROUP_ID and ffmpeg/ffprobe on PATH.

import { existsSync } from "node:fs";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { probeDuration, regularizeAudio } from "./ffutil.mjs";
import { uploadVoiceFile, cloneVoice, synthesize } from "./minimax.mjs";

const SKILL_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG_PATH = join(SKILL_ROOT, "config", "voice.json");
const CONFIG_EXAMPLE = join(SKILL_ROOT, "config", "voice.example.json");

// Custom voice_id: letter-start, alphanumeric, comfortably >= 8 chars (MiniMax naming rules).
function genVoiceId() {
  const ts = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 8);
  return `kvUser${ts}${rand}`;
}

async function main() {
  const input = process.argv[2];
  if (!input || !existsSync(input)) {
    throw new Error("用法: node scripts/voice-setup.mjs <参考音频路径>");
  }

  const work = join(SKILL_ROOT, "work");
  await mkdir(work, { recursive: true });
  const cleaned = join(work, "voice_reference_clean.mp3");

  console.log("→ 规整音频(mono / 44.1k / 响度归一)…");
  await regularizeAudio(input, cleaned);
  const dur = await probeDuration(cleaned);
  if (dur < 10) throw new Error(`样本太短(${dur.toFixed(1)}s),需 ≥ 10 秒。`);
  console.log(`  时长 ${dur.toFixed(1)}s ✓`);

  console.log("→ 上传样本到 MiniMax…");
  const fileId = await uploadVoiceFile(cleaned);
  console.log(`  file_id = ${fileId}`);

  const voiceId = genVoiceId();
  console.log(`→ 克隆声音 voice_id = ${voiceId} …`);
  await cloneVoice({ fileId, voiceId, text: "你好,这是我的克隆声音测试。" });

  let base = {};
  try {
    base = JSON.parse(await readFile(CONFIG_EXAMPLE, "utf8"));
  } catch {}
  delete base._comment;
  const config = { ...base, voiceId };
  await writeFile(CONFIG_PATH, JSON.stringify(config, null, 2));
  console.log(`→ 已写入 ${CONFIG_PATH}`);

  try {
    const testOut = join(work, "voice_test.mp3");
    await synthesize({
      text: "克隆完成,这是用你的声音合成的一句测试。",
      voiceId,
      outPath: testOut,
      model: config.model,
    });
    console.log(`✓ 试听样本: ${testOut}`);
  } catch (e) {
    console.log(`(试听合成跳过/失败: ${e.message})`);
  }

  console.log(`\n✅ 声音设置完成。voiceId = ${voiceId}`);
  console.log("   已设为默认配音声线,后续视频自动使用、无需再设置或选择。");
  console.log("   (重录再跑本脚本即可覆盖默认;临时换别的声线用 tts-run.mjs --voice <id>。)");
}

main().catch((e) => {
  console.error("✗", e.message);
  process.exit(1);
});
