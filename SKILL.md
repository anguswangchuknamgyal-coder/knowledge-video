---
name: knowledge-video
description: 把知识/笔记/讲稿自动做成"充满动画 + 用户克隆配音"的横屏 16:9 讲解视频,并自动产出抖音(3:4)+ YouTube(16:9)两套封面。当用户发来笔记、知识点、讲稿,想生成讲解视频、科普动画、知识 explainer、口播动画视频时使用。基于 Remotion(动画)+ MiniMax 海螺(个人声音克隆 TTS)+ ffmpeg,音画严格同步,四个审核点(agent 初审 + 人工兜底)。支持 27 套可选视觉风格(做视频前带示例图选)+ 丰富代码驱动动画(打字机/逐字/数字滚动/粒子/翻牌/流光/转场等);内置抖音违规词规避。
---

# knowledge-video — 知识讲解视频自动化

## 它做什么
- 输入:一段笔记/知识/讲稿(文件路径或直接粘贴)。
- 输出:`1920×1080` 横屏 MP4,充满动画,旁白是**用户克隆的个人声音**,音画严格同步。
- 工具链:**仅 Node + ffmpeg**(无需 Python)。动画 = Remotion;配音 = MiniMax 海螺克隆 TTS;合成 = ffmpeg。

## 两层结构
- **Skill 本体(本目录)**:可复用的引擎、脚本、组件库、参考文档。
- **运行工作区(用户项目目录)**:放输入笔记与每条视频的中间产物/成片。默认用当前项目目录。

## 工作区布局(每条视频一个 run 目录)
```
<workspace>/
  notes/                  输入笔记
  runs/<run-id>/
    storyboard.json       分镜 + beat 切分(审核1 产物)
    audio/<beat>.mp3      各 beat 配音;<scene>.mp3 为分镜级拼接音频
    timeline.json         beat 真实时长 → 排期(音画同步的唯一来源)
    render/<scene>.mp4    各分镜渲染片段(+ <scene>.props.json)
    subtitles.srt         由 timeline 生成
    final.mp4             成片(render --draft 即为低清同步草稿)
```

## 开工前置检查(每次运行先确认,缺啥先让用户补)
1. `ffmpeg -version` / `ffprobe -version` 在 PATH。
2. Remotion 依赖已装:`<skill>/remotion/node_modules` 存在;缺则 `npm install --prefix <skill>/remotion`。
3. MiniMax 凭证:环境变量 `MINIMAX_API_KEY`、`MINIMAX_GROUP_ID`。
4. 配音声线:`config/voice.json` 的 `voiceId`。未克隆前先用预置 `male-qn-qingse` 跑通(见"声音设置")。
5. 中文字体:渲染靠系统 CJK 字体。字体栈含 `PingFang SC / Hiragino Sans GB / Heiti SC / Microsoft YaHei`(见 `remotion/src/styles.ts` 的 `--font`);无 PingFang 的机器会回退 Hiragino。非 macOS/CI 渲染若无任何 CJK 字体,中文会变豆腐块,需自带 CJK webfont。
> 没凭证也能验证全链路:`tts-run.mjs --fake`(离线假声,按字数估时长)跑通脚本→时间线→渲染→合成。
> ⚠️ **渲染挂死避坑**:html 场景/背景**禁止大半径 `filter:blur()`**(铺屏大模糊会让 headless Chrome 渲染进程空转挂死)。柔光用径向渐变代替。详见 `references/styles-and-animation.md`。

## 核心原则:音画同步是"算出来的",不是"对出来的"
把每个分镜的旁白切成 **beat**(句/要点级)。每个 beat 单独 TTS、用 `ffprobe` 量**真实时长**。这些时长是**唯一时间真相**:
- 拼成分镜音频;
- 作为 `props` 注入 Remotion,决定每个画面动作(要点浮现 / 高亮 / 图形步进)出现在第几帧。

组件本身**不写死时间** → 音画同源、天然不漂。改一句话只影响那一个 beat 的偏移,不牵动全局。

