#!/usr/bin/env node
// Export the skill manual (SKILL.md + references) to a single styled PDF.
// pandoc (md→HTML) + chrome-headless-shell (--print-to-pdf). CJK renders via system fonts (no LaTeX needed).
// Usage: node scripts/export-manual.mjs [输出路径.pdf]   (默认 <skill>/knowledge-video-流程手册.pdf)
// 需要: PATH 上有 pandoc;Remotion 依赖已装(自带 chrome-headless-shell)。
import { readFile, writeFile, readdir, mkdtemp } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CHS_ROOT = join(SKILL, "remotion", "node_modules", ".remotion", "chrome-headless-shell");

// Manual = main flow (SKILL.md) + reference appendices, in reading order.
const PARTS = [
  "SKILL.md",
  "references/styles-and-animation.md",
  "references/storyboard-guide.md",
  "references/schemas.md",
  "references/review-gates.md",
  "references/minimax-api.md",
  "references/recording-guide.md",
];

const stripFrontmatter = (s) => s.replace(/^---\n[\s\S]*?\n---\n/, "");

// Locate the chrome-headless-shell binary under the platform-specific subdir.
async function findChrome(dir) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return null; }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { const hit = await findChrome(p); if (hit) return hit; }
    else if (e.name === "chrome-headless-shell" || e.name === "chrome-headless-shell.exe") return p;
  }
  return null;
}

const css = `<style>
@page { size: A4; margin: 17mm 15mm; }
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
#title-block-header { display: none; }
body { font-family: 'PingFang SC','Hiragino Sans GB','Heiti SC',-apple-system,sans-serif; font-size: 11.5pt; line-height: 1.72; color:#1f2430; }
h1 { page-break-before: always; font-size: 21pt; color:#1a3a8f; border-bottom:3px solid #5b8cff; padding-bottom:6px; }
h1:first-of-type { page-break-before: avoid; margin-top:60px; }
h2 { font-size: 15.5pt; color:#16307a; border-bottom:1px solid #d4dcf0; padding-bottom:4px; margin-top:1.5em; }
h3 { font-size: 12.5pt; color:#2b4a9e; margin-top:1.2em; }
p, li { orphans:2; widows:2; }
code { font-family:'SF Mono',Menlo,monospace; background:#eef1f8; padding:1px 5px; border-radius:4px; font-size:9.3pt; color:#b8336a; }
pre { background:#0f1424; color:#e8ecf6; padding:12px 14px; border-radius:8px; font-size:8.6pt; line-height:1.5; white-space:pre-wrap; word-break:break-word; overflow-wrap:anywhere; page-break-inside:avoid; }
pre code { background:transparent; color:inherit; padding:0; font-size:8.6pt; }
table { border-collapse:collapse; width:100%; font-size:9.6pt; margin:10px 0; page-break-inside:avoid; }
th,td { border:1px solid #c9d2e6; padding:5px 9px; text-align:left; vertical-align:top; }
th { background:#eef2fb; color:#16307a; }
blockquote { border-left:4px solid #5b8cff; background:#f3f6fd; margin:10px 0; padding:6px 14px; color:#3a4660; }
a { color:#2f6bff; text-decoration:none; }
hr { border:none; border-top:1px solid #d4dcf0; margin:18px 0; }
ul,ol { padding-left:1.5em; }
li { margin:2px 0; }
</style>`;

async function main() {
  const outPdf = process.argv[2] ? resolve(process.argv[2]) : join(SKILL, "knowledge-video-流程手册.pdf");
  const chrome = await findChrome(CHS_ROOT);
  if (!chrome) throw new Error(`未找到 chrome-headless-shell(${CHS_ROOT})。先 npm install --prefix ${join(SKILL, "remotion")}`);

  const today = new Date().toISOString().slice(0, 10);
  const cover = `# knowledge-video 流程手册\n\n**知识讲解视频自动化 · Skill 完整流程与作者指南**\n\nRemotion 动画 + MiniMax 海螺克隆配音 + ffmpeg · 音画严格同步 · 四个审核点 · 8 套视觉风格 · 丰富代码驱动动画\n\n生成日期：${today}\n\n`;

  let combined = cover;
  for (const p of PARTS) {
    let txt = await readFile(join(SKILL, p), "utf8");
    if (p === "SKILL.md") txt = stripFrontmatter(txt);
    combined += "\n\n" + txt + "\n\n";
  }

  const tmp = await mkdtemp(join(tmpdir(), "kv-manual-"));
  const mdPath = join(tmp, "manual.md");
  const headPath = join(tmp, "style.html");
  const htmlPath = join(tmp, "manual.html");
  await writeFile(mdPath, combined);
  await writeFile(headPath, css);

  console.log("→ pandoc md → html …");
  await run("pandoc", [mdPath, "-f", "gfm", "-t", "html5", "-s", "--include-in-header", headPath,
    "--metadata", "title= ", "--metadata", "lang=zh", "-o", htmlPath]);

  console.log("→ chrome 无头打印 → pdf …");
  await run(chrome, ["--headless", "--disable-gpu", "--no-sandbox", "--no-pdf-header-footer",
    "--virtual-time-budget=6000", `--print-to-pdf=${outPdf}`, `file://${htmlPath}`]);

  console.log(`✓ 手册 PDF → ${outPdf}`);
}
main().catch((e) => { console.error("✗", e.message, e.stderr || ""); process.exit(1); });
