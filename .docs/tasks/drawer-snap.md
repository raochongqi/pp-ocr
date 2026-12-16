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

目标：竖屏看识别结果时，抽屉能在 1/3 高、2/3 高两档停靠、两档间随时拖动切换；松手时实时抽屉高不低于阈值就吸附回最近一档，低于阈值（候选：内容区高 × 15%）才关闭回选择器。结果弹出后，导入面板延迟移出屏幕，1/3 档不再露出它；关闭结果后导入面板回来。

追加用户原话（lead 逐字转达，2026-12-16）：

- 2026-12-16T11:27：「只有实时抽屉高 < 内容高/6（360×800 时 <133px，即从 2/3 下拉超过 400px）松手才关闭：回选择器、清空结果与勾选、保留图片。这一点是不是改为固定屏幕百分比比较好？其它口径2.这是个问题！建议结果弹出后延迟把导入面板移出屏幕，结果弹窗关闭后把导入面板弹回来。3.保留。4.默认2/3。」
- 2026-12-16T11:3x：「1.内容区，2.看owner怎么说，3.对」

（11:27 的 1 = 关闭阈值改固定百分比；2 = 1/3 档露导入面板；3 = 转屏保留档位；4 = 默认 2/3。11:3x 的 1 = 百分比基准取内容区高；2 = 导入面板移出的细节由 owner 定；3 = 确认转屏保留。）

### 1.1 需求（每条带来源）

- 竖屏结果态抽屉的停靠高度从固定一档改为两档：内容区高的 1/3 与 2/3；结果出现时默认仍为 2/3 档。 [→ 用户原话 2026-12-16T10:39]
- 松手不再以 60px 位移作为关闭条件：向下拖 60px 松手不得关闭结果窗口。 [→ 用户原话 2026-12-16T10:39]
- 关闭条件改为固定百分比阈值，基准 = 内容区高（百分比数值见 1.7 待拍板候选）；比例随内容区高缩放，不写死 px。 [→ 用户原话 2026-12-16T11:27] [→ 用户原话 2026-12-16T11:3x]
- 实时抽屉高低于该阈值松手才关闭：回选择器、清空结果与勾选、保留图片（同现行 T5）。 [→ 用户原话 2026-12-16T10:39] [→ 用户原话 2026-12-16T11:27]
- 不关闭时松手：在 1/3 与 2/3 两档中取最近的一档吸附，并列时取更高档（中点在内容区高 × 1/2）。 [→ 用户原话 2026-12-16T11:27「其它口径」]
- 两档之间可以互相拖动切换：从 2/3 档向下拖到 1/3 档附近松手停在 1/3 档；从 1/3 档向上拖回 2/3 档附近松手停在 2/3 档。 [→ 用户原话 2026-12-16T10:39]
- 结果弹出后延迟把导入面板移出屏幕；结果窗口关闭后把导入面板弹回来；结果态（含 1/3 档、拖动中）不得在图片区与抽屉之间露出导入面板的任何内容。 [→ 用户原话 2026-12-16T11:27]
- 拖动中抽屉上沿跟手（含从 1/3 档向上拖），取景区底边仍按已批公式 min(内容区高 − 实时抽屉高, 内容区高 − 导入面板实测高) 跟随与封顶；导入面板移出屏幕只做视觉位移，不改这个公式。 [→ 设计稿 §2.9]
- 拖动只位移抽屉；取景区与导入面板在流里的静止位置、薄垫层结构不变（导入面板在结果态的移出 / 回位是额外的一层 transform）。 [→ 用户原话 2026-12-13T20:20 第 3 条]
- 横屏与桌面（分栏形态）不受影响：没有抽屉、没有下拉手势，右栏「导入」页签照常可用（分栏的 import-slot 不移出）。 [→ 设计稿 §1.2]
- 结果态的其余既有行为不变：把手命中区（抽屉顶部 5μ 内）、把手可视条 26px、结果头部 / 列表 / 复制全部、Esc / 返回键回选择器、离开结果态后再进结果态从 2/3 档开始。 [→ 设计稿 §2.9]
- 在 1/3 档旋转到横屏再切回竖屏：保留 1/3 档。 [→ 用户原话 2026-12-16T11:3x「3.对」]
- 改前设计稿里三处「60px」口径（§2.9 第 177 / 178 行、§5.9 第 447 行、§7.4 第 534 行）以用户 2026-12-16T10:39 的原话为准；本支不回写 spec.md。 [→ 用户原话 2026-12-16T10:39]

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

