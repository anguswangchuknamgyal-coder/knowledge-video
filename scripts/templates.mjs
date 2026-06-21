// Reusable html-scene templates for knowledge-video. Each builder returns { css, html } for ONE scene —
// style-agnostic (uses var(--accent) etc. so it adopts the active meta.style) and animation-wired
// (data-beat/anim/stagger/countup/draw via HtmlScene). Import in a storyboard build.mjs:
//   import * as T from "<skill>/scripts/templates.mjs";
//   const s = T.bigStat({ value: 87, unit: "%", label: "准确率" });  // → { css, html }
//   scene = { id:"s1", layout:"html", css:s.css, html:s.html, beats:[...] }
// Rule: NEVER use large filter:blur() (hangs the renderer). Keep screen text concise.
import { chars, words, typewriter } from "./kinetic.mjs";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const B = ".kc,.kw,.kt{display:inline-block}"; // base: kinetic spans need inline-block for transforms

// ---- feather-style line icons (stroke=currentColor → color follows the container) ----
const P = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
export const ICONS = {
  check: `<svg viewBox="0 0 24 24" ${P}><path d="M20 6 9 17l-5-5"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" ${P}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" ${P}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 8 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H2a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 8a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V2a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H22a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  cpu: `<svg viewBox="0 0 24 24" ${P}><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>`,
  term: `<svg viewBox="0 0 24 24" ${P}><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" ${P}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" ${P}><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 16 14"/></svg>`,
  star: `<svg viewBox="0 0 24 24" ${P}><polygon points="12 2 15.1 8.6 22 9.3 17 14.1 18.2 21 12 17.6 5.8 21 7 14.1 2 9.3 8.9 8.6 12 2"/></svg>`,
  doc: `<svg viewBox="0 0 24 24" ${P}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  user: `<svg viewBox="0 0 24 24" ${P}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" ${P}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  rocket: `<svg viewBox="0 0 24 24" ${P}><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>`,
  bulb: `<svg viewBox="0 0 24 24" ${P}><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1h6c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg>`,
  target: `<svg viewBox="0 0 24 24" ${P}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>`,
  layers: `<svg viewBox="0 0 24 24" ${P}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" ${P}><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
};
export const icon = (name) => ICONS[name] || ICONS.star;

const wrap = (css, html) => ({ css: B + css, html });
// shared header (kicker + title) used by content templates
const head = (kicker, title, cls = "") =>
  (kicker ? `<div class="kv-kicker ${cls}" data-beat="0" data-anim="left">${esc(kicker)}</div>` : "") +
  (title ? `<div class="kv-title ${cls}" data-beat="0" data-anim="left">${esc(title)}</div>` : "");
const HEAD_CSS =
  ".kv-kicker{color:var(--accent);font-size:28px;font-weight:800;letter-spacing:3px;margin-bottom:14px;font-family:var(--mono)}" +
  ".kv-title{font-size:62px;font-weight:900;color:var(--fg);font-family:var(--font-display);line-height:1.1;margin-bottom:52px}";

// ============================== 文字 / 排版 ==============================

export function hero({ kicker = "", title = "标题", subtitle = "", anim = "rise" } = {}) {
  const css = `.h{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 120px}
.h-k{display:inline-flex;align-items:center;gap:12px;padding:12px 24px;border:1px solid var(--border);border-radius:999px;color:var(--accent);font-size:26px;font-weight:800;letter-spacing:3px;margin-bottom:38px;background:var(--panel)}
.h-t{font-size:104px;font-weight:900;color:var(--fg);font-family:var(--font-display);line-height:1.04;text-shadow:0 0 40px color-mix(in srgb,var(--accent) 40%,transparent)}
.h-r{width:130px;height:6px;border-radius:3px;background:linear-gradient(90deg,var(--accent),var(--accent2));margin:34px auto}
.h-s{font-size:40px;color:var(--muted);font-weight:600}`;
  const html = `<div class="h">
    ${kicker ? `<div class="h-k" data-beat="0" data-anim="fade">${esc(kicker)}</div>` : ""}
    <div class="h-t" data-beat="0" data-anim="${anim}">${esc(title)}</div>
    <div class="h-r" data-beat="0" data-anim="expand"></div>
    ${subtitle ? `<div class="h-s" data-beat="${kicker ? 1 : 1}" data-anim="up">${esc(subtitle)}</div>` : ""}
  </div>`;
  return wrap(css, html);
}

export function statement({ pre = "", highlight = "", post = "" } = {}) {
  const css = `.st{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 150px}
.st-l{font-size:72px;font-weight:900;line-height:1.4;color:var(--fg);font-family:var(--font-display)}
.st-hl{color:var(--accent2);text-shadow:0 0 30px color-mix(in srgb,var(--accent2) 55%,transparent)}`;
  const html = `<div class="st"><div class="st-l">${pre ? words(pre, { beat: 0, anim: "up", step: 2 }) + "&nbsp;" : ""}<span class="st-hl" data-beat="1" data-anim="pop">${esc(highlight)}</span>${post ? "&nbsp;" + words(post, { beat: 2, anim: "up", step: 2 }) : ""}</div></div>`;
  return wrap(css, html);
}

export function quoteHero({ quote = "", attribution = "" } = {}) {
  const css = `.q{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 150px}
.q-m{font-size:130px;line-height:.5;color:var(--accent);font-weight:900;opacity:.45;margin-bottom:8px}
.q-t{font-size:64px;font-weight:900;line-height:1.4;color:var(--fg);font-family:var(--font-display)}
.q-a{margin-top:44px;color:var(--muted);font-size:30px;font-family:var(--mono)}`;
  const html = `<div class="q">
    <div class="q-m" data-beat="0" data-anim="fade">“</div>
    <div class="q-t" data-beat="0" data-anim="rise">${esc(quote)}</div>
    ${attribution ? `<div class="q-a" data-beat="1" data-anim="up">— ${esc(attribution)}</div>` : ""}
  </div>`;
  return wrap(css, html);
}

export function definition({ term = "", en = "", def = "" } = {}) {
  const css = `.df{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 120px}
.df-c{max-width:1400px;background:var(--panel);border:1px solid var(--border);border-left:8px solid var(--accent);border-radius:var(--radius);box-shadow:var(--shadow);padding:60px 70px}
.df-t{font-size:76px;font-weight:900;color:var(--fg);font-family:var(--font-display)}
.df-e{font-size:32px;color:var(--accent);font-family:var(--mono);margin:6px 0 28px}
.df-d{font-size:40px;color:var(--muted);line-height:1.55}`;
  const html = `<div class="df"><div class="df-c" data-beat="0" data-anim="left">
    <div class="df-t" data-beat="0" data-anim="up">${esc(term)}</div>
    ${en ? `<div class="df-e" data-beat="0" data-anim="up">${esc(en)}</div>` : ""}
    <div class="df-d" data-beat="1" data-anim="up">${esc(def)}</div>
  </div></div>`;
  return wrap(css, html);
}

// ============================== 数据 / 图表 ==============================

export function bigStat({ kicker = "", value = 0, unit = "", label = "", sub = "" } = {}) {
  const css = `.bs{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.bs-k{color:var(--accent);font-size:28px;font-weight:800;letter-spacing:3px;margin-bottom:18px;font-family:var(--mono)}
.bs-n{display:flex;align-items:baseline;gap:8px;font-family:var(--font-display)}
.bs-v{font-size:240px;font-weight:900;line-height:1;color:var(--accent);text-shadow:0 0 50px color-mix(in srgb,var(--accent) 45%,transparent)}
.bs-v::after{content:counter(kvc)}
.bs-u{font-size:90px;font-weight:900;color:var(--accent2)}
.bs-l{font-size:46px;font-weight:800;color:var(--fg);margin-top:14px}
.bs-s{font-size:30px;color:var(--muted);margin-top:10px}`;
  const html = `<div class="bs">
    ${kicker ? `<div class="bs-k" data-beat="0" data-anim="fade">${esc(kicker)}</div>` : ""}
    <div class="bs-n"><span class="bs-v" data-countup="${Math.round(value)}" data-beat="0" data-loop="glow"></span>${unit ? `<span class="bs-u" data-beat="0" data-anim="pop">${esc(unit)}</span>` : ""}</div>
    ${label ? `<div class="bs-l" data-beat="1" data-anim="up">${esc(label)}</div>` : ""}
    ${sub ? `<div class="bs-s" data-beat="1" data-anim="up">${esc(sub)}</div>` : ""}
  </div>`;
  return wrap(css, html);
}

export function kpiRow({ title = "", stats = [] } = {}) {
  const css = HEAD_CSS + `.kp{position:absolute;inset:0;padding:90px 96px;display:flex;flex-direction:column;justify-content:center}
.kp-r{display:flex;gap:28px}
.kp-c{flex:1;background:var(--panel);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow);padding:44px 32px;text-align:center}
.kp-v{font-size:96px;font-weight:900;color:var(--accent);font-family:var(--font-display);line-height:1}
.kp-v::after{content:counter(kvc)}
.kp-u{font-size:40px;color:var(--accent2);font-weight:900}
.kp-l{font-size:30px;color:var(--muted);margin-top:14px;font-weight:700}`;
  const cells = stats.slice(0, 4).map((s, i) =>
    `<div class="kp-c" data-beat="${Math.min(i + 1, 3)}" data-anim="pop">
      <div><span class="kp-v" data-countup="${Math.round(s.value)}" data-beat="${Math.min(i + 1, 3)}"></span>${s.unit ? `<span class="kp-u">${esc(s.unit)}</span>` : ""}</div>
      <div class="kp-l">${esc(s.label)}</div>
    </div>`).join("");
  return wrap(css, `<div class="kp">${head(title ? "数据一览" : "", title)}<div class="kp-r">${cells}</div></div>`);
}

export function barChart({ title = "", bars = [], max = 0 } = {}) {
  const mx = max || Math.max(1, ...bars.map((b) => b.value));
  const css = HEAD_CSS + `.bc{position:absolute;inset:0;padding:90px 96px;display:flex;flex-direction:column;justify-content:center}
.bc-row{display:flex;align-items:center;gap:22px;margin:16px 0}
.bc-lab{width:240px;text-align:right;font-size:32px;font-weight:800;color:var(--fg)}
.bc-track{flex:1;height:46px;background:var(--panel2);border-radius:12px;overflow:hidden}
.bc-fill{height:100%;border-radius:12px;background:linear-gradient(90deg,var(--accent),var(--accent2));transform-origin:left}
.bc-val{width:120px;font-size:34px;font-weight:900;color:var(--accent);font-family:var(--font-display)}`;
  const rows = bars.slice(0, 6).map((b, i) =>
    `<div class="bc-row">
      <div class="bc-lab" data-beat="0" data-anim="left" data-delay="${i * 3}">${esc(b.label)}</div>
      <div class="bc-track"><div class="bc-fill" style="width:${Math.round((b.value / mx) * 100)}%" data-beat="0" data-anim="growx" data-delay="${i * 5}"></div></div>
      <div class="bc-val" data-beat="0" data-anim="fade" data-delay="${i * 5 + 8}">${esc(b.value)}${esc(b.unit || "")}</div>
    </div>`).join("");
  return wrap(css, `<div class="bc">${head("", title)}${rows}</div>`);
}

export function donut({ value = 0, label = "", sub = "" } = {}) {
  const r = 150, C = +(2 * Math.PI * r).toFixed(1), arc = +(C * Math.min(100, value) / 100).toFixed(1);
  const css = `.dn{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.dn-w{position:relative;width:420px;height:420px}
.dn-w svg{transform:rotate(-90deg)}
.dn-num{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.dn-v{font-size:128px;font-weight:900;color:var(--accent);font-family:var(--font-display);line-height:1}
.dn-v::after{content:counter(kvc) "%"}
.dn-l{font-size:38px;font-weight:800;color:var(--fg);margin-top:34px}
.dn-s{font-size:28px;color:var(--muted);margin-top:8px}`;
  const html = `<div class="dn">
    <div class="dn-w">
      <svg width="420" height="420" viewBox="0 0 420 420">
        <circle cx="210" cy="210" r="${r}" fill="none" stroke="var(--panel2)" stroke-width="32"/>
        <circle cx="210" cy="210" r="${r}" fill="none" stroke="var(--accent)" stroke-width="32" stroke-linecap="round"
          stroke-dasharray="${arc} ${C}" style="--len:${arc}" data-beat="0" data-anim="draw"/>
      </svg>
      <div class="dn-num"><span class="dn-v" data-countup="${Math.round(value)}" data-beat="0"></span></div>
    </div>
    ${label ? `<div class="dn-l" data-beat="1" data-anim="up">${esc(label)}</div>` : ""}
    ${sub ? `<div class="dn-s" data-beat="1" data-anim="up">${esc(sub)}</div>` : ""}
  </div>`;
  return wrap(css, html);
}

export function progress({ title = "", items = [] } = {}) {
  const css = HEAD_CSS + `.pg{position:absolute;inset:0;padding:90px 96px;display:flex;flex-direction:column;justify-content:center}
.pg-it{margin:20px 0}
.pg-top{display:flex;justify-content:space-between;font-size:34px;font-weight:800;color:var(--fg);margin-bottom:12px}
.pg-pct{color:var(--accent);font-family:var(--font-display)}
.pg-track{height:24px;background:var(--panel2);border-radius:999px;overflow:hidden}
.pg-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,var(--accent),var(--accent2));transform-origin:left}`;
  const rows = items.slice(0, 6).map((it, i) =>
    `<div class="pg-it">
      <div class="pg-top" data-beat="0" data-anim="fade" data-delay="${i * 4}"><span>${esc(it.label)}</span><span class="pg-pct">${esc(it.pct)}%</span></div>
      <div class="pg-track"><div class="pg-fill" style="width:${Math.min(100, it.pct)}%" data-beat="0" data-anim="growx" data-delay="${i * 5}"></div></div>
    </div>`).join("");
  return wrap(css, `<div class="pg">${head("", title)}${rows}</div>`);
}

// ============================== 流程 / 关系 ==============================

export function steps({ kicker = "", title = "", steps = [] } = {}) {
  const css = HEAD_CSS + `.sp{position:absolute;inset:0;padding:90px 80px;display:flex;flex-direction:column;justify-content:center}
.sp-row{display:flex;align-items:stretch;gap:18px}
.sp-c{flex:1;background:var(--panel);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow);padding:34px 28px;display:flex;flex-direction:column;gap:14px}
.sp-n{width:60px;height:60px;border-radius:14px;background:var(--accent);color:var(--bg);display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:900;font-family:var(--font-display)}
.sp-t{font-size:34px;font-weight:800;color:var(--fg)}
.sp-d{font-size:25px;color:var(--muted);line-height:1.45}
.sp-ar{align-self:center;color:var(--accent);font-size:48px;font-weight:300;flex:0 0 auto}`;
  const inner = steps.slice(0, 5).map((s, i, a) =>
    `<div class="sp-c"><div class="sp-n">${i + 1}</div><div class="sp-t">${esc(s.title)}</div><div class="sp-d">${esc(s.desc || "")}</div></div>` +
    (i < a.length - 1 ? `<div class="sp-ar">→</div>` : "")).join("");
  return wrap(css, `<div class="sp">${head(kicker, title)}<div class="sp-row" data-stagger="1">${inner}</div></div>`);
}

export function timeline({ title = "", items = [] } = {}) {
  const css = HEAD_CSS + `.tl{position:absolute;inset:0;padding:80px 120px;display:flex;flex-direction:column;justify-content:center}
