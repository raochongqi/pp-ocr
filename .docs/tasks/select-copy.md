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
- **更正（2026-12-14T01:0x，回应审核 F2）**：本支实际改 **13 个文件**（7 个源文件 + 6 个测试文件），不是这里原先写的「9 个源文件」；净行 **+281 / −40（净 241）**，不是 221（这是含 F1 补的那条用例的最终值；改前一轮报的 223 是它之前的数，见 §4.2）。三条默认阈值（600 行 / 8 文件 / +150 净行）的实际：单文件最长的是 `src/lib/result.ts`，104 → 167 行（没到 600 行）；文件数 13 > 8；净行 241 > 150。**越过两条触发线的理由**：这是用户一次报的 6 条互不相干的要求，各自落在自己的组件上（3 条改勾选语义、1 条加设置项、1 条全局样式、1 条线宽），不是一处功能被拆散到 13 个文件；按 `references/modules.md`「同一判别式出现第 2 份 ⇒ 建接口」只收敛了勾选那一条（`toggleGroup`），其余都是各自组件内的一行到十几行。代价：审核面变大；补救：§2.2 的 15 个变异与 68 条受影响用例逐条对账。
- **更正（同日，回应审核观察 2）**：`.docs/design/ui-design-spec/spec.md:112`「点击区域框 = 勾选该段全部行」也被本次改成「按整段切换」，原清单漏列，补进「历史已批」的推翻项（依据同样是用户 2026-12-13T23:56 第 1、3 条原话）。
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
| `src/lib/result.ts:85` | 新增 `toggleGroup(selected, ids)`：整段全选 / 取消的唯一判别式，三个使用处共用（建接口，见 1.4） |
| `src/lib/result.ts:93` `:109` `:132` | `CopyInput` 类型、`regionIndexOf`（行 id → 段落下标）、`copyPayload` 新实现：开关关掉走旧的逐行换行，勾上时同段相连、段间一个换行 |
| `src/App.tsx:65` | `stripLineBreaks` 状态，默认 true、不写 localStorage（用户 2026-12-14T00:1x「不用」） |
| `src/App.tsx:424` `:428` `:437` | `toggleAll` 改用 `toggleGroup`；新增 `toggleLines`（段落勾选框）与 `pickRegion`（图片上的段落框，替掉两处内联 forEach） |
| `src/App.tsx:468` | `copyAll` 传 `{ selected, regions, stripLineBreaks }` |
| `src/App.tsx:638` `:656` `:738` `:783` `:819` `:822` | 接线：`onToggleGroup` 透到结果列表两处、`onPickRegion={pickRegion}` 两处、设置浮层的两个新 prop |
| `src/components/ResultList.tsx:22` `:65` | 新增 `onToggleGroup` prop 并透给段落块 |
| `src/components/ParagraphBlock.tsx:23` `:83` | 勾选框从「逐行 onToggle」改成「整段一次 onToggleGroup」；文档注释同步 |
| `src/components/SettingsPopover.tsx:20-31` `:92-98` | 两个新 prop + 第三行「移除末尾换行符」开关（`data-testid` = settings-strip-breaks，无副文案） |
| `src/theme.ts:26` | `MuiCssBaseline` 在 body 上设 `user-select: none`（含 `-webkit-` 前缀）。落 body 是因为设置浮层 / 相机层 Portal 到 body |
| `src/components/Stage.tsx:211` `:213` | 选中行框 `border: on ? 2 : 1` → `border: 1`；加注释说明选中态靠颜色与浅底分辨，不再靠线宽 |
| `src/components/Stage.test.tsx:119-121` | 断言从「选中行 2px」改成 1px |
| `src/lib/result.test.ts` | `toggleGroup` 4 条 + `copyPayload` 5 条（2 条改写、3 条新增） |
| `src/components/ParagraphBlock.test.tsx` | 旧的「逐行交给回调」换成 2 条：整段没选时一次交出全部行 id；部分选中时也是整段 |
| `src/components/SettingsPopover.test.tsx` | 首条改成「三项」；新增第三项默认勾上 + 可见文案 + 点一下交回 false |
| `src/components/ResultList.test.tsx:26` | 默认 props 补 `onToggleGroup`（类型要求） |
| `src/integration/results.test.tsx` | 4 条新增（段落框两下、段落勾选框三态、界面不可选、正文仍可选），2 条改写（剪贴板 14 行 → 段内相连 / 段间一个换行；关掉开关后回到 14 行） |

净行（`git diff --numstat 21782c124b66..HEAD -- src` 逐文件相加）：+253 / −32，改 13 个源文件（其中 6 个是测试）。