### 画面先行(visuals lead · 默认开启)
**先出画面、再讲——紧耦合 show-then-tell**:讲到某内容时它已完整在屏(不滞后),且**不会太提前停着干等**。入场动画**恰好在旁白开口前结束**:元素在旁白前约 0.6s 滑入,旁白开口前约 0.07s 停稳,语音紧接着讲。靠 `LEAD`(20 帧 = 入场 `REVEAL`18 + 2 缓冲)实现:`LEAD ≥ REVEAL` 保证不滞后,只比 REVEAL 多 2 帧 → 不早早停着。`tts-run.mjs` 给每场景前置 `LEAD_FRAMES`(20 帧 ≈ 0.67s)静默(`ffutil.buildSceneAudio` 的 `leadSec`,adelay),`helpers.ts` 的 `beatFrame()` 把入场帧整体提前 `LEAD`(**须 == LEAD_FRAMES 且 ≥ REVEAL**;想调"提前多少"改这一个数)。html 场景与 7 个老模板**都自动先行**(共用 `beatFrame`)。

## 并行(提速)
- **beat 级 TTS 并发**(默认 4,见 `config/voice.json` 的 `ttsConcurrency`)+ 429 指数退避重试。
- 画面"组件/场景生成"与"音频生成"**两条支线并行**(组件时长无关,等 timeline 注入)。
- **终渲各分镜并行**(受 CPU 核数;Remotion 自身也多核渲帧)。
- **唯一串行点**:量时长 → 排期(这是同步保证点)。

## 视觉风格 + 动画(html 富版 · 主力路径)
画面优先用 **`html` 场景类型**:分镜直接写 HTML/CSS,配合 8 套可换风格 + 丰富的代码逐帧动画(打字机/逐字错峰/数字滚动/翻牌/模糊聚焦/粒子背景/转场)。**完整作者指南见 `references/styles-and-animation.md`**。要点:
- **27 套风格**(`meta.style`):deepspace/neon/clean/editorial/glass/gradientpop/terminal/handnote/blueprint/kraft/mint/carbon/ink/sunset/royal/forest/coral/arctic/vapor/mono + 移植自 front-design/ui-ux-pro-max/impeccable 的 `swiss`(瑞士国际)`brutalist`(野兽派)`clay`(黏土软萌)`luxury`(奢华金调)`riso`(油印复古)`organic`(有机自然)`industrial`(工业信号)。**一支视频只用一种**,全片统一;做系列时**每章换一种、尽量不重复**。完整表见 `references/styles-and-animation.md`,backdrop 见 `StyleBackdrop.tsx`、定义见 `styles.ts`。
- **现成模板库 `scripts/templates.mjs`(21 个,强烈优先用)**:`hero/statement/quoteHero/definition/bigStat/kpiRow/barChart/donut/progress/steps/timeline/pyramid/quadrant/compareAB/cards/iconGrid/bulletList/checklist/terminal/codeWindow/imageCard`。`import * as T` 后每个返回 `{css,html}` 塞进场景即可,跨风格通用、动画接好。`node scripts/template-gallery.mjs [风格]` 出总览图给用户挑。
- **动画契约**:`data-beat="N"`(第几拍入场)、`data-anim="X"`(**33 种**入场,含 type 打字机/flip 翻牌/drop 弹跳/draw 描边/growx 生长/barrel 桶滚/slingshot 弹射)、`data-delay="F"`(错峰)、`data-stagger="N"`(容器子元素自动依次出场)、`data-loop="X"`(**12 种**:浮动/脉冲/旋转/辉光/闪烁/wave/shimmer 流光…)、`data-countup="N"`(数字滚动);kinetic 文字用 `scripts/kinetic.mjs`。
- 老的 7 个模板布局(title/bullets/diagram/compare/code/quote/image)仍可用,也会随 `meta.style` 换肤,适合快速排版。

## 流水线与四个审核点
依次执行。每个 gate 先 agent 初审,再按下方"审核机制"决定放行 / 自动修 / 升级人工。

