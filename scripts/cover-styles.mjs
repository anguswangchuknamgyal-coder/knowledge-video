// Cover style skins (palette + background + ambient backdrop) for ALL 20 video styles, shared by
// scripts/covers.mjs to render both the 3:4 Douyin cover and the 16:9 YouTube thumbnail.
// Each skin is RATIO-AGNOSTIC (uses % positions + CSS vars), so the same skin works at 1080×1440 and 1280×720.
// `panel:true` → busy/bright background; the layout draws a frosted scrim behind the text for contrast.
// No filter:blur (would hang nothing here since it's headless screenshot, but keep parity w/ video styles).

const SANS = "-apple-system,'PingFang SC','Hiragino Sans GB','Heiti SC',sans-serif";
const MONO = "'SF Mono','Menlo','Cascadia Code',monospace";
const SERIF = "'Georgia','Songti SC','STSong','SimSun',serif";
const HAND = "'Hannotate SC','Xingkai SC','Yuanti SC','PingFang SC',cursive";
// 与视频风格同款的有个性字体(都带 CJK 回退),用于移植的 7 套设计风格封面。
const HELV = "'Helvetica Neue','Helvetica','PingFang SC','Heiti SC',sans-serif";
const HEAVY = "'Arial Black','Helvetica Neue','PingFang SC','Heiti SC',sans-serif";
const ROUND = "'Avenir Next','Quicksand','PingFang SC','Heiti SC',sans-serif";
const DIDOT = "'Didot','Bodoni 72','Hiragino Mincho ProN','Songti SC','STSong',serif";
const OPTIMA = "'Optima','Palatino','Hiragino Sans GB','Songti SC',sans-serif";
const FUTURA = "'Futura','Gill Sans','PingFang SC','Heiti SC',sans-serif";

// deterministic starfield (deepspace/royal)
const STARS = [[6,16],[19,30],[31,10],[44,42],[58,18],[70,34],[83,12],[91,48],[13,58],[38,64],[64,60],[86,68],[9,80],[26,86],[50,78],[88,84],[17,40],[60,72],[78,24],[33,50]]
  .map(([x, y]) => `<span class="st" style="left:${x}%;top:${y}%"></span>`).join("");

