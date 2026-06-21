#!/usr/bin/env node
// Generate BOTH platform covers for a set of video parts, IN PARALLEL:
//   · 抖音 Douyin   3:4  (1080×1440)  → <dir>/cover-douyin.html  + cover-douyin.png
//   · YouTube       16:9 (1280×720)   → <dir>/cover-youtube.html + cover-youtube.png
// One canonical composition per ratio (编辑式左对齐: a left-aligned title column, vertically centered as
// the focal block, with hierarchy + breathing room — NOT every line force-centered, which orphans
// characters and reads as cramped; badge in the top-right corner), re-skinned per style via
// scripts/cover-styles.mjs (20 styles). text-wrap:balance keeps title/hook from dropping lone glyphs.
// Cover text is run through the Douyin banned-word scrubber first (绝对化/导流/翻墙破解 → safe wording).
//
// Usage:
//   node scripts/covers.mjs <spec.mjs|spec.json> [--only douyin|youtube] [--root <dir>]
// Spec (.mjs): `export const parts = [...]` (+ optional `export const root = "/abs"`).
// Spec (.json): { "root": "...", "parts": [...] }
// Each part: { dir, style, badge, kicker, l1, l2, hook, sub?, chips:[...] }
//   dir   = run directory (absolute, or relative to root); cover files are written inside it.
//   l1/l2 = the two title lines (may contain <span class="a|b|ink|w">…</span> for per-word accents).

import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve, isAbsolute, join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawn } from "node:child_process";
import { COVER_STYLES } from "./cover-styles.mjs";
import { scrub } from "./banned-words.mjs";

const SANS = "-apple-system,'PingFang SC','Hiragino Sans GB','Heiti SC',sans-serif";
const MONO = "'SF Mono','Menlo','Cascadia Code',monospace";
const CHROME = process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const RATIOS = {
  douyin: { w: 1080, h: 1440, file: "douyin" },
  youtube: { w: 1280, h: 720, file: "youtube" },
};

// ---- shared visual rules (consume CSS vars; sizes differ per ratio below) ----
const sharedCSS = (skin) => `
*{margin:0;padding:0;box-sizing:border-box}
.title{line-height:1.04;letter-spacing:-1px;font-weight:900;font-family:var(--title-font)}
.title .l1{color:var(--fg)${skin.titleGlow ? `;text-shadow:${skin.titleGlow}` : ""}}
.title .l2{color:var(--accent)${skin.l2Gradient ? `;background:${skin.l2Gradient};-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent` : skin.l2Glow ? `;text-shadow:${skin.l2Glow}` : ""}}
.title .a{color:var(--accent)}.title .b{color:var(--accent2)}.title .ink{color:var(--fg)}.title .w{color:var(--warn)}
.rule{border-radius:5px;background:linear-gradient(90deg,var(--accent),var(--accent2))}
.kicker{font-family:var(--mono);font-weight:800;color:var(--accent)${skin.kickerUpper ? ";text-transform:uppercase;letter-spacing:.16em" : ";letter-spacing:.06em"}}
.hook{font-family:var(--hook-font);font-weight:800;color:var(--fg)}.hook b{color:var(--accent2)}.hook .mono{font-family:var(--mono)}
.chip{font-family:${skin.chipMono ? "var(--mono)" : "var(--hook-font)"};font-weight:700;background:var(--panel);border:1px solid var(--border)}
.chip.a{color:var(--accent);border-color:var(--accent-bd)}.chip.b{color:var(--accent2);border-color:var(--accent2-bd)}
.badge{border-radius:50%;background:var(--panel);border:3px solid var(--accent);display:flex;flex-direction:column;align-items:center;justify-content:center}
.badge .n{font-weight:900;color:var(--accent);line-height:.84;font-family:var(--title-font)${skin.l2Glow ? `;text-shadow:${skin.l2Glow}` : ""}}
.badge .t{font-family:var(--mono);color:var(--muted);letter-spacing:.12em}
.scrim{position:absolute;border-radius:34px;background:linear-gradient(155deg,rgba(255,255,255,.14),rgba(255,255,255,.05));border:1px solid rgba(255,255,255,.26);box-shadow:0 30px 80px rgba(0,0,0,.4);z-index:2}`;

const chips = (arr) => (arr || []).map((t, i) => `<span class="chip ${i % 2 ? "b" : "a"}">${t}</span>`).join("");