**更正（2026-12-14T01:0x，回应审核 F2）**：上一行的数字是估的，实测 `git diff --numstat 21782c124b66a91124cf856754e59a2c4b99a145..HEAD -- src` 逐文件相加得 **+281 / −40（净 241）**、13 个文件（7 个非测试源文件 + 6 个测试文件）。前一轮的 223 是补 F1 用例之前的数（见 §4.2），本条是真值。

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `src/lib/result.test.ts`「整段已全选时点一下 = 整段取消」 | 再点一下必须取消（第 1、3 条的核心） | M1：`all = false` ⇒ `× 整段已全选时点一下 = 整段取消`，`expected [ 1, 2, 3 ] to deeply equal [ 3 ]` |
| 「只选了部分行时点一下 = 整段全选，不是逐行取反」 | 部分选中 ⇒ 全选（第 2 条） | M1 下仍绿（`all=false` 时本来就加法），由 M7 / M14 咬住「不是反选」；另见 M6 |
| 「不动入参」 | 调用方的 Set 不能被就地改掉（否则 React 不重渲染） | M2：`const next = selected` ⇒ `expected [ 1, 2 ] to deeply equal [ 1 ]` |
| 「开关勾上：段内各行直接相连，段与段之间留一个换行」 | 勾上的语义（第 4 条乙档） | M3：`if (!input.stripLineBreaks)` 改成 `if (true)` ⇒ `expected '第一行\n第二行\n第三行' to be '第一行第二行\n第三行'`；M4：不判段边界 ⇒ `expected '第一行第二行第三行' to be '第一行第二行\n第三行'` |
| 「开关勾上且只勾了段内一行：不因为段边界凭空多出换行」 | 只勾一行时不能有前导换行 | M5：把 flush 条件改成 `if (region !== currentRegion)` ⇒ `expected '\n第二行' to be '第二行'` |
| 「开关勾上且没有版面区域：全文连成一串」 | 关掉版面识别时不凭空造段 | M4 下绿（本就无段）；由 M3 咬住（恒走旧分支时红） |
| 「开关关掉时只复制勾选的，保持原顺序」 | 勾选过滤没被新参数打坏 | M6：`input.selected.size > 0` 改 `false` ⇒ `expected '第一行\n第二行\n第三行' to be '第一行\n第三行'` |
| `ParagraphBlock.test.tsx`「整段没选时点勾选框：整段的行 id 一次性交给回调」 | 勾选框不再逐行发指令 | M7：退回逐行 forEach ⇒ `expected [] to deeply equal [ [ [ 1, 2 ] ] ]` |
| 「部分选中时点勾选框也是整段（不是逐行反选）」 | 第 2 条在组件层 | 同 M7 |
| `SettingsPopover.test.tsx`「打开时显示三项设置」 | 第三项真的在浮层里 | M11：把标题文案改掉 ⇒ `Unable to find an element with the text: 移除末尾换行符` |
| 「第三项『移除末尾换行符』默认勾上，点一下把 false 交回去」 | 默认勾上 + 开关接线（第 3 条验收） | M11 同上（首版只按 aria-label 找开关，改文案仍绿 —— 补了可见文案断言才红） |
| `integration/results.test.tsx`「点图片上的段落框：第一下整段全选，第二下整段取消」 | 第 1、3 条端到端（含 App 接线） | M10：`pickRegion` 退回只加不减 ⇒ `expected 'rgb(211, 47, 47)' not to be 'rgb(211, 47, 47)'` |
| 「段内视图：只选了一部分行时点段落勾选框 = 整段全选，再点一次整段取消」 | 第 2 条端到端 | M14：`ParagraphBlock` 退回逐行 forEach ⇒ `expected false to be true` |
| 「全选后复制全部：14 行都进剪贴板（默认段内相连、段间一个换行）」 | 第 4 条默认档的剪贴板内容 | M15：不判段边界 ⇒ `expected [ Array(1) ] to have a length of 2 but got 1` |
| 「关掉『移除末尾换行符』后复制全部：每行之间都是换行（旧行为）」 | 开关真的能关掉（第 4 条另一半） | M13：App 把开关写死 true ⇒ `expected [ '关于调整园区门禁时段的通知各入驻单位：', …(1) ] to have a length of 14 but got 2` |
| 「界面文字一律不可选：body 上是 user-select none」 | 第 5 条的全局规则落到了 body | M8：删掉 CssBaseline 的 body 覆盖 ⇒ `expected 'auto' to be 'none'` |
| 「结果正文仍可选：行文本与段落视图的整段正文都是 user-select text」 | 第 5 条的例外（裁定乙：段落正文也算段内文本） | M12：去掉 Row 的 `userSelect: "text"` ⇒ `expected 'auto' to be 'text'` |
| `Stage.test.tsx`「段内选中一块里的某行：该行框为红，块框不动」 | 第 6 条：选中行框 1px | M9：改回 `border: on ? 2 : 1` ⇒ `expected '2px' to be '1px'` |

13 条新用例（19 条 `+it(` 里 6 条是改写既有用例）与上面 15 个变异一一对上；每条都「先红后绿」，红的是断言不是编译错误（除 M7 的 `expected []`，那是回调一次都没被调用）。

### 2.3 门禁输出

```
$ npm test
 Test Files  39 passed (39)
      Tests  309 passed (309)
exit 0
```

```
$ npx tsc --noEmit
(无输出)
exit 0
```

```
$ npx playwright test
  ok 1 [chrome] › e2e/boot.spec.ts:13:1 › 应用能在浏览器里启动，顶栏与三个导入入口可见 (702ms)
  ok 2 [chrome] › e2e/boot.spec.ts:22:1 › 主题按钮切换后记住选择 (817ms)
  2 passed (1.7s)
exit 0
```

未跑：Rust 单测（本支没碰 `src-tauri/**`）、Tauri 构建 / 真机包（8–12 分钟，属 G5 与发版口径；用户 2026-12-14T00:1x 明确不做真机复验）、层依赖门禁（本项目无此门禁）。

### 2.4 设计一致性

外观声明是「无」，所以没有设计件渲染图可对（第 6 条的数值就是用户原话给的，按 visual-design.md 第一节不需要样张）。下表是与「用户给的数值 + 已批 spec 的细线条文 + 状态可辨认性」逐项核的结果。

看图助手：派了一次只读助手（`shot-reader`）比对五张截图，它的 9 行表没经消息通道送到（只在停手时的收尾摘要里），所以下面的结论取那 9 行摘要 + 我自己打开的两张关键图（`after-row-selected.png`、`after-panes-inside-selected.png`）。这是本次流程上的一处损耗，已如实记在这里。