export const COVER_STYLES = {
  // ---------------- original 8 ----------------
  handnote: {
    fontTitle: HAND, fontHook: HAND,
    css: `--fg:#2d2a24;--muted:#6d6658;--accent:#2b7fff;--accent2:#ef5b8c;--warn:#f0a93a;--panel:#fffdf6;--border:rgba(40,40,40,.22);--accent-bd:rgba(43,127,255,.5);--accent2-bd:rgba(239,91,140,.5);
.bg{background:#fbf7ee;background-image:repeating-linear-gradient(0deg,transparent 0 71px,rgba(43,127,255,.085) 71px 73px),linear-gradient(180deg,#fcf9f1,#f0e7d4)}
.grain{position:absolute;inset:0;background-image:radial-gradient(rgba(40,40,40,.05) 1.5px,transparent 1.6px);background-size:26px 26px;z-index:1}
.marg{position:absolute;left:60px;top:0;bottom:0;width:3px;background:rgba(239,91,140,.32);z-index:2}`,
    backdrop: `<div class="grain"></div><div class="marg"></div>`,
  },
  editorial: {
    fontTitle: SERIF, fontHook: SERIF, kickerUpper: true,
    css: `--fg:#2a2018;--muted:#7a6a55;--accent:#c8442e;--accent2:#1f7a5a;--warn:#e0913a;--panel:#fffdf8;--border:rgba(60,40,20,.2);--accent-bd:rgba(200,68,46,.45);--accent2-bd:rgba(31,122,90,.45);
.bg{background:#f6efe4;background-image:radial-gradient(1100px 900px at 82% -6%,#fbf6ec 0%,#efe5d3 70%)}
.grain{position:absolute;inset:0;background-image:radial-gradient(rgba(60,40,20,.05) 1.3px,transparent 1.4px);background-size:30px 30px;opacity:.5;z-index:1}
.fr-t{position:absolute;left:0;right:0;top:44px;border-top:4px solid var(--accent);z-index:2}.fr-t2{position:absolute;left:0;right:0;top:56px;border-top:1px solid rgba(60,40,20,.22);z-index:2}.fr-b{position:absolute;left:0;right:0;bottom:44px;border-top:1px solid rgba(60,40,20,.22);z-index:2}`,
    backdrop: `<div class="grain"></div><div class="fr-t"></div><div class="fr-t2"></div><div class="fr-b"></div>`,
  },
  terminal: {
    fontTitle: MONO, fontHook: MONO, fontUi: MONO, titleGlow: "0 0 32px rgba(57,255,20,.45)", l2Glow: "0 0 28px rgba(174,247,192,.4)",
    css: `--fg:#c8ffd6;--muted:#4f9e72;--accent:#39ff14;--accent2:#aef7c0;--warn:#ffd23f;--panel:rgba(0,24,12,.62);--border:rgba(57,255,20,.34);--accent-bd:rgba(57,255,20,.5);--accent2-bd:rgba(174,247,192,.5);
.bg{background:#000}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(57,255,20,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(57,255,20,.07) 1px,transparent 1px);background-size:46px 46px;z-index:1}
.scan{position:absolute;inset:0;background-image:repeating-linear-gradient(0deg,rgba(0,0,0,.42) 0 1px,transparent 1px 3px);z-index:2}
.vig{position:absolute;inset:0;box-shadow:inset 0 0 360px rgba(0,0,0,.92);z-index:2}
.glow{position:absolute;left:50%;top:40%;width:760px;height:760px;margin-left:-380px;margin-top:-380px;background:radial-gradient(closest-side,rgba(57,255,20,.16),transparent);z-index:1}`,
    backdrop: `<div class="grid"></div><div class="glow"></div><div class="scan"></div><div class="vig"></div>`,
  },
  glass: {
    fontTitle: SANS, fontHook: SANS, panel: true, l2Gradient: "linear-gradient(120deg,var(--accent) 8%,var(--accent2) 92%)",
    css: `--fg:#fff;--muted:rgba(255,255,255,.74);--accent:#a987ff;--accent2:#38e0d0;--warn:#ffcf5c;--panel:rgba(255,255,255,.12);--border:rgba(255,255,255,.32);--accent-bd:rgba(169,135,255,.6);--accent2-bd:rgba(56,224,208,.6);
.bg{background:radial-gradient(900px 760px at 12% 8%,rgba(169,135,255,.6),transparent 60%),radial-gradient(820px 720px at 92% 30%,rgba(56,224,208,.42),transparent 60%),radial-gradient(760px 700px at 60% 104%,rgba(255,207,92,.26),transparent 60%),linear-gradient(160deg,#1b1140,#2a1158 60%,#170d36)}
.grain{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.05) 1px,transparent 1.4px);background-size:30px 30px;opacity:.5;z-index:1}`,
    backdrop: `<div class="grain"></div>`,
  },
  clean: {
    fontTitle: SANS, fontHook: SANS, chipMono: true,
    css: `--fg:#14213d;--muted:#5d6b86;--accent:#2f6bff;--accent2:#08b58a;--warn:#f08a24;--panel:#fff;--border:rgba(20,30,60,.12);--accent-bd:rgba(47,107,255,.35);--accent2-bd:rgba(8,181,138,.35);
.bg{background:radial-gradient(820px 620px at 88% 2%,rgba(47,107,255,.1),transparent 60%),radial-gradient(720px 600px at 6% 98%,rgba(8,181,138,.09),transparent 60%),linear-gradient(180deg,#fcfdff,#eef1f7)}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(20,30,60,.12) 1.5px,transparent 1.6px);background-size:38px 38px;opacity:.5;z-index:1}`,
    backdrop: `<div class="dots"></div>`,
  },
  deepspace: {
    fontTitle: MONO, fontHook: SANS, titleGlow: "0 0 30px rgba(91,140,255,.4)", l2Glow: "0 0 30px rgba(91,140,255,.55)",
    css: `--fg:#f5f7ff;--muted:#9aa6c7;--accent:#5b8cff;--accent2:#33d6a6;--warn:#ffb454;--panel:rgba(22,33,63,.72);--border:rgba(255,255,255,.14);--accent-bd:rgba(91,140,255,.55);--accent2-bd:rgba(51,214,166,.55);
.bg{background:radial-gradient(820px 700px at 86% 6%,rgba(91,140,255,.3),transparent 62%),radial-gradient(760px 720px at 8% 98%,rgba(51,214,166,.2),transparent 60%),linear-gradient(180deg,#0b1020,#0c1430 55%,#090d1c)}
.st{position:absolute;width:4px;height:4px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 8px rgba(255,255,255,.5);z-index:1}`,
    backdrop: STARS,
  },
  neon: {
    fontTitle: MONO, fontHook: SANS, titleGlow: "0 0 36px rgba(255,61,208,.45)", l2Glow: "0 0 36px rgba(255,61,208,.6)",
    css: `--fg:#f3eaff;--muted:#9b8cc0;--accent:#ff3dd0;--accent2:#2ee6ff;--warn:#ffe14d;--panel:rgba(22,12,42,.62);--border:rgba(255,61,208,.34);--accent-bd:rgba(255,61,208,.55);--accent2-bd:rgba(46,230,255,.5);
.bg{background:radial-gradient(820px 680px at 88% 4%,rgba(255,61,208,.3),transparent 60%),radial-gradient(780px 720px at 6% 100%,rgba(46,230,255,.22),transparent 60%),linear-gradient(180deg,#06060c,#0d0820 60%,#05040a)}
.grid{position:absolute;inset:0;opacity:.5;background-image:linear-gradient(rgba(255,61,208,.1) 1px,transparent 1px),linear-gradient(90deg,rgba(46,230,255,.08) 1px,transparent 1px);background-size:84px 84px;-webkit-mask-image:radial-gradient(120% 90% at 40% 35%,#000 35%,transparent 82%);mask-image:radial-gradient(120% 90% at 40% 35%,#000 35%,transparent 82%);z-index:1}`,
    backdrop: `<div class="grid"></div>`,
  },
  // ---------------- new 8 (gradientpop + 7) ----------------
  gradientpop: {
    fontTitle: SANS, fontHook: SANS, panel: true,
    css: `--fg:#fff;--muted:rgba(255,255,255,.78);--accent:#ff5e7e;--accent2:#ffc24b;--warn:#36d1c4;--panel:rgba(255,255,255,.14);--border:rgba(255,255,255,.3);--accent-bd:rgba(255,94,126,.6);--accent2-bd:rgba(255,194,75,.6);
.bg{background:radial-gradient(820px 760px at 14% 6%,rgba(255,94,126,.6),transparent 58%),radial-gradient(820px 760px at 90% 36%,rgba(255,194,75,.5),transparent 58%),radial-gradient(760px 700px at 60% 104%,rgba(54,209,196,.32),transparent 60%),linear-gradient(155deg,#3a0f3a,#1c0a2c)}
.blocks{position:absolute;inset:0;z-index:1;opacity:.85}
.blk{position:absolute;border-radius:26px;opacity:.5}`,
    backdrop: `<div class="blocks"><span class="blk" style="width:300px;height:300px;left:-40px;top:-30px;background:#ff5e7e;transform:rotate(-12deg)"></span><span class="blk" style="width:240px;height:240px;right:6%;bottom:8%;background:#ffc24b;transform:rotate(10deg)"></span><span class="blk" style="width:180px;height:180px;left:40%;top:60%;background:#36d1c4;transform:rotate(6deg)"></span></div>`,
  },
  blueprint: {
    fontTitle: MONO, fontHook: MONO, fontUi: MONO, titleGlow: "0 0 28px rgba(77,184,255,.4)", l2Glow: "0 0 24px rgba(111,240,200,.4)",
    css: `--fg:#eaf4ff;--muted:#8fb0d6;--accent:#4db8ff;--accent2:#6ff0c8;--warn:#ffcf5c;--panel:rgba(18,40,70,.66);--border:rgba(120,200,255,.3);--accent-bd:rgba(77,184,255,.55);--accent2-bd:rgba(111,240,200,.5);
.bg{background:radial-gradient(1200px 820px at 50% -4%,#0e2444 0%,#0a1a30 72%)}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(120,200,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(120,200,255,.07) 1px,transparent 1px);background-size:40px 40px;z-index:1}
.grid2{position:absolute;inset:0;background-image:linear-gradient(rgba(120,200,255,.16) 1px,transparent 1px),linear-gradient(90deg,rgba(120,200,255,.16) 1px,transparent 1px);background-size:200px 200px;z-index:1}`,
    backdrop: `<div class="grid"></div><div class="grid2"></div>`,
  },
  kraft: {
    fontTitle: SERIF, fontHook: SERIF,
    css: `--fg:#3a2c1a;--muted:#6e5b3e;--accent:#c0392b;--accent2:#2e6b4f;--warn:#d98e2b;--panel:#efe4cb;--border:rgba(70,50,25,.28);--accent-bd:rgba(192,57,43,.5);--accent2-bd:rgba(46,107,79,.5);
.bg{background:#c9b48d;background-image:radial-gradient(900px 700px at 80% -6%,#d8c6a0 0%,#bda476 72%)}
.grain{position:absolute;inset:0;background-image:radial-gradient(rgba(70,50,25,.07) 1.4px,transparent 1.5px);background-size:24px 24px;opacity:.7;z-index:1}
.stamp{position:absolute;right:7%;top:10%;width:150px;height:150px;border:5px double rgba(192,57,43,.4);border-radius:50%;transform:rotate(-12deg);z-index:1}`,
    backdrop: `<div class="grain"></div><div class="stamp"></div>`,
  },
  mint: {
    fontTitle: SANS, fontHook: SANS,
    css: `--fg:#0f3d33;--muted:#5f8278;--accent:#10b981;--accent2:#6366f1;--warn:#f59e0b;--panel:#ffffff;--border:rgba(15,80,60,.14);--accent-bd:rgba(16,185,129,.4);--accent2-bd:rgba(99,102,241,.4);
.bg{background:radial-gradient(820px 660px at 88% 2%,rgba(16,185,129,.16),transparent 60%),radial-gradient(720px 620px at 6% 98%,rgba(99,102,241,.12),transparent 60%),linear-gradient(180deg,#ecfdf6,#dcf5ec)}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(15,90,70,.10) 1.5px,transparent 1.6px);background-size:40px 40px;opacity:.5;z-index:1}`,
    backdrop: `<div class="dots"></div>`,
  },
  carbon: {
    fontTitle: SANS, fontHook: SANS, titleGlow: "0 0 30px rgba(255,106,61,.3)",
    css: `--fg:#eef1f6;--muted:#9aa3b2;--accent:#ff6a3d;--accent2:#7fb6ff;--warn:#ffd23f;--panel:rgba(30,34,42,.72);--border:rgba(255,255,255,.1);--accent-bd:rgba(255,106,61,.5);--accent2-bd:rgba(127,182,255,.5);
.bg{background:linear-gradient(160deg,#1c1f26,#14161b)}
.weave{position:absolute;inset:0;background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.045) 0 2px,transparent 2px 9px),repeating-linear-gradient(-45deg,rgba(255,255,255,.03) 0 2px,transparent 2px 9px);z-index:1}
.cglow{position:absolute;left:8%;bottom:0;width:620px;height:620px;background:radial-gradient(closest-side,rgba(255,106,61,.18),transparent);z-index:1}
.vig{position:absolute;inset:0;box-shadow:inset 0 0 320px rgba(0,0,0,.7);z-index:2}`,
    backdrop: `<div class="weave"></div><div class="cglow"></div><div class="vig"></div>`,
  },
  ink: {
    fontTitle: SERIF, fontHook: SERIF,
    css: `--fg:#1c1b18;--muted:#5e5a50;--accent:#b3322b;--accent2:#4a5d4e;--warn:#c08a2b;--panel:#fbf8f1;--border:rgba(28,27,24,.16);--accent-bd:rgba(179,50,43,.45);--accent2-bd:rgba(74,93,78,.45);
.bg{background:radial-gradient(1200px 820px at 78% 4%,#e9e3d4 0%,#f3efe6 74%)}
.wash{position:absolute;inset:0;z-index:1}
.wash span{position:absolute;border-radius:50%}
.grain{position:absolute;inset:0;background-image:radial-gradient(rgba(28,27,24,.06) 1.2px,transparent 1.3px);background-size:28px 28px;opacity:.5;z-index:1}
.seal{position:absolute;right:8%;top:9%;width:118px;height:118px;border:5px solid rgba(179,50,43,.55);border-radius:14px;z-index:2}`,
    backdrop: `<div class="wash"><span style="width:560px;height:560px;left:-6%;top:-12%;background:radial-gradient(circle,rgba(28,27,24,.10),transparent 62%)"></span><span style="width:460px;height:460px;right:-4%;bottom:-8%;background:radial-gradient(circle,rgba(28,27,24,.07),transparent 62%)"></span></div><div class="grain"></div><div class="seal"></div>`,
  },
  sunset: {
    fontTitle: SANS, fontHook: SANS, panel: true,
    css: `--fg:#fff3ec;--muted:#d3a9b8;--accent:#ff6b6b;--accent2:#ffd166;--warn:#ff8e3c;--panel:rgba(60,28,55,.55);--border:rgba(255,180,140,.3);--accent-bd:rgba(255,107,107,.6);--accent2-bd:rgba(255,209,102,.6);
.bg{background:radial-gradient(900px 760px at 16% 6%,rgba(255,107,107,.5),transparent 58%),radial-gradient(860px 740px at 88% 30%,rgba(255,209,102,.42),transparent 58%),radial-gradient(760px 720px at 60% 104%,rgba(255,142,60,.3),transparent 60%),linear-gradient(160deg,#2a1330,#3d1a3a 60%,#1c0e26)}
.grain{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.05) 1px,transparent 1.4px);background-size:30px 30px;opacity:.4;z-index:1}`,
    backdrop: `<div class="grain"></div>`,
  },
  royal: {
    fontTitle: SERIF, fontHook: SERIF, titleGlow: "0 0 26px rgba(232,184,75,.4)", l2Glow: "0 0 26px rgba(167,139,250,.45)",
    css: `--fg:#f4f0ff;--muted:#b3a8d0;--accent:#e8b84b;--accent2:#a78bfa;--warn:#ff9e6b;--panel:rgba(40,30,75,.68);--border:rgba(232,184,75,.28);--accent-bd:rgba(232,184,75,.5);--accent2-bd:rgba(167,139,250,.5);
.bg{background:radial-gradient(880px 740px at 84% 4%,rgba(167,139,250,.28),transparent 60%),radial-gradient(820px 760px at 8% 98%,rgba(232,184,75,.18),transparent 60%),linear-gradient(180deg,#15102e,#221a45 55%,#120d26)}
.st{position:absolute;width:4px;height:4px;border-radius:50%;background:rgba(232,184,75,.55);box-shadow:0 0 8px rgba(232,184,75,.5);z-index:1}`,
    backdrop: STARS,
  },
  // ---------------- new (forest + …) ----------------
  forest: {
    fontTitle: SANS, fontHook: SANS, titleGlow: "0 0 30px rgba(52,211,153,.3)", l2Glow: "0 0 26px rgba(163,230,53,.4)",
    css: `--fg:#eafff4;--muted:#8fc0ab;--accent:#34d399;--accent2:#a3e635;--warn:#fbbf24;--panel:rgba(18,52,40,.72);--border:rgba(120,220,170,.26);--accent-bd:rgba(52,211,153,.55);--accent2-bd:rgba(163,230,53,.5);
.bg{background:radial-gradient(900px 760px at 84% 2%,rgba(52,211,153,.22),transparent 60%),radial-gradient(820px 720px at 8% 100%,rgba(163,230,53,.16),transparent 60%),linear-gradient(165deg,#0a1f17,#103428 58%,#08160f)}
.canopy{position:absolute;inset:0;z-index:1;background-image:repeating-linear-gradient(118deg,rgba(163,230,53,.07) 0 2px,transparent 2px 64px);-webkit-mask-image:radial-gradient(130% 100% at 30% 0%,#000 30%,transparent 86%);mask-image:radial-gradient(130% 100% at 30% 0%,#000 30%,transparent 86%)}
.grain{position:absolute;inset:0;background-image:radial-gradient(rgba(180,255,210,.05) 1.3px,transparent 1.4px);background-size:30px 30px;opacity:.5;z-index:1}`,
    backdrop: `<div class="canopy"></div><div class="grain"></div>`,
  },
  coral: {
    fontTitle: SANS, fontHook: SANS,
    css: `--fg:#4a2b22;--muted:#9c7268;--accent:#ff6f61;--accent2:#ff9f45;--warn:#f4a300;--panel:#ffffff;--border:rgba(180,90,70,.16);--accent-bd:rgba(255,111,97,.42);--accent2-bd:rgba(255,159,69,.42);
.bg{background:radial-gradient(820px 680px at 86% 4%,rgba(255,111,97,.22),transparent 60%),radial-gradient(760px 660px at 8% 98%,rgba(255,159,69,.16),transparent 60%),linear-gradient(180deg,#fff5f1,#ffe7df)}
.bokeh{position:absolute;inset:0;z-index:1;overflow:hidden}
.bokeh span{position:absolute;border-radius:50%}`,
    backdrop: `<div class="bokeh"><span style="width:240px;height:240px;left:9%;top:13%;background:radial-gradient(circle,rgba(255,111,97,.5),transparent 65%)"></span><span style="width:320px;height:320px;right:7%;top:38%;background:radial-gradient(circle,rgba(255,159,69,.42),transparent 65%)"></span><span style="width:170px;height:170px;left:32%;bottom:9%;background:radial-gradient(circle,rgba(255,111,97,.4),transparent 65%)"></span></div>`,
  },
  arctic: {
    fontTitle: SANS, fontHook: SANS,
    css: `--fg:#0f3850;--muted:#5a7a8c;--accent:#0ea5e9;--accent2:#22d3ee;--warn:#f59e0b;--panel:#ffffff;--border:rgba(20,60,90,.12);--accent-bd:rgba(14,165,233,.4);--accent2-bd:rgba(34,211,238,.4);
.bg{background:radial-gradient(820px 680px at 86% 2%,rgba(14,165,233,.16),transparent 60%),radial-gradient(760px 660px at 6% 98%,rgba(34,211,238,.14),transparent 60%),linear-gradient(180deg,#eef6fb,#dfeef8)}
.frost{position:absolute;inset:0;z-index:1;background-image:linear-gradient(60deg,rgba(14,165,233,.05) 1px,transparent 1px),linear-gradient(-60deg,rgba(34,211,238,.05) 1px,transparent 1px);background-size:64px 64px}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(20,60,90,.10) 1.5px,transparent 1.6px);background-size:40px 40px;opacity:.5;z-index:1}`,
    backdrop: `<div class="frost"></div><div class="dots"></div>`,
  },
  vapor: {
    fontTitle: SANS, fontHook: SANS, titleGlow: "0 0 32px rgba(255,113,206,.5)", l2Glow: "0 0 30px rgba(1,205,254,.5)",
    css: `--fg:#fdf0ff;--muted:#c2a8da;--accent:#ff71ce;--accent2:#01cdfe;--warn:#fffb96;--panel:rgba(45,20,85,.55);--border:rgba(255,113,206,.3);--accent-bd:rgba(255,113,206,.6);--accent2-bd:rgba(1,205,254,.55);
.bg{background:radial-gradient(900px 620px at 50% 8%,rgba(255,113,206,.28),transparent 60%),radial-gradient(700px 600px at 84% 30%,rgba(1,205,254,.2),transparent 60%),linear-gradient(180deg,#1a0b2e,#2d1259 60%,#150826)}
.sun{position:absolute;left:50%;top:16%;width:420px;height:420px;margin-left:-210px;border-radius:50%;background:radial-gradient(circle,rgba(255,113,206,.45),rgba(1,205,254,.12) 60%,transparent 70%);z-index:1}
.grid{position:absolute;left:-20%;right:-20%;bottom:0;height:44%;background-image:linear-gradient(rgba(1,205,254,.42) 2px,transparent 2px),linear-gradient(90deg,rgba(255,113,206,.25) 2px,transparent 2px);background-size:100% 44px,90px 90px;transform:perspective(340px) rotateX(64deg);transform-origin:bottom;z-index:1;opacity:.7}`,
    backdrop: `<div class="sun"></div><div class="grid"></div>`,
  },
  mono: {
    fontTitle: SANS, fontHook: SANS,
    css: `--fg:#0a0a0a;--muted:#71717a;--accent:#111111;--accent2:#e11d48;--warn:#0a0a0a;--panel:#ffffff;--border:rgba(0,0,0,.16);--accent-bd:rgba(0,0,0,.5);--accent2-bd:rgba(225,29,72,.5);
.bg{background:#ffffff}
.lines{position:absolute;inset:0;z-index:1;background-image:linear-gradient(rgba(0,0,0,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.045) 1px,transparent 1px);background-size:48px 48px}
.bar{position:absolute;left:0;top:0;width:14px;height:100%;background:#e11d48;z-index:2}`,
    backdrop: `<div class="lines"></div><div class="bar"></div>`,
  },
  // ---------------- 移植自 front-design / ui-ux-pro-max / impeccable 的 7 套 ----------------
  swiss: {
    fontTitle: HELV, fontHook: HELV, kickerUpper: true,
    css: `--fg:#111111;--muted:#666666;--accent:#e3000f;--accent2:#111111;--warn:#ff5800;--panel:#ffffff;--border:rgba(0,0,0,.16);--accent-bd:rgba(227,0,15,.5);--accent2-bd:rgba(0,0,0,.4);
.bg{background:#ffffff}
.grid{position:absolute;inset:0;z-index:1;background-image:linear-gradient(rgba(0,0,0,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.07) 1px,transparent 1px);background-size:96px 96px}
.bar{position:absolute;left:0;right:0;top:9%;height:18px;background:#e3000f;z-index:1}
.sq{position:absolute;right:7%;bottom:8%;width:150px;height:150px;background:#e3000f;z-index:1}`,
    backdrop: `<div class="grid"></div><div class="bar"></div><div class="sq"></div>`,
  },
  brutalist: {
    fontTitle: HEAVY, fontHook: SANS,
    css: `--fg:#000000;--muted:#3a3a3a;--accent:#ff2200;--accent2:#1452ff;--warn:#ffd400;--panel:#ffffff;--border:#000000;--accent-bd:#000000;--accent2-bd:#000000;
.bg{background:#f4f1ea}
.grid{position:absolute;inset:0;z-index:1;opacity:.08;background-image:linear-gradient(rgba(0,0,0,.9) 2px,transparent 2px),linear-gradient(90deg,rgba(0,0,0,.9) 2px,transparent 2px);background-size:140px 140px}
.blk{position:absolute;border:5px solid #000;box-shadow:12px 12px 0 #000;z-index:1}`,
    backdrop: `<div class="grid"></div><span class="blk" style="left:4%;bottom:7%;width:185px;height:185px;background:#ff2200;transform:rotate(-5deg)"></span><span class="blk" style="right:7%;top:9%;width:180px;height:180px;background:#ffd400;transform:rotate(4deg)"></span><span class="blk" style="left:52%;bottom:8%;width:215px;height:145px;background:#1452ff;transform:rotate(-3deg)"></span>`,
  },
  clay: {
    fontTitle: ROUND, fontHook: ROUND,
    css: `--fg:#4a4660;--muted:#8b86a3;--accent:#8b7cf6;--accent2:#ff9eb1;--warn:#ffcd6b;--panel:#f3f4fc;--border:rgba(255,255,255,.8);--accent-bd:rgba(139,124,246,.4);--accent2-bd:rgba(255,158,177,.45);
.bg{background:radial-gradient(1000px 800px at 30% 10%,#eef0fb 0%,#e6e9f5 80%)}
.puff{position:absolute;z-index:1;border-radius:30%;opacity:.5;box-shadow:18px 18px 40px rgba(150,145,185,.42),-12px -12px 30px rgba(255,255,255,.8)}`,
    backdrop: `<div class="puff" style="left:8%;top:16%;width:320px;height:320px;background:#8b7cf6"></div><div class="puff" style="right:8%;top:22%;width:260px;height:260px;background:#ff9eb1"></div><div class="puff" style="left:42%;bottom:7%;width:210px;height:210px;background:#ffcd6b"></div>`,
  },
  luxury: {
    fontTitle: DIDOT, fontHook: HELV, kickerUpper: true, titleGlow: "0 0 30px rgba(199,164,98,.35)", l2Glow: "0 0 26px rgba(199,164,98,.5)",
    css: `--fg:#f3efe6;--muted:#a39a86;--accent:#c7a462;--accent2:#d9c9a3;--warn:#b08d57;--panel:rgba(28,26,32,.66);--border:rgba(199,164,98,.32);--accent-bd:rgba(199,164,98,.5);--accent2-bd:rgba(217,201,163,.45);
.bg{background:radial-gradient(1100px 900px at 50% -8%,#1a1820 0%,#0e0e10 76%)}
.pin{position:absolute;inset:0;z-index:1;background-image:repeating-linear-gradient(90deg,rgba(199,164,98,.07) 0 1px,transparent 1px 66px)}
.frm{position:absolute;left:6%;top:7%;right:6%;bottom:7%;border:1px solid rgba(199,164,98,.34);z-index:1}
.frm2{position:absolute;left:7.4%;top:9%;right:7.4%;bottom:9%;border:1px solid rgba(199,164,98,.16);z-index:1}`,
    backdrop: `<div class="pin"></div><div class="frm"></div><div class="frm2"></div>`,
  },
  riso: {
    fontTitle: FUTURA, fontHook: SANS,
    css: `--fg:#2b2620;--muted:#6f6553;--accent:#ff3b6b;--accent2:#2b6fff;--warn:#1fae8a;--panel:#fbf4dd;--border:rgba(40,30,20,.22);--accent-bd:rgba(255,59,107,.5);--accent2-bd:rgba(43,111,255,.5);
.bg{background:#f3e9cf}
.dots{position:absolute;inset:0;z-index:1;background-image:radial-gradient(rgba(255,59,107,.34) 4px,transparent 5px);background-size:24px 24px;opacity:.38}
.rb1{position:absolute;left:11%;top:18%;width:340px;height:340px;border-radius:46% 54% 60% 40%;background:#ff3b6b;opacity:.3;transform:rotate(-8deg) translate(6px,4px);z-index:1}
.rb2{position:absolute;left:11%;top:18%;width:340px;height:340px;border-radius:46% 54% 60% 40%;background:#2b6fff;opacity:.26;transform:rotate(-8deg) translate(-6px,-4px);z-index:1}`,
    backdrop: `<div class="dots"></div><div class="rb1"></div><div class="rb2"></div>`,
  },
  organic: {
    fontTitle: OPTIMA, fontHook: SANS,
    css: `--fg:#3c3528;--muted:#756a56;--accent:#b06a4f;--accent2:#6b8e5a;--warn:#c99a3f;--panel:#f4eee2;--border:rgba(80,66,48,.18);--accent-bd:rgba(176,106,79,.45);--accent2-bd:rgba(107,142,90,.45);
.bg{background:radial-gradient(1000px 820px at 28% -6%,#e2d7c4 0%,#ece4d6 82%)}
.peb1{position:absolute;left:4%;top:40%;width:520px;height:440px;border-radius:60% 40% 55% 45%/55% 50% 50% 45%;background:#6b8e5a;opacity:.2;z-index:1}
.peb2{position:absolute;right:4%;top:6%;width:460px;height:500px;border-radius:50% 50% 46% 54%/48% 42% 58% 52%;background:#b06a4f;opacity:.18;z-index:1}
.grain{position:absolute;inset:0;z-index:1;background-image:radial-gradient(rgba(60,45,30,.06) 1.2px,transparent 1.4px);background-size:26px 26px;opacity:.5}`,
    backdrop: `<div class="peb1"></div><div class="peb2"></div><div class="grain"></div>`,
  },
  industrial: {
    fontTitle: MONO, fontHook: MONO, fontUi: MONO, kickerUpper: true, chipMono: true, titleGlow: "0 0 26px rgba(255,77,0,.3)",
    css: `--fg:#ededed;--muted:#8a8a8a;--accent:#ff4d00;--accent2:#c8c8c8;--warn:#ffcc00;--panel:rgba(24,24,24,.7);--border:rgba(255,255,255,.14);--accent-bd:rgba(255,77,0,.5);--accent2-bd:rgba(200,200,200,.4);
.bg{background:linear-gradient(180deg,#151515,#0a0a0a)}
.grid{position:absolute;inset:0;z-index:1;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:48px 48px}
.haz{position:absolute;left:0;right:0;top:14%;height:52px;background:repeating-linear-gradient(135deg,#ff4d00 0 24px,#0a0a0a 24px 48px);opacity:.4;z-index:1}
.ring{position:absolute;right:8%;bottom:10%;width:240px;height:240px;border:3px solid rgba(255,77,0,.3);z-index:1}
.vig{position:absolute;inset:0;z-index:2;box-shadow:inset 0 0 300px rgba(0,0,0,.6)}`,
    backdrop: `<div class="grid"></div><div class="haz"></div><div class="ring"></div><div class="vig"></div>`,
  },
};

export const COVER_STYLE_IDS = Object.keys(COVER_STYLES);