.tl-wrap{position:relative;padding-left:60px}
.tl-line{position:absolute;left:17px;top:8px;bottom:8px;width:0}
.tl-line svg{position:absolute;left:-2px;top:0;height:100%}
.tl-it{position:relative;margin:22px 0}
.tl-dot{position:absolute;left:-52px;top:6px;width:24px;height:24px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 6px var(--panel2)}
.tl-time{font-size:26px;color:var(--accent);font-weight:800;font-family:var(--mono)}
.tl-t{font-size:38px;font-weight:800;color:var(--fg)}
.tl-d{font-size:26px;color:var(--muted);line-height:1.4}`;
  const its = items.slice(0, 5).map((it) =>
    `<div class="tl-it"><div class="tl-dot"></div><div class="tl-time">${esc(it.time)}</div><div class="tl-t">${esc(it.title)}</div>${it.desc ? `<div class="tl-d">${esc(it.desc)}</div>` : ""}</div>`).join("");
  const html = `<div class="tl">${head("", title)}<div class="tl-wrap">
    <div class="tl-line"><svg width="4" viewBox="0 0 4 900" preserveAspectRatio="none"><line x1="2" y1="0" x2="2" y2="900" stroke="var(--accent)" stroke-width="4" style="--len:900" data-beat="0" data-anim="draw"/></svg></div>
    <div data-stagger="1">${its}</div>
  </div></div>`;
  return wrap(css, html);
}

export function pyramid({ title = "", levels = [] } = {}) {
  const css = HEAD_CSS + `.py{position:absolute;inset:0;padding:80px 96px;display:flex;flex-direction:column;justify-content:center}
