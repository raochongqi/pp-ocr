# 任务文档：stage-geometry

状态：进行中
分支：`task/stage-geometry`
worktree：`F:/programing/ocr2_wt/stage-geometry`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：stage-geometry」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-12-13T20:20）：
「你是当前对话的lead，派出任务：1.修复“离线”指示灯在昼间模式和蓝色背景融为一体看不见的问题；2.修复结果抽屉下拉时，图片能被放大到全屏的问题。（规划中我明确给出了图片区高度计算方式，但是还是违反了），3.修复快速下拉结果抽屉时，从图片区和结果抽屉能看到选图区的问题（这表明选图区压根没按照我的要求固定在底部，阳奉阴违），4.调整夜间模式配色，解决夜间模式对比度过高到刺眼的问题。5.解决页面可以右键、可以缩放的问题，6.为图片区提供双指或滚轮放大，便于查看框线，7.调整小屏占比手机下横屏的溢出屏幕的问题（自适应ui）。真机已连接，可调试。」

用户原话（2026-12-13T20:21）：
「status.md含有大量过时内容，仅供参考」

作品件：无（用户口头描述；真机可复现）

本任务范围＝上面原话第 2、3、7 条（只按条号取，不改写）。

完成判据：「原话第 2、3、7 条所述现象在真机上不再出现」——第 2 条的“图片区高度计算方式”以 `.docs/design/ui-design-spec/spec.md` §1.1 / §5.4 已写死的公式为准（用户原话『规划中我明确给出了图片区高度计算方式，但是还是违反了』）；每条怎么判（数值、截图、探针）由 owner 在 §1.7 提，用户拍板。

环境：真机已连接（lead 2026-12-13T20:24 实测 `adb devices -l`）

```
3460316519002W0  product:PD2157 model:V2157A   device:PD2157   （vivo 真机）
emulator-5554    product:sdk_gphone_x86_64    model:Android_SDK_built_for_x86_64
emulator-5556    product:sdk_gphone64_x86_64  model:sdk_gphone64_x86_64
```

设备分配：本支用 `3460316519002W0`（真机；第 7 条就是小屏真机横屏）。另两支同时在跑（stage-geometry / theme-contrast / zoom-input），不可占用别人那台；掉线或被清空时先报 lead，不许抢设备。