### 阶段0 — 选风格(每支视频必经 · 给用户看示例图)
- `node scripts/style-gallery.mjs` → 生成每种风格的示例帧 + 拼合 `references/style-gallery/gallery.png`。
- **`open` 这张 gallery.png 给用户看**,用 AskUserQuestion 按 8 种风格列选项让其挑(示例图已打开)。把选定 id 写入 `meta.style`。
- 默认/用户无所谓时取 `deepspace`。**一支视频锁定一种风格**。

### 阶段1 — 笔记 → 脚本 + 分镜(beat 切分)
- 产出 `storyboard.json`(写法见 `references/storyboard-guide.md` + `references/styles-and-animation.md`,schema 见 `references/schemas.md`)。旁白用**口语讲解风格**;画面默认用 `html` 富版(写 build.mjs 拼 html,零转义)。
- **抖音违规词规避(写旁白/封面文案时就做,源头清掉)**:不用广告法绝对化词(最好/最强/第一/唯一/顶级/极致/完美/100%/绝对/万能…)、不带营销导流(加微信/扫码/二维码/免费领/进群…)、不提翻墙/科学上网/VPN/破解/盗版。`checks.mjs storyboard` 已内置违规词检查(命中即 fail 并给替换建议);一键修:`node scripts/banned-words.mjs <storyboard.json> --fix`(可替换项自动换成安全近义词,营销/敏感词需人工改写)。封面文案在 `covers.mjs` 里也会自动 scrub。
- **审核1(重 gate · 需人工签字)**:`checks.mjs storyboard` + reviewer 小队【忠于笔记/自洽】【教学逻辑】【可视化与 beat 切分】【口语自然度】;**事实真伪 → 人工**。
- **审核1(重 gate · 需人工签字)**:`checks.mjs storyboard` + reviewer 小队【忠于笔记/自洽】【教学逻辑】【可视化与 beat 切分】【口语自然度】;**事实真伪 → 人工**。

### 阶段2 — 分镜 → Remotion 画面(时长无关组件)
- 先 `tts-run.mjs --placeholder` 出占位时间线 → `render.mjs --draft` 半清预览(或 Studio)。
- **审核2(客观 gate · 可自动过)**:`npm run typecheck` + 试渲抽帧;视觉 subagent 看抽样帧(重叠/可读性/对比度)。审美不确定 → 人工。

### 阶段3 — 配音 + 音画同步草稿
- 并发 TTS 各 beat(`scripts/tts-run.mjs`)→ `ffprobe` 量时长 → `timeline.json` → `render.mjs --draft` + `compose.mjs` 出草稿。**自适应限流(AIMD)**:并发随成功自动爬升、遇 429 立即减半并冷却,自动贴着 MiniMax 的 RPM 上限跑、不会雪崩(`rate-limit.mjs`)。
- ⚠️ **批量配音多支视频:一条命令传多个 run 目录**(`tts-run.mjs <run1> <run2> …`),让**同一个全局限流器**统管所有 beat。**切勿并行起多个 `tts-run` 进程**——各自的并发叠加会瞬间冲破 RPM,且失败请求也占额度→雪崩(这是之前 24 支批量翻车的根因)。`--resume` 可跳过已配好的 beat(被限流中断后续配不重配)。
- **审核3**:`checks.mjs timeline`(beat 排期连续、总长自洽、分镜音频 ≈ durationFrames/fps);**配音像不像你 / 自然度 / 情绪 → 必然人工试听**(模型没有听觉)。