| 项 | 依据 | 实现 | 状态 |
|---|---|---|---|
| 选中行框线宽 = 1 css px | 用户原话 2026-12-13T23:5x「改为1px」；spec §5.9「细线 1 个物理像素级」 | 探针 `a6_boxes` = `1px / rgb(211,47,47)`（选中）、`1px / rgb(66,165,245)`（未选中）；分栏态 2× 截图里红框与蓝框同宽 | 一致 |
| 1px 之后选中行仍认得出 | §1.7 第 6 条末句（用户要的效果是「不被遮挡又能看见选中」） | 图上：细红框 + 浅底，框线不再压住笔画；列表里：左侧红条 + 灰底 + 勾选框；分栏态截图 514×728 的图片区上一眼能指到那一条 | 一致 |
| 段落定位框的全选态 / 未选态可区分 | spec §2.2 第 111 行的状态表 | 探针 `a1`：蓝 `rgb(66,165,245)` ⇄ 红 `rgb(211,47,47)`；只换颜色不换线宽 | 一致 |
| 设置浮层三项排布 | 用户原话第 4 条（新增项，无设计件） | 三项竖排，文字无挤压 / 截断，开关上下对齐；切换截图 `after-settings.png` | 一致（一处既有偏差见下） |
| 浮层右侧对齐 | —— | 看图助手与我自己都看到：第一行的「轻量 / 标准」段控右缘比下面两个开关的外缘多出 8px。**这是既有几何**（版面识别开关在上一轮就在，段控的 MUI 内边距决定），不是本支引入，本支没动（改它属于未被要求的外观改动） | 既有偏差，未处理 |
| 无布局破损 | 看图 | 五张截图里没有重叠、溢出、错位或被裁掉的元素 | 一致 |

截图（各自一张，供审核者分别打开；`after-row-selected.png` 的文本高亮与勾选框圆盘是探针拖选动作造成的瞬态，不是样式）：
- 抽屉态（412×915、dpr 2.625）：`F:/programing/ocr2_wt/select-copy/.dsh-tmp/select-copy/evidence/after-para-region-all.png`、`after-para-region-none.png`、`after-inside-partial.png`、`after-inside-all.png`（点完段落勾选框之后，回应审核观察 3）、`after-row-selected.png`、`after-settings.png`
- 分栏态（1280×800、dpr 2）：`F:/programing/ocr2_wt/select-copy/.dsh-tmp/select-copy/evidence/after-panes-para.png`、`after-panes-inside-selected.png`（图片区 514×728，红框在图上直接可读）
### 2.5 自审（T2/T3 八条）

> 级别：T2　跳过：无（I0、规划批准、C3–C6、G4 循环全走；外观批准不适用——外观声明是无，见 1.1）

1. **变异**：15 个变异，逐个改坏实现、跑对应用例、复原；全部按预期红，失败原文抄在 2.2 那张表里（M1–M15）。**有一条被变异抓出真缺陷**：`SettingsPopover` 第三项的用例第一版只按 aria-label 找开关，把可见文案改掉仍然绿（M11 首轮 `1 passed`），补了可见文案断言后才是红——已按缺陷处理，见第 3 条。复原后全量 39 文件 / 309 用例全绿（2.3）。
2. **接线**：`src/App.tsx:738`、`:783`（`onPickRegion={pickRegion}`）删掉任一处，那个视口的段落框就点不动，`integration/results.test.tsx` 的「点图片上的段落框」红（M10 证明了回调体，这两行证明调用点）；**更正（2026-12-14T01:0x，F1）**：这句当时只对 `:738`（分栏视口）成立——唯一点 `box-region` 的用例在 `beforeEach` 里 `setEnv(1280, 800)`，抽屉视口的 `:783` 没有任何用例兜住，删掉它门禁不亮红。已补「手机抽屉视口」用例（`setEnv(412, 915, ANDROID_UA)`，见 §4.1）；`src/theme.ts:28` 是全局规则的唯一落点（M8）；`src/components/Stage.tsx:211` 是线宽唯一落点（M9）；`src/components/SettingsPopover.tsx:96` 是开关唯一落点（M11）；`src/components/ParagraphBlock.tsx:83` 是勾选框唯一落点（M7 / M14）；`src/App.tsx:468` 是复制参数唯一落点（M13）。
3. **用例名 vs 断言**：M11 那个漏洞已补（见上）。另一处限制写明：「界面文字一律不可选」只断言 `document.body` 的 computed 值，因为 jsdom 不做 `user-select` 的继承计算；「顶栏 / 结果头部 / 设置浮层真的不可选」由浏览器探针的 a5 组验（三处都是 none，见 2.8 第 5 条），不是单测。
4. **注释 vs 事实**：`grep -n 'MuiCssBaseline|userSelect' src/theme.ts` → 26/28 行确在；`grep -n 'border: 1' src/components/Stage.tsx` → 三处（51 空态虚框、183 块框、**213 行框**）都对得上（更正，2026-12-14T01:0x：此处原写 211，那是两行注释的第一行；F3）；`.docs/design/ui-design-spec/spec.md:111`（2px）、`:170`（界面其他文字不可选）、`:449`（细线 1 物理像素级）、`:185`（设置两项）逐行打开看过原文；§1.1.1 的三条用户原话与 lead 转达逐字一致；`pxHits` 白名单没动，style-guard 用例仍绿。
5. **静默路径**：开关关掉 = 旧行为，不额外提示（用户选的就是这个，设置项本身可见）；复制失败仍有「复制失败」错误条（既有用例绿）；`toggleGroup` 收到空 ids 原样返回，`region.lines` 里出现越界下标时不会把别的段勾选清掉；探针六条全部判出，没有静默跳过的项。
6. **最薄弱的一处**：第 5 条只有浏览器级联证据 + jsdom 的 body 断言，没有真机（Android WebView 69）证据。用户明确不做真机复验，且上一轮已记「注入长按在两台模拟器上都复现不出选区」；所以「长按 / 拖选在真 WebView 上真的选不到界面文字」本支只能给到 Chromium 级别。第 6 条同理——1px 是 computed style 与 dpr2.625 截图，真机屏幕上的观感没拍照。
7. **边界**：没有 reach-in（组件只吃 props，App 吃 `lib/result` 的纯函数）；命中重构触发条件「同一判别式出现第 2、3 份」⇒ 已建 `toggleGroup`（1.4），没有选「不建」；无落盘格式变更（没有版本 / 双读 / 回退三件）；未越过 px 守卫白名单；未碰 §1.3 的禁区（`src-tauri/**`、已批设计件、任务文档 §0/§5）。

