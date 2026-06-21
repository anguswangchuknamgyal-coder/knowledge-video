// 抖音/短视频平台违规词规避（广告法绝对化用语 + 营销导流 + 平台敏感 + 技术违规）。
// 用法：
//   import { scrub, scan } from "./banned-words.mjs"
//   const { text, hits } = scrub("这是最重要的一句话")  // → 自动替换 + 列出命中
//   const hits = scan(text)                              // → 只标记不改
// 设计：在「阶段1 写分镜旁白」与「封面文案」时就跑，把风险词在源头换掉，避免审核被限流/打回。
// 注意：宁可多报（false positive 易于人工放过），也别漏报营销绝对化词。

// 1) 广告法「绝对化用语」——短视频审核最常踩的雷。能自动替换的给安全近义词，替换后语义基本不变。
const ABSOLUTE = [
  // 最X 评价性（不含「最后/最近/最终/最初/最早/最晚」这些时间词，下面用白名单排除）
  ["最重要", "很关键"], ["最好的", "很好的"], ["最好别", "尽量别"], ["最好是", "建议"], ["最好", "建议"],
  ["最强", "很强"], ["最佳", "优秀"], ["最优", "更优"], ["最棒", "很棒"], ["最牛", "很厉害"],
  ["最高级", "高级"], ["最先进", "先进"], ["最高频", "高频"], ["最常用", "常用"], ["最该", "该"],
  ["最可靠", "可靠"], ["最准确", "很准确"], ["最快", "很快"], ["最省", "省"],
  // 其它绝对化
  ["第一品牌", "知名品牌"], ["全球第一", "领先"], ["全国第一", "靠前"], ["排名第一", "排名靠前"], ["业内第一", "业内靠前"],
  ["独一无二", "少见"], ["独家", "自有"], ["唯一选择", "不错的选择"], ["顶级", "高端"], ["顶尖", "出色"],
  ["极致", "出色"], ["极品", "精品"], ["完美", "出色"], ["万能", "通用"], ["百分百", "几乎"], ["百分之百", "几乎"],
  ["100%", "几乎100"], ["绝对", "确实"], ["史上最", "少有的"], ["前所未有", "少见"], ["无与伦比", "出众"],
  ["无敌", "很强"], ["秒杀", "明显胜过"], ["碾压", "明显胜过"], ["王牌", "主力"], ["首选", "可优先考虑"],
  ["领导品牌", "知名品牌"], ["国家级", "高规格"], ["世界级", "高水准"],
];

// 2) 营销/导流（短视频严打私域导流；技术教程里一般不该出现，作安全网）
const MARKETING = [
  "微信", "加微", "vx", "VX", "weixin", "扫码", "二维码", "私信我", "私聊", "加我好友", "加我",
  "关注我", "点赞关注", "求关注", "求点赞", "红包", "免费领", "免费送", "限时免费", "0元", "零元购",
  "兼职", "月入", "日入", "躺赚", "暴富", "福利群", "进群", "包过", "包赚",
];

// 3) 技术类违规（网络绕过 / 盗版破解 —— 视频里讲到网络/授权时容易顺口带出）
const TECH = [
  ["翻墙", "网络配置"], ["科学上网", "网络配置"], ["梯子", "网络代理"], ["机场节点", "网络代理"],
  ["VPN", "网络代理"], ["破解版", "正版"], ["破解", "正规授权"], ["盗版", "正版"], ["注册机", "授权"],
  ["激活码", "授权"], ["白嫖", "免费使用"],
];

// 「最X」白名单：时间/数量/方位词不是绝对化广告语，别误伤
const SAFE_ZUI = [
  "最后", "最近", "最终", "最初", "最早", "最晚",           // 时间
  "最多", "最少", "最大化", "最小化", "最大限度",            // 数量/程度
  "最外", "最里", "最内", "最上", "最下", "最底", "最左", "最右", // 方位
  "最小权限", "最大权限", "最小授权", "最佳实践",           // 技术术语(最小权限/最小授权/最佳实践)
  "绝对路径", "绝对值", "绝对地址",                          // 技术术语(绝对路径等，非广告绝对化)
];
function safeAt(s, idx) { return SAFE_ZUI.some((w) => s.startsWith(w, idx)); }
// 兜底软化：剩余评价性「最X」→「很X」（保留白名单的时间/数量/方位词）
function softenZui(text) {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "最" && /[一-龥]/.test(text[i + 1] || "")) out += safeAt(text, i) ? "最" : "很";
    else out += text[i];
  }
  return out;
}
// 替换 term→rep，但跳过被白名单长词覆盖的位置（如「绝对」在「绝对路径」里、「最佳」在「最佳实践」里）
function replaceOutsideWhitelist(text, term, rep) {
  if (!text.includes(term)) return text;
  let out = "", i = 0;
  while (i < text.length) {
    if (text.startsWith(term, i) && !safeAt(text, i)) { out += rep; i += term.length; }
    else { out += text[i]; i++; }
  }
  return out;
}

// 构造：把 ABSOLUTE/TECH 合成「替换表」，MARKETING 合成「仅标记表」
const REPLACE = new Map([...ABSOLUTE, ...TECH]); // term -> safe replacement
const FLAG_ONLY = MARKETING.slice();

// 兜底：任何「最+评价字」但不在替换表、也不在白名单里的，标记出来让人工改
const ZUI_EVAL = /最[一-龥a-zA-Z]/g;