### 阶段4 — 终渲 + 字幕 + 合成
- `render.mjs` 各分镜并行高清渲 → `compose.mjs` 视频 concat 重编码 + **主音轨**(从各分镜音频精确拼接,0 漂移)+ **软字幕轨** → `final.mp4`。
- ⚠️ **默认绝不烧录字幕**:终渲**不要**加 `--captions`,只用 `compose` 的**软字幕轨**(mov_text,挂在轨里不烧到画面,播放器/YT 可开关、抖音一般不显示)。**仅当用户明确要求把字幕烧进画面时**,才 `render.mjs --captions` + `compose --no-subs`。
- **审核4(重 gate · 需人工签字)**:`checks.mjs final`(分辨率/音视频轨/时长)+ reviewer 小队(字幕对齐 + 整体观感)。整体观感人工终签。
- ⚠️ **成片完成后不要自动播放/打开视频**(`open final.mp4` 之类)。用户不需要自动播放;只在被要求时才打开。

### 阶段5 — 封面(抖音 3:4 + YouTube 16:9 · 并行)
每条视频出**两张封面**,一次并行生成:
- `node scripts/covers.mjs <封面spec.mjs>` → 每个 run 目录写出 `cover-douyin.html/.png`(**3:4 / 1080×1440**,抖音主页网格比例)+ `cover-youtube.html/.png`(**16:9 / 1280×720**,YouTube 缩略图),headless Chrome 并行截图。
- **构图:主题居中突出**。两个比例都是**居中构图**:大标题(`l1/l2`)是视觉核心,**水平+垂直居中、最大最醒目、落在画面中间部位**;kicker 在标题上方、分割线/hook/chips 在下方,全部居中对称;集数徽章缩小放在**右上角**,不抢主题焦点。小屏/网格缩略图里第一眼就能看清主题。
- **spec 写法**(`.mjs`):`export const root="<runs目录>"; export const parts=[{ dir, style, badge, kicker, l1, l2, hook, sub?, chips:[…] }, …]`。`l1/l2` 是标题两行(**主题**,会被放最大居中),可内嵌 `<span class="a|b|ink|w">…</span>` 给个别词上色;`badge` 省略则不显示右上角徽章。**标题尽量短**(每行约 ≤6–7 字),太长会换行/挤,削弱居中突出效果。
- 一套构图两比例,皮肤来自 `scripts/cover-styles.mjs`(27 风格,与视频 `meta.style` 同名同色);封面文案自动过违规词 scrub。`--only douyin|youtube` 可只出一种。
- **两套都保留**:抖音传 3:4、YouTube 传 16:9,不要互相覆盖。

## 审核机制(统一)
每个 reviewer 输出 JSON 裁决(schema 见 `references/review-gates.md`):
```
{ verdict: "pass"|"fail"|"uncertain", confidence: 0..1,
  issues: [{severity:"blocker"|"major"|"minor", scene, beat, what, suggest}],
  needs_human: bool, human_question: "" }
```
编排决策:
- **pass + 高置信**:客观 gate(阶段2、阶段3 的时间线、阶段4 的技术)**自动放行**;**重 gate(阶段1、阶段4 整体)仍停下,给用户一行摘要等签字**。
- **fail**:对客观/小问题**自动重生成并复审,最多 2 轮**;仍不过 → 升级人工。
- **uncertain / 置信低 / reviewer 分歧 / needs_human=true** → **升级人工**,附 `human_question`。

天生只能人工的(自动转人工,绝不硬撑):① **音频感知**(配音质量/情绪);② **领域真伪**(笔记之外的对错);③ **审美主观**。

reviewer 形式:多面/重 gate(1、4)用**并行 subagent 小队**;聚焦客观 gate(2、3)用**单 subagent**。具体 rubric 见 `references/review-gates.md`。

## 声音设置(一次性)
1. 用户按 `references/recording-guide.md` 录一段干净人声(MP3/M4A/WAV,10s–5min,<20MB),放 `<workspace>/voice_reference/`。
2. `node scripts/voice-setup.mjs <音频>`:ffmpeg 规整 → 上传(`purpose=voice_clone`)→ `voice_clone`(自定义 voiceId)→ 写入 `config/voice.json`。
3. 之后所有视频复用该 voiceId。未设置前用预置声线跑通全流程。