### 2.6 顺带发现（不在本支修）

- `.docs/design/ui-design-spec/spec.md:111`（「该行 2px 红框」）与 `:185`（「两项」）现在与实现不一致：它们记的是当时的现状，本支按用户更晚的两条原话改了实现，没改已批设计件（§1.3 禁区）。要不要回写设计件，由 lead 报用户定。
- `.docs/design/mobile-fixes/mock.html` 的样张 A 也画着「选中行 2px」，同样过时（同上一条口径）。
- `src/App.css` 没有任何地方 import，`index.html` 也没引用它（死文件）；本支没动，免得混进无关 diff。
- `src/App.tsx:592` 的 `allSelected = lines.length > 0 && selected.size === lines.length` 是「整份结果是否全选」的第二份判别式（显示侧，另有 `src/components/ParagraphBlock.tsx:43`、`src/components/Stage.tsx:167` 各自的 every 判定）。§1.4 只收敛了切换逻辑（`toggleGroup`），显示侧没动：属本支范围外的旧债，本次没让它更可达（`toggleGroup` 只改集合，不动显示）。
- overlay 的门禁表已过期：`npm test` 实际 39 文件 / 309 用例（表里写 296），e2e 实际 2 条（表里写 6 条）。本支没改 overlay（不在我的文件所有权里）。

### 2.7 收尾证据

```
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'vite|playwright|chrome.exe.*--headless' -and $_.CommandLine -notmatch 'Get-CimInstance' }
(无输出：dev server、playwright、headless chrome 全部已停；探针脚本与截图都在 .dsh-tmp/select-copy/ 里，随 worktree 消失)
```

### 2.8 验收对照

判定脚本：`node .dsh-tmp/select-copy/probe.mjs`（playwright + 系统 Chrome，视口 412x915、`devicePixelRatio` 2.625、demo 数据 2 段 14 行），原始输出存档 `.dsh-tmp/select-copy/evidence/probe.json`；截图在 `.dsh-tmp/select-copy/evidence/after-*.png`。

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 段落模式下点图片上某段的定位框：第一次让该段全部行选中，第二次让该段全部行取消（其它段不受影响） | `a1_initial` = `rgb(66, 165, 245)`（蓝）→ 第一次点后 `a1_after1` = `rgb(211, 47, 47)`（红），`a1_after1_rows` = 前两行 true、后十二行 false → 第二次点后 `a1_after2` = `rgb(66, 165, 245)`，`a1_after2_rows` 全 false（勾选数 0） | 达成 |
| 2 | 段内模式下某段只有部分行选中时点该段段落勾选框：该段全部行选中；再点一次全部取消 | 先点该段第 1 行 → `a2_partial` = `[true, false]`；点段落勾选框 → `a2_after1` = `[true, true]`、`a2_paraCheck1` = true；再点 → `a2_after2` = `[false, false]` | 达成 |
| 3 | 设置浮层里出现第三项「移除末尾换行符」，打开设置时它是勾上的 | `a3_rows` = `[识别模型, 版面识别, 移除末尾换行符]`；`a3_switchChecked` = true；`a3_switchAria` = `移除末尾换行符`；截图 `after-settings.png` | 达成 |
| 4 | 该开关勾选时点「复制全部」（14 行、无勾选）→ 同一段内的行直接相连（段内 0 个换行），段与段之间恰好 1 个换行（demo 两段 ⇒ 全文 1 个换行）；关掉后 → 14 行以换行相连（与现在一致，13 个换行） | 先读剪贴板再把 CRLF 归一：勾选时 `a4_on_parts` = 2、`a4_on_length` = 199，正文「关于调整园区门禁时段的通知各入驻单位：」+ 换行 + 「经研究决定…张贴于各楼栋大厅」（段内相连、段间 1 个换行）；关掉后 `a4_off_parts` = 14、`a4_off_length` = 211 | 达成 |
| 5 | 界面不可选：顶栏、结果头部、导入面板、设置浮层的文字 computed user-select 均为 none；结果行文本为 text；在页面空白处拖选后 window.getSelection() 为空 | `a5_usBody` / `a5_usTopbarStatus` / `a5_usResultCount` 都是 none，`a5_usSettingsText` = `[none, none, none]`；`a5_usRowText` = `a5_usParaText` = text；顶栏按住拖到另一处后 `a5_selection` 为空串，而在行文本上拖选能得到「的通知」（说明例外真的生效，不只是 computed 值） | 达成 |
| 6 | 选中行框与未选中行框的 computed border-top-width 都是 1px；选中行仍是 error.main 红边 + action.selected 底色，截图上能从其余行里辨认 | `a6_boxes` = `1px / rgb(211, 47, 47) / rgba(0, 0, 0, 0.08)`（选中行）、`1px / rgb(66, 165, 245) / rgba(0, 0, 0, 0)`（未选中行）；`a6_rowBg` 同上；抽屉态截图 `after-row-selected.png`（dpr 2.625 ⇒ 1 css px 落 2.6 物理像素），分栏态 `after-panes-inside-selected.png`（1280×800 dpr 2，图片区 514×728，选中行框 319px 宽同样是 1px 红） | 达成 |

第 4 条的 199 与 211 差 12，正是少掉的 12 个换行（14 行 2 段：13 个换行变 1 个），与指标自洽。

