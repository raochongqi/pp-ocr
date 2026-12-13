# 任务文档：select-copy

状态：进行中
分支：`task/select-copy`
worktree：`F:/programing/ocr2_wt/select-copy`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：select-copy」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-12-13T23:56，真机实测后提出）：
「我实际测试了一下，发现几个bug:1.在“段落”模式下，点击图片上的定位框无法取消选中段落，需要修复；2.在段内模式下，如果段落部分行处于选中状态，此时点击段落的选择框，会变成行反选，而不是预期的全选；‘3.段落模式下无法通过点击段落的框来取消全选段内的所有行，但是通过点击段落的框来全选段内的所有行又是可以的，需要修复取消全选的支持；4.设置增加选项“移除末尾换行符”，默认勾选，用于复制按钮复制前移除各复制内容间的换行；5.现在所有的文字都能复制，改为全局不可复制，行/段内文本单独设置可复制」

作品件：无（用户口头描述，真机可复现）

完成判据：「原话第 1–5 条所述行为改到用户描述的样子」——每条的判定方式（点击序列、选中态断言、复制结果逐字节比对、`user-select` 计算值）由 owner 在 §1.7 提出、用户拍板。

背景事实（不是需求，owner 自行核实）：

- 本任务来自真机 `3460316519002W0` 上对已合并主干的实测（main HEAD `21782c1`）。
- 第 5 条与上一轮口径的关系：`.docs/tasks/zoom-input.md` §5 遗留记过「真机手指长按选中 OCR 文本未验，待用户真机自验」；lead 早前问过「不弹菜单但语料仍可选可复制，这个口径对不对」，用户当时回「右键边界对的」（见该文档 §0）。第 5 条是其后更具体的要求。
- `.docs/design/ui-design-spec/spec.md` 的交互表把「长按选文本」列为沿用现状的 4 条之一；第 5 条若与它冲突，属用户更晚的裁决，owner 在 §1.2 写明。

