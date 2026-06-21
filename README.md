# knowledge-video（知识/笔记 → 动画讲解视频）

把知识、笔记、讲稿自动做成一支**充满动画 + 你克隆音色配音**的横屏 16:9 讲解视频，并自动产出**抖音(3:4) + YouTube(16:9) 两套封面**（主题居中、最突出）。

技术栈：**Remotion**（React → 帧确定性动画）+ **MiniMax 海螺**（个人声音克隆 TTS）+ **ffmpeg/ffprobe**（音画严格同步，0ms 漂移）。整条流水线设**四个审核点**（agent 初审 + 人工兜底），不是一键到底。

## 亮点
- **27 套可选视觉风格**：做视频前先跑 `style-gallery.mjs` 出示例图给你挑，一支视频一种风格。涵盖 clean / deepspace / 瑞士国际 / 野兽派 / 黏土 / 奢华金调 / 油印复古 / 有机自然 / 工业信号 等。
- **代码驱动的丰富动画**：打字机 / 逐字 kinetic / 数字滚动 / 翻牌 / 流光 / 粒子 / 掉落 / 遮罩入场（33 种入场 + 12 种持续动效），外加 21 个跨风格通用模板。
- **画面先行**：每场景旁白开口前画面已就位，讲到即所见，音画零漂移。
- **个人声线**：用你自己的一段录音克隆音色，之后所有视频复用。
- **双平台封面**：抖音竖版 + YouTube 横版，主题居中。
- 内置抖音违规词规避。

## 准备
1. `node 18+`、`ffmpeg` / `ffprobe`。
2. 环境变量 `MINIMAX_API_KEY`、`MINIMAX_GROUP_ID`（海螺控制台 → 账户管理获取，**只放环境变量，别写进文件**）。
3. 安装渲染依赖：`cd remotion && npm install`。
4. 声音样本：自备一段**你自己的**清晰录音（MP3/M4A/WAV，10 秒–5 分钟），跑 `voice-setup.mjs` 克隆。未克隆前可用预置声线先跑通。

## 用法
```bash
node scripts/style-gallery.mjs                 # 出 27 风格示例图 → 挑一个
node scripts/voice-setup.mjs <你的录音>         # 首次：克隆音色 → config/voice.json
node scripts/tts-run.mjs   ...                  # 逐句配音 + 测真实时长（--fake 可离线跑）
node scripts/render.mjs    ...                  # Remotion 渲染
node scripts/compose.mjs   ...                  # ffmpeg 合成（音画同步）
node scripts/covers.mjs    ...                  # 抖音 + YouTube 两套封面
```
完整流程见 `SKILL.md`，上手图文见 `USAGE.md`。

## 目录
- `SKILL.md` — 技能说明与五阶段工作流（含四个审核点）
- `USAGE.md` / `USAGE.pdf` — 上手指南
- `scripts/` — 分镜 / 配音 / 渲染 / 合成 / 封面 / 风格画廊 / 模板画廊 / 校验
- `remotion/src/` — 场景组件、风格系统（27 套 token）、动画引擎、背景
- `references/` — 风格与动画手册、分镜 schema、审核点、MiniMax API 参考、风格/模板示例图
- `config/` — 配音配置模板（`voice.example.json`；克隆后的 `voice.json` 含私人声线 id，不入库）

> 🔒 隐私说明：本仓库**不含**任何 API 密钥 / GroupID / 克隆声线 id，也不含运行产物（`work/`）——均被 `.gitignore` 排除。凭证一律走环境变量 `MINIMAX_API_KEY` / `MINIMAX_GROUP_ID`。

## License

MIT