---

## §3 审查意见（审核者 reviewer-select@2026-12-14T00:57+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮

审核范围：`21782c124b66a91124cf856754e59a2c4b99a145..HEAD`（829ca73）、§0–§2.8、7 张截图、`evidence/probe.json`、`src` 全量 diff。

本机实测（worktree 内）：

- `npx vitest run src/lib/result.test.ts src/components/Stage.test.tsx src/components/ParagraphBlock.test.tsx src/components/SettingsPopover.test.tsx src/components/ResultList.test.tsx src/integration/results.test.tsx` → `Tests 67 passed (67)`，exit 0
- `npx vitest run`（`theme.ts` 是全局改动，按全量跑）→ `Test Files 39 passed (39)` / `Tests 309 passed (309)`，exit 0
- `npx tsc --noEmit` → 无输出，exit 0
- 变异抽查 5 条：改坏 → 跑对应用例 → `git checkout -- <文件>` → `git status --porcelain` 为空
  - M-A `src/theme.ts:28` body 的 `user-select` 改回 text ⇒ integration「界面文字一律不可选」红（`expected 'text' to be 'none'`）
  - M-B `src/App.tsx:468` 把 `stripLineBreaks` 写死 true ⇒ integration「关掉『移除末尾换行符』后复制全部」红（`expected [...(1)] to have a length of 14 but got 2`）
  - M-D `src/components/Stage.tsx:213` 改回 `on ? 2 : 1` ⇒ Stage.test 红（`expected '2px' to be '1px'`）
  - M-E `src/lib/result.ts:86` `all = false` ⇒ result.test「整段已全选时点一下 = 整段取消」红（`expected [ 1, 2, 3 ] to deeply equal [ 3 ]`）
  - M-F `src/App.tsx:783` 见 F1 ⇒ **绿**；同样改 `:738` ⇒ integration「点图片上的段落框」红（`expected 'rgb(66, 165, 245)' to be 'rgb(211, 47, 47)'`）

### findings（P0 0 / P1 1 / P2 1 / P3 2）

F1(P1) `src/App.tsx:783` | repro: 把 `onPickRegion={pickRegion}` 换成 `onPickRegion={() => {}}`，跑 `npx vitest run src/integration/results.test.tsx -t '段落框'` → `1 passed`、exit 0（同样改 `:738` ⇒ 该用例红）| 期望: 抽屉 / 手机视口这条接线也有用例兜住，删掉它就红 | 实际: 唯一会点 `box-region` 的用例在 `beforeEach` 里 `setEnv(1280, 800)`，只走到分栏视口的 `:738`；抽屉视口的 `:783` 没有任何门禁用例，§2.5.2「`:738`、`:783` 删掉任一处…integration 红」对 `:783` 不成立 | 影响: 应用的主视口是手机（1080×2400 抽屉态），手机上的段落框接线回归时门禁不亮红；唯一证据是 `.dsh-tmp/select-copy/probe.mjs`，它不进 git、不是门禁，合并后随 worktree 消失。

F2(P2) `.docs/tasks/select-copy.md:195`（§2.1 净行）与 `:109`（§1.3 阈值申报）| repro: `git diff --numstat 21782c124b66..HEAD -- src` 逐文件相加 | 期望: §2.1 的净行是真值，§1.3 的三条默认触发线（600 行 / 8 文件 / +150 净行）按真值申报 | 实际: 真值 **+262 / −39（净 223）**、13 个文件（6 个测试 + 7 个非测试源文件）；文档写 **+253 / −32（净 221）**，§1.3 写「改 9 个源文件，超 8 文件的默认阈值」——文件数既不是 9 也不是 13，且净 223 已越过 +150 净行这条触发线却没申报 | 影响: lead 按 §1.3 裁阈值越界、§5 收尾抄到的都是错的数；申报要求的「实际」这一项就是错的，两条触发线的口径与真值对不上。

F3(P3) `.docs/tasks/select-copy.md:272`（§2.5.4）| repro: `Select-String -Path src/components/Stage.tsx -Pattern 'border: 1'` | 期望: 三处 `border: 1` 在 51 / 183 / 213 | 实际: 文档写「51 空态虚框、183 块框、**211 行框**」；211 是那两行注释的第一行，行框在 213（§2.1 自己写的是 `:211` `:213`）| 影响: 自审里一处行号抄错，代码与用户不受影响。

**观察（P3，不打回）**

- `src/App.tsx:592` 的 `allSelected = lines.length > 0 && selected.size === lines.length` 是「整份结果是否全选」的第二份判别式（显示态）。§1.4 只收敛了「整段全选」的三处切换逻辑，显示侧三份（`:592`、`src/components/ParagraphBlock.tsx:43`、`src/components/Stage.tsx:167`）没动；属范围外旧债，本次没让它变得更可达。
- `.docs/design/ui-design-spec/spec.md:112`「点击区域框 = 勾选该段全部行」被本次改成「按整段切换」，§1.3「历史已批」只列了 `.docs/design/ui-design-spec/spec.md:111` / `:185` / user-select 三处被推翻，没列 112。用户第 1、3 条原话足以覆盖它，只是清单不齐（§2.6 已把 111 / 185 的写回挂给 lead）。
- 第 2 条（段内部分选中 → 点段落勾选框全选）的看图证据只有半选态：`after-inside-partial.png` 是「点之前」，点完之后只有 `probe.json` 的 `a2_after1 = [true, true]`。按 §1.7 的判定方式（探针）算达成，只是截图链缺一张「点之后」。
- 逐行核过的引用：`.docs/design/ui-design-spec/spec.md:111`（该行 2px 红框）、`:170`（界面其他文字不可选）、`:185`（两项）、`:449`（细线 1 个物理像素级）原文与 §1.2 / §2.5.4 的转述一致；§2.1 列的行号（`src/lib/result.ts:85/93/109/132`、`src/App.tsx:65/468/638/656/738/783/819/822`、`src/theme.ts:26/28`）除 F3 那一处外全部对得上。
- 我自己看了 `after-row-selected.png`、`after-panes-inside-selected.png`、`after-para-region-all.png`、`after-para-region-none.png`、`after-inside-partial.png`、`after-settings.png`：1px 红框在 dpr 2.625 与 dpr 2 下都认得出，段落框全选态转红可辨，设置三项无错位 / 截断，`after-panes-para.png` 的两个区域框不重叠。§2.4 申报的「浮层右侧 8px 既有偏差」确认是既有的，非本支引入。