### 声线默认策略(不要每次问)
- **一旦 `config/voice.json` 里有用户克隆的 `voiceId`,它就是默认声线**;之后做视频**直接用,不要再询问声音选项**。
- 重新跑 `voice-setup.mjs`(重录)会覆盖默认 → 新声线即新默认。
- **仅当用户明确说要换声音**时,才把声线作为选项询问(`tts-run.mjs --voice <id>` 临时覆盖,不改默认)。没有换声音的需求就不引入他人/预置声线。
- 唯一例外:用户**尚未克隆**时,自动回退预置 `male-qn-qingse` 先跑通,并提示去克隆。

## 命令速查
- **风格画廊(选风格)**:`node scripts/style-gallery.mjs` → `references/style-gallery/gallery.png`(给用户看的示例图)
- **模板画廊(选模板)**:`node scripts/template-gallery.mjs [风格]` → `references/template-gallery/gallery.png`(21 个模板预览)
- **生成双平台封面(并行)**:`node scripts/covers.mjs <spec.mjs> [--only douyin|youtube] [--root <runs目录>]` → 各 run 出 `cover-douyin.png`(3:4)+ `cover-youtube.png`(16:9)
- **抖音违规词检查/修复**:`node scripts/banned-words.mjs <storyboard.json> [--fix]`(广告法绝对化/营销导流/翻墙破解词;`checks.mjs storyboard` 也内置同款检查)
- **导出流程手册 PDF**:`node scripts/export-manual.mjs [输出.pdf]`(pandoc + chrome 无头打印;合并 SKILL.md + references,CJK 系统字体,无需 LaTeX)
- 声音设置:`node scripts/voice-setup.mjs <音频>`
- 单条合成(连通性测试):`node scripts/minimax.mjs tts --text "你好" --voice male-qn-qingse --out /tmp/t.mp3`
- 客观校验:`node scripts/checks.mjs storyboard|timeline|final <文件或run目录>`
- 占位时间线(Gate 2 预览,不配音):`node scripts/tts-run.mjs <run> --placeholder`(多 run 可一次传多个)
- 单支配音 + 时间线:`node scripts/tts-run.mjs <run>`(旧写法 `<run>/storyboard.json <run>` 仍兼容;加 `--fake` 走离线假声)
- **多支批量配音(推荐 · 全局限流)**:`node scripts/tts-run.mjs <run1> <run2> <run3> …`(一个进程、一个自适应限流器统管所有 beat;`--resume` 跳过已配好的;**别并行起多个进程**)
- Studio 预览:`npm --prefix <skill>/remotion run studio`
- 渲染:`node scripts/render.mjs <run> [--draft] [--captions] [--scene=<id>] [--parallel N]`
- 合成成片:`node scripts/compose.mjs <run> [--no-subs] [--crf N]`(软字幕;烧录字幕请在渲染时加 `--captions`)
- 场景转场(可选):`node scripts/compose.mjs <run> --transition <type> [--xdur <帧>]`(xfade 视频 + acrossfade 音频同步重叠;类型 fade/dissolve/wipe*/slide*/circleopen 等;转场模式自动跳过软字幕)
- kinetic 文字助手(在 build.mjs 里 import):`scripts/kinetic.mjs` 的 `chars / words / typewriter`

> 字幕两种方式:**软轨**(compose 默认 · mov_text · **默认就用这个**,不烧到画面)或**烧录**(`render.mjs --captions`,在 Remotion 内逐 beat 同步绘制,不依赖 libass;**仅用户明确要求烧录时才用**)。

## 参考
- `references/styles-and-animation.md` — **html 富版作者指南**:27 风格、动画契约(data-beat/anim/delay/loop/stagger/countup/draw)、kinetic 文字、模板库、转场、避坑
- `references/storyboard-guide.md` — 笔记→分镜(storyboard)生成指南(阶段1)
- `references/schemas.md` — storyboard / timeline / scene-props 数据结构
- `references/review-gates.md` — 四个 gate 的 rubric、裁决 schema、`checks.mjs` 用法
- `references/minimax-api.md` — MiniMax 海螺接口规格
- `references/recording-guide.md` — 录音样本要求
