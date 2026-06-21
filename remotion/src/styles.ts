// Visual style presets. A storyboard picks ONE via meta.style; every scene in that video uses it
// (one video = one style, enforced). Each preset is a token map injected as CSS vars on the scene root,
// plus a `backdrop` id that StyleBackdrop renders (animated, blur-free — heavy CSS filter:blur() hangs
// the headless renderer, so backdrops use soft gradients + frame-driven drift instead).

export type StyleId =
  | "deepspace"
  | "neon"
  | "clean"
  | "editorial"
  | "glass"
  | "gradientpop"
  | "terminal"
  | "handnote"
  | "blueprint"
  | "kraft"
  | "mint"
  | "carbon"
  | "ink"
  | "sunset"
  | "royal"
  | "forest"
  | "coral"
  | "arctic"
  | "vapor"
  | "mono"
  | "swiss"
  | "brutalist"
  | "clay"
  | "luxury"
  | "riso"
  | "organic"
  | "industrial";

export type StyleDef = {
  id: StyleId;
  name: string; // zh label shown in the picker
  backdrop: string;
  swatch: [string, string]; // two representative colors (for montage chips)
  vars: Record<string, string>;
};

const SANS = "-apple-system,'PingFang SC','Hiragino Sans GB','Heiti SC','Microsoft YaHei',sans-serif";
const MONO = "'SF Mono','Menlo','Cascadia Code','Courier New',monospace";
const SERIF = "'Georgia','Songti SC','STSong','SimSun',serif";
const HAND = "'Hannotate SC','Xingkai SC','Comic Sans MS',cursive";
// Distinctive display faces (impeccable 原则:避开 Arial/Inter 通用脸),都带 CJK 回退。
const HELV = "'Helvetica Neue','Helvetica','PingFang SC','Heiti SC',sans-serif"; // swiss 国际主义
const HEAVY = "'Arial Black','Helvetica Neue','PingFang SC','Heiti SC',sans-serif"; // brutalist 重黑
const ROUND = "'Avenir Next','Quicksand','PingFang SC','Heiti SC',sans-serif"; // clay 圆润
const DIDOT = "'Didot','Bodoni 72','Hiragino Mincho ProN','Songti SC','STSong',serif"; // luxury 高对比衬线
const OPTIMA = "'Optima','Palatino','Hiragino Sans GB','Songti SC',sans-serif"; // organic 人文
const FUTURA = "'Futura','Gill Sans','PingFang SC','Heiti SC',sans-serif"; // riso 几何无衬线