**其余各项**（T2 全测）：C1 验收对账——§0 有完成判据且引得出原话，§1.7 六条四要素齐（来源 / 判定方式 / 前提 / 拍板=用户 2026-12-14T00:1x），每条被探针或测试钉住，反向查无未申报的新增功能（1.1.2 半选未做），仅 F2 的对账数字不实；C4 静默路径——复制失败仍出「复制失败」错误条，开关关掉 = 旧行为，`toggleGroup` 收到空 ids 原样返回，无静默跳过；C5 话术核对——F1 / F2 / F3 三处不成立，其余成立；C7 真机点击——7 张截图 + `probe.json` 覆盖六条；D1 设计一致——任务书写「外观：无」，N/A；C8 模块边界——无 reach-in、无 `any`、无位置参数堆叠（`copyPayload` 收成 options 对象），§1.4「建接口」三件对账：新导出 `toggleGroup` 在、三处旧实现已删、无两处并存。

判定：**需修**（P0 0 / P1 1 / P2 1 / P3 2）

### 3.2 第 2 轮

复审输入：§3.1（上一轮 findings）、§4.1（修复记录）、增量 `829ca73..HEAD`（7bf8328，只动 `.docs/tasks/select-copy.md` 与 `src/integration/results.test.tsx`）。

本机实测（worktree 内）：

- 受影响 6 个文件 → `Tests 68 passed (68)`，exit 0（67 → 68 与 §4.1 一致）
- 变异（F1 的验收）：`src/App.tsx:783` 的 `onPickRegion={pickRegion}` 换成 `onPickRegion={() => {}}` → `npx vitest run src/integration/results.test.tsx` → `1 failed | 17 passed`，红的正是新增的「手机抽屉视口：点图片上的段落框…」（`expected 'rgb(66, 165, 245)' to be 'rgb(211, 47, 47)'`），另外 17 条不误伤；`git checkout -- src/App.tsx` 后 `git status --porcelain` 为空
- `git diff --numstat 21782c124b66a91124cf856754e59a2c4b99a145..HEAD -- src` 逐文件相加 → **+281 / −40（净 241）**、13 个文件（7 源 + 6 测试）
- 文件行数：`src/lib/result.ts` 104 → 167（未到 600）、`src/App.tsx` 819 → 839、`src/integration/results.test.tsx` 156 → 225

上一轮 findings 逐条：

- F1(P1) **已修**。新用例用 `setEnv(412, 915, ANDROID_UA)` + `data-mode=drawer` 先把视口钉死，再点 `box-region` 验「变色 / 行勾选 / 再点取消」；删 `:783` 现在只红这一条。§2.5.2 的错话已就地加更正，与实际相符。
- F3(P3) **已修**。§2.5.4 改成 213，与 `Select-String -Path src/components/Stage.tsx -Pattern 'border: 1'` → 51 / 183 / 213 一致。
- F2(P2) **未闭合**，见 F4。

F4(P2) `.docs/tasks/select-copy.md:109`（§1.3 更正行）、`:199`（§2.1 更正行）、§4.1 的 F2 行（「真值 +262 / −39」与变异证据「262 / 39 / 13」两处，行号随本文档追加会漂，按内容定位）| repro: `git diff --numstat 21782c124b66a91124cf856754e59a2c4b99a145..HEAD -- src` 逐文件相加 | 期望: 三处写 HEAD 的真值——**+281 / −40（净 241）**、13 个文件 | 实际: 三处都写 **+262 / −39（净 223）**，§2.1 还写「最终数字以本条为准」；差额正好是 F1 这条新用例：`src/integration/results.test.tsx` 由 53/2 变成 72/3（+19/−1），262+19=281、39+1=40 | 影响: 阈值申报的「实际」栏写的是净 223、真值净 241；§5 收尾与 lead 裁越界都抄这份数。三条触发线的结论不变（600 行未到 / 13 > 8 文件 / 241 > 150 净行），但上一轮要的就是「写成真值」，这一版仍是改前的数。

其余核对：

- §3.1 的路径前缀改动我逐行看了 diff：只加了 `src/`、`.docs/design/ui-design-spec/` 前缀，findings 的措辞、数字、判定一个字没变，**我接受**（`check-alignment --verify-refs` 是全文件扫，裸文件名会被当成路径判不存在）。§3 标题被改成「审核者 reviewer-select@2026-12-14T00:57+08:00」——那是 owner 该填的标识位，lead 抄 §5 的 `Review:` 用它即可（我的会话名是 `owner-select/reviewer-select`）。
- 观察 2（`.docs/design/ui-design-spec/spec.md:112`）已补进 §1.3 的推翻项；观察 3 补了 `after-inside-all.png`，我打开看了：标题段两行与段落勾选框全勾，正是「点完之后」；观察 1（`src/App.tsx:592` 的显示态判别式）按范围外旧债不修、记进 §2.6，我接受。
- 新增用例本身无问题：`data-mode=drawer` 挡住「其实跑在分栏视口」的假绿，断言分三层（框变色 / 行勾选 / 再点取消），删接线会红且不误伤其它 17 条。

