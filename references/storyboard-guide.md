# 笔记 → 分镜(storyboard.json)生成指南(阶段1)

把用户笔记/讲稿改写成 `storyboard.json`(结构见 `references/schemas.md`)。目标:**忠于笔记**的、有教学节奏的、可视化清楚的讲解脚本。

## 流程
1. **读懂笔记**,提炼主题(一句话)与 3–7 个要点。不要引入笔记之外的事实;拿不准的对错 → 标注留给人工(`needs_human`)。
2. **排场景(scene)**:开场 `title` → 若干内容场景 → (可选)`quote`/`title` 收尾。一个场景讲一个小主题。
3. **每个场景选 layout**(见下表),写 `title`/`kicker` 与该 layout 的**屏幕文案字段**。
4. **切 beat**:把该场景旁白拆成有序 beat,每 beat 一个意群(口播 1–2 句),写 `narration`(口语)与 `visual`(这拍画面该发生什么)。
5. **对齐元素与 beat**:第 i 个屏幕元素在第 i 个 beat 入场。所以 `bullets/steps/compare items` 的条数尽量 = beat 数(或更少)。
6. 自检:跑 `node scripts/checks.mjs storyboard <run>/storyboard.json`。

## layout 选择
> **画面优先用 `html` 富版**(任意丰富 + 8 风格 + 代码逐帧动画),完整作者指南见 `references/styles-and-animation.md`。下面 7 个模板布局仍可用,适合快速排版,也会随 `meta.style` 换肤。先在 `meta.style` 选定全片风格(阶段0,`style-gallery.mjs` 给用户看示例图)。

| layout | 用于 | 关键字段 |
|---|---|---|
| `html` | **主力富版**:任意自定义画面 + 丰富动画 | `html`、`css`(+ 元素 `data-beat/anim/delay/loop/countup`) |
| `title` | 开场/收尾/转场大标题 | `title`、`subtitle` |
| `bullets` | 并列要点(最常用) | `bullets: string[]` |
| `diagram` | 流程/步骤/因果链 | `steps: string[]` |
| `compare` | 二者对比(A vs B) | `left/right: {title, items[]}` |
| `code` | 代码/伪代码讲解 | `code`、`lang`、`highlights: number[][]` |
| `image` | 有现成图/截图 | `asset`(相对 run 目录)、`caption` |
| `quote` | 金句/定义/小结 | `quote`、`attribution` |

## 硬规则
- **旁白 ≠ 屏幕字**:`narration` 是要"读出来"的口语;屏幕文案要**精炼**(短语/关键词),别把整段旁白搬上屏。
- **口语化**:像讲课一样,有陈述也可有设问;不要书面语堆砌。
- **节奏**:每 beat 约 0.8–8 秒;需要停顿强调时用 `pauseAfterMs`(如 150–300)。
- **容量**(画面会自动缩字号,但仍以易读为先):每个 `bullets` 场景 ≤ ~7 条;`code` ≤ ~16 行、单行 ≤ ~56 字符;超了就拆成多个场景。
- **id 规范**:场景 `s1,s2,…`;beat `s1b1,s1b2,…`;**全局唯一**(重复会导致音频覆盖、同步错乱)。
- **code 高亮**:`highlights[k]` = 第 k 个 beat 高亮的 1-based 行号数组,用来"讲到哪行高亮哪行"。
- **忠实度**:只讲笔记里有的;要补充常识性背景时保持克制,且不与笔记冲突。

## 最小示例(片段)
笔记:「哈希表用哈希函数把键映射到下标,平均 O(1);冲突用链地址法解决。」
```json
{
  "id": "s2", "title": "核心思想", "kicker": "三个要点", "layout": "bullets",
  "bullets": ["哈希函数:键 → 下标", "按下标存取 → 平均 O(1)", "冲突:链地址法"],
  "beats": [
    { "id": "s2b1", "narration": "先用哈希函数,把键映射成数组下标。", "visual": "第1条要点浮现" },
    { "id": "s2b2", "narration": "于是按下标直接存取,平均就是 O(1)。", "visual": "第2条要点浮现" },
    { "id": "s2b3", "narration": "万一撞车,就用链地址法把它们挂成一串。", "visual": "第3条要点浮现", "pauseAfterMs": 150 }
  ]
}
```
生成完整 storyboard 后,进入 **Gate 1**(`references/review-gates.md`):脚本客观校验 + reviewer 小队初审 + 人工签字。