设计件覆盖说明（不是需求）：`mock.html` 的九帧只含静止态（竖屏结果 = 2/3 档），不含 1/3 档、拖动 / 松手瞬间、结果态导入面板移出与回位。1/3 档的高度由用户原话「1/3，2/3」给出，内容仍是同一份（把手 → 结果头部 → 结果列表 → 复制全部）；导入面板的移出 / 回位由用户 2026-12-16T11:27 原话指定；时长沿用已批的 220ms ease-out（spec §4.2 A4），没有新的颜色 / 字体 / 间距 / 控件决策。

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
- **导入面板现在会露出**：360×800 无系统栏、导入面板实测高 368.81（`stage-geometry` §1.2）时：2/3 档取景区 218.67、抽屉顶 266.67、面板顶 431.19 → 被抽屉整块盖住；1/3 档取景区被封顶在 383.19（底边 431.19）、抽屉顶 533.33 → 431.19..533.33 的 102.14px 会露出导入面板（用户 2026-12-16T11:27「这是个问题！」）。
- **现有 220ms 补间**：`.docs/design/ui-design-spec/spec.md` §4.2 A4 的抽屉两段升起 220ms ease-out；`src/components/Sheet.tsx:137` `transition: height 220ms ease-out, transform 220ms ease-out`；`src/App.tsx:769` `height 220ms ease-out`。移出导入面板的时长候选沿用 220ms。

### 1.3 范围

- 文件所有权（文件级）：`src/lib/layout.ts`、`src/components/Sheet.tsx`、`src/App.tsx`、`src/lib/layout.test.ts`、`src/components/Sheet.test.tsx`、`src/integration/drawer-drag.test.tsx`、`.docs/tasks/drawer-snap.md`。
- 禁止触碰：`src/components/Stage.tsx`、`src/components/ImageZoom.tsx`、`src/theme.ts`、`src/components/TopBar.tsx`、`index.html`、`src-tauri/**`、`.docs/subagent-overlay.md`、`.docs/design/**`、`.docs/STATUS.md`、本任务以外的 `.docs/tasks/**`、`package.json` / `package-lock.json`。要动清单外第 4 个源码文件时停下报 lead。
- 预计时长：4 小时（含一次 Android debug 构建 / 安装到 emulator-5556 与真触摸探针、截图）。
- 影响面：`Sheet` 导出删 `CLOSE_THRESHOLD`；`SheetProps.onDragClose` 删除，新增 `onDragRelease(liveHeight: number)` 与 `maxHeight: number`；`layout.ts` 新增 `DrawerDetent`（`1 | 2`）、`resolveDrawerRelease(liveHeight, contentH)`、`LayoutInput.drawerDetent?`、`Layout.drawerMaxH`，`Layout.drawerH` 语义改为「当前档位静止高」（缺省仍是 2/3，旧断言不变）。竖屏 `import-slot` 加 `transform` / `transition` 样式（只动样式：不改布局流、不改 importPanelH 测量；分栏那个 `import-slot` 不动）。`src/App.tsx` 839 行、已超 600 行阈值，本次只碰「抽屉档位」一类职责（加 1 个 state + 1 个回调 + 传参），不新增第二类职责，不触发拆分；其余文件不接近阈值。触发重构条件：否；越过阈值：无。
- 历史已批：`src/lib/layout.ts`、`src/components/Sheet.tsx`、`src/App.tsx` 的抽屉口径来自 `ui-design-spec`（2/3 默认高、把手命中 5μ、拖动跟手、取景区占顶区 1/3）与 `stage-geometry`（取景区 min 公式与封顶，已合并）。**沿用**：2/3 默认档、把手命中区、拖动跟手、min 封顶公式。**推翻**：`ui-design-spec` §2.9 / §5.9 / §7.4 的「>60 关闭」阈值——依据用户 2026-12-16T10:39 原话；不回写 spec。

### 1.4 结构动作（宏观）

选中：**扩接口**，因为尺寸的唯一住处已经是 `computeLayout()`，这次在同一个模块加「档位」输入 / 输出与一条纯吸附规则，并把 `Sheet` 的对外契约从「超阈值回调关闭」换成「松手上报实时高度，落点由上层用纯函数算」；调用方只有 `App.tsx` 一处。