判定：**需修**（P0 0 / P1 0 / P2 1 / P3 0）——只剩 F4 一处数字，改完这轮即可合并，不必重跑外观。

### 3.3 第 3 轮

复审输入：§3.2（上一轮 findings）、§4.2（修复记录）、增量 `7bf8328..HEAD`（99dfa6b，只动 `.docs/tasks/select-copy.md`）。

本机实测（worktree 内）：

- 受影响 6 个文件 → `Tests 68 passed (68)`，exit 0
- `npx vitest run src/integration/results.test.tsx -t '手机抽屉'` → `1 passed | 17 skipped`，exit 0（与 §4.2 的说法一致）
- 1 条变异：`src/App.tsx:783` 的 `onPickRegion={pickRegion}` 换成 `onPickRegion={() => {}}` → 该用例红（`expected 'rgb(66, 165, 245)' to be 'rgb(211, 47, 47)'`）；`git checkout -- src/App.tsx` 后 `git status --porcelain` 为空
- `npx tsc --noEmit` → exit 0
- `git diff --numstat 21782c124b66a91124cf856754e59a2c4b99a145..HEAD -- src` 逐文件相加 → **+281 / −40（净 241）**、13 个文件（7 源 + 6 测试），与文档现在写的数一致

上一轮 findings：

- F4(P2) **已修**。三处都换成真值：§1.3 更正行（+281 / −40 / 净 241，并注明 223 是补 F1 用例之前的数）、§2.1 更正行（同上）、§4.1 的 F2 行与其变异证据（`281 / 40 / 13`）；§1.3 的越线申报同步成「净行 241 > 150」。复算 `numstat` = 281 / 40 / 13，逐项对得上。

本轮专项核过（owner 自述曾把 `### 4.1` 标题误覆盖成 `### 4.2` 又修回，要求核串行）：

- 标题序列 `^#{2,3} ` 全量列出：§0 → §1.0–1.8 → §2.1–2.7 → §3（标题带审核者标识）→ 3.1 / findings / 3.2 → §4 → 4.1 / 4.2 → §5 → 交接块；无重号、无跳号、无重复标题（在 99dfa6b 上 4.1 = 386 行、4.2 = 401 行，与 owner 给的行号一致；本节落盘后行号会顺延）。
- §4.1 的表 6 行（F1 / F2 / F3 / 观察 1 / 观察 2 / 观察 3）逐行都在，§4.2 表 1 行（F4），两张表的表头与分隔行都在；§4.1 末尾那段「一处只改格式的更正」与「修完重跑」也还在。没看到别的串行。
- 全文里残留的旧数只有三处，都是有意的历史记录，不构成误导：`:197`（§2.1 原文 +253 / −32，紧跟一行加粗更正）、§3.1 的 F2 行与 §3.2 的 F4 行（审核记录，按「只能追加」不能改）。
- §3.2 是我上一轮写的那份，随 99dfa6b 一起进了库，内容与我留下的原文一致；§3.1 的路径前缀也仍是上一轮核过的样子。

其余各项沿用第 1 / 2 轮的结论（代码自 7bf8328 起未变）：C1 六条验收四要素齐、六条均达成；C2 本轮又跑 1 条变异、红；C3 三条接线点（`:738`、`:783`、`src/theme.ts:28` 等）均有用例兜住；C4 / C5 / C7 / C8 见 §3.1；D1 外观声明「无」→ N/A，1px 红框与设置三项的看图结论不变。

判定：**可合并**（P0 0 / P1 0 / P2 0 / P3 0）。合并后的全量门禁由 lead 在主干跑（G5）；§5 的 `Review:` 抄 §3 标题里的 `reviewer-select@2026-12-14T00:57+08:00`。

---

## §4 修复记录

<!-- owner 写。对每条 finding 的回应。 -->

### 4.1 第 1 轮回应（2026-12-14T01:0x）

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F1(P1) 抽屉视口的 `onPickRegion` 没有门禁 | `src/integration/results.test.tsx` 新增「手机抽屉视口：点图片上的段落框同样第一下整段全选、第二下取消（抽屉那条接线）」：`setEnv(412, 915, ANDROID_UA)` → 断言 `data-mode` 是 `drawer` → 点 `box-region` 变色 + 前两行勾上 → 再点取消 + 全不勾。§2.5.2 的错话就地加了更正行 | 新增那条用例本身；受影响 6 个文件从 67 条涨到 68 条，全绿 | 把 `src/App.tsx:783` 的 `onPickRegion={pickRegion}` 换成 `onPickRegion={() => {}}` ⇒ `npx vitest run src/integration/results.test.tsx -t "手机抽屉视口"` → `× 手机抽屉视口…`、`AssertionError: expected 'rgb(66, 165, 245)' to be 'rgb(211, 47, 47)'`；`git status` 复原为空 |
| F2(P2) 净行 / 文件数不实、阈值没申报 | §2.1 与 §1.3 各加一条更正行：真值 **+281 / −40（净 241）**、13 文件（7 源 + 6 测试）；§1.3 按「条号 / 阈值 / 实际 / 理由 / 代价 / 补救」补了越线申报（600 行未到、8 文件越线、+150 净行越线） | 无测试可钉（文档事实），用 `git diff --numstat` 复核 | `git diff --numstat 21782c124b66a91124cf856754e59a2c4b99a145..HEAD -- src` 逐文件相加 → 281 / 40 / 13，与更正行一致 |
| F3(P3) §2.5.4 的行号 | 改成 213，并保留一行更正说明（211 是注释行） | 无（文档事实） | `Select-String -Path src/components/Stage.tsx -Pattern 'border: 1'` → 51 / 183 / 213 |
| 观察 1（P3）`src/App.tsx:592` 显示态第二份判别式 | **不修**：属本支范围外的旧债，§1.4 只收敛切换逻辑；本次不改它，也不让它更可达。已记进 §2.6 | — | — |
| 观察 2（P3）`.docs/design/ui-design-spec/spec.md:112` 没进推翻清单 | 补进 §1.3 的更正经（推翻项包含 112） | — | — |
| 观察 3（P3）第 2 条缺「点之后」的截图 | 探针加了 `after-inside-all.png`（点完段落勾选框、整段全勾的状态，412×915 dpr 2.625），已列入 §2.4 | — | 重跑 `node .dsh-tmp/select-copy/probe.mjs` → `a2_after1 = [true, true]`，截图 204633 字节 |