.py-w{display:flex;flex-direction:column;align-items:center;gap:14px}
.py-l{display:flex;align-items:center;justify-content:center;padding:24px;border-radius:14px;color:var(--bg);font-size:34px;font-weight:900;font-family:var(--font-display);box-shadow:var(--shadow)}`;
  const n = Math.min(levels.length, 5);
  const cols = ["var(--accent)", "var(--accent2)", "var(--warn)", "var(--accent)", "var(--accent2)"];
  const rows = levels.slice(0, 5).map((l, i) =>
    `<div class="py-l" style="width:${40 + (i * 60) / Math.max(1, n - 1)}%;background:${cols[i % cols.length]}">${esc(l.label ?? l)}</div>`).join("");
  return wrap(css, `<div class="py">${head("", title)}<div class="py-w" data-stagger="1">${rows}</div></div>`);
}

export function quadrant({ title = "", xLabel = "", yLabel = "", cells = [] } = {}) {
  const css = HEAD_CSS + `.qd{position:absolute;inset:0;padding:70px 110px;display:flex;flex-direction:column;justify-content:center}
.qd-area{position:relative;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:18px;height:600px;margin-left:60px}
.qd-cell{background:var(--panel);border:1px solid var(--border);border-radius:var(--radius);display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;font-size:34px;font-weight:800;color:var(--fg)}
.qd-y{position:absolute;left:-50px;top:50%;transform:translateY(-50%) rotate(-90deg);color:var(--accent);font-weight:800;font-size:28px;font-family:var(--mono);white-space:nowrap}
.qd-x{text-align:center;color:var(--accent);font-weight:800;font-size:28px;font-family:var(--mono);margin-top:18px}`;
  const cs = cells.slice(0, 4).map((c) => `<div class="qd-cell">${esc(c)}</div>`).join("");
  const html = `<div class="qd">${head("", title)}<div class="qd-area" data-stagger="1">${cs}<div class="qd-y">${esc(yLabel)}</div></div><div class="qd-x">${esc(xLabel)} →</div></div>`;
  return wrap(css, html);
}

// ============================== 对比 / 列表 ==============================

export function compareAB({ left = {}, right = {}, vs = "VS" } = {}) {
  const css = `.cmp{position:absolute;inset:0;padding:80px 90px;display:flex;align-items:center;gap:30px}