| 由谁吸收 | 什么时候 | 必须写出来 |
|---|---|---|
| **扩接口** | `Sheet` 的 `onDragClose` 无法表达「松手时落在哪一档」；`computeLayout` 的 `drawerH` 只有 2/3 一档 | 旧 → 新：`SheetProps.onDragClose: () => void` → `onDragRelease(liveHeight: number)`；新增 `maxHeight: number`（向上拖动上限，= `layout.drawerMaxH`）。`LayoutInput` 加 `drawerDetent?: 1 | 2`（缺省 2）；`Layout` 加 `drawerMaxH: number`。`Layout.drawerH` 仍存在，值随档位：`contentH × drawerDetent / 3`。全部调用点：`src/App.tsx:807`（唯一）；无兼容别名（仓库内无其它调用者，grep 见 1.2）|

**三件必答**：

1. **缝在哪**——下次改档位比例 / 吸附规则落在 `src/lib/layout.ts` 的 `computeLayout()` 与新增的 `resolveDrawerRelease()`；`Sheet` 只做手势与位移，不再带业务阈值。 导入面板在结果态的移出 / 回位只挂在 `src/App.tsx:791` 竖屏 `import-slot` 的 `transform` + `transition` 上，不改布局结构；取景区 min 公式不动（见 1.7 owner 提案）。
2. **公开符号怎么变**——删 `src/components/Sheet.tsx` 的 `CLOSE_THRESHOLD`、`SheetProps.onDragClose`；加 `SheetProps.onDragRelease`、`SheetProps.maxHeight`；加 `src/lib/layout.ts` 的 `DrawerDetent`、`resolveDrawerRelease()`、`LayoutInput.drawerDetent`、`Layout.drawerMaxH`；不改 `computeLayout()` 的返回字段名（`drawerH` / `stageH` 保留）。
3. **选「不建」的**——本支不选「不建」：新建独立模块 / hook 没有收益（规则只有一条，调用方两处：App 与 `resolveDrawerRelease`）。不做更彻底那档（把抽屉档位状态抽成 hook）的代价是 App 多一个 `useState` 与一个 `useCallback`，约 15 行。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | `layout.ts`：加 `DrawerDetent` / `LayoutInput.drawerDetent?` / `Layout.drawerMaxH` / `resolveDrawerRelease()`；`drawerH = contentH × drawerDetent / 3`（缺省 2） | `src/lib/layout.ts:41`、`:79`、`:124`、`:130` | — |
| 2 | `Sheet.tsx`：删 `CLOSE_THRESHOLD` 与 `onDragClose`；加 `maxHeight`、`onDragRelease`；`applyDrag` 双向夹在 [0, maxHeight] 并写 `translateY(startH − liveH)`；`onEnd` 上报夹后的 liveH，保留 rAF 清位移 / 报 null | `src/components/Sheet.tsx:5`、`:11`、`:51`、`:70`、`:77` | — |
| 3 | `App.tsx`：加 `drawerDetent` state（默认 2）传给 `computeLayout`；离开结果态复位为 2；`handleSheetRelease(liveH)`：`resolveDrawerRelease` → `"close"` 走 `reset()`，否则 `setDrawerDetent`；`<Sheet>` 改传 `maxHeight={layout.drawerMaxH}` 与 `onDragRelease` | `src/App.tsx:52`、`:87`、`:98`、`:109`、`:588`、`:807` | 1、2 |
| 4 | `App.tsx`：竖屏 `import-slot` 在 `screen === "result"` 时 `transform: translateY(100%)`、`transition: transform 220ms ease-out 220ms`；非结果态 `translateY(0)`、`transition: transform 220ms ease-out`（分栏的 `import-slot` 与 running 不动） | `src/App.tsx:791`–`:805` | 3 |

### 1.6 容易错忘漏的地方

