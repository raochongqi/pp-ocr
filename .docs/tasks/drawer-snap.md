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

目标：竖屏看识别结果时，抽屉能在 1/3 高、2/3 高两档停靠；向下拖 60px 松手不再把结果收掉，只有把抽屉拖到屏幕底部（更靠近底部那一档）才关闭回选择器。

### 1.1 需求（每条带来源）

- 竖屏结果态抽屉的停靠高度从固定一档改为两档：内容区高的 1/3 与 2/3；结果出现时默认仍为 2/3 档。 [→ 用户原话 2026-12-16T10:39]
- 松手不再以 60px 位移作为关闭条件：向下拖 60px 松手不得关闭结果窗口。 [→ 用户原话 2026-12-16T10:39]
- 抽屉只有被拖到屏幕底部才关闭；关闭即回选择器（清结果与勾选、保留图片，同现行 T5）。 [→ 用户原话 2026-12-16T10:39]
- 两档之间可以互相拖动切换：从 2/3 档向下拖到 1/3 档附近松手停在 1/3 档；从 1/3 档向上拖回 2/3 档附近松手停在 2/3 档。 [→ 用户原话 2026-12-16T10:39]
- 拖动中抽屉上沿跟手（含从 1/3 档向上拖），取景区底边仍按已批公式 min(内容区高 − 实时抽屉高, 内容区高 − 导入面板实测高) 跟随与封顶。 [→ 设计稿 §2.9]
- 拖动只位移抽屉；取景区与导入面板的静止位置、薄垫层结构不变。 [→ 用户原话 2026-12-13T20:20 第 3 条]
- 横屏与桌面（分栏形态）不受影响：没有抽屉、没有下拉手势。 [→ 设计稿 §1.2]
- 结果态的其余既有行为不变：把手命中区（抽屉顶部 5μ 内）、把手可视条 26px、结果头部 / 列表 / 复制全部、Esc / 返回键回选择器、离开结果态后再进结果态从 2/3 档开始。 [→ 设计稿 §2.9]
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

设计件覆盖说明（不是需求）：`mock.html` 的九帧只含静止态（竖屏结果 = 2/3 档），不含 1/3 档与拖动 / 松手瞬间。1/3 档的高度由用户原话「1/3，2/3」给出，内容仍是同一份（把手 → 结果头部 → 结果列表 → 复制全部），没有新的颜色 / 字体 / 间距 / 控件决策；取景区高沿用已批公式。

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

### 1.3 范围

- 文件所有权（文件级）：`src/lib/layout.ts`、`src/components/Sheet.tsx`、`src/App.tsx`、`src/lib/layout.test.ts`、`src/components/Sheet.test.tsx`、`src/integration/drawer-drag.test.tsx`、`.docs/tasks/drawer-snap.md`。
- 禁止触碰：`src/components/Stage.tsx`、`src/components/ImageZoom.tsx`、`src/theme.ts`、`src/components/TopBar.tsx`、`index.html`、`src-tauri/**`、`.docs/subagent-overlay.md`、`.docs/design/**`、`.docs/STATUS.md`、本任务以外的 `.docs/tasks/**`、`package.json` / `package-lock.json`。要动清单外第 4 个源码文件时停下报 lead。
- 预计时长：3.5 小时（含一次 Android debug 构建 / 安装到 emulator-5556 与真触摸探针、截图）。
- 影响面：`Sheet` 导出删 `CLOSE_THRESHOLD`；`SheetProps.onDragClose` 删除，新增 `onDragRelease(liveHeight: number)` 与 `maxHeight: number`；`layout.ts` 新增 `DrawerDetent`（`1 | 2`）、`resolveDrawerRelease(liveHeight, contentH)`、`LayoutInput.drawerDetent?`、`Layout.drawerMaxH`，`Layout.drawerH` 语义改为「当前档位静止高」（缺省仍是 2/3，旧断言不变）。`src/App.tsx` 839 行、已超 600 行阈值，本次只碰「抽屉档位」一类职责（加 1 个 state + 1 个回调 + 传参），不新增第二类职责，不触发拆分；其余文件不接近阈值。触发重构条件：否；越过阈值：无。
- 历史已批：`src/lib/layout.ts`、`src/components/Sheet.tsx`、`src/App.tsx` 的抽屉口径来自 `ui-design-spec`（2/3 默认高、把手命中 5μ、拖动跟手、取景区占顶区 1/3）与 `stage-geometry`（取景区 min 公式与封顶，已合并）。**沿用**：2/3 默认档、把手命中区、拖动跟手、min 封顶公式。**推翻**：`ui-design-spec` §2.9 / §5.9 / §7.4 的「>60 关闭」阈值——依据用户 2026-12-16T10:39 原话；不回写 spec。

### 1.4 结构动作（宏观）

选中：**扩接口**，因为尺寸的唯一住处已经是 `computeLayout()`，这次在同一个模块加「档位」输入 / 输出与一条纯吸附规则，并把 `Sheet` 的对外契约从「超阈值回调关闭」换成「松手上报实时高度，落点由上层用纯函数算」；调用方只有 `App.tsx` 一处。