设备：真机 `3460316519002W0`（vivo V2157A）可用；模拟器 `emulator-5554` / `emulator-5556` 空闲。
```

追加原话（2026-12-13T23:5x，用户追加的第 6 条；owner 已按此写入 §1.1 与 §1.7，本段由 lead 补录）：

```
「还有一件事，红框现在是2px吧？改为1px。2px遮挡比较严重」
```

（lead 2026-12-14T00:1x 补录：用户原话逐字，含其中的问句形式——「红框现在是 2px」是用户的推测，是否成立由 owner 在 §1.2 核实后写入，不得直接当事实。）

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 六条里五条改用户可见的点击 / 复制行为，第六条改外观线宽，另有两处交互语义要用户裁定（1.1.1）。按 references/tiers.md「改变功能行为 ⇒ 至少 T2」。

目标：结果区的勾选按用户的点击意图工作（点图片上段落的定位框能选中也能取消；段内只选了部分行时，点段落勾选框是整段全选而不是逐行反选）；设置里多一个默认勾上的「移除末尾换行符」，决定「复制全部」写进剪贴板的是连续文字还是带换行的文字；界面上只有结果文本能长按选中；选中行的红框由 2px 变细到 1px。

### 1.1 需求（每条带来源）

- 段落模式下点图片上的段落定位框，能把该段已选中的行全部取消（现在只能加进来、取消不了） [→ 用户原话 2026-12-13T23:56 第 1 条]
- 点段落的框按整段判：该段已全选就全部取消，未全选（含只选了部分行）就全部选中 [→ 用户原话 2026-12-13T23:56 第 3 条]
- 段内模式下段落只有部分行被选中时，点该段的段落勾选框 = 整段全选，不是逐行取反 [→ 用户原话 2026-12-13T23:56 第 2 条]
- 设置浮层增加第三项「移除末尾换行符」，开关，默认勾选 [→ 用户原话 2026-12-13T23:56 第 4 条]
- 勾选时「复制全部」只去掉行与行之间的换行；段与段之间保留一个换行 [→ 用户原话 2026-12-13T23:56 第 4 条][→ 用户原话 2026-12-14T00:1x「仅移除所有行之间的换行符，段之间保留」]
- 界面全局不可选中、不可复制（长按与拖选都不出选区），只有结果区的文本单独设为可选中可复制——行视图 / 段内视图的行文本，以及段落视图的整段正文 [→ 用户原话 2026-12-13T23:56 第 5 条][→ 用户原话 2026-12-14T00:1x「可选，它属于段内文本」]
- 选中行的红框线宽 2px → 1px；其余行框与块框保持 1px [→ 用户原话 2026-12-13T23:5x 第 6 条（lead 转达）]

外观：无
<!-- 本次唯一的对外观数值改动是把选中行框 2px 改成 1px，这个值就是用户原话给的；按 references/visual-design.md 第一节「改一个数值、而这个数值就是用户原话里给的那个」不需要样张与设计锁。 -->

### 1.1.1 待裁定（阻塞 1.1 第 4、5 条的口径）

1. 第 5 条的「行 / 段内文本」包不包括段落视图里那块整段正文（点它会展开 / 收起）？
   - 甲：只有行视图与段内视图的行文本可选，段落视图的整段正文不可选（用户只列了「行 / 段内」）；
   - 乙：段落视图的整段正文也可选，只有界面文字（顶栏 / 结果头部 / 设置 / 导入面板）不可选（这是现在的行为，删掉算功能回退）。
   我按甲准备，但要用户点头才落。
2. 第 4 条勾选时，「复制全部」跨段落怎么处理？
   - 甲：所有换行都去掉，整份结果连成一个字符串；
   - 乙：行与行之间去掉，段与段之间留一个换行（要把 regions 一起传进 copyPayload）。
3. 第 4 条这个开关要不要记住（像「识别模型」「版面识别」那样写 localStorage），还是每次启动都回到默认勾选？
   不记住就少一个键、少一处状态；记住更符合「设置」的手感，但用户没说过。

**裁定（用户 2026-12-14T00:1x，lead 原样转达）**：第 1 问选乙——段落视图整段正文保持可选，用户原话「可选，它属于段内文本」；第 2 问选乙——只去行间换行、段间留一个，原话「仅移除所有行之间的换行符，段之间保留」；第 3 问「不用」——开关不做持久化，每次启动回到默认勾选。真机复验用户未答，按 1.7 的浏览器探针判，不自己构建 APK。

### 1.1.2 建议·待批（不进执行范围）

- 段落勾选框在部分选中时给半选（indeterminate）外观，现在与「未选中」看起来一样 [→ 建议·待批]

### 1.2 事实核对

- `Select-String -Path src/App.tsx -Pattern 'onPickRegion'` → **714**、**762**（竖屏抽屉 / 横屏分栏各一处），两处都是 `region.lines.forEach((index) => { const line = lines[index]; if (line && !selected.has(line.id)) toggle(line.id); })`：只对未选中的行发 toggle，已选中的行不发指令，所以点第二下什么都不发生。第 1 条与第 3 条是同一处根因。
- `Select-String -Path src/components/ParagraphBlock.tsx -Pattern 'onChange|groupOn'` → **40** 用 `every` 算 groupOn（全选才算选中）、**80** `onChange={() => props.lines.forEach((line) => props.onToggle(line.id))}`：勾选框逐行 toggle，部分选中时正好对每行取反。第 2 条即此。
- `Select-String -Path src/components/Stage.tsx -Pattern 'border:|borderColor'` → **183** 块框 `border: 1`、**211** 行框 `border: on ? 2 : 1`、**212** 行框 `borderColor: on ? 'error.main' : 'primary.light'`。**「红框现在是 2px」成立**：选中行框是界面上唯一的 2px 边框；块框（含全选转红）一直是 1px。守着它的断言在 `src/components/Stage.test.tsx:121`（`borderTopWidth` 读到 2px）。
- 已批样张 A 也把选中行画成 2px（`.docs/tasks/mobile-fixes.md:156`、`.docs/design/ui-design-spec/spec.md:111`），而同一份 spec 的 `.docs/design/ui-design-spec/spec.md:449` 把「边框与细线」定为「任意 DPR 下都该是 1 个物理像素级」。第 6 条取 1px 与 449 行一致、与 111 行和样张 A 的 2px 冲突 ⇒ 属用户更晚的裁决（见 1.3 历史已批）。
- `Select-String -Path src/lib/result.ts -Pattern 'join|copyPayload'` → **86** `picked.map((l) => l.text).join('\n')`：复制全部现在一定用换行拼接；`copyPayload` 定义在 **84**，调用点只有 `src/App.tsx:446`、`src/lib/result.test.ts:55`、`src/lib/result.test.ts:59`。
- `Select-String -Path src/components/SettingsPopover.tsx -Pattern '识别模型|版面识别'` → **49**、**75** 两个标题，浮层里目前只有两项（`.docs/design/ui-design-spec/spec.md:185`「两项」），没有现成的第三行。
- `Select-String -Pattern 'userSelect'`（src 全量）→ 只有 `src/components/Row.tsx:52`、`src/components/ParagraphBlock.tsx:91` 设了 text，另加 `src/components/Sheet.tsx:143` 的 none（抽屉把手）。**没有任何全局 user-select: none**，所以浏览器默认（可选）就是用户看到的样子。`src/integration/results.test.tsx:113` 那条「界面其它文字不可选」之所以绿，是 jsdom 里未设该属性时 computed 是空串、`not.toBe('text')` 恒真——它不是证据。
- 这一条与上一轮的口径相反：`.docs/tasks/zoom-input.md:75` 当时记「不做全局 user-select: none」，`src/lib/host-guards.ts:8` 的注释也按「长按选中走选区」写的。第 5 条是其后更具体的裁决，本次照办，并顺带把 spec 原本就要求、实现一直没做的「界面其他文字不可选」补上（`.docs/design/ui-design-spec/spec.md:170`）。
- 全局规则必须落在 body：设置浮层与相机层是 MUI Modal，Portal 默认挂到 document.body，写在应用根 Box 上盖不住它们。
- 基线绿：`npx vitest run src/components/Stage.test.tsx src/components/ParagraphBlock.test.tsx src/integration/results.test.tsx` → `Tests 31 passed (31)`，exit 0。

- **浏览器实测（改正上面的推论）**：`.dsh-tmp/select-copy/probe-before.mjs`（playwright + 系统 Chrome，视口 412x915、dpr 2.625、demo 数据）跑出来的现状，写的是实测值不是推断：
  - 段落视图点第 1 个段落框：框色 `rgb(66,165,245)` 蓝 → 点一次 `rgb(211,47,47)` 红 → **再点一次仍是 `rgb(211,47,47)`**（第 1、3 条复现：只能加、不能取消）。
  - 段内视图第 1 段先只选 1 行 → 各行勾选 `[false, true]`；点该段段落勾选框 → `[true, false]`，勾选框自身 `checked=false`（第 2 条复现：逐行取反）。
  - 行视图选第 1 行：行框 `borderTopWidth` 由 `1px` 变 **`2px`**、颜色 `rgb(211,47,47)`；未选中行仍是 `1px / rgb(66,165,245)`；行底色 `rgba(0,0,0,0.08)`（第 6 条的前提复现）。
  - user-select 现状：`body`/`auto`、`topbar`/`auto`、`result-count`/`auto`、`row-text`/`text`、`para-text`/`text`（第 5 条复现：界面文字默认可选；段落视图整段正文现在也可选，即 1.1.1 第 2 问的现状）。
  - 「复制全部」14 行读到剪贴板为 224 字符、13 个换行（Windows 把 LF 存成 CRLF）；文本内容与 DEMO_LINES 顺序一致。
  - 设置浮层里 `role=switch` 只有「版面识别」一个（模型是段控不是开关），确认第三项要新加。

### 1.3 范围

- 文件所有权：`src/App.tsx`、`src/lib/result.ts`、`src/lib/result.test.ts`、`src/components/Stage.tsx`、`src/components/Stage.test.tsx`、`src/components/ParagraphBlock.tsx`、`src/components/ParagraphBlock.test.tsx`、`src/components/ResultList.tsx`、`src/components/SettingsPopover.tsx`、`src/components/SettingsPopover.test.tsx`、`src/theme.ts`、`src/integration/results.test.tsx`、`index.html`（只在全局样式落不进主题时才动）
- 禁止触碰：`src-tauri/**` 与 `src-tauri/icons/**`、`.docs/design/app-icon/**`、`scripts/gen-app-icon.ps1`（另一支 icon-plate 在审）；`.docs/design/ui-design-spec/**`、`.docs/design/mobile-fixes/**`（已批件只读）；任务文档的 §0 与 §5（lead 写）；`src/lib/style-guard.test.ts` 的白名单（不为改线宽放宽守卫）
- 历史已批：`src/components/Stage.tsx` 的框线视觉值来自 `.docs/design/mobile-fixes/`（样张 A，`DESIGN.lock` 在案，值记在 `.docs/tasks/mobile-fixes.md:156`）——**推翻其中「选中行 2px」一处**（用户原话 2026-12-13T23:5x 第 6 条），其余沿用；`src/components/SettingsPopover.tsx` 的「两项」来自 `.docs/design/ui-design-spec/spec.md:185`——本次变三项（用户原话第 4 条）；`user-select` 现状来自 `.docs/tasks/zoom-input.md:75`（当时决定不做全局 none）——本次推翻，同一份 spec 的 `.docs/design/ui-design-spec/spec.md:170` 本来就要求「界面其他文字不可选」。
- 预计时长：4 小时
- 影响面：新增导出 `toggleGroup`（`src/lib/result.ts`）；`copyPayload` 2 参 → 3 参（加 options）；`SettingsPopover` 与 `ParagraphBlock` 各加一个 prop；`App.tsx` 两处内联 forEach 删掉。会变长的文件：`App.tsx` 819 → 约 826、`SettingsPopover.tsx` 90 → 约 112、`result.ts` 104 → 约 135、`ParagraphBlock.tsx` 119 → 约 122。行数 / 文件数阈值（overlay 未写，用默认 600 行 / 8 文件 / +150 行）：本支改 9 个源文件，超 8 文件的默认阈值——但这是 6 条互不相干的用户要求各自落在自己的组件上，不是一处功能拆散，逐条列在 1.5。命中重构触发条件「同一判断出现第 2 份」⇒ 见 1.4 选「建接口」。

### 1.4 结构动作（宏观）

选中：**建接口**，因为「整段全选 / 取消」这条判别式本来只该有一份，现在结果头部的全选有一份、图片上的段落框写成「只加」、段落勾选框写成「逐行取反」——后两处正是 1.1 第 1、2、3 条的 bug。不建接口就要把正确写法复制三份，下次改规则还得找三处。

| 由谁吸收 | 什么时候 | 必须写出来 |
|---|---|---|
| **建接口** | 同一条判别式本次有三个使用处，且两份实现都是错的 | 在 `src/lib/result.ts` 新增纯函数 `toggleGroup(selected: Set<number>, ids: number[]): Set<number>`：ids 全部已选中 ⇒ 返回去掉这些 id 的新集合，否则返回并入这些 id 的新集合（不改入参）。调用方：`src/App.tsx`（全选、图片段落框两处）、`src/components/ParagraphBlock.tsx`（段落勾选框，经新 prop 上传）。收进来的旧实现：`src/App.tsx:714`–`src/App.tsx:717` 与 `src/App.tsx:762`–`src/App.tsx:765` 的内联 forEach、`src/components/ParagraphBlock.tsx:80` 的逐行 forEach。 |

**三件必答**：

1. **缝在哪**——`src/lib/result.ts` 的 `toggleGroup`。下次「点一段就整段选中 / 取消」的规则要变，只改这一个函数，三个使用处一起变。
2. **公开符号怎么变**——新增导出 `toggleGroup`；`copyPayload` 由 `(lines, selected)` 改成 `(lines, options)`（options 收 selected / regions / stripLineBreaks 三个字段：要判段间换行就得知道段边界，四个位置参数会退化成靠顺序猜），全部调用点 `src/App.tsx:446`、`src/lib/result.test.ts:55`、`src/lib/result.test.ts:59` 同步改；删掉 `App.tsx` 两处内联 forEach；`ParagraphBlock` 的 props 新增 `onToggleGroup: (ids: number[]) => void`；`SettingsPopover` 的 props 新增 `stripBreaks: boolean` 与 `onStripBreaks: (on: boolean) => void`。
3. **没选「不建」**——本次命中重构触发条件（同一判别式出现第 2、3 份），「不建」的三种合法情形（一次性 / 即将删 / 止血且已排期替换）都不成立。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 建 `toggleGroup(selected, ids)`；`copyPayload(lines, options)` 支持「行间去换行、段间留一个」。先写 `result.test.ts` 的红用例 | `src/lib/result.ts`、`src/lib/result.test.ts` | — |
| 2 | 两处 `onPickRegion` 改成按整段一次调 `toggleGroup`；`toggleAll` 复用它；`copyPayload` 传 regions 与开关；新增 `stripLineBreaks` 状态（默认 true，不持久化）、传给设置浮层与复制全部 | `src/App.tsx` | 1 |
| 3 | 结果列表把 `onToggleGroup` 透到段落块；段落勾选框改成整段一次（全选 / 取消） | `src/components/ResultList.tsx`、`src/components/ParagraphBlock.tsx` | 1 |
| 4 | 设置浮层加第三行「移除末尾换行符」开关（默认勾选、无副文案），带 `data-testid` = settings-strip-breaks | `src/components/SettingsPopover.tsx` | 2 |
| 5 | 全局不可选：`MuiCssBaseline` 的 body 上 user-select none（含 -webkit- 前缀）；行文本与段落正文保持 text（裁定乙，两处现有 `userSelect` 不动） | `src/theme.ts` | — |
| 6 | 选中行框 2px → 1px，同步改断言与注释 | `src/components/Stage.tsx`、`src/components/Stage.test.tsx` | — |
| 7 | 集成用例：段落框点两下（全选 → 取消）、段内部分选中点段落勾选框（全选）、复制 payload 两种开关状态、user-select 三处 | `src/integration/results.test.tsx` | 2–6 |
| 8 | 截图脚本：一次跑完段落全选 / 段落取消 / 段内部分选中 / 行选中 / 设置浮层五个状态，落 `.dsh-tmp/select-copy/evidence/` | `.dsh-tmp/select-copy/shots.mjs` | 2–6 |

**拆的规矩**：每步都能编译（1 先加接口与测试、2/3 改调用点、4–6 互不依赖）；2 与 3 依赖 1；4 依赖 2 的 state；步数 8 = T2 上限。

### 1.6 容易错忘漏的地方（≥3）

- `region.lines` 是**行下标**不是行 id（`src/ipc.ts:34` 的类型、`src/App.tsx:715` 的 `lines[index]`）：`toggleGroup` 收 id，别把下标直接传进去。
- 「取消」的判据必须是「这些行全部已选中」：用 `selected.size > 0` 判会让段内只选一行时点一下清空整份结果的勾选；用 `ids.length` 判则在跨段重复点击时得出错结论。第 2 条那个 bug 就是判据写成了「逐行取反」。
- 段内视图里块框与行框叠在同一层（`src/components/Stage.tsx:164` 那个 `pointerEvents: none` 容器里两个都设了 auto）：点块框的用例要落在没被行框盖住的位置，否则点到的是行框（框框重叠时行框在上）。
- 全局 user-select none 要落在 body：设置浮层与相机层是 MUI Modal，Portal 默认挂 document.body，写在应用根 Box 上盖不住。
- `user-select` 在 jsdom 里不做继承计算：断言「界面其它文字不可选」只能断言 `document.body` 的 computed 值加行文本的 text；真实级联用浏览器脚本验。
- 变 1px 之后别再靠线宽区分选中态：辨识靠 error.main 颜色与 action.selected 底色。为「更显眼」加粗、加阴影、加光晕都属于自创外观，不做。
- `src/components/Stage.test.tsx:121` 断言 `borderTopWidth` 是 2px，改线宽必须同时改它，否则门禁红。
- 写死 px 的守卫 `src/lib/style-guard.test.ts:13` 的 `SIZE_PROPS` 不含 border（线宽本来就不进白名单，`.docs/tasks/mobile-fixes.md:104` 有同样结论）：不要把 border 加进 SIZE_PROPS，也不放宽白名单。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 段落模式下点图片上某段的定位框：第一次让该段全部行选中，第二次让该段全部行取消（其它段不受影响） | [→ 用户原话 2026-12-13T23:56 第 1、3 条] | `node .dsh-tmp/select-copy/probe.mjs`（playwright + Chrome）：点 box-region 两次，各读该段每行 row 的勾选框 checked 与行底色 | 浏览器 1080x2400 dpr2.625、demo 数据（2 段 14 行） | 用户 2026-12-14T00:1x |
| 2 | 段内模式下某段只有部分行选中时点该段段落勾选框：该段全部行选中；再点一次全部取消 | [→ 用户原话 2026-12-13T23:56 第 2 条] | 同上：切到段内视图，先点该段第 1 行的勾选框，再点 para-check 两次，各读该段每行 checked | 同上 | 用户 2026-12-14T00:1x |
| 3 | 设置浮层里出现第三项「移除末尾换行符」，打开设置时它是勾上的 | [→ 用户原话 2026-12-13T23:56 第 4 条] | 同上：打开设置，读 settings-strip-breaks 的 aria-checked 与文案 | 同上 | 用户 2026-12-14T00:1x |
| 4 | 该开关勾选时点「复制全部」（14 行、无勾选）→ 同一段内的行直接相连（段内 0 个换行），段与段之间恰好 1 个换行（demo 两段 ⇒ 全文 1 个换行）；关掉后 → 14 行以换行相连（与现在一致，13 个换行） | [→ 用户原话 2026-12-13T23:56 第 4 条] | 同上：navigator.clipboard.readText() 后把 CRLF 归一回 LF 再逐字节比对两种状态，并打印 length | Chromium 授予 clipboard-read / clipboard-write 权限；Windows 剪贴板会把 LF 存成 CRLF（实测已见） | 用户 2026-12-14T00:1x |
| 5 | 界面不可选：顶栏、结果头部、导入面板、设置浮层的文字 computed user-select 均为 none；结果行文本为 text；在页面空白处拖选后 window.getSelection() 为空 | [→ 用户原话 2026-12-13T23:56 第 5 条] | 同上：读各元素的 computed user-select，并在页内派发一次 mousedown 拖到 mouseup | 同上 | 用户 2026-12-14T00:1x |
| 6 | 选中行框与未选中行框的 computed border-top-width 都是 1px；选中行仍是 error.main 红边 + action.selected 底色，截图上能从其余行里辨认 | [→ 用户原话 2026-12-13T23:5x 第 6 条] | 同上：读两行框的 computed 值，截图存 `.dsh-tmp/select-copy/evidence/after-row-selected.png` | dpr 2.625（1 css px 落 2.6 物理像素） | 用户 2026-12-14T00:1x |

说明：真机复验不做（用户 2026-12-14T00:1x 未回答这一项，按上表的浏览器探针判）。探针与真机同一套 WebView 行为，差别只在 DPR；若某条在浏览器里判不出来，我停下报 lead，不自行构建 APK。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md`（§2.2 框线状态、§2.6 三种视图、§2.7 段落块勾选、§2.8 行、§2.10 设置两项、§5.7 选中与复制、§5.9 仍是 px 的清单）；`.docs/tasks/mobile-fixes.md`（样张 A 的框线视觉值、用户 17:5x「批准1px」的处置）；`.docs/tasks/zoom-input.md`（长按选中的遗留与当时的 user-select 决定）
- 交付物：代码（见 1.3）+ 单测 / 集成用例 + 五张状态截图（`.dsh-tmp/select-copy/evidence/`）+ 任务文档 §2（含 2.8 验收对照与 2.4 看图表）

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|

### 2.3 门禁输出

```
$ <命令>
<最后一行>
exit <code>
```

### 2.4 设计一致性（有设计稿时）

<!-- 这张表来自 §五 的看图助手（≤10 行那张）；图片不进 owner 上下文。
     不一致的项自己先修，修完重拍受影响的状态、再问一次。不拼并排图。 -->

| 项 | 设计件 | 实现 | 状态 |
|---|---|---|---|

截图（各自一张，供审核者分别看）：
- 设计件渲染：`F:/programing/ocr2_wt/select-copy/.dsh-tmp/select-copy/evidence/design.png`
- 实现：`F:/programing/ocr2_wt/select-copy/.dsh-tmp/select-copy/evidence/after-<state>.png`

### 2.5 自审（T2/T3 八条；T1 只做 1/5/6）

> 级别：<T1 / T2 / T3>　跳过：<I0、规划批准、C3–C6…，附理由；外观批准不在可跳项里>

1. 变异：<变异 / 期望红 / 实际红在哪条>
2. 接线：<哪一行，删掉哪条测试红>
3. 用例名 vs 断言：<…>
4. 注释 vs 事实：<grep 了什么>
5. 静默路径：<失败时用户看到什么>
6. 最薄弱的一处：<如实写>
7. 边界：<reach-in / 重构触发 / 格式三件 / 越界申报>

### 2.6 顺带发现（不在本支修）

- <…>

### 2.7 收尾证据

```
# POSIX
$ ps -eo pid,ppid,args | grep -E '<测试/构建/浏览器进程名>'
# PowerShell
$ Get-CimInstance Win32_Process | Where-Object CommandLine -match '<同上>'
<输出：应只有这条命令自己>
```

### 2.8 验收对照

<!-- owner 写，G2 报告前必须填完。§1.7 有几条这里就有几行；编号与指标原文照抄，不重新措辞。 -->

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | <同 §1.7 原文> | `<命令>` → `<最后一行>`，exit <code> | 达成 |

结果只许四种：**达成 / 未达成 / 没法验 / 不适用**。
没法验写清缺什么前提（网络、端口、设备、系统时间）；不适用写清哪条需求被用户撤了。
「跑过了」「应该没问题」不算实测——要命令、要最后一行输出、要截图路径。

---

## §3 审查意见

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮

```
F1(P0) <file:line> | repro: <命令/测试> | 期望: <…> | 实际: <…> | 影响: <用户会怎样>
```

没有 finding 就写「无」。判定：<可合并 / 需修>（不要预填一个结论；预填的 finding 和结论会被当成真的读）

---

## §4 修复记录

<!-- owner 写。对每条 finding 的回应。 -->

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|

---

## §5 收尾

<!-- lead 写。 -->

- 闸口记录：<G1 通过 … G3 第 n 轮可合并>
- 裁定：<偏离申报 / 越界 / 无>
- 合并：`<commit>`，`Review: <审核者标识，从 §3 标题抄：优先会话 id，否则 名字@时间>`
- 合并后门禁：<绿 / 红 + 处置>
- 验收：<n>/<n> 达成（未达成的照抄 §2.8；用户接受了的写「用户接受第 k 条未达成」）
- 清理：worktree 的 `git status --porcelain` 为空 → `git worktree remove` → `git branch -d`，附 list 输出
- 遗留：<进队列的编号 + 去向>

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：<G2 第 3 步 / G3 待复审>
已批：<设计锁 hash 与批准时间>
未做：<下一步动作，一条命令>
勿动：<本任务禁区>
文档：.docs/tasks/select-copy.md §0–§5
```
