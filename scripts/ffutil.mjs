// Thin wrappers around ffmpeg/ffprobe. No external deps.
import { spawn } from "node:child_process";

export function run(cmd, args, { capture = true, cwd } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd, stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit" });
    let out = "", err = "";
    if (capture) {
      p.stdout.on("data", (d) => (out += d));
      p.stderr.on("data", (d) => (err += d));
    }
    p.on("error", reject);
    p.on("close", (code) =>
      code === 0 ? resolve({ code, out, err }) : reject(new Error(`${cmd} 退出码 ${code}: ${(err || out).slice(-400)}`))
    );
  });
}

// Real media duration in seconds (float). This is the single source of truth for A/V sync.
export async function probeDuration(path) {
  const { out } = await run("ffprobe", [
    "-v", "error",
    "-show_entries", "format=duration",
    "-of", "default=nw=1:nk=1",
    path,
  ]);
  const d = parseFloat(out.trim());
  if (!isFinite(d)) throw new Error(`无法读取时长: ${path}`);
  return d;
}

// Width/height of the first video stream (used to catch mixed-resolution clips before concat).
export async function probeResolution(path) {
  const { out } = await run("ffprobe", [
    "-v", "error",
    "-select_streams", "v:0",
    "-show_entries", "stream=width,height",
    "-of", "csv=s=x:p=0",
    path,
  ]);
  const [w, h] = out.trim().split("x").map((n) => parseInt(n, 10));
  if (!w || !h) throw new Error(`无法读取分辨率: ${path}`);
  return { width: w, height: h };
}

// Normalize a recording to a clean, MiniMax-friendly clip: mono / 44.1kHz / loudness-normalized / capped length.
export async function regularizeAudio(input, output, { maxSeconds = 300 } = {}) {
  await run("ffmpeg", [
    "-y", "-i", input,
    "-ac", "1",
    "-ar", "44100",
    "-t", String(maxSeconds),
    "-af", "loudnorm",
    "-b:a", "192k",
    output,
  ]);
  return output;
}

// Assemble one scene's audio from its beats. Each beat is padded with trailing silence (or trimmed)
// to its frame-exact slot length, then all slots are concatenated inside a single filtergraph so the
// result is sample-accurate. Final length == leadSec + Σ slotSec == scene durationFrames / fps.
// inputs: [{ path, slotSec }] in play order. leadSec: silent intro prepended (画面先行 — visuals lead).
export async function buildSceneAudio({ inputs, outPath, sampleRate = 44100, bitrate = "192k", leadSec = 0 }) {
  if (!inputs?.length) throw new Error("buildSceneAudio: 没有输入 beat");
  const args = ["-y"];
  for (const { path } of inputs) args.push("-i", path);
  const chains = inputs.map(
    ({ slotSec }, i) =>
      `[${i}:a]aformat=sample_rates=${sampleRate}:channel_layouts=mono,apad,` +
      `atrim=0:${slotSec.toFixed(6)},asetpts=N/SR/TB[a${i}]`
  );
  const labels = inputs.map((_, i) => `[a${i}]`).join("");
  // adelay prepends `leadSec` of silence so the scene's visuals animate in BEFORE narration starts.
  const tail = leadSec > 0 ? `[cat];[cat]adelay=${Math.round(leadSec * 1000)}:all=1[out]` : `[out]`;
  const filter = `${chains.join(";")};${labels}concat=n=${inputs.length}:v=0:a=1${tail}`;
  args.push(
    "-filter_complex", filter,
    "-map", "[out]",
    "-ar", String(sampleRate),
    "-ac", "1",
    "-b:a", bitrate,
    outPath
  );
  await run("ffmpeg", args);
  return outPath;
}