`.docs/STATUS.md` 含大量过时内容，只作背景，不作事实依据（见上面 20:21 原话）。
```

追加原话（2026-12-13T20:27，用户就第 2 条的公式再发一条；用户点名「搜 min 能从文档查到」）：

```
「我明确说过，图片区的高度是min(100-导入区，100-结果区），你搜min应该能从文档中查到」

用户在 `.docs/tasks/ui-design-spec.md:50` 的原话（字面）：
「A不对，现有设计是图的高度是自动min(100-选图区高度，100-抽屉高度），而不是把图片放在背后」
```

同一式子在本仓的落盘位置（owner 自行核实，不是需求）：`.docs/design/ui-design-spec/spec.md` §1.1、§5.4；`.docs/tasks/ui-design-spec.md:178-186`。

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 改的是用户可见行为（抽屉拖动时图片区是否变大、选图区是否露出、横屏内容是否被挤出屏幕），动 4 个源码文件 + 3 个测试文件，无新依赖、无选型。跳过：I0 调研者（自己跑探针，见 1.2）；G1 外观变体（沿用已批设计稿，本次没有新的外观决策，见 1.1 外观行）。

目标：真机上下拉结果抽屉时，图片保持原来的大小、不再被放大，图片区与抽屉之间也不会露出选图区；手机横屏时右栏内容不再被挤出屏幕，超出的部分在栏内滚动。

### 1.1 需求（每条带来源）

- 竖屏结果态：图片区（取景区）高 = min(内容区高 − 导入面板实测高, 内容区高 − 抽屉高)；这个值在静止时与拖动中都成立。 [→ 用户原话 2026-12-13T20:27]
- 结果抽屉下拉过程中的任何时刻（含快速拖动），图片区高都不随抽屉位移变化；2026-12-13 上一版「取景区底边贴住抽屉上沿」的口径作废。 [→ 用户原话 2026-12-13T20:20 第 2 条]
- 图片按 contain 适配图片区高（四周留 16 内边距，只缩不放），所以图片区高不变 ⇒ 拖动中图片的渲染尺寸不变。 [→ 设计稿 §2.2]
- 竖屏结果态下拉抽屉的整个过程中，屏幕上不得出现选图区（导入面板）的任何像素，包括过渡与快速拖动时的每一帧。 [→ 用户原话 2026-12-13T20:20 第 3 条]
- 选图区在结果态位置固定：钉在图片区下沿、被抽屉盖住，拖动只位移抽屉本身，导入面板的位置全程不变。 [→ 设计稿 §2.9]
- 下拉手势的阈值与结果保持不变：下拉 ≤60 回弹到静止位，>60 回选择器（清结果、留图）。 [→ 设计稿 §2.9]
- 手机横屏（分栏形态）时任何控件都不得落在视口外且不可达：右栏页签内容超出可用高度时在栏内滚动，不裁切、不丢失。 [→ 用户原话 2026-12-13T20:20 第 7 条]
- 横屏与竖屏都不出现横向滚动。 [→ 用户原话 2026-12-13T20:20 第 7 条]
- 改动不得让已批样张的既有画面退化：竖屏结果态与横屏结果态在静止时与改动前同视口读数一致（图片区高、抽屉高、右栏宽）。 [→ 设计稿 mock.html]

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

设计件覆盖说明（不是需求）：`mock.html` 的九个帧不含「抽屉被拖到中间」这一瞬态；该瞬态的数值由 1.1 第 1 条与 §1.1 / §5.4 的式子唯一确定，不属于新的外观决策。

#### 建议·待批（不进执行范围）

- 下拉时在图片区底边给一条 1px 分隔线或阴影，明示「图片区到此为止、下面是抽屉」。改完下拉露出的是一块与页面同色的空白，可能被读成图片被截断。
- 横屏矮屏把导入入口行高从 74 压到 56，少滚一次。74 是设计稿 §5.9 的 px 常量，改它需要用户裁定。

### 1.2 事实核对

量法：`.dsh-tmp/stage-geometry/probe-before*.mjs`，Playwright + 系统 Chrome，视口 360×800 / 800×360、DPR 1、Android UA，抽屉用 CDP `Input.dispatchTouchEvent` 真触摸从抽屉上沿起拖。浏览器里 insets 为 0，所以数字是「无系统栏」这一档；真机读数在 G2 补（1.7 的前提里写明了）。

- **拖动中图片区跟着长（第 2 条的现象）**：dy = 0 / 120 / 240 / 360 / 480 时，图片区高 218.66 / 338.66 / 458.66 / 578.66 / 698.66，图片渲染尺寸 132×187 / 217×307 / 301×427 / 328×465 / 328×465（`.dsh-tmp/stage-geometry/probe-before4.mjs` 输出）。
- **静止态符合公式，拖动态违背公式**：内容区 752、导入面板 368.81、抽屉 533.33 ⇒ min(752−368.81, 752−533.33) = min(383.19, 218.67) = 218.67，与实测图片区 218.66 差 0.01；dy=240 时公式仍是 218.67，实测已是 458.66。
- **选图区在拖动中被露出来（第 3 条的现象）**：`.dsh-tmp/stage-geometry/probe-before2.mjs` 在页内 `touchmove` 监听里同帧采样 8 次，[图片区底边, 抽屉顶边] 的缝恒为 30.02px（每次移动 30px），`document.elementFromPoint` 在缝里命中导入面板的行与分隔线（`P` / `SPAN` / `HR`）；下一次 rAF 采样仍是 30.02，说明这一帧里就看得见。
- **露出原因（代码事实）**：抽屉位移由 `src/components/Sheet.tsx:53` 直接写 `transform`，图片区高走 React 状态（`src/App.tsx:100` → `src/lib/layout.ts:130`），两者相差一次提交；位移越大、拖得越快，露出的缝越宽。
- **结果态没有独立的底层遮罩**：导入面板在结果态绝对定位钉在 `top: stageRestH`（`src/App.tsx:781`），遮住它的只有图片区自己（`src/App.tsx:747`，`zIndex: 1`）。图片区一旦不跟着长，缝里就是面板。
- **横屏右栏溢出（第 7 条的现象，800×360）**：导入页签 `import-slot` 的 rect 76…444.81（高 368.81），视口高 360；`overflowY` = `visible`，`scrollHeight` = `clientHeight` = 369，提示行底边 443.81 → 84.81px 落在屏幕外且滚不到。对照：结果页签的列表本来就在内部滚动（client 170 / scroll 820，`src/components/ResultList.tsx:49`）。
- **横屏设置浮层不溢出**：同视口 settings rect 56…230.03（高 174），在视口内 —— 不是本条的缺陷，不在改动范围。
- **门禁基线（改前）**：`npm test` → `Test Files 35 passed (35) / Tests 257 passed (257)`，exit 0；`npx tsc --noEmit` → 无输出，exit 0。
- **分支基线**：HEAD `a4d9ae7`（lead 追加原话），merge-base main = `f7ab7b3`。
- **设计锁**：`.docs/design/ui-design-spec/mock.html` 的 sha256 = `1fd9dd36a9ceff61a7a8358b6ddb16f4005278574dd350dd1855b5b5cb21a5c1`，与同目录 `DESIGN.lock` 一致（`Get-FileHash` 实测）。

### 1.3 范围

- 文件所有权（文件级）：`src/lib/layout.ts`、`src/lib/layout.test.ts`、`src/App.tsx`、`src/components/Sheet.tsx`、`src/integration/drawer-drag.test.tsx`、`src/integration/layout.test.tsx`、`.docs/tasks/stage-geometry.md`。
- 禁止触碰：`src/components/Stage.tsx`（另两支的重叠热区，本支不需要改它）、`src/theme.ts`、`src/components/TopBar.tsx`、`index.html`、`src-tauri/**`、`src/lib/theme-mode.ts`、`.docs/subagent-overlay.md`、本任务以外的 `.docs/**`。要动第 8 个文件时停下报 lead。
- 预计时长：4 小时（含一次 android debug 构建约 20 分钟与真机探针）。
- 影响面：删掉 3 个公开成员（`LayoutInput.dragDrawerH`、`Layout.basePad`、`SheetProps.onDragHeight`），`Layout.stageH` 语义收窄为「按公式算的图片区高」；新增一个 DOM 标记 `stage-cover`（不是导出）。文件不会显著变长；触发重构条件：否；越过阈值：无。
- 历史已批：`src/lib/layout.ts`、`src/App.tsx`、`src/components/Sheet.tsx` 里「拖动时取景区跟随抽屉上沿」来自 `mobile-fixes`（已合并 `e192a5a`，用户 2026-12-13T17:4x 拍板其 §2.8 第 3、4 条）。本支**推翻**第 3 条（取景区底边 == 抽屉上沿）：用户 2026-12-13T20:20 第 2、3 条与 20:27 的式子要求图片区高恒定、选图区全程不露出；第 4 条（导入面板位置不动）保留并加强。这条推翻来自用户的更晚原话，不是 owner 的主张，报告里单独点出请 lead 转用户确认。

### 1.4 结构动作（宏观）

选中：**已有接口吸收**，因为尺寸的唯一住处已经是 `computeLayout()`，这次改的是同一条式子（`min(内容区 − 导入面板, 内容区 − 抽屉)`）的口径，不是新抽象；不做更彻底那档（把「结果态底层结构」抽成独立组件）的代价是：下次再动抽屉/图片区的配合还得改 App 的同一段 JSX，一次约 20 行。

**三件必答**：

1. **缝在哪**——`src/lib/layout.ts` 的 `computeLayout()`（结果态 `stageH` 改为 `min(pickerStageH, stageRestH)`，不再读拖动高）；「抽屉跟手」只留在 `src/components/Sheet.tsx` 的 `transform`，不再回流进布局。
2. **公开符号怎么变**——删 `LayoutInput.dragDrawerH`（唯一调用点 `src/App.tsx:100`）、删 `Layout.basePad`（唯一消费点 `src/App.tsx:734` 的 `padding-bottom`）、删 `SheetProps.onDragHeight`（唯一调用点 `src/App.tsx:788`）；`Layout.stageH` / `Layout.stageRestH` 变成同一个值。新增：无导出；新增 DOM `data-testid="stage-cover"` 与 `data-cover-top`。
3. **选「不建」的**——不选。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | `computeLayout()`：结果态 `stageH = min(pickerStageH, stageRestH)`；删 `dragDrawerH` 入参与 `basePad` 字段 | `src/lib/layout.ts:83`、`:130`、`:133` | — |
| 2 | `App`：结果态多渲染一层 `stage-cover`（`top: stageH` → `bottom: 0`、`zIndex: 1`、`background.default`），作为图片区与抽屉之间的不透明底层；删 `dragDrawerH` 状态、删 `base` 的 `padding-bottom` | `src/App.tsx:85`、`:734`、`:747` | 1 |
| 3 | `Sheet`：删 `onDragHeight` 上报（保留位移、rAF 回弹与 Esc 清位移） | `src/components/Sheet.tsx:17`、`:54`、`:89` | 2 |
| 4 | `App` 分栏分支：`import-slot` 在分栏形态下 `flex: 1` / `minHeight: 0` / `overflowY: auto`，让导入页签在矮屏里滚动而不是溢出 | `src/App.tsx:768` | — |
| 5 | 测试：改 `layout.test.ts` 的拖动用例（改为「拖动中图片区高不变」）、重写 `drawer-drag.test.tsx`（图片区高恒定 + 覆盖层在 + 抽屉仍可拖/回弹）、补分栏溢出用例 | `src/lib/layout.test.ts:61`、`src/integration/drawer-drag.test.tsx:26`、`src/integration/layout.test.tsx:116` | 1–4 |
| 6 | 真机验证：补 icons / jniLibs(arm64) / mipmap → `npm run tauri android build -- --debug --target aarch64` → 装包 → CDP 探针（竖屏 5 个拖动位置 + 横屏滚动）+ 截图 | 构建产物、`.dsh-tmp/stage-geometry/` | 1–5 |

### 1.6 容易错忘漏的地方（≥3）

- **覆盖层压错层**：`stage-cover` 的 z-index 必须小于抽屉（2）且大于导入面板（0）。给大了会盖掉抽屉顶边的阴影，给小了等于没加，缝照样露。判据：拖动中抽屉顶边阴影仍可见（截图），且缝里的 `elementFromPoint` 命中 `stage-cover`。
- **分栏形态不能有覆盖层**：横屏/桌面没有抽屉，误加会把取景区下半截涂成底色。判据：横屏结果态取景区仍吃满整列（`stage` 的 rect 高度 == `content` 的高度）。
- **Esc 打断拖动**（`mobile-fixes` F2 修过）：删拖动高状态时，别把「离开结果态就清 Sheet 的 transform」那条 effect 一起删掉，否则拖动中按返回、再进结果态时抽屉会停在偏下的位置。
- **导入面板实测高会被分栏形态污染**：分栏下 `import-slot` 变可滚动后 `clientHeight` 是可视高而不是内容高；切回竖屏必须按新挂载的盒子重新量（现有 effect 已经按节点重接，别改成只在挂载时量一次）。
- **写死 px 的守卫**：新增样式里不能出现 §5.9 白名单以外的 px 数字（`style-guard.test.ts` 会红），高度都从 `layout` 拿，写 `0` 才免检。
- **真机 insets 与浏览器不同**：浏览器探针里 insets 为 0（横屏可用高 284），真机还有状态栏/导航栏，右栏更矮。判定必须用真机读数复算，不能拿浏览器数字当结论。
- **极矮屏的边界**：导入面板比内容区还高时 `min(...)` 会算出 0，图片区高 0（选择器态早有同样口径）。这是式子的直接结果，不在本支加补偿；顺手记进 §2.6。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 竖屏结果态：图片区高 == min(内容区高 − 导入面板实测高, 内容区高 − 抽屉高)，误差 ≤1px；抽屉拖到 5 个位置（含手指按住的快照）读数都成立 | [→ 用户原话 2026-12-13T20:27] | 真机 CDP 探针，每个位置读 `content` / `sheet` / `stage-slot` / `import-slot` 的 rect，把三个数代进式子打印（如 `min(728−368.8, 728−485.3) = 242.7`）并与实测比对 | 真机 3460316519002W0，竖屏 360×800 CSS px（1080×2400 @ DPR 3），debug 包，系统栏 insets 由原生上报 | 未拍板 |
| 2 | 同样 5 个位置：图片元素渲染高在拖动中不变，等于按图片宽高比 contain 进「图片区高 − 32」的值（误差 ≤1px） | [→ 用户原话 2026-12-13T20:20 第 2 条] | 同一探针打印 `stage-image` 的 rect 五项读数 + 按 contain 复算的值 | 同上；样张图 1200×1700 | 未拍板 |
| 3 | 快速下拉抽屉时，[图片区底边, 抽屉顶边] 区间内 `elementFromPoint` 命中 `stage-cover`；≥20 次采样里 0 次命中导入面板及其子元素 | [→ 用户原话 2026-12-13T20:20 第 3 条] | 真机 CDP：`touchStart` 后连续 8 次 `touchMove`（每次 30px），页内同帧采样记录命中元素；附拖动中截图 | 同上；起点在抽屉把手命中区内 | 未拍板 |
| 4 | 横屏 800×360 下无「落在视口外且不可达」的内容：右栏底边 ≤ 视口高，导入页签内容超高时 `import-slot` 可滚动（`scrollHeight > clientHeight`），滚到底后提示行底边 ≤ 视口高 | [→ 用户原话 2026-12-13T20:20 第 7 条] | 真机 CDP 读 `content` / `side-column` / `import-slot` / `import-hint` 的 rect 与 scrollHeight，滚到底再读一次；附截图 | 同上；`settings put system accelerometer_rotation 0` + `user_rotation 1`，收尾恢复 | 未拍板 |
| 5 | 横屏与竖屏都不出现横向滚动（`documentElement.scrollWidth == innerWidth`） | [→ 用户原话 2026-12-13T20:20 第 7 条] | 同一探针在两个方向各读一次 | 同上 | 未拍板 |
| 6 | 已批样张不退化：竖屏选择器 / 竖屏结果 / 横屏结果三帧，实现截图与设计件渲染图逐帧对照无明显差异 | [→ 设计稿 mock.html] | 设计件渲染图与实现截图分别打开，由一次性看图助手给 ≤10 行差异表 | 视口 360×800 / 800×360，DPR 1，浅色主题 | 未拍板 |

第 1、2 条是原话第 2 条的同一条需求（式子与它的直接后果），第 3 条对应原话第 3 条，第 4、5 条对应原话第 7 条，第 6 条是外观不退化。准入见 `references/contracts.md` §二。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md` §1.1 / §2.2 / §2.9 / §5.4（式子、图片适配、抽屉手势、结果态底层结构）；`.docs/tasks/ui-design-spec.md` 第 175–186 行（用户 2026-12-12T09:11 那条式子当年怎么被核对过）；`.docs/tasks/mobile-fixes.md` §2.8（本支要推翻的那两条验收细节）；`.docs/subagent-overlay.md`（门禁、设备、构建前置）。`.docs/STATUS.md` 只作背景（用户 20:21 原话：含大量过时内容）。
- 交付物：`src/**` 代码改动 4 个文件；单测/集成测试改动 3 个文件；真机探针脚本与日志、拖动中与横屏截图（`.dsh-tmp/stage-geometry/`，不进 git）；任务文档 §1–§4。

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
- 设计件渲染：`F:/programing/ocr2_wt/stage-geometry/.dsh-tmp/stage-geometry/evidence/design.png`
- 实现：`F:/programing/ocr2_wt/stage-geometry/.dsh-tmp/stage-geometry/evidence/after-<state>.png`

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
文档：.docs/tasks/stage-geometry.md §0–§5
```