.cmp-col{flex:1;background:var(--panel);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow);padding:46px 40px;align-self:stretch}
.cmp-col.r{border-color:var(--accent2)}
.cmp-h{font-size:46px;font-weight:900;color:var(--fg);font-family:var(--font-display);margin-bottom:30px;padding-bottom:16px;border-bottom:3px solid var(--accent)}
.cmp-col.r .cmp-h{border-color:var(--accent2)}
.cmp-i{font-size:32px;color:var(--muted);line-height:1.4;margin:16px 0;padding-left:34px;position:relative}
.cmp-i::before{content:"•";position:absolute;left:0;color:var(--accent);font-weight:900}
.cmp-col.r .cmp-i::before{color:var(--accent2)}
.cmp-vs{font-size:54px;font-weight:900;color:var(--warn);font-family:var(--font-display);flex:0 0 auto}`;
  const col = (d, cls, beat) => `<div class="cmp-col ${cls}" data-beat="${beat}" data-anim="${cls === "r" ? "right" : "left"}">
    <div class="cmp-h">${esc(d.title || "")}</div>${(d.items || []).slice(0, 5).map((x) => `<div class="cmp-i">${esc(x)}</div>`).join("")}</div>`;
  return wrap(css, `<div class="cmp">${col(left, "l", 0)}<div class="cmp-vs" data-beat="1" data-anim="pop">${esc(vs)}</div>${col(right, "r", 2)}</div>`);
}

export function cards({ kicker = "", title = "", cards = [] } = {}) {
  const css = HEAD_CSS + `.cd{position:absolute;inset:0;padding:90px 90px;display:flex;flex-direction:column;justify-content:center}