| 由谁吸收 | 什么时候 | 必须写出来 |
|---|---|---|
| **扩接口** | `Sheet` 的 `onDragClose` 无法表达「松手时落在哪一档」；`computeLayout` 的 `drawerH` 只有 2/3 一档 | 旧 → 新：`SheetProps.onDragClose: () => void` → `onDragRelease(liveHeight: number)`；新增 `maxHeight: number`（向上拖动上限，= `layout.drawerMaxH`）。`LayoutInput` 加 `drawerDetent?: 1 | 2`（缺省 2）；`Layout` 加 `drawerMaxH: number`。`Layout.drawerH` 仍存在，值随档位：`contentH × drawerDetent / 3`。全部调用点：`src/App.tsx:807`（唯一）；无兼容别名（仓库内无其它调用者，grep 见 1.2）|

**三件必答**：

1. **缝在哪**——下次改档位比例 / 吸附规则落在 `src/lib/layout.ts` 的 `computeLayout()` 与新增的 `resolveDrawerRelease()`；`Sheet` 只做手势与位移，不再带业务阈值。
2. **公开符号怎么变**——删 `src/components/Sheet.tsx` 的 `CLOSE_THRESHOLD`、`SheetProps.onDragClose`；加 `SheetProps.onDragRelease`、`SheetProps.maxHeight`；加 `src/lib/layout.ts` 的 `DrawerDetent`、`resolveDrawerRelease()`、`LayoutInput.drawerDetent`、`Layout.drawerMaxH`；不改 `computeLayout()` 的返回字段名（`drawerH` / `stageH` 保留）。
3. **选「不建」的**——本支不选「不建」：新建独立模块 / hook 没有收益（规则只有一条，调用方两处：App 与 `resolveDrawerRelease`）。不做更彻底那档（把抽屉档位状态抽成 hook）的代价是 App 多一个 `useState` 与一个 `useCallback`，约 15 行。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | `layout.ts`：加 `DrawerDetent` / `LayoutInput.drawerDetent?` / `Layout.drawerMaxH` / `resolveDrawerRelease()`；`drawerH = contentH × drawerDetent / 3`（缺省 2） | `src/lib/layout.ts:41`、`:79`、`:124`、`:130` | — |
| 2 | `Sheet.tsx`：删 `CLOSE_THRESHOLD` 与 `onDragClose`；加 `maxHeight`、`onDragRelease`；`applyDrag` 双向夹在 [0, maxHeight] 并写 `translateY(startH − liveH)`；`onEnd` 上报夹后的 liveH，保留 rAF 清位移 / 报 null | `src/components/Sheet.tsx:5`、`:11`、`:51`、`:70`、`:77` | — |
| 3 | `App.tsx`：加 `drawerDetent` state（默认 2）传给 `computeLayout`；离开结果态复位为 2；`handleSheetRelease(liveH)`：`resolveDrawerRelease` → `"close"` 走 `reset()`，否则 `setDrawerDetent`；`<Sheet>` 改传 `maxHeight={layout.drawerMaxH}` 与 `onDragRelease` | `src/App.tsx:52`、`:87`、`:98`、`:109`、`:588`、`:807` | 1、2 |

### 1.6 容易错忘漏的地方

