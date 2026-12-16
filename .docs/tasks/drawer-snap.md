# 任务文档：drawer-snap

状态：进行中
分支：`task/drawer-snap`
worktree：`F:/programing/ocr2_wt/drawer-snap`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：drawer-snap」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-12-16T10:39）：
「/subagent-driven-dev @F:\programing\ocr2\.docs\STATUS.md 增加两个任务：1.发现bug:图片区的图片会被缩放，这时候再放大就会失真，说明放大的时候不是真的重渲染图片。2.竖屏情况下60px就会关闭结果窗口，用户反馈难用，改为3档：1/3，2/3，屏幕底部才关闭」

本任务范围＝原话第 2 条（竖屏结果窗口关闭档位）。

作品件：无（用户口头描述；用户原话里的「60px」是用户描述的现象）

完成判据：「原话第 2 条：竖屏下结果窗口关闭改为 3 档——1/3、2/3、屏幕底部才关闭（不再 60px 就关闭）」——具体怎么判定由 owner 在 §1.7 提出、用户拍板。

环境事实（lead 2026-12-16T10:4x 实测，不是需求）：
- 主干 main = `31d0518`。
- `adb devices -l` 现在没有任何设备（真机与模拟器均未连接）；要设备验证需先找用户。
```

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 改的是用户可见的交互行为（竖屏结果抽屉的停靠档位、松手吸附与关闭条件），动 3 个源码文件 + 3 个测试文件；无新依赖、无选型。跳过：I0 调研者（自己读码 + 跑受影响测试，见 1.2）；G1 外观变体（视觉语言与组件沿用已批 ui-design-spec，档位高度来自用户原话，没有新的颜色 / 字体 / 间距决策，见 1.1 外观行）。

目标：竖屏看识别结果时，抽屉能在「2/3 高」与「下档 = max(内容区高/3, 导入面板实测高)」两档停靠（360×800 时为 533px 与 369px），两档间可来回拖动切换；松手时实时抽屉高 ≥ 内容区高 × 15% 就吸附回最近一档，低于阈值才关闭回选择器。导入面板全程不动，两个停靠档位上都不露出来；越过下档继续往底部拖的那段按 12-13 既有口径会露出，属预期。

追加用户原话（lead 逐字转达，2026-12-16）：

- 2026-12-16T11:27：「只有实时抽屉高 < 内容高/6（360×800 时 <133px，即从 2/3 下拉超过 400px）松手才关闭：回选择器、清空结果与勾选、保留图片。这一点是不是改为固定屏幕百分比比较好？其它口径2.这是个问题！建议结果弹出后延迟把导入面板移出屏幕，结果弹窗关闭后把导入面板弹回来。3.保留。4.默认2/3。」
- 2026-12-16T11:3x：「1.内容区，2.看owner怎么说，3.对」
- 2026-12-16T11:4x：「让我想想...越改越麻烦了...有没有什么两全其美的设计呢」
- 2026-12-16T12:52：「在方案2的情况下，你什么时候隐藏导入面板呢？你如果识别完立刻移除，图片区势必会抖动，结果区关闭的时候，图片区也会抖动」
- 2026-12-16T13:33：「批准owner的建议」
- 2026-12-16T13:4x：「批准9条」

（11:27 的 1 = 关闭阈值改固定百分比；2 = 1/3 档露导入面板；3 = 转屏保留档位；4 = 默认 2/3。11:3x 的 1 = 百分比基准取内容区高；2 = 导入面板移出的细节由 owner 定；3 = 确认转屏保留。11:4x / 12:52 = 要求替代方案并指出方案 2 的抖动。13:33 = 批准 owner 建议：采纳 §1.9 方案 1（下档自适应到导入面板顶边）+ 关闭阈值 15%。13:4x = 批准 §1.7 的 9 条验收。）

### 1.1 需求（每条带来源）

- 竖屏结果态抽屉的停靠高度从固定一档改为两档：2/3 档（默认）+ 下档 = max(内容区高/3, 导入面板实测高)（不超过 2/3 内容高）；结果出现时默认 2/3 档，360×800 时两档为 533px 与 369px。 [→ 用户原话 2026-12-16T10:39] [→ 用户原话 2026-12-16T13:33]
- 松手不再以 60px 位移作为关闭条件：向下拖 60px 松手不得关闭结果窗口。 [→ 用户原话 2026-12-16T10:39]
- 关闭条件改为固定百分比阈值：内容区高 × 15%（360×800 = 120px），比例随内容区高缩放，不写死 px。 [→ 用户原话 2026-12-16T11:27] [→ 用户原话 2026-12-16T11:3x] [→ 用户原话 2026-12-16T13:33]
- 实时抽屉高低于该阈值松手才关闭：回选择器、清空结果与勾选、保留图片（同现行 T5）；从 2/3 档要下拉超过 413.33px 才会关。 [→ 用户原话 2026-12-16T10:39] [→ 用户原话 2026-12-16T13:33]
- 不关闭时松手：在两档中取最近的一档吸附，并列时取更高档（中点 =（下档 + 2/3 档）/2，360×800 时 451.07px）。 [→ 用户原话 2026-12-16T11:27「其它口径」] [→ 用户原话 2026-12-16T13:33]
- 两档之间可以互相拖动切换：从 2/3 档向下拖到下档附近松手停在下档；从下档向上拖回 2/3 档附近松手停在 2/3 档。 [→ 用户原话 2026-12-16T10:39] [→ 用户原话 2026-12-16T13:33]
- 结果态两个停靠档位上不得露出导入面板（下档正好停在导入面板顶边，面板整块被抽屉盖住）；导入面板在结果态不做位移 / 隐藏 / 延迟动画。越过下档继续往底部拖（去关闭）的那段，按 12-13 已认可口径允许露出导入面板。 [→ 用户原话 2026-12-16T13:33] [→ 用户原话 2026-12-13T20:5x]
- 拖动中抽屉上沿跟手（含从下档向上拖），取景区底边仍按已批公式 min(bodyH − 实时抽屉高, bodyH − 导入面板实测高) 跟随与封顶（bodyH = 内容区高 − 顶栏内容高 48；360×800 时 752）。 [→ 设计稿 §2.9]
- 拖动只位移抽屉；取景区与导入面板在流里的位置、薄垫层结构不变。 [→ 用户原话 2026-12-13T20:20 第 3 条]
- 横屏与桌面（分栏形态）不受影响：没有抽屉、没有下拉手势，右栏「导入」页签照常可用。 [→ 设计稿 §1.2]
- 结果态的其余既有行为不变：把手命中区（抽屉顶部 5μ 内）、把手可视条 26px、结果头部 / 列表 / 复制全部、Esc / 返回键回选择器、离开结果态后再进结果态从 2/3 档开始。 [→ 设计稿 §2.9]
- 在下档旋转到横屏再切回竖屏：保留下档。 [→ 用户原话 2026-12-16T11:3x「3.对」] [→ 用户原话 2026-12-16T13:33]
- 改前设计稿里三处「60px」口径（§2.9 第 177 / 178 行、§5.9 第 447 行、§7.4 第 534 行）以用户 2026-12-16T10:39 的原话为准；本支不回写 spec.md。 [→ 用户原话 2026-12-16T10:39]

未采纳：用户 11:27 建议的「结果弹出后延迟把导入面板移出屏幕、关闭后弹回来」在方案 1 下不采用（面板完全不动）；11:4x 的问法下给出的方案 2 / 方案 3 也未采纳，保留在 §1.9 作对照。 [→ 用户原话 2026-12-16T13:33「批准owner的建议」]

外观：有 .docs/design/ui-design-spec/mock.html

```
design: .docs/design/ui-design-spec/mock.html
sha256: 1fd9dd36a9ceff61a7a8358b6ddb16f4005278574dd350dd1855b5b5cb21a5c1
viewport: 360x800 / 800x360 / 1280x800
dpr: 1
theme: light
fixture: 演示文档 14 行、2 段
approved_at: 2026-12-12T10:2x+08:00
approved_by: 用户
approved_quote: 「这太长了，我看不过来...我看设计图还行，初步定稿吧，补齐的八条暂定如此」
coverage: mock.html 九个帧（竖屏选择器/识别中/结果、横屏结果、桌面导入/结果、设置浮层、相机取景、错误条）；spec.md 未通读，用户原话「这太长了，我看不过来」；错误条「重试」控件为用户 2026-12-12T23:1x「批准保留」的有意扩展（spec.md §2.12 补充条；实拍不二进制入仓，证据文件名与时间戳见任务文档 §2.9 ②）
depends: 同目录 wire.css（线框样式，被 mock.html 引用但不单独锁；改它前须确认九帧渲染零变化）
```

设计件覆盖说明（不是需求）：`mock.html` 的九帧只含静止态（竖屏结果 = 2/3 档），不含下档（下档由用户 2026-12-16T13:33 批准的方案 1 定为「导入面板顶边」，即 max(内容区高/3, 导入面板实测高)）、拖动 / 松手瞬间。下档内容仍是同一份（把手 → 结果头部 → 结果列表 → 复制全部），没有新的颜色 / 字体 / 间距 / 控件决策；导入面板在结果态不做位移 / 隐藏 / 动画。

### 1.2 事实核对

- **受影响测试基线（改前）**：`npx vitest run src/components/Sheet.test.tsx src/lib/layout.test.ts src/integration/drawer-drag.test.tsx` → `Test Files 3 passed (3)` / `Tests 36 passed (36)`，exit 0（2026-12-16T10:44 实测）。
- **现行关闭阈值**：`src/components/Sheet.tsx:5` `export const CLOSE_THRESHOLD = 60;`；`src/components/Sheet.tsx:91` `if (moved > CLOSE_THRESHOLD) props.onDragClose();`。调用方 `src/App.tsx:807` 把 `onDragClose={reset}` 传进来（`reset` 清结果、留图，`src/App.tsx:283`）。`src/components/Sheet.test.tsx:31` 用例名「阈值是 60px（设计稿 §2.9，不许改成比例）」、`:35` 用例「下拉超过 60 收起」把旧口径钉死了——本支要按用户新原话改写。
- **现行静止抽屉高**：`src/lib/layout.ts:124` `const drawerH = drawer ? (contentH * 2) / 3 : 0;`（基数 = 内容区高 = 视口高减采信后的上下 insets，下限 320）。`src/App.tsx:588` `const drawerH = layout.mode === "drawer" && screen === "result" ? layout.drawerH : 0;`。360×800 无系统栏：内容高 800、抽屉 533.33 → `data-sheet-h=533`，取景区 218.67 → `data-stage-h=219`（`src/integration/layout.test.tsx:29`）。
- **现行拖动只向下**：`src/components/Sheet.tsx:75` `applyDrag(Math.max(0, touch.clientY - startRef.current));` —— 向上位移被夹成 0，没有「从低档往上拖」的通路。`src/components/Sheet.tsx:53` 直接写 `transform`（`translateY(dy)`），`:54` 把 `startH − dy` 报给上层；`:85` 起在 rAF 里清位移并报 `null`（注释：同步清会撞在 `transition: none` 上）。
- **现行把手命中区**：`src/components/Sheet.tsx:63` `touch.clientY >= top - 10 && touch.clientY <= top + HIT`，`HIT = 40`（`:7`）；拖动监听挂 `document`（`:93`）。
- **现行取景区公式与封顶**：`src/lib/layout.ts:130` `const stageH = drawer ? Math.min(Math.max(0, bodyH - (dragH ?? drawerH)), pickerStageH) : bodyH;`，`pickerStageH = bodyH − importPanelH`（`:128`）；拖动中的实时高度走 `LayoutInput.dragDrawerH`（`src/App.tsx:87`、`src/App.tsx:102`），离开结果态时清掉（`src/App.tsx:109`–`:111`）。
- **只有一处 Sheet 调用点**：`Select-String -Path src/App.tsx -Pattern Sheet` → `src/App.tsx:26` import、`src/App.tsx:807` 使用、`src/App.tsx:809` 闭合标签；`Select-String -Path src/*.tsx,src/*.ts,src/components/*.tsx,src/integration/*.tsx -Pattern "CLOSE_THRESHOLD|onDragClose"` 只命中 `src/components/Sheet.tsx:5/16/91/103`、`src/components/Sheet.test.tsx`、`src/App.tsx:807`。
- **现行规范里的 60**：`.docs/design/ui-design-spec/spec.md:177`（松手：位移 > 60 → 回选择器）、`:178`、`:447`（常数表「抽屉下拉关闭阈值 60」）、`:534`（「保留为 px」）——与用户 2026-12-16T10:39 原话冲突，本支按用户原话，不回写 spec。
- **外观基线**：`.docs/design/ui-design-spec/mock.html` sha256 = `1fd9dd36a9ceff61a7a8358b6ddb16f4005278574dd350dd1855b5b5cb21a5c1`，与同目录 `DESIGN.lock` 一致（2026-12-16 实测 `Get-FileHash`）。mock 的九帧只有静止态，没有拖动中间态（`stage-geometry` §1.1 已用同样方式处理过瞬态）。
- **分支基线**：HEAD `5740786`（docs(drawer-snap): 建档），`git merge-base main HEAD` = `31d0518`；main 现为 `6c13f93`（只在 STATUS.md 加了队列两条，未动代码）。
- **设备**：`adb devices -l` → `emulator-5554`、`emulator-5556` 均在线；本支分配 `emulator-5556`，另一台是 zoom-rerender 的；两台 API 26 / WebView 69（lead 2026-12-16 转达）；`dumpsys package com.ppocr.shell` 两台都已装 `versionName=0.1.0 versionCode=1000`。
- **竖屏底层结构（现状）**：`src/App.tsx:756`–`:805`：`base` 里依次 `stage-slot`（高 stageH，`src/App.tsx:769` 的 `height 220ms ease-out`，拖动时 none）→ `base-pad`（flex:1，`src/App.tsx:790`）→ `import-slot`（`src/App.tsx:791`，内容 = running 时 RunningBlock，其余 importPanel）。分栏形态另有一个 `import-slot`（`src/App.tsx:747`）在右栏里。竖屏这个 import-slot 现在没有 transform / transition。
- **导入面板现在会露出**：360×800 无系统栏、导入面板实测高 368.81（`stage-geometry` §1.2）时：2/3 档取景区 218.67、抽屉顶 266.67、面板顶 431.19 → 被抽屉整块盖住；1/3 档取景区被封顶在 383.19（底边 431.19）、抽屉顶 533.33 → 431.19..533.33 的 102.14px 会露出导入面板（用户 2026-12-16T11:27「这是个问题！」）。（这是本支要消除的现状；方案 1 把下档撤到面板顶边后，2/3 与下档两个停靠点都不露。）
- **现有 220ms 补间**：`.docs/design/ui-design-spec/spec.md` §4.2 A4 的抽屉两段升起 220ms ease-out；`src/components/Sheet.tsx:137` `transition: height 220ms ease-out, transform 220ms ease-out`；`src/App.tsx:769` `height 220ms ease-out`。方案 1 不新增动画，只沿用这些既有补间。
- **导入面板高度上限与下档的边界**：`src/lib/layout.ts:131` `const importMaxH = (contentH * 2) / 3;`，导入面板 `maxHeight: layout.importMaxH`（`src/App.tsx:799`）⇒ 实测导入面板高 ≤ 2/3 内容高；因此下档 = min(2/3 内容高, max(内容区高/3, 实测高)) 不会高于上档，两者最多重合。
- **jsdom 量不到导入面板高**：jsdom 里元素 `clientHeight` 恒 0 → `importPanelH = 0`（现有结果态 219 的断言因此成立）；要验下档 368.81 / 取景区 383.19 必须用 `src/integration/drawer-drag.test.tsx:29` 的 `stubPanelHeight(368.81)` 把实测高桩住。
- **本次选型（2026-12-16T13:33）的算术**：360×800 无系统栏、实测导入面板 368.81 时——上档 533.33、下档 368.81（≈46% 内容高）、两档中点 451.07、关闭阈值 800 × 15% = 120（从 2/3 下拉 413.33px 才到阈值）；下档静止取景区 = min(752 − 368.81, 752 − 368.81) = 383.19。

### 1.3 范围

- 文件所有权（文件级）：`src/lib/layout.ts`、`src/components/Sheet.tsx`、`src/App.tsx`、`src/lib/layout.test.ts`、`src/components/Sheet.test.tsx`、`src/integration/drawer-drag.test.tsx`、`.docs/tasks/drawer-snap.md`。
- 禁止触碰：`src/components/Stage.tsx`、`src/components/ImageZoom.tsx`、`src/theme.ts`、`src/components/TopBar.tsx`、`index.html`、`src-tauri/**`、`.docs/subagent-overlay.md`、`.docs/design/**`、`.docs/STATUS.md`、本任务以外的 `.docs/tasks/**`、`package.json` / `package-lock.json`。要动清单外第 4 个源码文件时停下报 lead。
- 预计时长：4 小时（含一次 Android debug 构建 / 安装到 emulator-5556 与真触摸探针、截图）。
- 影响面：`Sheet` 导出删 `CLOSE_THRESHOLD`；`SheetProps.onDragClose` 删除，新增 `onDragRelease(liveHeight: number)` 与 `maxHeight: number`；`layout.ts` 新增 `DrawerDetent`（`"low" | "high"`）、`resolveDrawerRelease(...)`、`DRAWER_CLOSE_RATIO = 0.15`、`LayoutInput.drawerDetent?`、`Layout.drawerMinH` / `Layout.drawerMaxH`，`Layout.drawerH` 语义改为「当前档位静止高」（缺省 `high` = 2/3，旧断言不变）。导入面板不加任何样式 / 位移。`src/App.tsx` 839 行、已超 600 行阈值，本次只碰「抽屉档位」一类职责（加 1 个 state + 1 个回调 + 传参），不新增第二类职责，不触发拆分；其余文件不接近阈值。触发重构条件：否；越过阈值：无。
- 历史已批：`src/lib/layout.ts`、`src/components/Sheet.tsx`、`src/App.tsx` 的抽屉口径来自 `ui-design-spec`（2/3 默认高、把手命中 5μ、拖动跟手、取景区占顶区 1/3）与 `stage-geometry`（取景区 min 公式与封顶，已合并）。**沿用**：2/3 默认档、把手命中区、拖动跟手、min 封顶公式。**推翻**：`ui-design-spec` §2.9 / §5.9 / §7.4 的「>60 关闭」阈值——依据用户 2026-12-16T10:39 原话；不回写 spec。

### 1.4 结构动作（宏观）

选中：**扩接口**，因为尺寸的唯一住处已经是 `computeLayout()`，这次在同一个模块加「档位」输入 / 输出与一条纯吸附规则，并把 `Sheet` 的对外契约从「超阈值回调关闭」换成「松手上报实时高度，落点由上层用纯函数算」；调用方只有 `App.tsx` 一处。

| 由谁吸收 | 什么时候 | 必须写出来 |
|---|---|---|
| **扩接口** | `Sheet` 的 `onDragClose` 无法表达「松手时落在哪一档」；`computeLayout` 的 `drawerH` 只有 2/3 一档 | 旧 → 新：`SheetProps.onDragClose: () => void` → `onDragRelease(liveHeight: number)`；新增 `maxHeight: number`（向上拖动上限，= `layout.drawerMaxH`）。`LayoutInput` 加 `drawerDetent?: "low" | "high"`（缺省 `"high"`）；`Layout` 加 `drawerMinH = min(drawerMaxH, max(contentH/3, importPanelH))` 与 `drawerMaxH = contentH × 2/3`；`Layout.drawerH` 仍存在，值随档位。`DRAWER_CLOSE_RATIO = 0.15`。全部调用点：`src/App.tsx:807`（唯一）；无兼容别名（仓库内无其它调用者，grep 见 1.2）|

**三件必答**：

1. **缝在哪**——下次改档位比例 / 下档口径 / 吸附与关闭阈值都落在 `src/lib/layout.ts`（`computeLayout()`、`drawerMinH`、`DRAWER_CLOSE_RATIO`、`resolveDrawerRelease()`）；`Sheet` 只做手势与位移，不再带业务阈值。导入面板不动，本次没有「面板移出 / 回位」这层。
2. **公开符号怎么变**——删 `src/components/Sheet.tsx` 的 `CLOSE_THRESHOLD`、`SheetProps.onDragClose`；加 `SheetProps.onDragRelease`、`SheetProps.maxHeight`；加 `src/lib/layout.ts` 的 `DrawerDetent`、`resolveDrawerRelease()`、`DRAWER_CLOSE_RATIO`、`LayoutInput.drawerDetent`、`Layout.drawerMinH`、`Layout.drawerMaxH`；不改 `computeLayout()` 的返回字段名（`drawerH` / `stageH` 保留）。
3. **选「不建」的**——本支不选「不建」：新建独立模块 / hook 没有收益（规则只有一条，调用方两处：App 与 `resolveDrawerRelease`）。不做更彻底那档（把抽屉档位状态抽成 hook）的代价是 App 多一个 `useState` 与一个 `useCallback`，约 15 行。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | `layout.ts`：加 `DrawerDetent = "low" | "high"`、`DRAWER_CLOSE_RATIO = 0.15`、`LayoutInput.drawerDetent?`、`Layout.drawerMinH` / `Layout.drawerMaxH`、`resolveDrawerRelease({ liveHeight, low, high, contentH })`；`drawerMaxH = contentH × 2/3`、`drawerMinH = min(drawerMaxH, max(contentH/3, importPanelH))`、`drawerH = high ? drawerMaxH : drawerMinH`（非抽屉 0） | `src/lib/layout.ts:41`、`:79`、`:124`、`:131`、`:130` | — |
| 2 | `Sheet.tsx`：删 `CLOSE_THRESHOLD` 与 `onDragClose`；加 `maxHeight`、`onDragRelease`；`applyDrag` 双向夹在 [0, maxHeight] 并写 `translateY(startH − liveH)`；`onEnd` 上报夹后的 liveH，保留 rAF 清位移 / 报 null | `src/components/Sheet.tsx:5`、`:11`、`:51`、`:70`、`:77` | — |
| 3 | `App.tsx`：加 `drawerDetent` state（默认 `"high"`）传给 `computeLayout`；离开结果态复位为 `"high"`；`handleSheetRelease(liveH)`：`resolveDrawerRelease({ liveHeight: liveH, low: layout.drawerMinH, high: layout.drawerMaxH, contentH: layout.contentH })` → `"close"` 走 `reset()`，否则 `setDrawerDetent`；`<Sheet>` 改传 `maxHeight={layout.drawerMaxH}` 与 `onDragRelease` | `src/App.tsx:52`、`:87`、`:98`、`:109`、`:588`、`:807` | 1、2 |

### 1.6 容易错忘漏的地方

- **旧口径的测试要改写**：`src/components/Sheet.test.tsx:31` 断言 `CLOSE_THRESHOLD === 60`、`:35`「下拉超过 60 收起」、`src/integration/drawer-drag.test.tsx:65` 的注释「松手 ≤ 60」都钉的是被用户推翻的旧口径；留着不改成新语义，会一边绿一边错。
- **只改关闭阈值、不放开向上拖**：`src/components/Sheet.tsx:75` 的 `Math.max(0, …)` 把向上位移夹成 0；不放开则到了下档回不去 2/3 档（两档不闭环）。
- **拖动要同时夹上下限**：实时高夹在 `[0, drawerMaxH]`（不夹上限会把抽屉拖到高于 2/3；不夹下限会把抽屉拖出屏幕外，`transform` 与 `stageH` 对不上）。`src/lib/layout.ts:126` 只夹了送给 `stageH` 的 `dragH`，不夹 `Sheet` 的 `transform`。
- **松手清位移仍要等 rAF**：`src/components/Sheet.tsx:83`–`:90` 的注释说明同步清会撞在 `transition: none` 上（抽屉瞬回、取景区按 220ms 走，图片缩一下）；改 `onEnd` 时不能顺手把 `requestAnimationFrame` 去掉。
- **下档 = max(内容区高/3, 导入面板实测高)，要 clamp 到 ≤ 2/3 内容高**：面板被 `maxHeight`（2/3 内容高）截住时下档与上档重合，别让下档跑到上档上面。jsdom 面板实测高是 0，不桩 `stubPanelHeight(368.81)` 的话下档会算成 266.67，断言 369 会红。
- **下档「刚好盖住」靠两个浮点相等**：图片区底边 = 48 + 383.19 = 431.19、抽屉顶 = 48 + 752 − 368.81 = 431.19；两处必须由同一组 `importPanelH` 算出，不能一处 round 一处不 round，否则会露出 1px 导入面板。
- **档位不是固定 px**：上档 2/3 内容高、下档含面板实测高，都会随视口 / insets / 面板内容变化；写死 266/533/369 会在 412×915 或面板更高的机型错，也会撞 `src/lib/style-guard.test.ts:10` 的 px 白名单。
- **关闭后要复位档位**：`reset()` 回选择器后若不复位，下次识别的新结果会以下档出现；复位挂到 `src/App.tsx:109` 的 `screen !== "result"` effect 里，覆盖 Esc / 返回 / 下拉关闭 / 重跑所有离开路径。
- **越过下档往底部拖会露导入面板**：方案 1 不动面板，按 12-13 口径露出是预期；不要为「不露」给面板加 transform / 隐藏（那是已撤回的方案 2）。
- **下档内容是否仍可用要实测**：360×800 下档 368.81px（比 1/3 的 266.67 高），把手 26 + 结果头部 + 页脚后列表仍应可用；G2 用浏览器 / 模拟器探针确认，不预判、不预改布局。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 竖屏结果态默认抽屉高 = 内容区高 × 2/3（360×800 无系统栏 = 533px，误差 ≤1px），取景区 = 219px，与现状一致 | [→ 用户原话 2026-12-16T10:39] | `npx vitest run src/integration/layout.test.tsx` 断言 `data-sheet-h=533`、`data-stage-h=219`，exit 0 | vitest + jsdom；node_modules 已挂 | 用户 2026-12-16T11:27「4.默认2/3」；用户 2026-12-16T13:4x 批准 9 条 |
| 2 | 从把手向下拖 60px 松手：结果窗口不关闭（`data-screen=result`），抽屉吸附回 2/3 档（`data-sheet-h=533`） | [→ 用户原话 2026-12-16T10:39] | `npx vitest run src/integration/drawer-drag.test.tsx` 断言；emulator-5556 真触摸同操作后 `data-screen=result` | vitest；模拟器 API 26 / WebView 69 在线、debug 包为本次提交 | 用户 2026-12-16T11:27「其它口径」+ 2026-12-16T13:33；用户 2026-12-16T13:4x 批准 9 条 |
| 3 | 从 2/3 档向下拖到实时高 233px 松手：抽屉停在下档 368.81px（`data-sheet-h=369`；下档 = max(内容区高/3, 导入面板实测高)），仍为结果态；取景区 383.19px（`data-stage-h=383`） | [→ 用户原话 2026-12-16T13:33] | `npx vitest run src/integration/drawer-drag.test.tsx`（jsdom 里 `stubPanelHeight(368.81)`） | 同 #2；jsdom 量不到真实面板高 | 用户 2026-12-16T11:27「其它口径」+ 2026-12-16T13:33；用户 2026-12-16T13:4x 批准 9 条 |
| 4 | 在下档从把手向上拖 150px（实时高 518.81px，≥ 两档中点 451.07px）松手：回到 2/3 档（`data-sheet-h=533`），结果仍在 | [→ 用户原话 2026-12-16T13:33] | `npx vitest run src/integration/drawer-drag.test.tsx`（面板桩 368.81） | 同 #2 | 用户 2026-12-16T11:27「其它口径」+ 2026-12-16T13:33；用户 2026-12-16T13:4x 批准 9 条 |
| 5 | 关闭阈值 = 内容区高 × 15%（360×800 = 120px）：实时抽屉高 < 120px 松手（从 2/3 档下拉超过 413.33px）→ 回选择器 `data-screen=picker`，结果与勾选清空、图片保留；实时高 ≥ 120px 松手不关闭，按 #3 / #4 取最近档（并列取高档） | [→ 用户原话 2026-12-16T11:27] [→ 用户原话 2026-12-16T13:33] | `npx vitest run src/integration/drawer-drag.test.tsx`；emulator-5556 真触摸后读 `data-screen` | 同 #2 | 用户 2026-12-16T13:33（15%）；用户 2026-12-16T13:4x 批准 9 条 |
| 6 | 拖动中（含从下档向上拖）取景区按 `min(bodyH − 实时抽屉高, bodyH − 导入面板实测高)` 跟随与封顶，误差 ≤1px（bodyH = 内容区高 − 顶栏 48 = 752）：下档静止 383.19px；从下档向上拖 150px（实时高 518.81）→ 233.19px；2/3 档 218.67px | [→ 设计稿 §2.9] | `npx vitest run src/integration/drawer-drag.test.tsx` + 浏览器探针（360×800，Android UA）读 `stage-slot` / `sheet` rect | vitest；Chrome；360×800 Android UA | 用户 2026-12-16T13:33；用户 2026-12-16T13:4x 批准 9 条 |
| 7 | 横屏 / 桌面（分栏形态）没有抽屉与下拉手势，布局读数不变；右栏「导入」页签照常可用 | [→ 设计稿 §1.2] | `npx vitest run src/integration/layout.test.tsx` 通过 | vitest + jsdom | 用户 2026-12-16T11:27「其它口径」；用户 2026-12-16T13:4x 批准 9 条 |
| 8 | 两个停靠档位上都不露导入面板：下档时抽屉顶 = 图片区底边 = 导入面板顶边 431.19px（360×800、面板 368.81），面板整块被抽屉盖住；导入面板在结果态不做位移 / 隐藏 / 延迟动画；越过下档往底部拖的那段允许按既有口径露出（不算缺陷） | [→ 用户原话 2026-12-16T13:33] | `npx vitest run src/integration/drawer-drag.test.tsx` 断言下档 `stage-slot` 底边 == 抽屉顶边（383.19 + 48 vs 752 − 368.81 + 48）；Chrome 探针拖到下档后 `elementFromPoint(350, 430)` 命中 `stage-slot`、`elementFromPoint(350, 433)` 命中 `sheet` | 同 #2；Chrome 360×800 Android UA | 用户 2026-12-16T13:33；用户 2026-12-16T13:4x 批准 9 条 |
| 9 | 在下档旋转到横屏再切回竖屏：仍停在下档（`data-sheet-h=369`），不跳回 2/3 | [→ 用户原话 2026-12-16T11:3x「3.对」] [→ 用户原话 2026-12-16T13:33] | `npx vitest run src/integration/drawer-drag.test.tsx`：`setEnv` 竖→横→竖后断言 369（面板桩 368.81） | vitest + jsdom | 用户 2026-12-16T13:33（3.保留）；用户 2026-12-16T13:4x 批准 9 条 |

**采纳结论（2026-12-16T13:33）**：用户「批准owner的建议」→ 采纳 §1.9 方案 1（下档 = max(内容区高/3, 导入面板实测高)，导入面板完全不动）＋ 关闭阈值 15%（内容区高 × 15%）。方案 2、方案 3 未采纳；本表此前那份百分比三选一（15% / 1/6 / 10%）与「导入面板延迟移出」的方案随之作废，只保留本节这一版。

**拍板（2026-12-16T13:4x）**：用户原话「批准9条」——本表 9 条验收全部获批，进入 G2。

**口径说明**：本表的 120 / 233 / 368.81 / 451.07 / 533.33 等数字都是 360×800、无系统栏、导入面板实测高 368.81 下的取值；换视口按内容区高与面板实测高重算，判定里断言的仍是这些算式的结论，不是常量。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md` §1.1 / §1.2 / §2.9 / §5.4 / §5.9 / §7.4（现行口径 + 被本次推翻的 60px）；`.docs/tasks/stage-geometry.md` §1.1 / §1.2（取景区 min 公式与封顶的由来）；`.docs/tasks/mobile-fixes.md`（抽屉跟手口径）；`.docs/subagent-overlay.md`（门禁、设备、已知陷阱）。 另见 §1.9（方案选型记录：方案 1 被采纳，方案 2 / 3 未采纳）。
- 交付物：代码 3 个源文件 + 3 个测试文件（见 1.3）；任务文档 §2（改动清单 / 测试 / 门禁输出 / 自审 / 验收对照）；截图与探针记录放 `.dsh-tmp/drawer-snap/evidence/`（过程产物，不进 git）。


### 1.9 替代设计候选（2026-12-16T11:4x 起；2026-12-16T13:33 已选方案 1，方案 2 / 3 未采纳）

用户 2026-12-16T11:4x 原话：「让我想想...越改越麻烦了...有没有什么两全其美的设计呢」

上一版任务书（延迟 220ms 移出导入面板 + 1/3 档留 102px 页面底色 + 保留 min 封顶）是用户觉得麻烦的那版；下面三个替代方向各自少拐一个弯。三案共同的动作：关闭阈值从 60px 改成「内容区高 × 百分比」（13:33 拍板 15%）；默认 2/3 档、把手命中区、横屏 / 桌面不变、`ui-design-spec` 布局锁（mock.html sha、图标、配色）都不动。

**采纳结论（2026-12-16T13:33）**：用户「批准owner的建议」→ **采纳方案 1（下档自适应到导入面板顶边）+ 关闭阈值 15%**；方案 2、方案 3 未采纳，下面只作对照保留。

**一眼对比（360×800 无系统栏：内容高 800、顶栏 48、body 752、导入面板实测高 368.81、选择器态图片区封顶 383.19）**

| | 方案 1 自适应下档 | 方案 2 结果态收起导入面板 | 方案 3 不要 1/3 档 |
|---|---|---|---|
| 抽屉停靠 | 2/3（533.33）+ 下档 368.81（≈46%） | 1/3（266.67）+ 2/3（533.33） | 只有 2/3（533.33） |
| 下档图片区高 | 383.19（min 公式允许的最大值） | 485.33（= body − 1/3 内容高） | —（没有下档） |
| 导入面板 | 原地不动，下档时刚好被抽屉盖住 | 结果态不显示；回选择器立刻回来 | 原地不动，2/3 档完全盖住 |
| 新增动画 | 无 | 无 | 无 |
| 动到的已批口径 | 「1/3」这个数（变 ≈46% 自适应） | 12-13 min 公式的结果态一项 + 「永远到不了整屏」 | 「3 档」→ 2 档 |
| 改代码量 | 小 | 小 | 最小 |

#### 方案 1「自适应下档：抽屉退到导入面板顶边」（已采纳 2026-12-16T13:33）

- **抽屉**：两档停靠 —— 默认 2/3（533.33px）；下档高 = max(内容区高/3, 导入面板实测高)。360×800 时 = max(266.67, 368.81) = 368.81px（≈46% 内容高；导入面板实测高本身被 maxHeight 截在 2/3 内容高内）。松手吸附照 1.7 口径（最近一档、并列取高）；关闭阈值 15%（13:33 拍板）。
- **导入面板**：原地不动，不延迟、不动画。下档时抽屉上沿 = 图片区下沿 = 导入面板顶边 431.19px → 面板整块被抽屉盖住，不露。
- **图片区**：min 公式原样不动 —— 上档 218.67px；下档 = min(752 − 368.81, 383.19) = 383.19px（就是既有公式允许的最大值），底边贴抽屉上沿，无空带。
- **动到的已批口径**：只动「1/3」这个字面数值（下档不是 1/3，是随导入面板实测高变的自适应高度，360×800 约 46%）。12-13 的 min 公式不动、「永远到不了整屏」不动（最大 383.19）、默认 2/3 不动、布局锁不动、无新动画。
- **代价**：下档比 1/3 高，图片区最大 383.19px，比 1/3 设想值的 485.33px 少约 102px；下档高度随导入面板实测高变（换机型 / 文案会变）；**拖动越过下档继续往最底部拖（去关闭的那一段）时，抽屉已比导入面板矮，按 12-13 已认可的口径导入面板会重新露出来**（直到松手关闭）——如果连这一段也不想看到，选方案 2 或 3。

#### 方案 2「结果态收起导入面板，图片区一路贴到抽屉上沿」（未采纳）

- **抽屉**：1/3（266.67px）、2/3（533.33px）、底部关闭 —— 按已批三档；吸附 / 阈值照 1.7。
- **导入面板**：结果态不显示（不渲染 / 不占位），没有延迟、没有动画；松手关闭或 Esc / 返回回选择器后立刻回来。（把上一版的「延迟 220ms 移出 + 220ms 弹回」简化成「结果态就当你没有导入面板」。）
- **图片区**：结果态 = 内容区高 − 实时抽屉高 —— 2/3 档 218.67px（不变）、1/3 档 485.33px（底边贴抽屉上沿 533.33，无空带）、往底部拖时一路长到 752px。选择器 / 识别中仍按现行 min 公式。
- **动到的已批口径**：结果态的 min 公式去掉「内容区高 − 导入面板实测高」这一项（面板不在了，按实测高 0 算，min 只剩 body − 实时抽屉高）；随之「永远到不了整屏」失效 —— 拖到底时图片区 752px = 顶栏以下整屏，12-13 修过的「图片被放大到全屏」会回来（区别是这次底下没有导入面板）。3 档、默认 2/3、布局锁不动。
- **代价**：要用户明确撤回「永远到不了整屏」这条已批口径；好消息是 102px 空带与所有新动画都没有，1/3 的字面口径保留。

#### 方案 3「不加 1/3 档，只改关闭阈值（改动最小）」（未采纳）

- **抽屉**：仍只有 2/3 一档（默认、唯一）。下拉不到阈值松手回弹 2/3；低于阈值（内容区高 × 15% 候选）松手才关闭（回选择器、清结果与勾选、保留图片）。
- **导入面板**：原地不动、不隐藏、无动画 —— 2/3 档时抽屉顶 266.67px，导入面板顶 431.19px，整块被抽屉盖住，不会露。
- **图片区**：现状完全不动：2/3 档 218.67px，拖动中照 min 公式跟手、封顶 383.19px。
- **动到的已批口径**：撤掉「3 档」里的 1/3 档（变 2 档：2/3 + 关闭）；12-13 的 min 公式与「永远到不了整屏」都不动，默认 2/3 不动，布局锁不动；转屏保留 1/3 档的问题消失。
- **代价**：没有「把抽屉缩到 1/3 看更大图片」这一档，用户 10:39 的「3 档」要缩成 2 档；换来的是改动最小（只换关闭阈值这一处 + 对应测试）、零新状态、零新动画、零新布局口径 —— 最初「60px 就关、难用」的痛点照样解决。

**选型建议**：要字面三档又要图区贴边、不露面板 → 方案 2（代价是重开「整屏」口径）；三档里下档可以不是 1/3 → 方案 1（代价是越过下档拖到底那一段仍会露面板）；最想要省事、不改任何旧口径 → 方案 3（代价是去掉 1/3 档）。三案都能同时满足「60px 不再关 / 关得更难误触」，且在停靠档位上不露导入面板（方案 1 拖到底那一段除外）。（2026-12-16T13:33 用户选方案 1；方案 2 / 3 未采纳。）

**暂缓说明**：1.7 表里 #5 的百分比数值、#6 / #8 的 owner 决定都等用户选定方向后再按所选方案重写 §1.1 / §1.7；§1.0–§1.8 暂不删除，留作对照。

#### 用户 2026-12-16T12:52 追问 → owner 答复（未写代码；方案 2 撤回）

用户原话（lead 转达）：「在方案2的情况下，你什么时候隐藏导入面板呢？你如果识别完立刻移除，图片区势必会抖动，结果区关闭的时候，图片区也会抖动」

**结论：方案 2 撤回。** 按 §1.9 方案 2 写的「结果态立刻不显示导入面板 + 图片区 = bodyH − 实时抽屉高 + 无动画」在打开、关闭两处都过不了「图区不抖」这一关：打开可以靠「推迟到抽屉盖住后再隐藏 + 不卸载保测量」修好（但延迟移出又回来了），关闭（拖到底松手 / 从 1/3 关 / Esc）修不掉。

**1）识别完成瞬间——不能在那一帧移除，但能修**

实测（现状；Chrome 360×800 Android UA，把两条 220ms 过渡放慢 10 倍逐帧采样；`.dsh-tmp/drawer-snap/probe-anim-slow.mjs` / `probe-anim.mjs`）：running 态 `stage-slot` 高 452、`import-slot` 高 300（RunningBlock）；结果出现那一帧起 stage 452→218.67、Sheet 0→533.33 两条 220ms ease-out 同起同落，`import-slot` 的顶边一路贴在 stage 底边（stage 449.5/底 497.5、stage 432/底 480、…、stage 382.8/底 430.8），等 stage 掉到 383.19 以下 `base-pad` 才从 0 长起来（stage 377.7 / pad 5.5 → … → stage 218.7 / pad 164.5），最后抽屉顶 266.7 把整块盖住。也就是说，现在打开动画的「图区底边 → 抽屉上沿」这一段一直由导入面板 / 垫层占着；**立刻把面板拿掉，同一段（起帧 300px，随进度收窄到 0）就露页面底色，图区先缩、抽屉后到，不同步**。另外 `importPanelH` 会被量成 0，回选择器第一帧先按 752 算、ResizeObserver 再报 368.81 → 383.19（两次目标）。

可修的写法（若还要做）：结果态**不卸载** `import-slot`（DOM 留着、ResizeObserver 一直量到 368.81，只加 `translateY(100%)` / `visibility` + `aria-hidden`），并**等抽屉升到 2/3、完全盖住面板之后（≈220ms，走完现有补间）再隐藏**——那一刻抽屉顶 266.67 < 面板顶 431.19，隐藏零视觉变化，打开逐帧与现在一致。不想延迟，则只能把打开重做成「图区先不动、等抽屉上沿碰到图区底边再跟着上移」的两段式编排（spec §4.2 A4 的做法）——那是新增动画，不是「无动画」。

**2）结果关闭回选择器——修不掉（这是撤回的原因）**

- 图区 = bodyH − 实时抽屉高（bodyH = 内容区高 − 顶栏 48 = 752）。1/3 档 485.33，picker 是 383.19：从 1/3 档关（Esc 等）就要 485.33 → 383.19 的回缩。
- 拖到底松手：松手在 liveH < 阈值（按 15% 候选是 <120px）时图区已是 632–752；`reset()` 后 `stageH` 立刻取 `pickerStageH` = 383.19，且此刻 `dragDrawerH` 还没被 effect 清掉、`stage-slot` 的 transition 还是 `none`（`src/App.tsx:769`）→ 无补间瞬间跳 300–370px。
- 把 `dragDrawerH` 同步清了改成 220ms 补间，也只是把「跳」换成一段可见的回缩，仍是用户说的抖动。
- 想从布局上消掉这次回缩，只能让结果态继续按旧封顶 383.19（`stage = min(bodyH − 实时抽屉高, 383.19)`）→ 1/3 档又回到 383.19 + 102px 页面空带，方案 2 的「图片区贴抽屉上沿」不成立，退化成「结果态只隐藏导入面板」（还要加延迟隐藏 + 保测量，比方案 1 麻烦）。

**所以撤回方案 2。** 还保留 1/3 档又不抖的路只剩方案 1（下档 = max(内容区高/3, 导入面板实测高) = 368.81，不卸载面板、无动画、min 封顶始终成立，关闭不会回缩；代价见 §1.9：下档不是字面 1/3，越过下档往底部拖的那段会露导入面板）；不要 1/3 档就是方案 3（只改阈值，零布局改动）。

**术语更正（2026-12-16）**：§1.1 / §1.7 里沿用户口径写的「内容区高 − 实时抽屉高」「内容区高 − 导入面板实测高」是简写；实际被减数是 bodyH = 内容区高 − 顶栏内容高 48（360×800 时 752）。数没变：752 − 533.33 = 218.67、752 − 266.67 = 485.33、752 − 368.81 = 383.19。阈值「内容区高 × 百分比」的基数仍是 contentH = 800。

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| `src/lib/layout.ts:67`–`:69` | 新增 `DrawerDetent = "low" \| "high"` 与 `DRAWER_CLOSE_RATIO = 0.15`（用户 13:4x 批准的 15%） |
| `src/lib/layout.ts:44`–`:46` | `Layout` 增 `drawerMinH` / `drawerMaxH`（下档 / 2/3 档静止高） |
| `src/lib/layout.ts:92` | `LayoutInput.drawerDetent?`（缺省 high） |
| `src/lib/layout.ts:138`–`:140` | 算两档静止高与当前档位：`drawerMinH = min(drawerMaxH, max(contentH/3, importPanelH))`，`drawerH = low ? drawerMinH : drawerMaxH` |
| `src/lib/layout.ts:180`–`:183` | 纯函数 `resolveDrawerRelease`：低于阈值关闭，否则最近一档、并列取高 |
| `src/components/Sheet.tsx:8`–`:16` | `liveHeightAt`：实时抽屉高 = 起点高 − 位移，夹在 [0, maxHeight]（唯一定义处） |
| `src/components/Sheet.tsx:24`–`:34` | `SheetProps.maxHeight` / `onDragRelease`；删旧 `CLOSE_THRESHOLD` 与 `onDragClose` |
| `src/components/Sheet.tsx:74`–`:79` | `applyDrag` 双向位移（`translateY(startH − liveH)`）并上报 liveH |
| `src/components/Sheet.tsx:100`–`:117` | `onMove` 不再把向上位移夹 0；`onEnd` 把夹后的 liveH 交给上层，rAF 清位移逻辑保留 |
| `src/App.tsx:89` | `drawerDetent` state（默认 high） |
| `src/App.tsx:104`–`:106` | 把 `drawerDetent` 传进 `computeLayout` |
| `src/App.tsx:112`–`:117` | 离开结果态时复位 dragDrawerH 与档位到 high |
| `src/App.tsx:304`–`:318` | `handleSheetRelease`：`resolveDrawerRelease` → "close" 走 `reset()`，否则 `setDrawerDetent` |
| `src/App.tsx:834`–`:839` | `<Sheet maxHeight={layout.drawerMaxH} onDragRelease={handleSheetRelease}>` |

代码：3 个源文件，新增/删除 = App +39/−6、Sheet +44/−18（净增 +26）、layout +39/−4（净增 +35）＝ +94/−28（净增 +94）；测试：3 个测试文件 +225/−54（layout.test +48/−1、Sheet.test +48/−48、drawer-drag +128/−5）。合计 6 文件 +347/−82（净增 +265；见 §2.5 第 8 条越界申报）。〔F1 更正：先前把净增写成了新增行数〕

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `src/lib/layout.test.ts` 「关闭阈值 = 内容区高的 15%…」「阈值跟着内容区高缩放…」 | 阈值 0.15 与随 contentH 缩放（800→120、400→60） | M1 `DRAWER_CLOSE_RATIO 0.15→0.25` → `AssertionError: expected 0.25 to be 0.15`、`expected 'close' not to be 'close'`（4 failed） |
| `src/lib/layout.test.ts` 「不关闭时取最近一档；并列（两档中点 451.07）取更高的 2/3 档」 | 最近档 + 并列取高 | M2 `resolveDrawerRelease` 的 low/high 对调 → `expected 'high' to be 'low'`（8 failed） |
| `src/lib/layout.test.ts` 「下档退到刚好盖住导入面板…」「面板矮于 1/3 内容高时下档就是 1/3 内容高…」 | 下档 = max(contentH/3, importPanelH)，clamp 到 ≤2/3；下档 stage+drawer＝bodyH | M3 `drawerMinH = drawerMaxH` → `expected 533.333… to be close to 368.81…`、`expected 533.33… to be close to 266.66…`（7 failed） |
| `src/components/Sheet.test.tsx` 「拖动中把实时高度报给上层…松手把实时高度交给上层」「向下拖 60px 松手…」 | onDragHeight/onDragRelease 上报 liveH（333 / 473）；松手当帧不清位移 | M7 `onDragRelease` 改报起点高 → `expected "vi.fn()" to be called with arguments: [ 333 ]`、`[ 473 ]`（9 failed） |
| `src/components/Sheet.test.tsx` 「从下档（369）向上拖：…最大夹在 maxHeight（533）」 | 上界 clamp，位移为负 | M4 去掉上界 clamp → `expected last "vi.fn()" call to have been called with [ 533 ]` |
| `src/components/Sheet.test.tsx` 「向下拖过底：实时高夹在 0，位移最多到当前档位高」 | 下界 clamp 0 | M5 去掉下界 clamp → `expected last "vi.fn()" call to have been called with [ +0 ]` |
| `src/integration/drawer-drag.test.tsx` 「拖动中图片区底边跟着抽屉上沿走，抽屉自己不动」 | 拖动中 stage=body−liveH 跟手（30/50/60）；松手 60 回 2/3 | M8 删 `computeLayout` 输入里的 `dragDrawerH` → 该条与另 4 条集成红（5 failed） |
| `src/integration/drawer-drag.test.tsx` 「拖到比导入面板还矮时封顶…」 | 既有 min 封顶；面板 367 时下档 = 367 | M1 / M3 均红 |
| `src/integration/drawer-drag.test.tsx` 「拖动中被 Esc 打断…」 | Esc 回选择器清位移、重进回 2/3 | M8 → 该条红 |
| `src/integration/drawer-drag.test.tsx` 「从 2/3 档拖到实时高 233px 松手…」 | 停在下档 369、取景区 383；面板无 transform | M2 / M3 → 红 |
| `src/integration/drawer-drag.test.tsx` 「下档向上拖 150px…」 | 上拖回 533、中途 stage 233 | M2 / M3 → 红 |
| `src/integration/drawer-drag.test.tsx` 「关闭阈值 120px…」 | 120 边界（413px 不关、吸下档）；再从下档 <120 关闭回 picker、结果清空；重进结果回 2/3 | M1 → 红；M6 删复位 effect → 该条红；M7 → 红 |
| `src/integration/drawer-drag.test.tsx` 「在下档转屏到横屏再切回竖屏…」 | 转屏保留下档 369 | M2 / M3 → 红 |

（「结果态选图区不再绝对定位…」为既有测试、未改断言，保留作回归护栏。/ `Sheet.test` 的两条既有渲染用例、`layout.test` 既有断言未改。）

### 2.3 门禁输出

```
$ npx vitest run src/integration src/components/Sheet.test.tsx src/lib/layout.test.ts src/lib/style-guard.test.ts src/lib/component-test-coverage.test.ts src/main.test.tsx
 Test Files  12 passed (12)
      Tests  131 passed (131)
exit 0

$ npx tsc --noEmit
（无输出）
exit 0

$ npx tauri android build --target x86_64 --apk --debug
    Finished 1 APK at:
        F:\programing\ocr2_wt\drawer-snap\src-tauri\gen/android\app/build/outputs/apk/universal/debug/app-universal-debug.apk
job completed（exit 0；装上 emulator-5556 的方式见 §2.8）
```

只跑了受影响范围（所有渲染 App 的集成测试 + 受影响的单测/守卫，共 12 个文件 131 条）；全量留给 lead 合并后在主干跑。

### 2.4 设计一致性（有设计稿时）

| 项 | 设计件 | 实现 | 状态 |
|---|---|---|---|
| 顶栏位置与高度 | 高约 54px | 高约 48px | 不一致（既有：spec §5.9 顶栏定 48，本支未改 TopBar） |
| 取景区 | 四角括号 + 居中占位框 | 四角括号 + 居中缩略图 | 一致 |
| 抽屉顶边与圆角 | 顶边 y≈267，直角 | 顶边 y≈267，圆角≈12px | 不一致（既有：spec §2.9 圆角交给 MUI；本支未改） |
| 抽屉内容顺序 | 把手→头部→列表→「复制全部」 | 相同 | 一致 |
| 结果头部字段 | 行数、时间、三段视图切换、全选 | 段数·行数、时间、视图切换、全选 | 不一致（既有：有版面时显示段数·行数，本支未改 ResultHead） |
| 结果条目控件 | 每条都有「展开」+ 复选框 | 第一条只有复选框、无「展开」 | 不一致（既有：单行块不展开，本支未改 ResultList） |
| 重叠 / 缺失 / 错位 | 无 | 无 | 一致 |

看图助手（一次性只读 subagent `drawer-owner/drawer-visual`）比的是 design.png ↔ after-default.png（360×800、light、默认 2/3 档）。4 处不一致都是既有实现与线框样张的差异（spec 已把顶栏 / 圆角交给 MUI / 表头段数等口径定下），都落在本支没碰的 TopBar / ResultHead / ResultList / Sheet 圆角；本支 diff 未引入。下档是新静止态，设计件覆盖说明已写在 §1.1。

截图（各自一张，供审核者分别看）：
- 设计件渲染：`.dsh-tmp/drawer-snap/evidence/design.png`（mock.html?view=v-result，360×800）
- 实现 Chrome 360×800：`.dsh-tmp/drawer-snap/evidence/after-default.png`、`after-low.png`、`after-closed.png`；探针读数 `probe-after.json`、`probe-drag-up.json`
- 实现 emulator-5556（800×1280 CSS，DPR 2）：`device-after-default.png`、`device-after-low.png`、`device-after-up-220.png`、`device-after-closed.png`、`device-picker.png`；读数 `device-probe2.json`
  - 注（F2）：`device-after-up-220.png` 的 screencap 紧接读数之后拍，画面停在松手补间中段（阴影起点≈600 CSS），不用于证明终态；该 run 的终态读数是 `device-probe2.json` → `afterDragUp220`（sheet top 426.67 / sheetH 805 / stageH 355），审核者 reviewer-drawer 同手势 800ms 后复测 top=426.67 / sheetH=805 / stageH=355（`.dsh-tmp/drawer-snap/reviewer/reviewer-up-final.png`、`reviewer-up.json`）。

### 2.5 自审（T2/T3 八条）

> 级别：T2　跳过：I0 调研者（自己读码 + 实测，§1.2）、G1 外观变体（沿用已批 ui-design-spec，无新配色 / 字体 / 间距决策）。

1. **变异**：共 8 处（命令均为 `npx vitest run src/lib/layout.test.ts src/components/Sheet.test.tsx src/integration/drawer-drag.test.tsx`，每处跑完用原文件内容复原）：M1 `DRAWER_CLOSE_RATIO 0.15→0.25`（4 红：`expected 0.25 to be 0.15`、`expected 'close' not to be 'close'`）；M2 `resolveDrawerRelease` 的 low/high 对调（8 红：`expected 'high' to be 'low'`）；M3 `drawerMinH = drawerMaxH`（7 红：`expected 533.333… to be close to 368.81…`）；M4 去上界 clamp（1 红：`expected last "vi.fn()" call to have been called with [ 533 ]`）；M5 去下界 clamp（1 红：`… called with [ +0 ]`）；M6 删 App 复位档位的 `setDrawerDetent("high")`（1 红：「关闭阈值 120px…」）；M7 `onDragRelease` 改报起点高（9 红：[333]/[473]/[533]/[0]）；M8 删 `computeLayout` 输入里的 `dragDrawerH`（5 红：集成跟手/封顶/Esc/下档/上拖）。复原后 44/44 通过，最终 12 files / 131 tests 通过。
2. **接线**：`src/App.tsx:104` 把 `dragDrawerH` 传进 computeLayout（删→5 条红，M8）；`src/App.tsx:838` `onDragRelease={handleSheetRelease}`（改错→9 条红，M7）；`src/App.tsx:112`–`:117` 离开结果态复位（删→1 红，M6）；`src/lib/layout.ts:140` `drawerDetent`→`drawerH`（改坏→7 红，M3）。
3. **用例名 vs 断言**：逐条核过——「停在下档 368.81」断言 `data-sheet-h=369` + `data-stage-h=383`；「向上拖 150px」断言中途 stage 233、transform −150px、松手后 533；「关闭阈值 120px」断言 413px 后 369、再拖 290px 后 `data-screen=picker` 且结果列表为空、再进 533；Sheet 4 条都断言了 onDragRelease 的具体参数。**修了一条测试竞态**：「下档向上拖 150px」初版在 `waitFor(sheet=533)` 的同一 tick 断言 stage=219，偶尔读到 rAF 还没清 dragDrawerH 的 233；已把 stage 断言也改成 `waitFor`（实现无改动，重跑 3 次全绿）。
4. **测试的价值**：每条新测试都咬住 §1.7 的某条验收（#1 默认值、#2 60px、#3 下档、#4 上拖、#5 阈值与关闭、#6 stage 公式、#8 不露面板、#9 转屏）；没有为私有函数/常量/日志文案写的测试。`resolveDrawerRelease` 的单元测试直接对应 #5 的三条边界（阈值、中点、缩放）。
5. **注释 vs 事实**：`check-alignment.ps1 --verify-refs --design-lock` exit 0（引用目标、设计锁 sha 都过）；`grep -n` 确认 `CLOSE_THRESHOLD|onDragClose` 在 src 下 0 命中、残留引用为 0；数字核过：Chrome 360×800 实测 533.33 / 218.66、369 / 383、中段 233；emulator-5556 实测 contentH=1208（=`base.height` 1160 + 顶栏 48）、2/3=805.33、下档 402.66（=1208/3，该机面板 348 更矮）、阈值 181.2；`layout.ts` 的 `drawerMinH`/`resolveDrawerRelease` 文档串与实现一字对得上。
6. **静默路径**：无新增失败/拒绝/跳过分支——Sheet 对所有松手都给 `resolveDrawerRelease` 一个有限数（liveHeight 已夹在 0..maxHeight），后者只返回 close/low/high 三值之一，不存在「没落点」的情况；importPanelH 量不到时按 0 算（下档 = contentH/3），不崩不报错（既有边界）。
7. **最薄弱的一处**：360×800 + 非 0 系统栏的组合视口没有真机实测（Chrome 探针无系统栏；emulator 是 800×1280 + insets 24/48），中间组合是按算式推的；另只在 Chrome（桌面内核）与 Android 8.0 / WebView 69 上实测，没有其它 WebView 版本。
8. **边界**：没 reach-in（只改 App / Sheet / layout 三处所有权内文件，没碰 Stage / ImageZoom / theme / TopBar / tauri）；没有落盘格式变化，无版本/双读/回退。**越界申报（更正 §1.3）**：源码净行 +94 在 +150 预算内，但含测试改写的全量净行 +265（+347/−82）超过默认 +150——多出的全是 #3–#9 的测试与旧阈值用例的改写，没有夹带功能；文件数 6 ≤ 8；App.tsx 839→872 仍在「只碰抽屉档位一类职责」内，未触发拆分。

### 2.6 顺带发现（不在本支修）

- 设计件（线框）与既有实现的 4 处差异见 §2.4（顶栏高度、圆角、表头段数、条目「展开」按钮）——全是既有、本支未碰。
- 设备 800×1280（contentH 1208、insets 24/48）：导入面板只有 348 < 1/3 内容高 402.67，下档就取 1/3 内容高（max 的另一支）；上拖回 2/3 需要 ≥202px（中点 604），验收 #4 的「150px」是 360×800 的数，设备上改用 220px 实测回到 805。
- Android debug 构建前需从主仓补 gitignored 资源（models / icons / mipmap-* / jniLibs/x86_64/libonnxruntime.so，按 overlay），已补；`gradlew` 被构建改动的 tracked 改动已 checkout 还原、未提交。

### 2.7 收尾证据

```
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'drawer-snap' -and $_.Name -match 'node|java|gradle|cargo|chrome' }
（无输出）
$ Test-NetConnection / Get-NetTCPConnection -LocalPort 1420 -State Listen
（无输出；1420 closed）
$ adb -s emulator-5556 forward --list
（无输出；tcp:9333 已撤）
$ git status --porcelain   # 提交后
（空）
```

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 竖屏结果态默认抽屉高 = 内容区高 × 2/3（360×800 无系统栏 = 533px，误差 ≤1px），取景区 = 219px，与现状一致 | `npx vitest run src/integration/layout.test.tsx` → 13 passed（其中断言 `data-sheet-h=533`、`data-stage-h=219`）；Chrome 360×800 探针 → sheet height 533.33 / top 266.67、stage 218.66；emulator-5556（800×1280、contentH 1208）→ data-sheet-h=805、data-stage-h=355（sheet 805.33 / stage 354.66） | 达成 |
| 2 | 从把手向下拖 60px 松手：结果窗口不关闭（`data-screen=result`），抽屉吸附回 2/3 档（`data-sheet-h=533`） | `drawer-drag` 该条通过（松手 60px 后 `data-screen=result`、`data-sheet-h=533`、`data-stage-h=219`）；Chrome 探针 afterDrag60 → screen=result、sheetH=533；emulator-5556 afterDrag60 → screen=result、sheetH=805 | 达成 |
| 3 | 从 2/3 档向下拖到实时高 233px 松手：抽屉停在下档 368.81px（`data-sheet-h=369`；下档 = max(内容区高/3, 导入面板实测高)），仍为结果态；取景区 383.19px（`data-stage-h=383`） | `drawer-drag` 该条通过（`stubPanelHeight(368.81)`）：`data-sheet-h=369`、`data-stage-h=383`；Chrome afterDrag300 → sheetH=369（top 431 / height 369）、stageH=383；emulator-5556 afterDrag300 → sheetH=403、stageH=757（=1160−402.67） | 达成 |
| 4 | 在下档从把手向上拖 150px（实时高 518.81px，≥ 两档中点 451.07px）松手：回到 2/3 档（`data-sheet-h=533`），结果仍在 | `drawer-drag` 该条通过 → 533；Chrome duringUp150 → stageH=233（stage bottom 281 == sheet top 281）、afterUp150 → sheetH=533；emulator-5556（中点 604，150 不够）上拖 220 → sheetH=805 | 达成 |
| 5 | 关闭阈值 = 内容区高 × 15%（360×800 = 120px）：实时抽屉高 < 120px 松手（从 2/3 档下拉超过 413.33px）→ 回选择器 `data-screen=picker`，结果与勾选清空、图片保留；实时高 ≥ 120px 松手不关闭，按 #3 / #4 取最近档（并列取高档） | 单元测阈值 120 边界（119.99 close / 120.01 low）与内容高 400→60；`drawer-drag` 该条通过：下拉 413px（live 120.33）→ 369、再拖 290px（live 78.81）→ picker / 结果列表空 / 重进 533；Chrome afterClose → picker；emulator-5556（阈值 181.2）从 2/3 拖 600（live 205.33）→ result 403，再拖 240（live 162.67）→ picker | 达成 |
| 6 | 拖动中（含从下档向上拖）取景区按 `min(bodyH − 实时抽屉高, bodyH − 导入面板实测高)` 跟随与封顶，误差 ≤1px（bodyH = 内容区高 − 顶栏 48 = 752）：下档静止 383.19px；从下档向上拖 150px（实时高 518.81）→ 233.19px；2/3 档 218.67px | `drawer-drag` 默认 219 / 中途 233 断言通过；Chrome 探针：default 218.66、low 383、duringUp150 233（stage bottom 281 == sheet top 281）；emulator-5556：start stage 354.66、low 757.33、回上档 354.66；与 min 公式差 ≤0.01px | 达成 |
| 7 | 横屏 / 桌面（分栏形态）没有抽屉与下拉手势，布局读数不变；右栏「导入」页签照常可用 | `npx vitest run src/integration/layout.test.tsx` → 13 passed；`drawer-drag`「结果态选图区不再绝对定位…」通过；分栏 / 横屏代码 diff 无改动（`git diff` 仅 App/Sheet/layout + 3 测试） | 达成 |
| 8 | 两个停靠档位上都不露导入面板：下档时抽屉顶 = 图片区底边 = 导入面板顶边 431.19px（360×800、面板 368.81），面板整块被抽屉盖住；导入面板在结果态不做位移 / 隐藏 / 延迟动画；越过下档往底部拖的那段允许按既有口径露出（不算缺陷） | `drawer-drag` 断言下档 `data-stage-h=383`/`data-sheet-h=369` 且 import-slot 无 transform；Chrome after-low：stage bottom 431 == sheet top 431、imp top 431.19（在抽屉顶下 0.19px 被盖住）、`elementFromPoint(350,430)` → zoom（stage 内）、`(350,433)` → sheet-handle（sheet 内）；emulator-5556 afterDrag300：stageBot 829.33 == sheetTop 829.34，hitAbove=zoom、hitBelow=sheet-handle、hit884=result-head（sheet 内，不是 import-*）；`imp.top` 全程 884（Chrome 431.19）不动 → 面板没有位移/隐藏动画 | 达成 |
| 9 | 在下档旋转到横屏再切回竖屏：仍停在下档（`data-sheet-h=369`），不跳回 2/3 | `drawer-drag`「在下档转屏…」通过：setEnv 竖→横→竖后 `data-sheet-h=369`；`npx vitest run src/integration/drawer-drag.test.tsx` → 8 passed | 达成 |

设备事实：emulator-5556，Android 8.0 / WebView 69（Chrome/69.0.3497.100），视口 800×1280 CSS、DPR 2、contentH 1208（insets 24/48）；APK 为本次 `npx tauri android build --target x86_64 --apk --debug` 产物，`adb -s emulator-5556 install -r` 后经 DocumentsUI 选 `/sdcard/Download/sample.png` 识别到结果态。设备上的下档 = 1/3 内容高（402.67，因该机导入面板 348 矮于 403），不是 360×800 的 368.81；#3/#4/#5 的 360×800 数值在 Chrome 探针 + jsdom 里验，设备上验的是同一算式的另一支。

---

## §3 审查意见（审核者 reviewer-drawer@2026-12-16T14:28+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮

```
F1(P0) <file:line> | repro: <命令/测试> | 期望: <…> | 实际: <…> | 影响: <用户会怎样>
```

### 3.2 第 1 轮审查（reviewer-drawer，2026-12-16T14:44+08:00）

```
判定：可合并
P0：0   P1：0   P2：0   P3：2（不打回）

已测：
  C1 验收对账    §0 有完成判据；§1.7 9 条均含来源/判定方式/前提/拍板（用户 13:4x「批准9条」）；9 条逐条有测试或同视口探针钉住；无验收外的功能/测试
  C2 变异抽查    3 条全红并复原：① DRAWER_CLOSE_RATIO 0.15→0.25 → 4 failed（layout 2 / drawer-drag 2）② drawerMinH 去掉 importPanelH 项 → 7 failed（layout 2 / drawer-drag 5）③ App 的 setDrawerDetent(next)→"high" → drawer-drag 5 failed；每次 git checkout -- … 后 git status --porcelain -- <文件> 为空
  C3 接线        src/App.tsx:104 去掉传入的 drawerDetent → 「从 2/3 档拖到实时高 233px…」1 failed / 7 skipped；复原后 status 空
  C4 静默路径    无新增失败/拒绝/跳过分支；Sheet 的 liveHeight 已夹在 0..maxHeight（有限数），resolveDrawerRelease 只返回 close / low / high
  C5 话术核对    src 下 grep CLOSE_THRESHOLD|onDragClose = 0 命中；mock.html sha256=1fd9dd36…a5c1 与 DESIGN.lock/任务书一致；check-alignment.ps1 --verify-refs exit 0；owner 门禁范围复跑 12 files / 131 tests，与其 §2.3 一致
  C6 复跑门禁    npx vitest run src/lib/layout.test.ts src/components/Sheet.test.tsx src/integration/drawer-drag.test.tsx src/integration/layout.test.tsx → 4 files / 57 tests passed，exit 0；npx tsc --noEmit exit 0（另复跑 owner 的 12 files / 131 tests 全过，exit 0）
  C7 真机截图    看过 design.png、after-default/-low/-closed、device-after-default/-low/-closed；那几张能证明默认 2/3、下档、关闭与上拖终态值；device-after-up-220.png 的像素是松手补间中段（阴影起点≈600 CSS），与其同 run JSON 的终态不一致，见 F2；我另在 emulator-5556 同一手势独立复测：100ms top=609.34，800ms 后 top=426.67 / sheetH=805 / stageH=355，终态正确（.dsh-tmp/drawer-snap/reviewer/reviewer-up-final.png、reviewer-up.json）
  D1 设计一致    分别打开 design.png 与 after-default.png（360×800、light）：顶栏高度、抽屉圆角、头部「段数·行数」、条目「展开」4 处既有差异，与 §2.4 一致，漏报 0；本支未改 TopBar/ResultHead/ResultList/圆角，下档/拖动为设计件未覆盖的新静止态
  C8 模块边界与抽象  本项目无层级规则；无新跨模块 import / reach-in；「扩接口」旧 CLOSE_THRESHOLD/onDragClose 已删、唯一调用点 App 已更新；阈值只在 resolveDrawerRelease、live 高夹取只在 liveHeightAt 各 1 处；无 any / 位置参数堆叠

F1(P3) .docs/tasks/drawer-snap.md:270 | repro: git diff --numstat 31d0518..HEAD -- src | 期望: 源文件写作 新增/删除（App +39/−6、Sheet +44/−18、layout +39/−4） | 实际: §2.1 写成 +33/−6、+26/−18、+35/−4（把各文件净增当成了新增行）；净增 +94、合计 +347/−82 本身正确 | 影响: 仅文档 diff 读数误导，不影响用户行为，不打回
F2(P3) .dsh-tmp/drawer-snap/evidence/device-after-up-220.png | repro: 字节探针读 x=20 的阴影起点 y=1200px（≈600 CSS）对 device-probe2.json「afterDragUp220.sheet.top=426.67」 | 期望: 终态截图与终态读数一致，或文件名/正文注明截于补间中 | 实际: 该图拍到松手补间中段（top≈609），与同 run 读数矛盾 | 影响: 仅证据可读性；产品终态经本审核者在 emulator-5556 复测正确，不打回

最重的一条：P0–P2 全为 0；两个 P3 均是文档/证据表述而非产品行为
修完回看：无阻断项；P3 只需改 §2.1 计数写法、替换或标注 device-after-up-220.png，不需复审
```

---

## §4 修复记录

<!-- owner 写。对每条 finding 的回应。 -->

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F1(P3) | §2.1 的源码 diff 计数改成「新增/删除」写法：App +39/−6、Sheet +44/−18、layout +39/−4（净增 +94；合计 +347/−82 不变） | —（仅文档） | — |
| F2(P3) | §2.4 截图清单下加注：device-after-up-220.png 截于松手补间中段（top≈609），不用于证明终态；终态以 device-probe2.json 的 afterDragUp220（426.67 / 805 / 355）与审核者同手势复测 reviewer-up-final.png / reviewer-up.json 为准 | —（仅证据说明） | — |

---

## §5 收尾

- 闸口记录：G1 通过（用户 2026-12-16T13:4x「批准9条」；方案 1 + 关闭阈值 15%）；G3 第 1 轮可合并（审核者 reviewer-drawer@2026-12-16T14:28+08:00；P0=0 / P1=0 / P2=0 / P3=2，已修，不需复审）。
- 裁定：无。越界申报已记 §2.5：源码净行 +94 在 +150 内；含测试重写全量净增 +265 超默认 150（T2，审核者未打回）；App.tsx 839→872 行（既有超阈值，仅动抽屉档位一类职责）。
- 合并：`46b903f9b398a6d699a599b8be56c0d4be62ada6`，`Review: reviewer-drawer@2026-12-16T14:28+08:00`
- 合并后门禁（2026-12-16 主干）：`npm test` → Test Files 39 passed (39) / Tests 319 passed (319)，exit 0；`npx tsc --noEmit` → exit 0；`npx playwright test` → 2 passed，exit 0；`cargo test --manifest-path src-tauri/Cargo.toml`（默认并行，全 target）→ exit 0。
- 验收：9/9 达成。
- 清理：worktree `git status --porcelain` 为空 → `git worktree remove F:\programing\ocr2_wt\drawer-snap` → `git branch -d task/drawer-snap`（`Deleted branch task/drawer-snap (was 0278d5b)`）；list 输出：

```
worktree F:/programing/ocr2
HEAD 46b903f9b398a6d699a599b8be56c0d4be62ada6
branch refs/heads/main
```

- 遗留：只实测 emulator-5556（Android 8.0 / WebView 69，视口 800×1280 CSS）与 Chrome 360×800 探针；360×800 且非 0 系统栏的组合视口未实测（owner 自审最薄弱处）；未在真机验证。均不阻塞验收，不单立队列项。

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：G5 已完成（合并 + 全量门禁 + 清理 + §5）
已批：ui-design-spec/DESIGN.lock 未变（sha256 1fd9dd36a9ce…）；验收 9 条用户 2026-12-16T13:4x 批准
未做：无
勿动：无
文档：.docs/tasks/drawer-snap.md §0–§5
```