// ---- 16:9 YouTube (horizontal · 编辑式左对齐) ----
// 内容是一列左对齐的标题块,整列在画面垂直正中(主块居中),但文字**左对齐、有层级、有留白**——
// 不强行把每行都塞到水平中线。右侧留呼吸位(不对称构图=设计感),标题用 text-wrap:balance 防孤字。
function pageYouTube(p, skin, varsBlock, rules) {
  const css = `${sharedCSS(skin)}
html,body{width:1280px;height:720px}
body{position:relative;overflow:hidden;font-family:var(--ui)}
.bg{position:absolute;inset:0;z-index:0}
.scrim{left:150px;right:150px;top:58px;bottom:58px;border-radius:34px}
.wrap{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;text-align:left;padding:0 96px}
.kicker{font-size:28px;margin-bottom:22px;letter-spacing:.05em}
.title{max-width:1010px}
.title .l1,.title .l2{display:block;font-size:92px;text-wrap:balance}
.rule{width:140px;height:8px;margin:26px 0 22px}
.hook{font-size:38px;line-height:1.25;max-width:900px;text-wrap:balance}
.chips{display:flex;gap:13px;flex-wrap:wrap;justify-content:flex-start;margin-top:28px}
.chip{font-size:26px;padding:10px 20px;border-radius:13px}
.badge{position:absolute;top:46px;right:52px;width:140px;height:140px;z-index:4}
.badge .n{font-size:80px}.badge .t{font-size:23px;margin-top:4px}`;
  return `<!doctype html><html lang="zh"><head><meta charset="utf-8"><style>:root{${varsBlock}}${rules}${css}</style></head>
<body><div class="bg"></div>${skin.backdrop}${skin.panel ? '<div class="scrim"></div>' : ""}
  <div class="wrap">
    <div class="kicker">${p.kicker}</div>
    <div class="title"><span class="l1">${p.l1}</span><span class="l2">${p.l2}</span></div>
    <div class="rule"></div>
    <div class="hook">${p.hook}</div>
    ${p.chips?.length ? `<div class="chips">${chips(p.chips)}</div>` : ""}
  </div>
  ${p.badge ? `<div class="badge"><span class="n">${p.badge}</span><span class="t">${p.badgeSub || "/ 3"}</span></div>` : ""}
</body></html>`;
}

// ---- 3:4 Douyin (portrait · 编辑式左对齐) ----
// 内容是一列左对齐的标题块,整列在画面垂直正中(主块居中,焦点突出),但文字**左对齐、有层级、留白足**——
// 不强行把每行都塞到水平中线(那样会出现孤字、像挤在一起、不好读)。kicker 小标在上,大标题为视觉核心,
// 分割线/副标题/钩子句/标签依次往下,左缘对齐;右侧留呼吸位形成不对称构图。text-wrap:balance 防孤字断行。
function pageDouyin(p, skin, varsBlock, rules) {
  const css = `${sharedCSS(skin)}
html,body{width:1080px;height:1440px}
body{position:relative;overflow:hidden;font-family:var(--ui)}
.bg{position:absolute;inset:0;z-index:0}
.scrim{left:46px;right:46px;top:210px;bottom:210px;border-radius:40px}
.wrap{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;text-align:left;padding:0 96px}
.kicker{font-size:34px;margin-bottom:30px;letter-spacing:.05em}
.title{max-width:892px}
.title .l1,.title .l2{display:block;font-size:120px;text-wrap:balance}
.rule{width:148px;height:11px;margin:40px 0 30px}
.sub{font-size:40px;font-weight:600;color:var(--muted);line-height:1.42;max-width:860px;text-wrap:pretty}
.sub b{color:var(--accent)}.sub .mono{font-family:var(--mono)}
.hook{font-size:56px;line-height:1.24;margin-top:16px;max-width:900px;text-wrap:balance}
.chips{display:flex;gap:16px;flex-wrap:wrap;justify-content:flex-start;margin-top:44px}
.chip{font-size:34px;padding:14px 26px;border-radius:16px}
.badge{position:absolute;top:62px;right:64px;width:160px;height:160px;z-index:4}
.badge .n{font-size:88px}.badge .t{font-size:27px;margin-top:6px}`;
  return `<!doctype html><html lang="zh"><head><meta charset="utf-8"><style>:root{${varsBlock}}${rules}${css}</style></head>
<body><div class="bg"></div>${skin.backdrop}${skin.panel ? '<div class="scrim"></div>' : ""}
  <div class="wrap">
    <div class="kicker">${p.kicker}</div>
    <div class="title"><span class="l1">${p.l1}</span><span class="l2">${p.l2}</span></div>
    <div class="rule"></div>
    ${p.sub ? `<div class="sub">${p.sub}</div>` : ""}
    <div class="hook">${p.hook}</div>
    ${p.chips?.length ? `<div class="chips">${chips(p.chips)}</div>` : ""}
  </div>
  ${p.badge ? `<div class="badge"><span class="n">${p.badge}</span><span class="t">${p.badgeSub || "/ 3"}</span></div>` : ""}
</body></html>`;
}