**一处只改格式的更正**：§3.1 的末尾观察里，审核者用裸文件名写了行号（`.docs/design/ui-design-spec/spec.md:111`、`src/lib/result.ts:85` 等），`check-alignment --verify-refs` 会把它们当路径判「文件不存在」。我只在这些写法前补了 `src/` 或 `.docs/design/ui-design-spec/` 前缀，判定与结论一个字没动，原行留着可对比。

修完重跑：`npx vitest run` 受影响 6 个文件 → `Tests 68 passed (68)`、exit 0；`npx tsc --noEmit` → 无输出、exit 0；全量留给 lead 在主干跑（G5）。

### 4.2 第 2 轮回应（2026-12-14T01:1x）

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F4(P2) 三处净行 / 文件数还是改前的值 | §1.3 的更正行、§2.1 的更正行、§4.1 的 F2 行与它的变异证据，统一改成 HEAD 真值 **+281 / −40（净 241）**、13 文件（7 源 + 6 测试）；§1.3 的「净行 223 > 150」同步改 241，并注明 223 是补 F1 用例之前的数——差额就是「手机抽屉视口」那条用例（`src/integration/results.test.tsx` 53/2 → 72/3，+19/−1） | 无测试可钉（文档事实），用 `git diff --numstat` 复核 | `git diff --numstat 21782c124b66a91124cf856754e59a2c4b99a145..HEAD -- src` 逐文件相加 → 281 / 40 / 13；三条触发线结论不变（600 行未到 / 13 > 8 文件 / 241 > 150 净行） |

修完复跑：`npx vitest run src/integration/results.test.tsx -t "手机抽屉"` → `1 passed`；本轮只改文档，其余与外观不重跑。

---

## §5 收尾

- 闸口记录：G0 建档 `5d67d29`（§0 五条原话）→ lead 转达第 6 条（红框 2px→1px，`85e9500` 补录）→ §1 与 6 条验收定稿 → 用户 2026-12-14T00:1x 答三问（乙 / 乙 / 不持久化）并「批准6条验收」→ 实现 `c9df770` → §2 `829ca73` → 第 1 轮需修（P1×1/P2×1/P3×2）→ `7bf8328`（F1 手机抽屉视口用例 + 数字更正）→ 第 2 轮需修 → `99dfa6b` → 第 3 轮判**可合并** `212e08f`。
- 裁定：① 用户 00:1x 定「段落视图整段正文也可选——它属于段内文本」（问题①乙）、「仅移除行之间的换行符、段之间保留」（问题②乙）、开关**不做持久化**、每次启动回默认勾上（问题③「不用」）；② 用户 00:1x「这个全在前端，浏览器验一下应该足够」——本支不做真机复验，判据按浏览器探针；③ 第 6 条前提经 owner 实测成立：界面唯一的 2px 边框是选中行框（`src/components/Stage.tsx:211`），段落块框始终 1px；2px 来自 `mobile-fixes` 已批样张 A，而 `spec.md:449` 本就规定边框「任意 DPR 下都是 1 个物理像素级」，改 1px 属向规格回正、推翻样张 A 的这一处；④ 无其它偏离、无越界。
- 合并：`0823ddc`（`--no-ff`），`Review: reviewer-select@2026-12-14T00:57+08:00`
- 合并后门禁（主干实测）：`npm test` 39 files / **310 tests passed**、`npx tsc --noEmit` exit 0、`npx playwright test` **2 passed**、`cargo test --manifest-path src-tauri/Cargo.toml --test merge -j 1` **2 passed**。全绿。
- 验收：**6/6 达成**（§2.8 六行逐行「达成」：段落框点两下蓝→红→蓝、段内部分选中点勾选框整段全选、设置第三项默认勾上、复制全部 199/211 字符两种状态、界面 user-select 全 none 且行文本可拖选、选中/未选中行框均 1px）。
- 清理：worktree `git status --porcelain` 为空、无 junction → `git worktree remove F:\programing\ocr2_wt\select-copy` → `git branch -d task/select-copy`（was `d13ebd6`）。`git worktree list`：

```
F:/programing/ocr2  0823ddc [main]
```

- lead 经手的文档修正：`d13ebd6` 把「```### 2.8 验收对照」拆开（§2.7 收尾代码块与 §2.8 标题粘连，纯排版，未改任何断言与数字）。
- 遗留：① **已批设计件与实现对不上**——`spec.md:111`（该行 2px 红框）、`:112`（点击区域框 = 勾选该段全部行）、`:185`（两项）都被用户更晚的原话推翻，本支按用户口径实现但**未回写设计件**，待用户决定是否另开任务回写；② 第 5 条只有 Chromium 级证据，无 WebView 69 证据（用户明确不做真机复验）；③ 第 2 条「上次是否勾过」的记忆未做，开关不持久化是按用户「不用」执行。

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：<G2 第 3 步 / G3 待复审>
已批：<设计锁 hash 与批准时间>
未做：<下一步动作，一条命令>
勿动：<本任务禁区>
文档：.docs/tasks/select-copy.md §0–§5
```
