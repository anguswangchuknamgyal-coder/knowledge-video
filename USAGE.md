# knowledge-video 使用手册

把**写好的笔记/讲稿**自动做成 **1920×1080 横屏、充满动画、用你克隆的声音配音、音画严格同步**的讲解视频。
工具链只有 **Node + ffmpeg + Remotion + MiniMax 海螺**,无需 Python。

---

## 0. 30 秒速览

```
笔记 → (我)生成分镜 storyboard.json → 你签字
     → 配音 + 量时长 → timeline.json(音画同步唯一来源)
     → Remotion 各场景渲染 → ffmpeg 拼接 + 字幕 → final.mp4
```
每个阶段都有**审核点**:脚本先做客观校验,agent 小队初审,**重要节点停下等你拍板**。

日常用法:**直接把笔记发给我,说"做成讲解视频"**,我会按下面的流程一步步带你走、每步预告下一步。下面的命令是引擎细节,平时你不用手敲——我来跑,你来审。

---

## 1. 一次性准备

| # | 事项 | 怎么做 |
|---|---|---|
| 1 | ffmpeg | 终端 `ffmpeg -version` 能出版本即可(已就绪) |
| 2 | Remotion 依赖 | 已装。重装:`npm install --prefix ~/.claude/skills/knowledge-video/remotion` |
| 3 | MiniMax 凭证 | 海螺控制台拿到后,在终端:<br>`export MINIMAX_API_KEY=xxx`<br>`export MINIMAX_GROUP_ID=xxx`<br>(只放环境变量,**别写进文件**) |
| 4 | 克隆你的声音 | 见下方第 2 节。**没弄之前**先用预置声线 `male-qn-qingse` 跑通流程 |
| 5 | 中文字体 | macOS 自带 PingFang SC,直接可用。换 Linux/CI 渲染要另装 CJK 字体 |

> **完全没凭证也能验证全流程**:用 `--fake`(离线假声,按字数估时长),只有"用你真声音配音"这步需要凭证。

---

## 2. 克隆你的声音(一次,之后永久复用)

1. 按 `references/recording-guide.md` 录一段**干净人声**:MP3/M4A/WAV,**10 秒–5 分钟**(推荐 1–3 分钟),安静环境、用平时讲解的语气。
2. 放进工作区的 `voice_reference/`。
3. 运行:
   ```
   node ~/.claude/skills/knowledge-video/scripts/voice-setup.mjs voice_reference/你的录音.wav
   ```
   它会:ffmpeg 规整 → 上传 → 克隆 → 把 `voiceId` 写进 `config/voice.json`(**不含任何密钥**)。
4. 之后所有视频都自动用这条声线。

> **默认即你的声音**:克隆一次后,你的声线就是默认,以后做视频**直接用、不会再问**。只有你主动说"换个声音"时才会作为选项;重录再跑 `voice-setup.mjs` 就覆盖默认。临时换声线:`tts-run.mjs … --voice <id>`(不改默认)。

连通性自测(可选):
```
node ~/.claude/skills/knowledge-video/scripts/minimax.mjs tts --text "你好,测试一下" --voice male-qn-qingse --out /tmp/t.mp3
```

---

## 3. 做一条视频(四个阶段 + 审核)

设 `<skill>` = `~/.claude/skills/knowledge-video`,`<run>` = 本条视频的工作目录(如 `runs/哈希表`)。

### 阶段 1 · 笔记 → 分镜(需你签字)
- 我读你的笔记,产出 `<run>/storyboard.json`(写法见 `references/storyboard-guide.md`)。
- 客观校验:`node <skill>/scripts/checks.mjs storyboard <run>/storyboard.json`
- 我给你一行摘要,**你确认/改动后再继续**(事实对错只有你能判定)。

### 阶段 2 · 看画面(可自动过)
- 先出占位时间线 + 半清预览(不配音、最快):
  ```
  node <skill>/scripts/tts-run.mjs <run>/storyboard.json <run> --placeholder
  node <skill>/scripts/render.mjs <run> --draft
  ```
- typecheck + 抽帧看排版;有重叠/读不清才需要你看一眼。

### 阶段 3 · 配音 + 同步草稿(配音必须你试听)
- 真配音 → 量时长 → 时间线 → 带声音的草稿:
  ```
  node <skill>/scripts/tts-run.mjs <run>/storyboard.json <run>
  node <skill>/scripts/checks.mjs timeline <run>
  node <skill>/scripts/render.mjs <run> --draft
  node <skill>/scripts/compose.mjs <run>
  ```