- **旧口径的测试要改写**：`src/components/Sheet.test.tsx:31` 断言 `CLOSE_THRESHOLD === 60`、`:35`「下拉超过 60 收起」、`src/integration/drawer-drag.test.tsx:65` 的注释「松手 ≤ 60」都钉的是被用户推翻的旧口径；留着不改成新语义，会一边绿一边错。
- **只改关闭阈值、不放开向上拖**：`src/components/Sheet.tsx:75` 的 `Math.max(0, …)` 把向上位移夹成 0；不放开则到了 1/3 档回不去 2/3 档（3 档不闭环）。
- **拖动要同时夹上下限**：实时高夹在 `[0, drawerMaxH]`（不夹上限会把抽屉拖到高于 2/3；不夹下限会把抽屉拖出屏幕外，`transform` 与 `stageH` 对不上）。`src/lib/layout.ts:126` 只夹了送给 `stageH` 的 `dragH`，不夹 `Sheet` 的 `transform`。
- **松手清位移仍要等 rAF**：`src/components/Sheet.tsx:83`–`:90` 的注释说明同步清会撞在 `transition: none` 上（抽屉瞬回、取景区按 220ms 走，图片缩一下）；改 `onEnd` 时不能顺手把 `requestAnimationFrame` 去掉。
- **档位是内容高的比例，不是 px**：写死 266/533 会在 412×915 / 带 insets 的真机错；也会撞 `src/lib/style-guard.test.ts:10` 的 px 白名单。旋转 / insets 变化后要按新的 `contentH` 重算。
- **关闭后要复位档位**：`reset()` 回选择器后若不复位，下次识别的新结果会以 1/3 档出现；复位挂到 `src/App.tsx:109` 的 `screen !== "result"` effect 里，覆盖 Esc / 返回 / 下拉关闭 / 重跑所有离开路径。
- **导入面板移出只给竖屏那个 import-slot 加**：`src/App.tsx:747` 的 import-slot 是分栏右栏「导入」页签的内容，横屏 / 桌面不能把它移走；running 态（内容为 RunningBlock）也不动。
- **用 transform 不用 display:none / 卸载**：`translateY(100%)` 不改 clientHeight，`ResizeObserver` 仍量到 368.81 → `pickerStageH` 不变 → 已批的 min 公式与「永远到不了整屏」都保持。改成 display:none / 卸载会让 `importPanelH` 变 0、取景区一路长到整屏（owner 在 1.7 明确不选）。
- **延迟只挂在结果态**：`transition: transform 220ms ease-out 220ms` 只在 `screen === "result"` 时带 delay；进入结果前（picker / running）与回选择器后用无延迟的 220ms；初始挂载与旋转不能触发滑出。
- **位移后的可点性**：面板移出后整块在屏外，不得接点击；回选择器后必须恢复 `translateY(0)`、可见可点（验收 #8）。
- **1/3 档的 102px 是页面底色，不是导入面板**：360×800、导入面板 368.81 时 1/3 档取景区封顶 383.19、抽屉顶 533.33 → 中间 102.14px 只露 base 的底色；像素 / elementFromPoint 探针按这个判。
- **1/3 档内容是否仍可用要实测**：360×800 下 1/3 档高 266.67px，把手 26 + 结果头部 + 页脚后列表还剩多少、会不会挤坏，G2 用浏览器 / 模拟器探针确认；不预判、不预改布局。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 竖屏结果态默认抽屉高 = 内容区高 × 2/3（360×800 无系统栏 = 533px，误差 ≤1px），取景区 = 219px，与现状一致 | [→ 用户原话 2026-12-16T10:39] | `npx vitest run src/integration/layout.test.tsx` 断言 `data-sheet-h=533`、`data-stage-h=219`，exit 0 | vitest + jsdom；node_modules 已挂 | 用户 2026-12-16T11:27「4.默认2/3」 |
| 2 | 竖屏结果态从把手向下拖 60px 松手：结果窗口不关闭（`data-screen=result`），抽屉吸附回 2/3 档（`data-sheet-h=533`） | [→ 用户原话 2026-12-16T10:39] | `npx vitest run src/integration/drawer-drag.test.tsx` 中断言；emulator-5556 上真触摸同操作后 `data-screen=result` | vitest；模拟器 API 26 / WebView 69 在线、debug 包为本次提交 | 用户 2026-12-16T11:27「其它口径」 |
| 3 | 从 2/3 档向下拖到实时高 233px（360×800）松手：抽屉停在 1/3 档（`data-sheet-h=267`），仍为结果态 | [→ 用户原话 2026-12-16T10:39] | 同上；`npx vitest run src/integration/drawer-drag.test.tsx` | 同上 | 用户 2026-12-16T11:27「其它口径」 |
| 4 | 在 1/3 档从把手向上拖 150px 松手：抽屉回到 2/3 档（`data-sheet-h=533`），结果仍在 | [→ 用户原话 2026-12-16T10:39] | `npx vitest run src/integration/drawer-drag.test.tsx` | 同上 | 用户 2026-12-16T11:27「其它口径」 |
| 5 | 关闭阈值 = 内容区高 × 15%（待拍的候选值，基准内容区高已定）：360×800 时 < 120px；实时高 < 120px 松手（从 2/3 档下拉超过 413.33px）→ 回选择器 `data-screen=picker`，结果与勾选清空、图片保留；实时高 ≥ 120px 松手不关闭，按 #3 / #4 的最近档吸附（并列取高档） | [→ 用户原话 2026-12-16T11:27] [→ 用户原话 2026-12-16T11:3x] | `npx vitest run src/integration/drawer-drag.test.tsx`；emulator-5556 真触摸后读 `data-screen` | 同 #2；百分比取值按用户拍板代入 | 未拍板（数值见下） |
| 6 | 拖动中（含从 1/3 档向上拖）取景区按 `min(内容区高 − 实时抽屉高, 内容区高 − 导入面板实测高)` 跟随与封顶，误差 ≤1px；1/3 档静止时 360×800、导入面板 368.81 高 → 取景区 383.19px（`data-stage-h=383`），不因面板移出而变高 | [→ 设计稿 §2.9] | `npx vitest run src/integration/drawer-drag.test.tsx` + 浏览器探针（360×800，Android UA）读 `stage-slot` / `sheet` rect | vitest；Chrome；360×800 Android UA | owner 定·随本表批准（用户 2026-12-16T11:3x「2.看owner怎么说」授权） |
| 7 | 横屏 / 桌面（分栏形态）没有抽屉与下拉手势，布局读数不变；右栏「导入」页签照常可用、不被移出 | [→ 设计稿 §1.2] | `npx vitest run src/integration/layout.test.tsx` 通过 | vitest + jsdom | 用户 2026-12-16T11:27「其它口径」 |
| 8 | 竖屏进入结果态后延迟 220ms，导入面板以 220ms ease-out 向下移出屏幕（`translateY(100%)`）；结果态期间（1/3、2/3 档与拖动中）导入面板整块在屏外，1/3 档图片区下沿 431.19px 到抽屉上沿 533.33px 的 102.14px 只露页面底色（无导入面板文字 / 控件）；关闭结果回选择器后导入面板以 220ms ease-out 回到原位、可见可点 | [→ 用户原话 2026-12-16T11:27] | `npx vitest run src/integration/drawer-drag.test.tsx` 断言语义与样式；Chrome / emulator-5556 探针读 1/3 档时 `elementFromPoint` 在 431.19..533.33 区间命中底色不是导入面板，并各拍一张截图 | 同 #2；Chrome；360×800 Android UA | owner 定·随本表批准（用户 2026-12-16T11:3x「2.看owner怎么说」授权） |
| 9 | 1/3 档旋转到横屏再切回竖屏：仍停在 1/3 档（不跳回 2/3） | [→ 用户原话 2026-12-16T11:3x「3.对」] | `npx vitest run src/integration/drawer-drag.test.tsx`：setEnv 竖→横→竖后 `data-sheet-h=267` | vitest + jsdom | 用户 2026-12-16T11:3x「3.对」 |