.cd-row{display:flex;gap:26px}
.cd-c{flex:1;background:var(--panel);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow);padding:40px 32px;display:flex;flex-direction:column;gap:16px}
.cd-ic{width:74px;height:74px;border-radius:18px;background:var(--panel2);border:1px solid var(--accent);color:var(--accent);display:flex;align-items:center;justify-content:center}
.cd-ic svg{width:38px;height:38px}
.cd-t{font-size:36px;font-weight:800;color:var(--fg)}
.cd-d{font-size:26px;color:var(--muted);line-height:1.45}`;
  const cs = cards.slice(0, 4).map((c) =>
    `<div class="cd-c"><div class="cd-ic">${icon(c.icon)}</div><div class="cd-t">${esc(c.title)}</div><div class="cd-d">${esc(c.desc || "")}</div></div>`).join("");
  return wrap(css, `<div class="cd">${head(kicker, title)}<div class="cd-row" data-stagger="1">${cs}</div></div>`);
}

export function iconGrid({ title = "", items = [] } = {}) {
  const css = HEAD_CSS + `.ig{position:absolute;inset:0;padding:80px 96px;display:flex;flex-direction:column;justify-content:center}
.ig-g{display:grid;grid-template-columns:repeat(4,1fr);gap:24px}
.ig-c{background:var(--panel);border:1px solid var(--border);border-radius:var(--radius);padding:34px 18px;text-align:center}
.ig-ic{width:72px;height:72px;margin:0 auto 16px;border-radius:50%;background:var(--panel2);border:1px solid var(--accent);color:var(--accent);display:flex;align-items:center;justify-content:center}
.ig-ic svg{width:36px;height:36px}
.ig-l{font-size:28px;font-weight:800;color:var(--fg)}`;
  const cs = items.slice(0, 8).map((it) =>
    `<div class="ig-c"><div class="ig-ic">${icon(it.icon)}</div><div class="ig-l">${esc(it.label)}</div></div>`).join("");
  return wrap(css, `<div class="ig">${head("", title)}<div class="ig-g" data-stagger="1">${cs}</div></div>`);
}

export function bulletList({ kicker = "", title = "", items = [] } = {}) {
  const css = HEAD_CSS + `.bl{position:absolute;inset:0;padding:90px 110px;display:flex;flex-direction:column;justify-content:center}