- 客观项(同步)脚本自动判;**"像不像你的声音/自然度/有没有读错"必须你亲耳听** `<run>/final.mp4`。

### 阶段 4 · 终渲 + 成片(需你终签)
```
node <skill>/scripts/render.mjs <run> --captions      # 全清,可选烧录字幕
node <skill>/scripts/compose.mjs <run>                # 拼接 + 主音轨 + 软字幕
node <skill>/scripts/checks.mjs final <run>           # 分辨率/音视频轨/时长
```
成片在 `<run>/final.mp4`,你最终拍板。

---

## 4. 命令速查

| 用途 | 命令 |
|---|---|
| 克隆声音 | `node <skill>/scripts/voice-setup.mjs <音频>` |
| 客观校验 | `node <skill>/scripts/checks.mjs storyboard\|timeline\|final <文件或run>` |
| 占位时间线(不配音预览) | `node <skill>/scripts/tts-run.mjs <run>/storyboard.json <run> --placeholder` |
| 离线假声(无凭证全链路) | `… tts-run.mjs <run>/storyboard.json <run> --fake` |
| 真配音 + 时间线 | `node <skill>/scripts/tts-run.mjs <run>/storyboard.json <run>` |
| 渲染 | `node <skill>/scripts/render.mjs <run> [--draft] [--captions] [--scene=<id>] [--parallel N]` |
| 合成成片 | `node <skill>/scripts/compose.mjs <run> [--no-subs] [--crf N]` |
| Studio 实时预览 | `npm --prefix <skill>/remotion run studio` |

---

## 5. 工作区长这样

```
<run>/
  storyboard.json      分镜 + beat(阶段1)
  audio/<beat>.mp3     每个 beat 的配音;<scene>.mp3 = 分镜级拼接音频
  timeline.json        每 beat 真实时长 → 排期(音画同步唯一来源)
  render/<scene>.mp4   各场景渲染片段
  subtitles.srt        由时间线生成
  final.mp4            成片(render 加 --draft 即为低清草稿)
```

---

## 6. 字幕两种方式
- **软字幕轨**(默认):`compose.mjs` 写入 mov_text 轨,播放器可开关。
- **烧录进画面**:渲染时加 `render.mjs --captions`,在 Remotion 内逐 beat 同步绘制(不依赖 libass、字体正确)。

---

## 7. 支持的画面布局(storyboard 里的 `layout`)
`title` 标题 · `bullets` 要点 · `diagram` 流程步进 · `compare` 左右对比 · `code` 代码逐行高亮 · `quote` 金句 · `image` 配图。
每种的屏幕文案字段见 `references/storyboard-guide.md`。内容多了会**自动缩字号**,但仍建议每屏 ≤ ~7 条要点 / ≤ ~16 行代码。

---

## 8. 排错

| 现象 | 原因 / 解法 |
|---|---|
| `片段分辨率不一致` | 把某个场景用 `--draft` 单独重渲、又和全清片段混了。**整条 run 用同一档**(全 `--draft` 或全全清)重渲。 |
| `这些片段比 timeline.json 旧` | 改了脚本/时间线后没重渲。先 `render.mjs` 再 `compose.mjs`。 |
| 中文变方块(豆腐) | 渲染机没有 CJK 字体。macOS 正常;Linux/CI 需装或打包 Noto Sans SC(见 `remotion/src/theme.ts`)。 |
| `MiniMax … HTTP 429` | 触发限流。`tts-run` 已内置指数退避重试;仍频繁则调低 `config/voice.json` 的 `ttsConcurrency`。 |
| `缺少凭证` | 没设 `MINIMAX_API_KEY`/`MINIMAX_GROUP_ID`,或先用 `--fake` 离线跑。 |
| 重渲单个场景 | `render.mjs <run> --scene=<场景id>`(如 `--scene=s3`)。 |

---

## 9. 当前状态(2026-06)
全链路已离线端到端验证、音画 **0ms 漂移**、四个 gate 全过、对抗审计修复 13 项。
**唯一还没真机验证**:MiniMax 的真实 API 调用——需要你配凭证 + 录一段声音(第 1、2 节)。在此之前一切用 `--fake` 或预置声线都已跑通。
