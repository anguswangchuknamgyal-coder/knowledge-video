# 视觉风格 + 动画作者指南(html 富版)

`html` 是**主力场景类型**:分镜里直接写 HTML/CSS,画面任意丰富、彻底摆脱模板单调。所有**运动由代码逐帧驱动**(确定性、音画同源),作者只写静态结构与样式。引擎见 `remotion/src/scenes/HtmlScene.tsx`。

## 一、风格系统(每支视频选一种,全片一致)

**27 套预设**(`remotion/src/styles.ts`),`meta.style` 选定后**整支视频统一**(一支视频只用一种风格,不混用):

| id | 名称 | 气质 | | id | 名称 | 气质 |
|---|---|---|---|---|---|---|
| `deepspace` | 深空科技 | 暗蓝+蓝绿辉光+星座粒子(默认) | | `kraft` | 牛皮纸复古 | 牛皮纸底+纸纹暗角+红绿强调 |
| `neon` | 赛博霓虹 | 近黑+品红/青霓虹+扫描线 | | `mint` | 薄荷清新 | 薄荷白底+绿/靛蓝 |
| `clean` | 明亮极简 | 白/米底+大字排版+点阵 | | `carbon` | 碳纤工业 | 深灰碳纤纹+橙/蓝 |
| `editorial` | 杂志编辑 | 米色+衬线+暖红+分隔线 | | `ink` | 水墨国风 | 米纸+墨晕留白+朱砂印章+衬线 |
| `glass` | 玻璃拟态 | 紫渐变+磨砂玻璃面板 | | `sunset` | 日落暖霓 | 暗紫+珊瑚/暖黄霓虹 |
| `gradientpop` | 渐变活力 | 大胆渐变块+粉黄+粒子 | | `royal` | 午夜紫金 | 深紫+金/薰衣草+衬线 |
| `terminal` | 终端极客 | 纯黑等宽 CRT 绿字 | | `forest` | 森林深绿 | 深墨绿+翠绿/青柠+粒子 |
| `handnote` | 手绘便签 | 纸纹+横格+手写体 | | `coral` | 蜜桃珊瑚 | 暖白+珊瑚/蜜桃橙 |
| `blueprint` | 工程蓝图 | 深蓝晒图网格+青绿+等宽 | | `arctic` | 极地冰蓝 | 冷白+天蓝/青 |
| `vapor` | 蒸汽波 | 紫渐变+落日+透视网格地面 | | `mono` | 极简黑白 | 纯白+黑字+一抹红 |

**移植自 front-design / ui-ux-pro-max / impeccable 的 7 套**(Didot/Optima/Helvetica 等有个性字体,tint 暗色非纯黑):

| id | 名称 | 气质 / 来源 | | id | 名称 | 气质 / 来源 |
|---|---|---|---|---|---|---|
| `swiss` | 瑞士国际 | 纯白+Swiss 红+模块网格+Helvetica(front-design) | | `riso` | 油印复古 | 暖纸+半调网点+双色套印错位(front-design Lo-Fi) |
| `brutalist` | 野兽派 | 原色硬块+粗黑边框+硬投影(三家都荐) | | `organic` | 有机自然 | 陶土/鼠尾草大地色+Optima+鹅卵石块(front-design) |
| `clay` | 黏土软萌 | 柔粉彩+蓬松圆角+柔软双阴影(ui-ux-pro-max) | | `industrial` | 工业信号 | 纯黑+单信号橙+等宽字+警示斜纹(front-design) |
| `luxury` | 奢华金调 | 暗金+Didot 衬线+细金线框(impeccable 取向) | | | | |

**选风格流程(每次做视频必经,给用户看示例图)**:
1. `node scripts/style-gallery.mjs` → 生成 `references/style-gallery/<id>.png` 与拼合 `gallery.png`(4 列动态网格)。
2. 给用户**打开 `gallery.png`**(`open`),按上表列出 27 个选项让其选(AskUserQuestion 文字选项 + 已打开的示例图)。
3. 把选定 id 写进 `meta.style`。`checks.mjs storyboard` 会校验其合法。

**每套风格都有自己独立的动态背景**(`StyleBackdrop.tsx`,共 27 种:aurora/neon/paper/editorial/mesh/popblocks/crt/ruled/blueprint/kraft/ink/carbon/vapor/sunburst/canopy/waves/bokeh/frost/geo/horizon + swissgrid/brutal/clay/lux/riso/organic/industrial),**互不重复**——运动模式各异(粒子星座 / 霓虹扫描 / 墨晕 / 日芒 / 林间斜光 / 正弦波 / 焦外光斑 / 冰晶 / 几何线框 / 落日光带 / 模块红黑网格 / 原色硬块 / 蓬松黏土 / 暗金线框 / 套印错位 / 大地鹅卵石 / 警示斜纹…),全部逐帧驱动、无 blur。作者无需管背景。