**待用户拍板——#5 的百分比数值（基准已定：内容区高）**：

| 候选 | 阈值公式 | 360×800 阈值 | 从 2/3 档（533.33）要拖过多少才关闭 | 备注 |
|---|---|---|---|---|
| A（owner 推荐） | 内容区高 × 15% | 120px | 413.33px | 整数百分比好记，比原 1/6 稍严（更难误关） |
| B | 内容区高 × 1/6（16.67%） | 133.33px | 400px | 与上一轮「0 / 1/3 / 2/3 三档取最近」的分界完全一致 |
| C | 内容区高 × 10% | 80px | 453.33px | 更严，要拖得更靠底才关 |

不管选哪个值，其余口径不变：实时高 < 阈值 → 关闭；否则在 1/3、2/3 两档中取最近的一档，并列（实时高 = 内容区高 × 1/2）取更高的 2/3 档。

**owner 对「导入面板移出屏幕」的决定（用户 2026-12-16T11:3x「2.看owner怎么说」授权 owner 定；随本表请用户确认）**：

- 时机与动作（#8）：进入结果态后延迟 220ms，用 220ms ease-out 把导入面板向下平移自身高度（`translateY(100%)`）移出屏幕；结果态期间一直保持；关闭结果回选择器后用 220ms ease-out 回到 `translateY(0)`（无延迟）。220ms 与现有抽屉升起 / 取景区高度补间同拍（spec §4.2 A4、`src/App.tsx:769`、`src/components/Sheet.tsx:137`），不引入新时长常量。
- 取景区的高度口径**不改**（#6）：用户 2026-12-13T20:5x 已批「下拉时图片区封顶在内容区高 − 导入面板实测高，永远到不了整屏」。面板移出屏幕只是 transform，布局高度仍被测量（importPanelH = 368.81），所以 1/3 档取景区仍是 383.19px，图片区下沿到抽屉上沿之间 102.14px 是页面底色、不是导入面板。若让图片区继续长到贴住抽屉上沿（485.33px，把导入面板从 min 的第一个加数里拿掉），会推翻已批的「永远到不了整屏」，owner 不建议，需用户另行改口径。
- 只动竖屏 `import-slot`（`src/App.tsx:791`）；分栏的 `import-slot`（`src/App.tsx:747`）与 running 态不动。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md` §1.1 / §1.2 / §2.9 / §5.4 / §5.9 / §7.4（现行口径 + 被本次推翻的 60px）；`.docs/tasks/stage-geometry.md` §1.1 / §1.2（取景区 min 公式与封顶的由来）；`.docs/tasks/mobile-fixes.md`（抽屉跟手口径）；`.docs/subagent-overlay.md`（门禁、设备、已知陷阱）。
- 交付物：代码 3 个源文件 + 3 个测试文件（见 1.3）；任务文档 §2（改动清单 / 测试 / 门禁输出 / 自审 / 验收对照）；截图与探针记录放 `.dsh-tmp/drawer-snap/evidence/`（过程产物，不进 git）。


### 1.9 替代设计候选（2026-12-16T11:4x 起，等用户选；未选前 1.7 的对应条款暂缓）

用户 2026-12-16T11:4x 原话：「让我想想...越改越麻烦了...有没有什么两全其美的设计呢」

上一版任务书（延迟 220ms 移出导入面板 + 1/3 档留 102px 页面底色 + 保留 min 封顶）是用户觉得麻烦的那版；下面三个替代方向各自少拐一个弯。三案共同的动作：关闭阈值仍按用户 11:27 / 11:3x 的方向，从 60px 改成「内容区高 × 百分比」（具体数值仍见 1.7 的三选一）；默认 2/3 档、把手命中区、横屏 / 桌面不变、`ui-design-spec` 布局锁（mock.html sha、图标、配色）都不动。

**一眼对比（360×800 无系统栏：内容高 800、顶栏 48、body 752、导入面板实测高 368.81、选择器态图片区封顶 383.19）**

| | 方案 1 自适应下档 | 方案 2 结果态收起导入面板 | 方案 3 不要 1/3 档 |
|---|---|---|---|
| 抽屉停靠 | 2/3（533.33）+ 下档 368.81（≈46%） | 1/3（266.67）+ 2/3（533.33） | 只有 2/3（533.33） |
| 下档图片区高 | 383.19（min 公式允许的最大值） | 485.33（= body − 1/3 内容高） | —（没有下档） |
| 导入面板 | 原地不动，下档时刚好被抽屉盖住 | 结果态不显示；回选择器立刻回来 | 原地不动，2/3 档完全盖住 |
| 新增动画 | 无 | 无 | 无 |
| 动到的已批口径 | 「1/3」这个数（变 ≈46% 自适应） | 12-13 min 公式的结果态一项 + 「永远到不了整屏」 | 「3 档」→ 2 档 |
| 改代码量 | 小 | 小 | 最小 |

#### 方案 1「自适应下档：抽屉退到导入面板顶边」

- **抽屉**：两档停靠 —— 默认 2/3（533.33px）；下档高 = max(内容区高/3, 导入面板实测高)。360×800 时 = max(266.67, 368.81) = 368.81px（≈46% 内容高；导入面板实测高本身被 maxHeight 截在 2/3 内容高内）。松手吸附照 1.7 口径（最近一档、并列取高）；关闭阈值照 1.7 的百分比候选。
- **导入面板**：原地不动，不延迟、不动画。下档时抽屉上沿 = 图片区下沿 = 导入面板顶边 431.19px → 面板整块被抽屉盖住，不露。
- **图片区**：min 公式原样不动 —— 上档 218.67px；下档 = min(752 − 368.81, 383.19) = 383.19px（就是既有公式允许的最大值），底边贴抽屉上沿，无空带。
- **动到的已批口径**：只动「1/3」这个字面数值（下档不是 1/3，是随导入面板实测高变的自适应高度，360×800 约 46%）。12-13 的 min 公式不动、「永远到不了整屏」不动（最大 383.19）、默认 2/3 不动、布局锁不动、无新动画。
- **代价**：下档比 1/3 高，图片区最大 383.19px，比 1/3 设想值的 485.33px 少约 102px；下档高度随导入面板实测高变（换机型 / 文案会变）；**拖动越过下档继续往最底部拖（去关闭的那一段）时，抽屉已比导入面板矮，按 12-13 已认可的口径导入面板会重新露出来**（直到松手关闭）——如果连这一段也不想看到，选方案 2 或 3。

#### 方案 2「结果态收起导入面板，图片区一路贴到抽屉上沿」

- **抽屉**：1/3（266.67px）、2/3（533.33px）、底部关闭 —— 按已批三档；吸附 / 阈值照 1.7。
- **导入面板**：结果态不显示（不渲染 / 不占位），没有延迟、没有动画；松手关闭或 Esc / 返回回选择器后立刻回来。（把上一版的「延迟 220ms 移出 + 220ms 弹回」简化成「结果态就当你没有导入面板」。）
- **图片区**：结果态 = 内容区高 − 实时抽屉高 —— 2/3 档 218.67px（不变）、1/3 档 485.33px（底边贴抽屉上沿 533.33，无空带）、往底部拖时一路长到 752px。选择器 / 识别中仍按现行 min 公式。
- **动到的已批口径**：结果态的 min 公式去掉「内容区高 − 导入面板实测高」这一项（面板不在了，按实测高 0 算，min 只剩 body − 实时抽屉高）；随之「永远到不了整屏」失效 —— 拖到底时图片区 752px = 顶栏以下整屏，12-13 修过的「图片被放大到全屏」会回来（区别是这次底下没有导入面板）。3 档、默认 2/3、布局锁不动。
- **代价**：要用户明确撤回「永远到不了整屏」这条已批口径；好消息是 102px 空带与所有新动画都没有，1/3 的字面口径保留。

#### 方案 3「不加 1/3 档，只改关闭阈值（改动最小）」

- **抽屉**：仍只有 2/3 一档（默认、唯一）。下拉不到阈值松手回弹 2/3；低于阈值（内容区高 × 15% 候选）松手才关闭（回选择器、清结果与勾选、保留图片）。
- **导入面板**：原地不动、不隐藏、无动画 —— 2/3 档时抽屉顶 266.67px，导入面板顶 431.19px，整块被抽屉盖住，不会露。
- **图片区**：现状完全不动：2/3 档 218.67px，拖动中照 min 公式跟手、封顶 383.19px。
- **动到的已批口径**：撤掉「3 档」里的 1/3 档（变 2 档：2/3 + 关闭）；12-13 的 min 公式与「永远到不了整屏」都不动，默认 2/3 不动，布局锁不动；转屏保留 1/3 档的问题消失。
- **代价**：没有「把抽屉缩到 1/3 看更大图片」这一档，用户 10:39 的「3 档」要缩成 2 档；换来的是改动最小（只换关闭阈值这一处 + 对应测试）、零新状态、零新动画、零新布局口径 —— 最初「60px 就关、难用」的痛点照样解决。

**选型建议**：要字面三档又要图区贴边、不露面板 → 方案 2（代价是重开「整屏」口径）；三档里下档可以不是 1/3 → 方案 1（代价是越过下档拖到底那一段仍会露面板）；最想要省事、不改任何旧口径 → 方案 3（代价是去掉 1/3 档）。三案都能同时满足「60px 不再关 / 关得更难误触」，且在停靠档位上不露导入面板（方案 1 拖到底那一段除外）。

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
- 设计件渲染：`F:/programing/ocr2_wt/drawer-snap/.dsh-tmp/drawer-snap/evidence/design.png`
- 实现：`F:/programing/ocr2_wt/drawer-snap/.dsh-tmp/drawer-snap/evidence/after-<state>.png`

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
文档：.docs/tasks/drawer-snap.md §0–§5
```