function isSafeZui(term) {
  return SAFE_ZUI.some((w) => term.startsWith(w));
}

// 扫描：返回命中数组 [{term, replacement|null, kind}]，不改原文
export function scan(input) {
  const text = String(input ?? "");
  const hits = [];
  const seen = new Set();
  // 替换表里的词（绝对化 + 技术）—— 跳过被白名单长词覆盖的位置
  for (const [term, rep] of REPLACE) {
    let i = text.indexOf(term), hit = false;
    while (i !== -1) { if (!safeAt(text, i)) { hit = true; break; } i = text.indexOf(term, i + 1); }
    if (hit) hits.push({ term, replacement: rep, kind: "absolute/tech" });
  }
  // 仅标记（营销导流）
  for (const term of FLAG_ONLY) {
    if (text.includes(term) && !seen.has(term)) { hits.push({ term, replacement: null, kind: "marketing" }); seen.add(term); }
  }
  // 兜底「最X」（排除已在替换表命中的、排除时间白名单）
  let m;
  ZUI_EVAL.lastIndex = 0;
  while ((m = ZUI_EVAL.exec(text))) {
    const two = text.slice(m.index, m.index + 2);
    if (safeAt(text, m.index)) continue;
    if ([...REPLACE.keys()].some((k) => k.startsWith(two) && text.includes(k))) continue; // 已被具体词覆盖
    if (!hits.some((h) => h.term === two)) hits.push({ term: two, replacement: "很" + two.slice(1), kind: "absolute-最" });
  }
  return hits;
}

// 替换：把替换表里的词换成安全近义词，返回 {text, hits}。FLAG_ONLY 与未知「最X」不自动改，只在 hits 里报。
export function scrub(input) {
  let text = String(input ?? "");
  const hits = scan(text);
  // 长词先替换，避免子串问题（如「最高级」先于「最高」）
  const reps = [...REPLACE.entries()].sort((a, b) => b[0].length - a[0].length);
  for (const [term, rep] of reps) text = replaceOutsideWhitelist(text, term, rep);
  text = softenZui(text); // 兜底：剩余评价性「最X」→「很X」（白名单不动）
  return { text, hits };
}

// 只扫/改 HTML 的「可见文字」（标签之间的文本），不动标签/属性/CSS/类名 —— 因为 100%、class 名等
// ASCII 内容不该被替换（如 width:100% 不能变成「几乎」）。中文绝对化词只会出现在可见文本里，安全。
export function scrubHtml(html) {
  const hits = [];
  const text = String(html ?? "").replace(/>([^<]+)</g, (m, t) => {
    const r = scrub(t); hits.push(...r.hits); return ">" + r.text + "<";
  });
  return { text, hits };
}
export function scanHtml(html) {
  const hits = [];
  String(html ?? "").replace(/>([^<]+)</g, (m, t) => { hits.push(...scan(t)); return m; });
  return hits;
}

// 扫描 storyboard 中「会到达观众的文字」：beat 旁白(→ 配音/字幕) + scene.html 屏幕文字(→ OCR)。
// 不扫 meta（不渲染、不配音）。
export function scanStoryboard(sb) {
  const report = [];
  for (const sc of sb?.scenes || []) {
    for (const b of sc.beats || []) {
      const hits = scan(b.narration || "");
      if (hits.length) report.push({ where: `${sc.id}/${b.id}`, text: String(b.narration).slice(0, 60), hits });
    }
    if (sc.html) { const hits = scanHtml(sc.html); if (hits.length) report.push({ where: `${sc.id}/屏幕`, text: "(屏幕文字)", hits }); }
  }
  return report;
}

// CLI: node banned-words.mjs <文件.json|.txt> [--fix]  → 扫描/修复并打印
if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFile, writeFile } = await import("node:fs/promises");
  const file = process.argv[2];
  const fix = process.argv.includes("--fix");
  if (!file) { console.log("用法: node banned-words.mjs <storyboard.json|text.txt> [--fix]"); process.exit(2); }
  const raw = await readFile(file, "utf8");
  if (file.endsWith(".json")) {
    const sb = JSON.parse(raw);
    const rep = scanStoryboard(sb);
    if (!rep.length) { console.log("✅ 未发现违规词"); process.exit(0); }
    console.log(`⚠️ 发现 ${rep.length} 处可能违规：`);
    for (const r of rep) {
      console.log(`  · [${r.where}] ${r.text}`);
      for (const h of r.hits) console.log(`      「${h.term}」${h.replacement ? " → 建议改为「" + h.replacement + "」" : "（建议人工改写：营销/敏感词）"} [${h.kind}]`);
    }
    if (fix) {
      for (const sc of sb.scenes || []) {
        for (const b of sc.beats || []) if (b.narration) b.narration = scrub(b.narration).text;
        if (sc.html) sc.html = scrubHtml(sc.html).text; // 屏幕文字也清（只动标签间文本，CSS/类名不动）
      }
      await writeFile(file, JSON.stringify(sb, null, 2));
      console.log("✍️  已自动替换旁白+屏幕文字的可替换项并写回（营销/敏感词仍需人工确认）");
    }
    process.exit(1);
  } else {
    const { text, hits } = scrub(raw);
    console.log("命中：", hits);
    console.log("--- 替换后 ---\n" + text);
  }
}