风格通过 CSS 变量注入到场景根(`Scene.tsx`),**所有组件**(老模板 + html)随之换肤。作者在 css 里直接用这些变量:
`--bg --bg2 --panel --panel2 --border --fg --muted --accent --accent2 --warn --font --font-display --mono --radius --shadow`

## 二、写一个 html 场景

scene 上两个字段:`html`(必填,场景结构)、`css`(可选,场景样式)。引擎把内容放进 `.kv-root`(已设 `font-family:var(--font);color:var(--fg)`),并暴露两个动态变量:`--frame`(当前帧)、`--prog`(0..1 全场景进度),可在 css 里用 `calc()/sin()/cos()` 做自定义运动。

> JSON 里手写大段 html 易转义出错。**推荐写一个 build.mjs**,用模板字符串拼 html、`JSON.stringify` 落 `storyboard.json`(零转义),并可 `import` kinetic 助手。参考 `runs/*/build.mjs`。

## 三、动画契约(全部代码逐帧驱动)

> **画面先行(紧耦合)**:`data-beat="N"` 的元素**恰好在第 N 拍旁白开口前结束入场**(`LEAD`=20 = 入场 18 + 2 缓冲)——讲到它时它已完整在屏(不滞后),又不会太早停着干等(不太提前)。引擎在 `helpers.ts` 的 `beatFrame()` 统一提前 `LEAD` 帧,时间线给每场景前置同长静默。作者照常写 `data-beat`,无需额外处理。

给元素加 data-* 属性即可,引擎每帧算好注入:

- **`data-beat="N"`** — 该元素在第 N 拍(0 基,对齐 timeline beat 的 startFrame)入场。不写 = 一直显示。
- **`data-anim="X"`** — 入场样式(默认 `up`)。**33 种**:
  `up down left right fade zoom pop rise flip flipy swing skew drop type glitch blur zoomblur clipup bounce rotate unfold slideblur flipdown expand wiper tilt roll skewy draw growx growy barrel slingshot`。
  - `barrel`=3D 桶滚入(rotateY+缩放) · `slingshot`=远距弹射横入(回弹)。
  - `type`=打字机擦入 · `clipup/expand/wiper`=遮罩擦入(上/中心向外/右向左) · `drop/bounce`=掉落/上弹带回弹 · `flip/flipy/flipdown`=3D 翻牌 · `rotate/roll/swing/skew/skewy/tilt`=旋转/翻滚/倾斜 · `blur/zoomblur/slideblur`=模糊聚焦 · `unfold`=纵向展开。
  - `draw`=**SVG 线条描边绘制**(给 `<path>/<line>` 设 `style="--len:<路径长度>"`,引擎驱动 `stroke-dashoffset`)。
  - `growx/growy`=**条形/柱形生长**(给元素设 `transform-origin:left`(横) / `bottom`(纵))。
- **`data-delay="F"`** — 在该拍基础上再延后 F 帧入场(**错峰**)。kinetic 文字靠它逐字/逐词依次出现。
- **`data-stagger="N"`** — 放在**容器**上 → 它的**直接子元素**从第 N 拍起依次出场(自动错峰,无需逐个写 data-delay)。容器本身是静态布局盒。列表/网格/卡片排首选。
- **`data-loop="X"`** — 持续动效(不依赖拍),**12 种**:`float bob wave`(上下浮)`pulse breathe`(脉冲/呼吸)`spin`(旋转)`sway wobble`(摇摆)`orbit`(环绕)`blink`(闪烁)`glow`(辉光呼吸)`shimmer`(流光,需元素为渐变文字 + `background-size:200%`)。
  ⚠️ **别和 `data-beat` 放同一元素**(两者都写 transform 会打架);放到包裹层或装饰元素上。`glow/breathe/blink/shimmer`(写 filter/opacity/background-position)可与默认入场共存。
- **`data-countup="N"`** — 空 `<span>`,其 `::after` 从 0 滚到 N(配合 `data-beat` 决定何时开始)。数字旁的单位另写一个元素。

### kinetic 文字助手(`scripts/kinetic.mjs`)
在 build.mjs 里 `import { chars, words, typewriter } from "<skill>/scripts/kinetic.mjs"`:
- `typewriter(text,{beat})` — 整句打字机擦入。
- `chars(text,{beat,anim,step})` — 逐字错峰(step=字间帧距)。
- `words(text,{beat,anim,step})` — 逐词错峰。
记得 css 里:`.kc,.kw{display:inline-block}.kt{display:inline-block}`(transform 需非 inline)。

