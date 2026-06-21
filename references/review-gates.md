# 审核 gate 体系(agent 初审 + 人工兜底)

每个 gate 先由 agent 初审,再按"编排决策"放行 / 自动修 / 升级人工。**客观项**尽量用脚本 `scripts/checks.mjs` 判定(确定性、可复跑);**主观/感知项**交给 reviewer subagent,拿不准就转人工。

## 裁决 schema(每个 reviewer 输出)
```json
{
  "verdict": "pass" | "fail" | "uncertain",
  "confidence": 0.0,
  "issues": [
    { "severity": "blocker" | "major" | "minor", "scene": "s2", "beat": "s2b3",
      "what": "问题描述", "suggest": "具体改法" }
  ],
  "needs_human": false,
  "human_question": ""
}
```
`checks.mjs` 的输出是其简化形式:`{ gate, verdict:"pass"|"fail", checks:[{name,ok,detail}], issues:[…] }`,退出码 0=pass / 1=fail,可被人或 reviewer subagent 直接消费。

## 编排决策(统一)
- **pass + 高置信(≥0.8)**:
  - **客观 gate(2、3 时间线、4 技术)→ 自动放行**。
  - **重 gate(1、4 整体)→ 仍停下**,给用户一行摘要等**人工签字**。
- **fail**:对客观/可机修问题**自动重生成 + 复审,最多 2 轮**;仍不过 → 升级人工(附 issues)。
- **uncertain / 置信 < 0.8 / reviewer 之间分歧 / needs_human=true** → **升级人工**,附 `human_question`。

**天生只能人工**(自动转人工,绝不硬撑):① 音频感知(配音像不像你 / 自然度 / 情绪);② 领域真伪(笔记之外的对错);③ 审美主观(好不好看)。

## reviewer 形式
- **重 / 多面 gate(1、4)**:并行 subagent 小队,每人一个视角(忠实度 / 教学逻辑 / 可视化 / 自然度;或技术 / 字幕 / 观感),分歧即转人工。
- **聚焦客观 gate(2、3)**:单 subagent + `checks.mjs`。

---

## Gate 1 — 笔记 → 脚本 + 分镜(重 · 需人工签字)
**客观(脚本)**:`node scripts/checks.mjs storyboard <run>/storyboard.json`
- meta 尺寸/fps 合法;场景与 beat 的 `id` 存在且唯一;`layout` 合法;每场景有 beats;每 beat 有非空 `narration`;`pauseAfterMs ≥ 0`。

**Reviewer 小队 rubric(每项给 issues)**:
1. **忠于笔记**:有无臆造/超纲事实?(超出笔记的事实判断 → `needs_human`,模型不裁决领域真伪)
2. **教学逻辑**:顺序是否先因后果、由浅入深?有无跳步?
3. **可视化合理**:每个 `layout` 与内容匹配?`bullets/steps/code/compare` 等屏幕文案是否精炼(不是把旁白整段搬上屏)?
4. **beat 切分**:每 beat 是否单一意群、长度适中(口播 1–2 句)?`visual` 是否说清"这拍画面该发生什么"?
5. **口语自然度**:旁白是否口语讲解风格(而非书面语)?

**放行**:脚本 pass **且** 小队 pass/高置信 → 给用户**一行摘要 + 等签字**(重 gate 必停)。

## Gate 2 — 分镜 → Remotion 画面(客观 · 可自动过)
此阶段在 TTS 之前,用**占位时间线**预览画面:
```
node scripts/tts-run.mjs <run>/storyboard.json <run> --placeholder   # 估时长、不合成音频
npm --prefix <skill>/remotion run typecheck
node scripts/render.mjs <run> --draft                                 # 半清快渲
# 抽帧目检:ffmpeg -ss <t> -i <run>/render/<id>.mp4 -frames:v 1 f.png
```
**Reviewer(单 subagent,看抽样帧)**:重叠/越界裁切、可读性、对比度、入场/高亮/步进是否按 beat 触发。
- typecheck + 渲染成功 + 无明显重叠/裁切 → **自动放行**。审美不确定 → 人工。
- **html 富版额外检查**:① 渲染**没有挂死**(大半径 `filter:blur()` 会让 headless Chrome 空转卡死——若单场景渲染长时间无产出,十有八九是它,改用径向渐变);② 全片 `meta.style` 一致(一支视频一种风格);③ kinetic/data-loop/countup 等动效是否真触发(抽多帧对比,数字滚动中途值应 < 目标值)。

## Gate 3 — 配音 + 音画同步草稿(客观时间线 + 必人工试听)
```
node scripts/tts-run.mjs <run>/storyboard.json <run>     # 真配音 → timeline.json
node scripts/checks.mjs timeline <run>                   # 客观:同步不变量 + 音频对齐
node scripts/render.mjs <run> --draft                    # 带真实配音的草稿
node scripts/compose.mjs <run>                           # 串成 draft 成片便于试听
```
**客观(脚本)**:beat 排期连续(首 0 / 无缝 / 无重叠)、`totalFrames` 自洽、各分镜音频时长 ≈ `durationFrames/fps`(< 1 帧)。
**必然人工**:配音**像不像你 / 自然度 / 情绪 / 错音**——模型没有听觉,**一律人工试听**。
- 脚本 pass → 时间线自动放行;**但配音感知必须人工过**后才进 Gate 4。

## Gate 4 — 终渲 + 字幕 + 合成(重 · 需人工签字)
```
node scripts/render.mjs <run> [--captions]   # 全清(可选烧录字幕)
node scripts/compose.mjs <run>               # 拼接 + 主音轨 + 软字幕 → final.mp4
node scripts/checks.mjs final <run>          # 客观:分辨率/轨道/时长
```
**客观(脚本)**:分辨率匹配 storyboard、含视频+音频轨、成片时长 ≈ 时间线总长(< 0.3s)。
**Reviewer 小队**:技术合规(上面脚本)+ 字幕与语音对齐 + 整体观感。
- 脚本 pass + 小队 pass → **给用户一行摘要 + 等终签**(重 gate 必停)。

## 自动修—复审循环(fail 时)
1. 读 issues,定位到具体 scene/beat。
2. 机修可改项(改 storyboard 文案/`layout`/`pauseAfterMs`、重切 beat、重渲单场景 `render.mjs <run> --scene=<id>`、重配单 beat)。
3. 重跑该 gate 的 `checks.mjs` + reviewer。
4. 仍 fail → 第 2 轮;再 fail → **升级人工**,附两轮 issues 摘要与 `human_question`。
> 注意:重渲单场景后若与其它片段清晰度不一致,`compose.mjs` 会报"分辨率不一致"——按提示用同一档(全 `--draft` 或全清)重渲整个 run。
