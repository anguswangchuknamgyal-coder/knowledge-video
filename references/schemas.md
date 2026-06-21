# 数据契约(storyboard / timeline / scene props)

这三个结构串起整条流水线。**beat 是音画同步的最小单位**:1 个 beat → 1 段 TTS → 1 个真实时长。

## 1. storyboard.json(阶段1 产物,人工签字)
笔记 → 脚本分镜。旁白用口语讲解风格。
```json
{
  "meta": { "title": "视频标题", "topic": "一句话主题", "fps": 30, "width": 1920, "height": 1080, "lang": "zh", "style": "deepspace" },
  "scenes": [
    {
      "id": "s1",
      "title": "分镜小标题",
      "layout": "html | title | bullets | diagram | image | code | quote | compare",
      "visualNotes": "整段画面意图(供组件生成参考)",
      "beats": [
        {
          "id": "s1b1",
          "narration": "这一拍要说的口语旁白(将被单独 TTS 并量时长)",
          "visual": "这一拍的画面动作,如:标题浮现 / 第1条要点出现 / 高亮X / 图形步进1",
          "emphasis": ["关键词"],
          "pauseAfterMs": 150
        }
      ]
    }
  ]
}
```
- `layout`:决定该分镜用哪些组件。
- `beats[].visual`:描述"讲到这拍时画面该发生什么",渲染时排期到该 beat 的起始帧。
- `pauseAfterMs`:该 beat 后追加的静音停顿,用于控制节奏(默认 0)。

### 1b. 画面内容字段(可选,按 layout 放在 scene 上;缺省时组件从 beats 兜底派生)
旁白 `narration` 是"说的话",**不等于**屏幕上的字。下列字段描述"屏幕显示什么";beat 决定"第几拍显示"——第 i 个元素在第 i 个 beat 的 `startFrame` 入场(beat 不够则用最后一个)。全部可选,不写也能渲染。
- 通用:`kicker`(小标题/眉标,内容布局头部那行小字;缺省回退 `subtitle`)。
- `title`:`title` 大标题、`subtitle` 副标题(缺省取 `meta.topic`)。
- `bullets`:`bullets: string[]`,每条逐拍浮现。缺省派生:每个 beat 的 `visual` 或首个 `emphasis`。
- `diagram`:`steps: string[]`,流程步骤逐拍步进、箭头相连。缺省派生自 `beats[].visual`。
- `image`:`asset`(相对 run 目录的图片路径,如 `images/x.png`)、`caption`;无 asset 时显示占位框 + `visualNotes`。
- `code`:`code` 代码串、`lang`、可选 `highlights: number[][]`(每拍高亮的 1-based 行号组)。
- `quote`:`quote` 引文、`attribution` 出处。
- `compare`:`left`/`right` 各 `{ title, items: string[] }`,items 逐拍交替浮现。
- `html`(**主力富版**):`html`(场景结构,必填)、`css`(场景样式,可选)。动效靠元素上的 `data-beat/data-anim/data-delay/data-loop/data-countup` 由代码逐帧驱动;`meta.style` 决定整支视频外观。完整契约见 `references/styles-and-animation.md`。
- `meta.style`:8 套风格之一(`deepspace neon clean editorial glass gradientpop terminal handnote`),缺省 `deepspace`。**一支视频一种**。

## 2. timeline.json(阶段3 产物,音画同步唯一来源)
由 `tts-run.mjs` 生成:每个 beat 单独 TTS → `ffprobe` 量时长 → 累加排期。
```json
{
  "fps": 30,
  "scenes": [
    {
      "id": "s1",
      "audio": "audio/s1.mp3",
      "durationSec": 12.34,
      "durationFrames": 370,
      "beats": [
        { "id": "s1b1", "audio": "audio/s1b1.mp3", "narration": "...", "visual": "...", "emphasis": ["..."],
          "startSec": 0, "durationSec": 3.20, "startFrame": 0, "durationFrames": 96, "pauseFrames": 5 }
      ]
    }
  ],
  "totalSec": 95.0,
  "totalFrames": 2850
}
```
**帧换算规则**(防舍入漂移):
- `durationFrames = ceil(durationSec * fps)`(用 ceil 不用 round:保证音频槽 `durationFrames/fps ≥ 真实时长`,补/裁只会去掉尾部静音,绝不切掉话尾)。
- `pauseFrames = max(0, round(pauseAfterMs/1000 * fps))`(负值被夹到 0)。
- beat `startFrame` = 之前所有 beat 的 `(durationFrames + pauseFrames)` 累加。
- 分镜 `durationFrames` = 各 beat `(durationFrames + pauseFrames)` 之和。
- 合成时把分镜音频补/裁到 `durationFrames/fps` 秒,确保音画严丝合缝。

## 3. 场景渲染 props(注入 Remotion)
每个分镜渲染时,把下面 JSON 作为 `--props` 传入通用 `<Scene>` 合成。组件**不写死时间**,全部读 props。
```json
{
  "meta": { "fps": 30, "width": 1920, "height": 1080 },
  "scene": { "...storyboard 里的该分镜..." },
  "timeline": { "...timeline 里的该分镜(含 startFrame/durationFrames)..." }
}
```
- `<Scene>` 用 Remotion `calculateMetadata` 从 `timeline.durationFrames` 动态设定合成时长与画幅。
- 组件按 `scene.layout` 选择布局,按各 beat 的 `startFrame` 播放入场/高亮/步进动画。

## 不变量(reviewer / `checks.mjs` 据此判客观项)
- 每个 beat 都有非空 `narration`,且 `id` 存在、全局唯一(scene id 同样唯一)。
- 每个 beat `durationFrames` == `ceil(durationSec*fps)`,`pauseFrames ≥ 0`。
- timeline 各 beat `startFrame` 单调递增、首个为 0、无重叠无空洞(`startFrame_{i+1} = startFrame_i + dur_i + pause_i`)。
- 分镜 `durationFrames` == Σ beat(dur+pause);`totalFrames` == Σ 分镜 `durationFrames`。
- 非占位模式下,每段分镜音频实际时长 ≈ `durationFrames/fps`(误差 < 1 帧)。