.bl-i{display:flex;align-items:flex-start;gap:22px;margin:18px 0;font-size:42px;color:var(--fg);font-weight:600}
.bl-d{flex:0 0 auto;width:18px;height:18px;border-radius:50%;background:var(--accent);margin-top:18px;box-shadow:0 0 14px var(--accent)}`;
  const its = items.slice(0, 7).map((x) => `<div class="bl-i"><span class="bl-d"></span><span>${esc(x)}</span></div>`).join("");
  return wrap(css, `<div class="bl">${head(kicker, title)}<div data-stagger="1">${its}</div></div>`);
}

export function checklist({ title = "", items = [] } = {}) {
  const css = HEAD_CSS + `.ck{position:absolute;inset:0;padding:90px 120px;display:flex;flex-direction:column;justify-content:center}
.ck-i{display:flex;align-items:center;gap:24px;margin:16px 0;font-size:40px;color:var(--fg);font-weight:700}
.ck-b{flex:0 0 auto;width:56px;height:56px;border-radius:14px;background:color-mix(in srgb,var(--accent2) 18%,transparent);border:1px solid var(--accent2);color:var(--accent2);display:flex;align-items:center;justify-content:center}
.ck-b svg{width:32px;height:32px}`;
  const its = items.slice(0, 7).map((x) => `<div class="ck-i"><span class="ck-b">${icon("check")}</span><span>${esc(x)}</span></div>`).join("");
  return wrap(css, `<div class="ck">${head("", title)}<div data-stagger="1">${its}</div></div>`);
}

// ============================== 展示 / 代码 ==============================

export function terminal({ title = "终端", lines = [] } = {}) {
  // Terminal is intentionally a dark window in EVERY style (fixed dark bg + light text → always readable).
  const css = `.tm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 110px}