### 模板库(`scripts/templates.mjs`)— 21 个现成场景,跨 8 风格通用、自带动画
不想从零写 html?直接调模板:`import * as T from "<skill>/scripts/templates.mjs"`,每个返回 `{ css, html }`,塞进 `scene.css/html` 即可。模板内部已用 `var(--accent)` 等令牌(随 `meta.style` 换肤)+ data-beat/stagger/countup/draw 接好动画。**做视频先跑 `node scripts/template-gallery.mjs [风格]` 出一张模板总览图给用户挑。**

| 类别 | 模板 |
|---|---|
| 文字 | `hero` 大标题开场 · `statement` 高亮金句(逐词) · `quoteHero` 引言 · `definition` 术语卡 |
| 数据 | `bigStat` 大数字 · `kpiRow` 多指标 · `barChart` 柱状图 · `donut` 环形(draw) · `progress` 进度条 |
| 流程 | `steps` 步骤流 · `timeline` 时间线 · `pyramid` 金字塔 · `quadrant` 象限 |
| 列表 | `compareAB` AvsB · `cards` 卡片墙 · `iconGrid` 图标网格 · `bulletList` 要点 · `checklist` 勾选清单 |
| 代码 | `terminal` 终端窗 · `codeWindow` 代码窗 · `imageCard` 图片配文 |

示例:`const s = T.bigStat({ kicker:"准确率", value:87, unit:"%", label:"任务完成率" }); scene = { id:"s1", layout:"html", css:s.css, html:s.html, beats:[...] }`。
图标:`terminal/codeWindow` 恒为深底浅字(任何风格都可读);`cards/iconGrid` 的 `icon` 取 `T.ICONS` 的键(check/bolt/gear/cpu/term/chart/clock/star/doc/user/shield/rocket/bulb/target/layers/arrow)。
一个模板 = 一个场景;多个模板拼成整片,**全片仍是同一 `meta.style`**。

## 四、背景与转场
- **背景**:每种风格自带逐帧动态背景(`StyleBackdrop.tsx`):极光/霓虹扫描/纸纹/玻璃 mesh/CRT/横格等;`deepspace/neon/gradientpop` 还叠了**粒子星座连线**(`ParticleField.tsx`,确定性、无 random)。作者无需管背景。
- **场景转场(可选)**:`compose.mjs --transition <type> [--xdur <帧>]`。类型:`fade dissolve wipeleft/right/up/down slideleft/right/up/down circleopen/close radial pixelize ...`。视频 xfade + 音频 acrossfade **同步重叠**(默认 12 帧),A/V 不漂;不加 `--transition` 则是零漂移硬切(默认)。⚠️ 转场会让总时长缩短、与 SRT 不对齐,故转场模式自动跳过软字幕。

## 五、避坑(硬规则)
- 🚫 **禁止大半径 `filter:blur()`**(尤其铺满屏的大模糊层):会让 headless Chrome 渲染进程**空转挂死**。背景柔光用径向渐变(本身就柔)代替;入场 `blur/zoomblur` 已限制为 ≤8px 且只在入场瞬间。
- **一支视频一种风格**,`meta.style` 全片统一,别混用。
- 屏幕文案要**精炼**(短语/关键词),旁白(narration)才是"读出来"的口语。
- `data-loop` 勿与 `data-beat` 同元素(glow 除外)。
- 所有动效都是**帧函数**,不要用 CSS `@keyframes`/`transition`(墙钟时间,渲染不确定、会漂)。

## 六、最小示例(片段)
```js
// build.mjs
import { typewriter, chars } from "<skill>/scripts/kinetic.mjs";
const css = `.wrap{position:absolute;inset:0;padding:90px;display:flex;flex-direction:column;justify-content:center}
.kt{display:inline-block}.kc{display:inline-block}
.t{font-size:110px;font-weight:900;color:var(--fg);font-family:var(--font-display)}
.s{font-size:44px;color:var(--accent2);margin-top:18px}
.card{background:var(--panel);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow);padding:34px;margin-top:34px;font-size:34px;color:var(--fg)}`;
const html = `<div class="wrap">
  <div class="t">${typewriter("标题打字机", { beat: 0 })}</div>
  <div class="s">${chars("逐字错峰副标题", { beat: 1, anim: "up", step: 2 })}</div>
  <div class="card" data-beat="2" data-anim="flipy">翻牌卡片 · <span data-countup="100" data-beat="2"></span> 分</div>
</div>`;
// meta.style 例如 "neon";scene = { id:"s1", layout:"html", html, css, beats:[...3 拍...] }
```