export const STYLES: Record<StyleId, StyleDef> = {
  deepspace: {
    id: "deepspace", name: "深空科技", backdrop: "aurora", swatch: ["#5b8cff", "#33d6a6"],
    vars: {
      "--bg": "#0b1020", "--bg2": "#131d3b", "--panel": "rgba(22,33,63,.72)", "--panel2": "rgba(19,29,59,.6)",
      "--border": "rgba(255,255,255,.10)", "--fg": "#f5f7ff", "--muted": "#9aa6c7",
      "--accent": "#5b8cff", "--accent2": "#33d6a6", "--warn": "#ffb454",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "24px",
      "--shadow": "0 26px 80px rgba(0,0,0,.5)",
    },
  },
  neon: {
    id: "neon", name: "赛博霓虹", backdrop: "neon", swatch: ["#ff3dd0", "#2ee6ff"],
    vars: {
      "--bg": "#06060c", "--bg2": "#0d0820", "--panel": "rgba(22,12,42,.62)", "--panel2": "rgba(14,8,28,.7)",
      "--border": "rgba(255,61,208,.34)", "--fg": "#f3eaff", "--muted": "#9b8cc0",
      "--accent": "#ff3dd0", "--accent2": "#2ee6ff", "--warn": "#ffe14d",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "18px",
      "--shadow": "0 0 44px rgba(255,61,208,.28)",
    },
  },
  clean: {
    id: "clean", name: "明亮极简", backdrop: "paper", swatch: ["#2f6bff", "#08b58a"],
    vars: {
      "--bg": "#f7f8fb", "--bg2": "#eef1f7", "--panel": "#ffffff", "--panel2": "#f4f6fb",
      "--border": "rgba(20,30,60,.10)", "--fg": "#14213d", "--muted": "#5d6b86",
      "--accent": "#2f6bff", "--accent2": "#08b58a", "--warn": "#f08a24",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "22px",
      "--shadow": "0 18px 50px rgba(20,30,60,.10)",
    },
  },
  editorial: {
    id: "editorial", name: "杂志编辑", backdrop: "editorial", swatch: ["#c8442e", "#1f7a5a"],
    vars: {
      "--bg": "#f6efe4", "--bg2": "#efe5d3", "--panel": "#fffdf8", "--panel2": "#f7f0e2",
      "--border": "rgba(60,40,20,.16)", "--fg": "#2a2018", "--muted": "#7a6a55",
      "--accent": "#c8442e", "--accent2": "#1f7a5a", "--warn": "#e0913a",
      "--font": SANS, "--font-display": SERIF, "--mono": MONO, "--radius": "8px",
      "--shadow": "0 16px 44px rgba(60,40,20,.12)",
    },
  },
  glass: {
    id: "glass", name: "玻璃拟态", backdrop: "mesh", swatch: ["#8b5cff", "#38e0d0"],
    vars: {
      "--bg": "#1b1140", "--bg2": "#3a1a6b", "--panel": "rgba(255,255,255,.12)", "--panel2": "rgba(255,255,255,.07)",
      "--border": "rgba(255,255,255,.30)", "--fg": "#ffffff", "--muted": "rgba(255,255,255,.72)",
      "--accent": "#a987ff", "--accent2": "#38e0d0", "--warn": "#ffcf5c",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "28px",
      "--shadow": "0 30px 90px rgba(0,0,0,.35)",
    },
  },
  gradientpop: {
    id: "gradientpop", name: "渐变活力", backdrop: "popblocks", swatch: ["#ff5e7e", "#ffc24b"],
    vars: {
      "--bg": "#160e2e", "--bg2": "#2a1158", "--panel": "rgba(255,255,255,.08)", "--panel2": "rgba(255,255,255,.05)",
      "--border": "rgba(255,255,255,.18)", "--fg": "#ffffff", "--muted": "rgba(255,255,255,.76)",
      "--accent": "#ff5e7e", "--accent2": "#ffc24b", "--warn": "#6be4ff",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "26px",
      "--shadow": "0 28px 84px rgba(0,0,0,.4)",
    },
  },
  terminal: {
    id: "terminal", name: "终端极客", backdrop: "crt", swatch: ["#39ff14", "#aef7c0"],
    vars: {
      "--bg": "#000000", "--bg2": "#02110a", "--panel": "rgba(0,28,14,.5)", "--panel2": "rgba(0,20,10,.6)",
      "--border": "rgba(57,255,20,.3)", "--fg": "#c8ffd6", "--muted": "#4f9e72",
      "--accent": "#39ff14", "--accent2": "#aef7c0", "--warn": "#ffd23f",
      "--font": MONO, "--font-display": MONO, "--mono": MONO, "--radius": "6px",
      "--shadow": "0 0 30px rgba(57,255,20,.18)",
    },
  },
  handnote: {
    id: "handnote", name: "手绘便签", backdrop: "ruled", swatch: ["#2b7fff", "#ef5b8c"],
    vars: {
      "--bg": "#fbf7ee", "--bg2": "#f3ecdd", "--panel": "#fffdf6", "--panel2": "#f6f0e3",
      "--border": "rgba(40,40,40,.18)", "--fg": "#2d2a24", "--muted": "#6d6658",
      "--accent": "#2b7fff", "--accent2": "#ef5b8c", "--warn": "#f0a93a",
      "--font": SANS, "--font-display": HAND, "--mono": MONO, "--radius": "14px",
      "--shadow": "4px 6px 0 rgba(40,40,40,.12)",
    },
  },
  blueprint: {
    id: "blueprint", name: "工程蓝图", backdrop: "blueprint", swatch: ["#4db8ff", "#6ff0c8"],
    vars: {
      "--bg": "#0a1a30", "--bg2": "#0e2444", "--panel": "rgba(18,40,70,.66)", "--panel2": "rgba(12,28,52,.72)",
      "--border": "rgba(120,200,255,.28)", "--fg": "#eaf4ff", "--muted": "#8fb0d6",
      "--accent": "#4db8ff", "--accent2": "#6ff0c8", "--warn": "#ffcf5c",
      "--font": SANS, "--font-display": MONO, "--mono": MONO, "--radius": "6px",
      "--shadow": "0 0 0 1px rgba(120,200,255,.14), 0 18px 50px rgba(0,0,0,.4)",
    },
  },
  kraft: {
    id: "kraft", name: "牛皮纸复古", backdrop: "kraft", swatch: ["#c0392b", "#2e6b4f"],
    vars: {
      "--bg": "#c9b48d", "--bg2": "#bda476", "--panel": "#efe4cb", "--panel2": "#e3d4b3",
      "--border": "rgba(70,50,25,.28)", "--fg": "#3a2c1a", "--muted": "#6e5b3e",
      "--accent": "#c0392b", "--accent2": "#2e6b4f", "--warn": "#d98e2b",
      "--font": SANS, "--font-display": SERIF, "--mono": MONO, "--radius": "8px",
      "--shadow": "3px 4px 0 rgba(70,50,25,.18)",
    },
  },
  mint: {
    id: "mint", name: "薄荷清新", backdrop: "waves", swatch: ["#10b981", "#6366f1"],
    vars: {
      "--bg": "#ecfdf6", "--bg2": "#dcf5ec", "--panel": "#ffffff", "--panel2": "#f0faf6",
      "--border": "rgba(15,80,60,.14)", "--fg": "#0f3d33", "--muted": "#5f8278",
      "--accent": "#10b981", "--accent2": "#6366f1", "--warn": "#f59e0b",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "20px",
      "--shadow": "0 14px 40px rgba(16,120,90,.14)",
    },
  },
  carbon: {
    id: "carbon", name: "碳纤工业", backdrop: "carbon", swatch: ["#ff6a3d", "#7fb6ff"],
    vars: {
      "--bg": "#14161b", "--bg2": "#1c1f26", "--panel": "rgba(30,34,42,.72)", "--panel2": "rgba(22,25,31,.78)",
      "--border": "rgba(255,255,255,.10)", "--fg": "#eef1f6", "--muted": "#9aa3b2",
      "--accent": "#ff6a3d", "--accent2": "#7fb6ff", "--warn": "#ffd23f",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "10px",
      "--shadow": "0 20px 52px rgba(0,0,0,.5)",
    },
  },
  ink: {
    id: "ink", name: "水墨国风", backdrop: "ink", swatch: ["#b3322b", "#1c1b18"],
    vars: {
      "--bg": "#f3efe6", "--bg2": "#e9e3d4", "--panel": "#fbf8f1", "--panel2": "#f0ebe0",
      "--border": "rgba(28,27,24,.16)", "--fg": "#1c1b18", "--muted": "#5e5a50",
      "--accent": "#b3322b", "--accent2": "#4a5d4e", "--warn": "#c08a2b",
      "--font": SERIF, "--font-display": SERIF, "--mono": MONO, "--radius": "4px",
      "--shadow": "2px 4px 16px rgba(28,27,24,.12)",
    },
  },
  sunset: {
    id: "sunset", name: "日落暖霓", backdrop: "horizon", swatch: ["#ff6b6b", "#ffd166"],
    vars: {
      "--bg": "#2a1330", "--bg2": "#3d1a3a", "--panel": "rgba(60,28,55,.62)", "--panel2": "rgba(45,20,45,.68)",
      "--border": "rgba(255,180,140,.28)", "--fg": "#fff3ec", "--muted": "#d3a9b8",
      "--accent": "#ff6b6b", "--accent2": "#ffd166", "--warn": "#ff8e3c",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "22px",
      "--shadow": "0 30px 80px rgba(0,0,0,.4)",
    },
  },
  royal: {
    id: "royal", name: "午夜紫金", backdrop: "sunburst", swatch: ["#e8b84b", "#a78bfa"],
    vars: {
      "--bg": "#15102e", "--bg2": "#221a45", "--panel": "rgba(40,30,75,.68)", "--panel2": "rgba(28,20,55,.74)",
      "--border": "rgba(232,184,75,.26)", "--fg": "#f4f0ff", "--muted": "#b3a8d0",
      "--accent": "#e8b84b", "--accent2": "#a78bfa", "--warn": "#ff9e6b",
      "--font": SANS, "--font-display": SERIF, "--mono": MONO, "--radius": "16px",
      "--shadow": "0 24px 70px rgba(0,0,0,.45)",
    },
  },
  forest: {
    id: "forest", name: "森林深绿", backdrop: "canopy", swatch: ["#34d399", "#a3e635"],
    vars: {
      "--bg": "#0a1f17", "--bg2": "#103428", "--panel": "rgba(18,52,40,.66)", "--panel2": "rgba(12,36,28,.72)",
      "--border": "rgba(120,220,170,.22)", "--fg": "#eafff4", "--muted": "#8fc0ab",
      "--accent": "#34d399", "--accent2": "#a3e635", "--warn": "#fbbf24",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "20px",
      "--shadow": "0 22px 60px rgba(0,0,0,.45)",
    },
  },
  coral: {
    id: "coral", name: "蜜桃珊瑚", backdrop: "bokeh", swatch: ["#ff6f61", "#ff9f45"],
    vars: {
      "--bg": "#fff5f1", "--bg2": "#ffe7df", "--panel": "#ffffff", "--panel2": "#fff1ec",
      "--border": "rgba(180,90,70,.16)", "--fg": "#4a2b22", "--muted": "#9c7268",
      "--accent": "#ff6f61", "--accent2": "#ff9f45", "--warn": "#f4a300",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "24px",
      "--shadow": "0 16px 46px rgba(180,90,70,.14)",
    },
  },
  arctic: {
    id: "arctic", name: "极地冰蓝", backdrop: "frost", swatch: ["#0ea5e9", "#22d3ee"],
    vars: {
      "--bg": "#eef6fb", "--bg2": "#dfeef8", "--panel": "#ffffff", "--panel2": "#f0f7fc",
      "--border": "rgba(20,60,90,.12)", "--fg": "#0f3850", "--muted": "#5a7a8c",
      "--accent": "#0ea5e9", "--accent2": "#22d3ee", "--warn": "#f59e0b",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "20px",
      "--shadow": "0 16px 44px rgba(20,90,130,.14)",
    },
  },
  vapor: {
    id: "vapor", name: "蒸汽波", backdrop: "vapor", swatch: ["#ff71ce", "#01cdfe"],
    vars: {
      "--bg": "#1a0b2e", "--bg2": "#2d1259", "--panel": "rgba(45,20,85,.5)", "--panel2": "rgba(32,14,62,.6)",
      "--border": "rgba(255,113,206,.3)", "--fg": "#fdf0ff", "--muted": "#c2a8da",
      "--accent": "#ff71ce", "--accent2": "#01cdfe", "--warn": "#fffb96",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "16px",
      "--shadow": "0 0 40px rgba(255,113,206,.3)",
    },
  },
  mono: {
    id: "mono", name: "极简黑白", backdrop: "geo", swatch: ["#111111", "#e11d48"],
    vars: {
      "--bg": "#ffffff", "--bg2": "#f4f4f5", "--panel": "#ffffff", "--panel2": "#fafafa",
      "--border": "rgba(0,0,0,.16)", "--fg": "#0a0a0a", "--muted": "#71717a",
      "--accent": "#111111", "--accent2": "#e11d48", "--warn": "#0a0a0a",
      "--font": SANS, "--font-display": SANS, "--mono": MONO, "--radius": "4px",
      "--shadow": "0 14px 40px rgba(0,0,0,.10)",
    },
  },
  // ---- 移植自 front-design / ui-ux-pro-max / impeccable 的 7 套设计风格 ----
  swiss: {
    id: "swiss", name: "瑞士国际", backdrop: "swissgrid", swatch: ["#e3000f", "#111111"],
    vars: {
      "--bg": "#ffffff", "--bg2": "#f0f0f0", "--panel": "#ffffff", "--panel2": "#f7f7f7",
      "--border": "rgba(0,0,0,.16)", "--fg": "#111111", "--muted": "#666666",
      "--accent": "#e3000f", "--accent2": "#111111", "--warn": "#ff5800",
      "--font": HELV, "--font-display": HELV, "--mono": MONO, "--radius": "0px",
      "--shadow": "0 2px 0 rgba(0,0,0,.10)",
    },
  },
  brutalist: {
    id: "brutalist", name: "野兽派", backdrop: "brutal", swatch: ["#ff2200", "#1452ff"],
    vars: {
      "--bg": "#f4f1ea", "--bg2": "#ffffff", "--panel": "#ffffff", "--panel2": "#ffe34d",
      "--border": "#000000", "--fg": "#000000", "--muted": "#3a3a3a",
      "--accent": "#ff2200", "--accent2": "#1452ff", "--warn": "#ffd400",
      "--font": SANS, "--font-display": HEAVY, "--mono": MONO, "--radius": "0px",
      "--shadow": "8px 8px 0 #000000",
    },
  },
  clay: {
    id: "clay", name: "黏土软萌", backdrop: "clay", swatch: ["#8b7cf6", "#ff9eb1"],
    vars: {
      "--bg": "#e9ecfa", "--bg2": "#eef0fb", "--panel": "#f3f4fc", "--panel2": "#e7eaf8",
      "--border": "rgba(255,255,255,.7)", "--fg": "#4a4660", "--muted": "#8b86a3",
      "--accent": "#8b7cf6", "--accent2": "#ff9eb1", "--warn": "#ffcd6b",
      "--font": ROUND, "--font-display": ROUND, "--mono": MONO, "--radius": "32px",
      "--shadow": "10px 10px 24px rgba(150,145,185,.45), -8px -8px 20px rgba(255,255,255,.85)",
    },
  },
  luxury: {
    id: "luxury", name: "奢华金调", backdrop: "lux", swatch: ["#c7a462", "#0e0e10"],
    vars: {
      "--bg": "#0e0e10", "--bg2": "#1a1820", "--panel": "rgba(28,26,32,.72)", "--panel2": "rgba(20,19,24,.78)",
      "--border": "rgba(199,164,98,.30)", "--fg": "#f3efe6", "--muted": "#a39a86",
      "--accent": "#c7a462", "--accent2": "#d9c9a3", "--warn": "#b08d57",
      "--font": HELV, "--font-display": DIDOT, "--mono": MONO, "--radius": "6px",
      "--shadow": "0 30px 80px rgba(0,0,0,.6)",
    },
  },
  riso: {
    id: "riso", name: "油印复古", backdrop: "riso", swatch: ["#ff3b6b", "#2b6fff"],
    vars: {
      "--bg": "#f3e9cf", "--bg2": "#ede1c0", "--panel": "#fbf4dd", "--panel2": "#f1e6c6",
      "--border": "rgba(40,30,20,.22)", "--fg": "#2b2620", "--muted": "#6f6553",
      "--accent": "#ff3b6b", "--accent2": "#2b6fff", "--warn": "#1fae8a",
      "--font": SANS, "--font-display": FUTURA, "--mono": MONO, "--radius": "4px",
      "--shadow": "4px 4px 0 rgba(255,59,107,.35)",
    },
  },
  organic: {
    id: "organic", name: "有机自然", backdrop: "organic", swatch: ["#b06a4f", "#6b8e5a"],
    vars: {
      "--bg": "#ece4d6", "--bg2": "#e2d7c4", "--panel": "#f4eee2", "--panel2": "#e7ddcc",
      "--border": "rgba(80,66,48,.18)", "--fg": "#3c3528", "--muted": "#756a56",
      "--accent": "#b06a4f", "--accent2": "#6b8e5a", "--warn": "#c99a3f",
      "--font": SANS, "--font-display": OPTIMA, "--mono": MONO, "--radius": "22px",
      "--shadow": "0 16px 44px rgba(80,60,40,.16)",
    },
  },
  industrial: {
    id: "industrial", name: "工业信号", backdrop: "industrial", swatch: ["#ff4d00", "#ededed"],
    vars: {
      "--bg": "#0a0a0a", "--bg2": "#151515", "--panel": "rgba(24,24,24,.72)", "--panel2": "rgba(16,16,16,.8)",
      "--border": "rgba(255,255,255,.12)", "--fg": "#ededed", "--muted": "#8a8a8a",
      "--accent": "#ff4d00", "--accent2": "#c8c8c8", "--warn": "#ffcc00",
      "--font": MONO, "--font-display": MONO, "--mono": MONO, "--radius": "2px",
      "--shadow": "0 16px 40px rgba(0,0,0,.6)",
    },
  },
};

export const STYLE_IDS = Object.keys(STYLES) as StyleId[];
export const DEFAULT_STYLE: StyleId = "deepspace";

export function getStyle(id?: string): StyleDef {
  return (id && (STYLES as Record<string, StyleDef>)[id]) || STYLES[DEFAULT_STYLE];
}