function buildSkin(styleId) {
  const skin = COVER_STYLES[styleId];
  if (!skin) throw new Error(`未知风格 "${styleId}";可选:${Object.keys(COVER_STYLES).join(", ")}`);
  const i = skin.css.indexOf("\n.");
  const vars = skin.css.slice(0, i).trim();
  const rules = skin.css.slice(i);
  const varsBlock = `${vars}--title-font:${skin.fontTitle};--hook-font:${skin.fontHook || SANS};--ui:${skin.fontUi || SANS};--mono:${MONO};`;
  return { skin, varsBlock, rules };
}

// scrub all visible text fields; return {part, hits}
function scrubPart(p) {
  const hits = [];
  const fields = ["kicker", "l1", "l2", "hook", "sub"];
  for (const f of fields) if (typeof p[f] === "string") { const r = scrub(p[f]); p[f] = r.text; hits.push(...r.hits); }
  if (Array.isArray(p.chips)) p.chips = p.chips.map((c) => { const r = scrub(String(c)); hits.push(...r.hits); return r.text; });
  return hits;
}

function shoot(htmlPath, pngPath, w, h) {
  return new Promise((res, rej) => {
    const args = ["--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
      `--window-size=${w},${h}`, `--screenshot=${pngPath}`, pathToFileURL(htmlPath).href];
    const ps = spawn(CHROME, args, { stdio: "ignore" });
    ps.on("error", rej);
    ps.on("exit", (code) => (code === 0 && existsSync(pngPath) ? res() : rej(new Error(`chrome 退出码 ${code}`))));
  });
}

async function pool(tasks, n = 6) {
  const out = []; let i = 0;
  const workers = Array.from({ length: Math.min(n, tasks.length) }, async () => {
    while (i < tasks.length) { const k = i++; out[k] = await tasks[k](); }
  });
  await Promise.all(workers);
  return out;
}

async function loadSpec(specPath) {
  const abs = resolve(specPath);
  if (abs.endsWith(".json")) { const j = JSON.parse(await readFile(abs, "utf8")); return { root: j.root, parts: j.parts }; }
  const mod = await import(pathToFileURL(abs).href);
  return { root: mod.root || mod.outRoot, parts: mod.parts || mod.PARTS || mod.default };
}

async function main() {
  const args = process.argv.slice(2);
  const specPath = args.find((a) => !a.startsWith("--"));
  const only = (args.find((a) => a.startsWith("--only")) || "").split("=")[1] || (args.includes("--only") ? args[args.indexOf("--only") + 1] : "");
  const rootArg = args.includes("--root") ? args[args.indexOf("--root") + 1] : "";
  if (!specPath) { console.log("用法: node scripts/covers.mjs <spec.mjs|spec.json> [--only douyin|youtube] [--root <dir>]"); process.exit(2); }
  if (!existsSync(CHROME)) { console.error(`✗ 未找到 Chrome:${CHROME}(可用 CHROME_BIN 覆盖)`); process.exit(1); }

  const { root: specRoot, parts } = await loadSpec(specPath);
  const root = rootArg || specRoot || process.cwd();
  const ratios = only ? [RATIOS[only]] : [RATIOS.douyin, RATIOS.youtube];
  if (only && !RATIOS[only]) { console.error(`✗ --only 只能是 douyin 或 youtube`); process.exit(1); }

  console.log(`→ ${parts.length} 个部分 × ${ratios.length} 比例 = ${parts.length * ratios.length} 张封面(并行)`);
  const shots = [];
  let totalHits = 0;
  for (const p of parts) {
    const dir = isAbsolute(p.dir) ? p.dir : join(root, p.dir);
    if (!existsSync(dir)) { console.warn(`  ⚠ 跳过 ${p.dir}:目录不存在`); continue; }
    const hits = scrubPart(p); // mutates p text fields → safe wording
    if (hits.length) { totalHits += hits.length; console.warn(`  ⚠ ${p.dir} 封面文案命中违规词(已替换可替换项):${hits.map((h) => h.term + (h.replacement ? "→" + h.replacement : "(人工)")).join(", ")}`); }
    const { skin, varsBlock, rules } = buildSkin(p.style);
    for (const r of ratios) {
      const html = r.file === "youtube" ? pageYouTube(p, skin, varsBlock, rules) : pageDouyin(p, skin, varsBlock, rules);
      const htmlPath = join(dir, `cover-${r.file}.html`);
      const pngPath = join(dir, `cover-${r.file}.png`);
      await writeFile(htmlPath, html);
      shots.push(() => shoot(htmlPath, pngPath, r.w, r.h).then(() => console.log(`  ✓ ${p.dir}/cover-${r.file}.png (${r.w}×${r.h})`)));
    }
  }
  await pool(shots, 6);
  console.log(`\n✓ 完成:${shots.length} 张封面${totalHits ? `;另有 ${totalHits} 处违规词已处理(营销/敏感词请人工复核)` : ""}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error("✗", e.message); process.exit(1); });
}