- **旧口径的测试要改写**：`src/components/Sheet.test.tsx:31` 断言 `CLOSE_THRESHOLD === 60`、`:35`「下拉超过 60 收起」、`src/integration/drawer-drag.test.tsx:65` 的注释「松手 ≤ 60」都钉的是被用户推翻的旧口径；留着不改成新语义，会一边绿一边错。
- **只改关闭阈值、不放开向上拖**：`src/components/Sheet.tsx:75` 的 `Math.max(0, …)` 把向上位移夹成 0；不放开则到了 1/3 档回不去 2/3 档（3 档不闭环）。
- **拖动要同时夹上下限**：实时高夹在 `[0, drawerMaxH]`（不夹上限会把抽屉拖到高于 2/3；不夹下限会把抽屉拖出屏幕外，`transform` 与 `stageH` 对不上）。`src/lib/layout.ts:126` 只夹了送给 `stageH` 的 `dragH`，不夹 `Sheet` 的 `transform`。
- **松手清位移仍要等 rAF**：`src/components/Sheet.tsx:83`–`:90` 的注释说明同步清会撞在 `transition: none` 上（抽屉瞬回、取景区按 220ms 走，图片缩一下）；改 `onEnd` 时不能顺手把 `requestAnimationFrame` 去掉。
- **档位是内容高的比例，不是 px**：写死 266/533 会在 412×915 / 带 insets 的真机错；也会撞 `src/lib/style-guard.test.ts:10` 的 px 白名单。旋转 / insets 变化后要按新的 `contentH` 重算。
- **关闭后要复位档位**：`reset()` 回选择器后若不复位，下次识别的新结果会以 1/3 档出现；复位挂到 `src/App.tsx:109` 的 `screen !== "result"` effect 里，覆盖 Esc / 返回 / 下拉关闭 / 重跑所有离开路径。
- **1/3 档下导入面板可能露出来**：按既有 min 公式，`importPanelH > contentH/3` 时取景区先封顶、抽屉上沿与图片区下沿之间会露出部分导入面板（360×800 无系统栏约 `102.14px`：485.33 − 383.19）；这是用户 2026-12-13T20:5x 已认可的公式结果，不是缺陷（见 1.7 待裁定第 2 条）。
- **1/3 档内容是否仍可用要实测**：360×800 下 1/3 档高 266.67px，把手 26 + 结果头部 + 页脚后列表还剩多少、会不会挤坏，G2 用浏览器 / 模拟器探针确认；不预判、不预改布局。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 竖屏结果态默认抽屉高 = 内容区高 × 2/3（360×800 无系统栏 = 533px，误差 ≤1px），取景区 = 219px，与现状一致 | [→ 用户原话 2026-12-16T10:39] | `npx vitest run src/integration/layout.test.tsx` 断言 `data-sheet-h=533`、`data-stage-h=219`，exit 0 | vitest + jsdom；node_modules 已挂 | 未拍板 |
| 2 | 竖屏结果态从把手向下拖 60px 松手：结果窗口不关闭（`data-screen=result`），抽屉吸附回 2/3 档（`data-sheet-h=533`） | [→ 用户原话 2026-12-16T10:39] | `npx vitest run src/integration/drawer-drag.test.tsx` 中断言；emulator-5556 上真触摸同操作后 `data-screen=result` | vitest；模拟器 API 26 / WebView 69 在线、debug 包为本次提交 | 未拍板 |
| 3 | 从 2/3 档向下拖到实时高 233px（360×800）松手：抽屉停在 1/3 档（`data-sheet-h=267`），仍为结果态，取景区按公式（无面板 485px / 面板 367px 时 385px） | [→ 用户原话 2026-12-16T10:39] | 同上；`npx vitest run src/integration/drawer-drag.test.tsx` | 同上 | 未拍板 |
| 4 | 在 1/3 档从把手向上拖 150px 松手：抽屉回到 2/3 档（`data-sheet-h=533`），结果仍在 | [→ 用户原话 2026-12-16T10:39] | `npx vitest run src/integration/drawer-drag.test.tsx` | 同上 | 未拍板 |
| 5 | 只有拖到最靠近底部的一档（实时抽屉高 < 内容区高/6；360×800 时 < 133px，即从 2/3 档下拉超过 400px）松手才关闭：回选择器 `data-screen=picker`，结果与勾选清空、图片保留 | [→ 用户原话 2026-12-16T10:39] | `npx vitest run src/integration/drawer-drag.test.tsx`；emulator-5556 真触摸后读 `data-screen` | 同 #2 | 未拍板 |
| 6 | 拖动中（含从 1/3 档向上拖）取景区按 `min(内容区高 − 实时抽屉高, 内容区高 − 导入面板实测高)` 跟随与封顶，误差 ≤1px | [→ 设计稿 §2.9] | `npx vitest run src/integration/drawer-drag.test.tsx` + 浏览器探针（360×800，Android UA）读 `stage-slot` / `sheet` rect | vitest；Chrome；360×800 Android UA | 未拍板 |
| 7 | 横屏 / 桌面（分栏形态）没有抽屉与下拉手势，布局读数不变 | [→ 设计稿 §1.2] | `npx vitest run src/integration/layout.test.tsx` 通过 | vitest + jsdom | 未拍板 |

**待用户裁定（§1.7 的取值前提，未定前不写代码）**：

1. 「三档」的吸附与关闭边界：#2–#5 的候选是按「松手时实时抽屉高与 0（屏幕底部 / 关闭）、1/3、2/3 三档比，取最近的一档；并列取更高档」算的——于是只有实时高 < 1/6 内容高才关闭（#5 的数字）。另一种更严的读法是「必须拖到实时高 = 0（完全拖到底）才关闭，否则一律回 1/3 / 2/3」。选哪种？
2. 1/3 档下按既有 formula，导入面板比 1/3 档高时会在图片区下沿与抽屉上沿之间露出（360×800 无系统栏约 102px）。接受吗？
3. 在 1/3 档旋转到横屏再切回竖屏：候选是保留 1/3 档；也可选回到默认 2/3 档。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md` §1.1 / §1.2 / §2.9 / §5.4 / §5.9 / §7.4（现行口径 + 被本次推翻的 60px）；`.docs/tasks/stage-geometry.md` §1.1 / §1.2（取景区 min 公式与封顶的由来）；`.docs/tasks/mobile-fixes.md`（抽屉跟手口径）；`.docs/subagent-overlay.md`（门禁、设备、已知陷阱）。
- 交付物：代码 3 个源文件 + 3 个测试文件（见 1.3）；任务文档 §2（改动清单 / 测试 / 门禁输出 / 自审 / 验收对照）；截图与探针记录放 `.dsh-tmp/drawer-snap/evidence/`（过程产物，不进 git）。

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