.tm-w{width:100%;max-width:1480px;border-radius:18px;overflow:hidden;background:#0e1322;border:1px solid rgba(255,255,255,.12);box-shadow:var(--shadow)}
.tm-bar{display:flex;align-items:center;gap:11px;padding:18px 24px;background:rgba(255,255,255,.05);border-bottom:1px solid rgba(255,255,255,.08)}
.tm-d{width:15px;height:15px;border-radius:50%}
.tm-name{margin-left:14px;color:#8b97b5;font-size:22px;font-family:var(--mono)}
.tm-b{padding:40px 48px;font-family:var(--mono);font-size:32px;line-height:1.7;color:#e8ecf6}
.tm-l{margin:6px 0}
.tm-p{color:var(--accent2)}.tm-t{color:#e8ecf6}.tm-o{color:#8b97b5}
.tm-cur{display:inline-block;width:16px;height:30px;background:var(--accent2);vertical-align:-4px;margin-left:6px}`;
  const ls = lines.slice(0, 8).map((l) =>
    l.prompt
      ? `<div class="tm-l"><span class="tm-p">$ </span><span class="tm-t">${esc(l.text)}</span></div>`
      : `<div class="tm-l tm-o">${esc(l.text)}</div>`).join("");
  const html = `<div class="tm"><div class="tm-w" data-beat="0" data-anim="zoom">
    <div class="tm-bar"><span class="tm-d" style="background:#ff5f57"></span><span class="tm-d" style="background:#febc2e"></span><span class="tm-d" style="background:#28c840"></span><span class="tm-name">${esc(title)}</span></div>
    <div class="tm-b"><div data-stagger="1">${ls}</div><span class="tm-cur" data-loop="blink"></span></div>
  </div></div>`;
  return wrap(css, html);
}

export function codeWindow({ title = "code", lang = "", code = "" } = {}) {
  // Code window is intentionally dark in EVERY style (fixed dark bg + light text → always readable).
  const css = `.cw{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 110px}
.cw-w{width:100%;max-width:1500px;border-radius:16px;overflow:hidden;background:#0e1322;border:1px solid rgba(255,255,255,.12);box-shadow:var(--shadow)}
.cw-bar{display:flex;align-items:center;gap:11px;padding:16px 22px;background:rgba(255,255,255,.05);border-bottom:1px solid rgba(255,255,255,.08)}
.cw-d{width:14px;height:14px;border-radius:50%}
.cw-name{margin-left:12px;color:#8b97b5;font-size:21px;font-family:var(--mono)}
.cw-b{padding:36px 44px;font-family:var(--mono);font-size:28px;line-height:1.6;color:#e8ecf6}
.cw-ln{white-space:pre-wrap;word-break:break-word}
.cw-ln .n{color:#5b678a;display:inline-block;width:46px;user-select:none}`;
  const ls = String(code).split("\n").slice(0, 16).map((line, i) =>
    `<div class="cw-ln"><span class="n">${i + 1}</span>${esc(line) || "&nbsp;"}</div>`).join("");
  const html = `<div class="cw"><div class="cw-w" data-beat="0" data-anim="up">
    <div class="cw-bar"><span class="cw-d" style="background:#ff5f57"></span><span class="cw-d" style="background:#febc2e"></span><span class="cw-d" style="background:#28c840"></span><span class="cw-name">${esc(title)}${lang ? " · " + esc(lang) : ""}</span></div>
    <div class="cw-b"><div data-stagger="1">${ls}</div></div>
  </div></div>`;
  return wrap(css, html);
}

export function imageCard({ asset = "", caption = "", title = "" } = {}) {
  const css = `.im{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:70px 110px}
.im-t{font-size:48px;font-weight:900;color:var(--fg);font-family:var(--font-display);margin-bottom:28px}
.im-f{max-width:1300px;width:100%;border-radius:var(--radius);overflow:hidden;border:1px solid var(--border);box-shadow:var(--shadow);background:var(--panel2)}
.im-f img{display:block;width:100%}
.im-ph{height:560px;display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:32px;font-family:var(--mono)}
.im-cap{margin-top:22px;color:var(--muted);font-size:30px}`;
  const body = asset ? `<img src="${esc(asset)}"/>` : `<div class="im-ph">[ 图片占位 · ${esc(asset || "images/x.png")} ]</div>`;
  const html = `<div class="im">${title ? `<div class="im-t" data-beat="0" data-anim="up">${esc(title)}</div>` : ""}
    <div class="im-f" data-beat="0" data-anim="zoom">${body}</div>
    ${caption ? `<div class="im-cap" data-beat="1" data-anim="fade">${esc(caption)}</div>` : ""}</div>`;
  return wrap(css, html);
}

