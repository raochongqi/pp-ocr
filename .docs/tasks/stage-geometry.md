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

追加原话（2026-12-13T20:5x，用户就「结果区」的含义与 §2.8 第 3 条连发三条，第三条是对前一条的更正）：

```
「「二是如图，把结果栏拉下来的时候，图片区没有跟随扩大，而是被图片选择区拦住了」这句话是反馈bug；「拖动抽屉到任意位置时，取景区底边 == 抽屉上沿（实时跟随，误差 ≤ 1px）」这句话是错的。选图区本来就会露出来，但是那是你把结果抽屉滑到高度小于选图区的时候才会露出来，min的算法并没有错！」

「不对不对，「拖动抽屉到任意位置时，取景区底边 == 抽屉上沿（实时跟随，误差 ≤ 1px）」这句话也没错」

「我看错了」
```

追加原话（2026-12-13T20:58，用户提的实现方式）：

```
「是不是可以在选图区和图片区中间塞一个0高的容器？这样选图区高度不变，图片变小时，空容器自动变高，所有问题全解决了」
```

（lead 2026-12-13T22:00 补录：审核 P3-F2 指出 §1.1/§1.5 引用了这两条而 §0 未收；以上为用户原话逐字。）

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 改的是用户可见行为（拖动时图片区是否随抽屉跟手并封顶、快速拖动时是否露出选图区、横屏内容是否被挤出屏幕），动 2 个源码文件 + 3 个测试文件，无新依赖、无选型。跳过：I0 调研者（自己跑探针，见 1.2）；G1 外观变体（沿用已批设计稿，没有新的外观决策，见 1.1 外观行）。

目标：真机上下拉结果抽屉时，图片区跟着抽屉一起变大、到「内容区 − 选图区高」就停住（不再被放大到整屏），图片区与抽屉之间也不会露出选图区；手机横屏时右栏内容不再被挤出屏幕，超出的部分在栏内滚动。

### 1.1 需求（每条带来源）

- 竖屏结果态：图片区（取景区）高 = min(内容区高 − 导入面板实测高, 内容区高 − 实时抽屉高)；「实时抽屉高」= 抽屉静止高 − 本次下拉位移。 [→ 用户原话 2026-12-13T20:27]
- 抽屉下拉时图片区跟着变大，并封顶在「内容区高 − 导入面板实测高」；到顶后不再随抽屉变大，永远到不了整屏。 [→ 用户原话 2026-12-13T20:5x]
- 抽屉高 ≥ 导入面板高 的区间里，取景区底边贴住抽屉上沿（实时跟随，误差 ≤1px）。 [→ 设计稿 §2.9]
- 抽屉高 < 导入面板高 之后继续下拉，露出选图区是预期行为，不是缺陷；露出的高度 = 导入面板高 − 实时抽屉高。 [→ 用户原话 2026-12-13T20:5x]
- 抽屉高 ≥ 导入面板高 的区间里，图片区与抽屉之间不得出现选图区的任何像素；快速拖动（每帧位移 ≥30px）也不许露。 [→ 用户原话 2026-12-13T20:20 第 3 条]
- 选图区固定在内容区底部：它在结果态与选择器态占同一个位置，切态时不移动；拖动只位移抽屉本身。 [→ 用户原话 2026-12-13T20:20 第 3 条]
- 图片按 contain 适配图片区（四周留 16 内边距，只缩不放），图片的渲染尺寸随图片区高变化、随它封顶。 [→ 设计稿 §2.2]
- 下拉手势的阈值与结果保持不变：下拉 ≤60 回弹到静止位，>60 回选择器（清结果、留图）。 [→ 设计稿 §2.9]
- 手机横屏（分栏形态）时任何控件都不得落在视口外且不可达：右栏页签内容超出可用高度时在栏内滚动，不裁切、不丢失。 [→ 用户原话 2026-12-13T20:20 第 7 条]
- 横屏与竖屏都不出现横向滚动。 [→ 用户原话 2026-12-13T20:20 第 7 条]
- 改动不得让已批样张的既有画面退化：竖屏选择器 / 竖屏结果 / 横屏结果在静止时与改动前同视口读数一致（图片区高、抽屉高、右栏宽）。 [→ 设计稿 mock.html]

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

设计件覆盖说明（不是需求）：`mock.html` 的九个帧不含「抽屉被拖到中间」这一瞬态；该瞬态的数值由 1.1 第 1、2 条与 spec §1.1 / §5.4 的式子唯一确定，不属于新的外观决策。

#### 建议·待批（不进执行范围）

- 下拉时在图片区底边给一条 1px 分隔线或阴影。封顶后图片区底边与选图区顶边重合，没有分界；加上会与「同一个底色」冲突，要不要由用户定。
- 横屏矮屏把导入入口行高从 74 压到 56，少滚一次。74 是设计稿 §5.9 的 px 常量，改它需要用户裁定。

### 1.2 事实核对

量法：`.dsh-tmp/stage-geometry/probe-before*.mjs`，Playwright + 系统 Chrome，视口 360×800 / 800×360、DPR 1、Android UA，抽屉用 CDP `Input.dispatchTouchEvent` 真触摸从抽屉上沿起拖。浏览器里 insets 为 0，所以数字是「无系统栏」这一档；真机读数在 G2 补（1.7 的前提里写明了）。坐标都是视口坐标，内容区 = 顶栏以下那块（`data-testid=content`）。

- **静止态符合式子**：内容区高 752、导入面板 368.81、抽屉 533.33 ⇒ min(752−368.81, 752−533.33) = min(383.19, 218.67) = 218.67，与实测图片区高 218.66 差 0.01；图片 132×187。
- **跟手段符合式子，封顶段不符合（第 2 条的现象）**：dy = 0 / 120 / 240 / 360 / 480 时，式子给 218.67 / 338.67 / **383.19** / **383.19** / **383.19**，实测图片区高 218.66 / 338.66 / **458.66** / **578.66** / **698.66** —— 从 dy≈164.5（抽屉高 368.81，正好等于导入面板高）起就不再封顶，一路长到 698.66；图片渲染尺寸 132×187 / 217×307 / 301×427 / 328×465 / 328×465，所以会「放大到全屏」。
- **封顶点**：`内容区高 − 导入面板高` = 752 − 368.81 = 383.19，对应抽屉高 = 导入面板高 = 368.81、下拉位移 ≈164.5。
- **选图区在跟手段被露出来（第 3 条的现象）**：`.dsh-tmp/stage-geometry/probe-before2.mjs` 在页内 `touchmove` 监听里同帧采样 8 次，[图片区底边, 抽屉顶边] 的缝恒为 30.02px（每次移动 30px），`document.elementFromPoint` 在缝里命中导入面板的行与分隔线（`P` / `SPAN` / `HR`）；下一次 rAF 采样仍是 30.02，这一帧里就看得见。
- **露出原因（代码事实）**：抽屉位移由 `src/components/Sheet.tsx:53` 直接写 `transform`，图片区高走 React 状态（`src/App.tsx:100` → `src/lib/layout.ts:130`），两者相差一次提交；位移越大、拖得越快，缝越宽。
- **选图区现在被钉在抽屉静止顶边**：结果态面板是绝对定位 `top: stageRestH`（`src/App.tsx:781`），而选择器态它在流里、顶边 = 内容区高 − 面板高（383.19）—— 所以它在两种态之间会移动 164.53px（`:218.66` ↔ `:383.19`），这就是用户说的「没固定在底部」。
- **横屏右栏溢出（第 7 条的现象，800×360）**：导入页签 `import-slot` 的 rect 76…444.81（高 368.81），视口高 360；`overflowY` = `visible`，`scrollHeight` = `clientHeight` = 369，提示行底边 443.81 → 84.81px 落在屏幕外且滚不到。对照：结果页签的列表本来就在内部滚动（client 170 / scroll 820，`src/components/ResultList.tsx:49`）。
- **横屏设置浮层不溢出**：同视口 settings rect 56…230.03（高 174），在视口内 —— 不是本条的缺陷，不在改动范围。
- **门禁基线（改前）**：`npm test` → `Test Files 35 passed (35) / Tests 257 passed (257)`，exit 0；`npx tsc --noEmit` → 无输出，exit 0。
- **分支基线**：HEAD `ba669f0`（§1 第一版），merge-base main = `f7ab7b3`。
- **垫层方案的静态验证（用户 2026-12-13T20:58 的方案）**：`.dsh-tmp/stage-geometry/spacer-check.html` + `spacer-check.mjs`，360×800 的列 flex（图片区固定高 / 垫层 `flex: 1; min-height: 0` / 选图区高 368.81 + 1px 边框）：图片区 218.66 → 垫层 163.55 → 选图区顶边 430.2；图片区 300 → 垫层 82.2 → 选图区顶边仍是 430.2；图片区 383.19（封顶点）→ 垫层 0 → 选图区顶边 431.19。即选图区贴底、全程不动，垫层吸收图片区的变化，封顶点垫层正好归零。
- **设计锁**：`.docs/design/ui-design-spec/mock.html` 的 sha256 = `1fd9dd36a9ceff61a7a8358b6ddb16f4005278574dd350dd1855b5b5cb21a5c1`，与同目录 `DESIGN.lock` 一致（`Get-FileHash` 实测）。

### 1.3 范围

- 文件所有权（文件级）：`src/lib/layout.ts`、`src/App.tsx`、`src/lib/layout.test.ts`、`src/integration/drawer-drag.test.tsx`、`src/integration/layout.test.tsx`、`.docs/tasks/stage-geometry.md`。
- 禁止触碰：`src/components/Stage.tsx`、`src/components/Sheet.tsx`（抽屉跟手逻辑本支不动）、`src/theme.ts`、`src/components/TopBar.tsx`、`index.html`、`src-tauri/**`、`src/lib/theme-mode.ts`、`.docs/subagent-overlay.md`、本任务以外的 `.docs/**`。要动第 7 个文件时停下报 lead。
- 预计时长：4 小时（含一次 android debug 构建约 20 分钟与真机探针）。
- 影响面：删 2 个公开成员（`Layout.basePad`、`Layout.stageRestH`），`Layout.stageH` 加一个上限（`min(内容区 − 实时抽屉高, 内容区 − 导入面板高)`），`LayoutInput.dragDrawerH` 保留；新增一个 DOM 标记 `data-testid="base-pad"`（垫层，不是导出）。文件不会显著变长；触发重构条件：否；越过阈值：无。
- 历史已批：`src/lib/layout.ts`、`src/App.tsx` 的抽屉口径来自 `mobile-fixes`（已合并 `e192a5a`，用户 2026-12-13T17:4x 拍板其 §2.8 第 3、4 条）。**两条都保留**：第 3 条（取景区底边 == 抽屉上沿）只在「抽屉高 ≥ 导入面板高」这段成立，这是用户 2026-12-13T20:5x 的式子给出的边界，不是本支的取舍；第 4 条（导入面板位置不动）保留并加强为「跨两种态也不动」。

### 1.4 结构动作（宏观）

选中：**已有接口吸收**，因为尺寸的唯一住处已经是 `computeLayout()`，这次是在同一条式子上加一个上限，并把「垫层」从 `padding-bottom` 换成一个真实的弹性垫层元素；不新建抽象。不做更彻底那档（把「结果态底层结构」抽成一个独立组件）的代价是：下次再动抽屉/图片区/选图区的配合还要改 App 的同一段 JSX，一次约 20 行。

**三件必答**：

1. **缝在哪**——`src/lib/layout.ts` 的 `computeLayout()`（`stageH` 加封顶、删 `basePad` / `stageRestH`）；「抽屉跟手」仍只留在 `src/components/Sheet.tsx` 的 `transform`，图片区高随 `LayoutInput.dragDrawerH` 走。
2. **公开符号怎么变**——删 `Layout.basePad`（消费点 `src/App.tsx:734` 的 `padding-bottom`、`:569` 的计算）、删 `Layout.stageRestH`（消费点 `src/App.tsx:781` 的 `top`）；`Layout.stageH` 的值域加上限。新增：无导出；新增 DOM `data-testid="base-pad"`。
3. **选「不建」的**——不选。

### 1.5 实现步骤（微观）

垫层方案取自用户 2026-12-13T20:58 的原话（在选图区与图片区之间塞一个 0 高、会自己变高的容器）；下面第 2 步按它落地，理由与代价见 1.6。

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | `computeLayout()`：`stageH = max(0, min(bodyH − 实时抽屉高, pickerStageH))`（封顶点 = 内容区高 − 导入面板实测高）；删 `basePad`、`stageRestH` | `src/lib/layout.ts:83`、`:130`、`:133` | — |
| 2 | `App`：图片区与选图区之间插一个弹性垫层（`data-testid="base-pad"`，`flex: 1` / `minHeight: 0`，无底色）；去掉结果态选图区的绝对定位（`top: stageRestH` + `zIndex: 0`）与 `base` 的 `padding-bottom`；去掉图片区上的 `zIndex: 1`（不再与选图区重叠，留着是假话） | `src/App.tsx:569`、`:734`、`:746`、`:780` | 1 |
| 3 | `App` 分栏分支：`import-slot` 在分栏形态下 `flex: 1` / `minHeight: 0` / `overflowY: auto`，让导入页签在矮屏里滚动而不是溢出 | `src/App.tsx:768` | — |
| 4 | 测试：`layout.test.ts` 的拖动用例改为「跟手段贴边 + 封顶段不动」；`drawer-drag.test.tsx` 改写为「拖动中图片区高跟手、到顶停住、垫层在、选图区不在绝对定位」；`integration/layout.test.tsx` 补分栏滚动接线 | `src/lib/layout.test.ts:61`、`src/integration/drawer-drag.test.tsx:26`、`src/integration/layout.test.tsx:116` | 1–3 |
| 5 | 真机验证：补 icons / jniLibs(arm64) / mipmap → `npm run tauri android build -- --debug --target aarch64` → 装包 → CDP 探针（竖屏 5 个拖动位置 + 横屏滚动 + 快拖采样）+ 截图 | 构建产物、`.dsh-tmp/stage-geometry/` | 1–4 |

### 1.6 容易错忘漏的地方（≥3）

- **选图区不许可收缩**：它必须保持 `flex: 0 0 auto`、高度由内容撑开（`maxHeight` + `overflowY: auto` 兜矮屏）。一旦让它可收缩，结果态里「图片区高 ↔ 量回来的选图区高」会互相追着变（封顶点依赖选图区高，选图区高又依赖剩余空间），表现为**图片区被选图区锁死、拖不动**——正是用户第一版描述的那个现象。
- **垫层必须是弹性元素，不是 padding**：`padding-bottom` 只能把选图区往上推（旧实现就是这么钉在 218.66 的）；垫层要放在图片区之后、选图区之前并 `flex: 1`，选图区才会被顶到底部。
- **封顶之后别再跟着抽屉长**：`stageH` 少了 `min(..., pickerStageH)` 这一层，图片区会重新一路长到整屏（就是现在这个 bug）；只加 `min` 不封顶、或封顶点写成抽屉静止高，都会在 dy>164.5 之后错。
- **垫层与选图区不能互相盖**：两者都在流里，谁都不需要 `z-index`；给图片区留 `zIndex: 1` 是上一版「图片区压在选图区上」的遗留，留着会让人以为还在重叠。
- **写死 px 的守卫**：新增样式里不能出现 §5.9 白名单以外的 px 数字（`style-guard.test.ts` 会红）；高度都从 `layout` 拿，写 `0` 才免检。
- **真机 insets 与浏览器不同**：浏览器探针里 insets 为 0（横屏可用高 284），真机还有状态栏/导航栏，右栏更矮。判定必须用真机读数复算，不能拿浏览器数字当结论。
- **极矮屏的边界**：图片区 + 选图区大于内容区时垫层为 0、选图区溢出底部（与今天选择器态同口径，`maxHeight` 会先截住）。这是既有边界，不在本支加补偿，顺手记进 §2.6。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 竖屏结果态：图片区高 == min(内容区高 − 导入面板实测高, 内容区高 − 实时抽屉高)，误差 ≤1px；5 个拖动位置读数都成立 | [→ 用户原话 2026-12-13T20:27] | 真机 CDP 探针，拖到 dy = 0 / 80 / 160 / 200 / 300（跨过封顶点 164.5），每个位置读 `content` / `sheet` / `stage-slot` / `import-slot` 的 rect，把三个数代进式子逐项打印（如 `min(728−368.8, 728−485.3) = 242.7`）并与实测比对 | 真机 3460316519002W0，竖屏 360×800 CSS px（1080×2400 @ DPR 3），debug 包，系统栏 insets 由原生上报 | 用户 2026-12-13T21:0x |
| 2 | 封顶与贴边：抽屉高 ≥ 导入面板高 时 `stage-slot.bottom == sheet.top`（≤1px）；抽屉高 < 导入面板高 时 `stage-slot.bottom == content.bottom − importSlot.clientHeight`（≤1px，即停在封顶点，不再随抽屉变大） | [→ 用户原话 2026-12-13T20:5x] | 同一探针的 5 个位置，同时打印这两个差值与实时抽屉高，按差值符号判 | 同上 | 用户 2026-12-13T21:0x |
| 3 | 图片渲染高 == 按 contain 适配「图片区高 − 32」的值（≤1px）；到封顶点后不再变大（最大值 = contain 进「封顶 − 32」） | [→ 用户原话 2026-12-13T20:20 第 2 条] | 同一探针打印 `stage-image` 的 rect 与复算值 | 同上；样张图 1200×1700 | 用户 2026-12-13T21:0x |
| 4 | 快速下拉且抽屉高 ≥ 导入面板高 + 1px 的采样点上，[图片区底边, 抽屉顶边] 区间内 `elementFromPoint` 命中元素不得是导入面板及其子元素（命中页面背景 / 取景区均通过）；该子集 ≥ 12 次采样 | [→ 用户原话 2026-12-13T20:20 第 3 条] | 真机 CDP：`touchStart` 后连续 8 次 `touchMove`（每次 30px，只取封顶点之前的位移），页内同帧采样记录缝宽与命中元素；附拖动中截图 | 同上；起点在抽屉把手命中区内 | 用户 2026-12-13T21:0x |
| 5 | 横屏 800×360：右栏底边 ≤ 视口高；导入页签内容超高时 `import-slot` 可滚动（`scrollHeight > clientHeight`），滚到底后提示行底边 ≤ 视口高；横竖两个方向都 `documentElement.scrollWidth == innerWidth` | [→ 用户原话 2026-12-13T20:20 第 7 条] | 真机 CDP 读 `content` / `side-column` / `import-slot` / `import-hint` 的 rect 与 scrollHeight，滚到底再读一次；附截图 | 同上；`settings put system accelerometer_rotation 0` + `user_rotation 1`，收尾恢复 | 用户 2026-12-13T21:0x |
| 6 | 已批样张不退化：竖屏选择器 / 竖屏结果 / 横屏结果三帧，实现截图与设计件渲染图逐帧对照无明显差异 | [→ 设计稿 mock.html] | 设计件渲染图与实现截图分别打开，由一次性看图助手给 ≤10 行差异表 | 视口 360×800 / 800×360，DPR 1，浅色主题 | 用户 2026-12-13T21:0x |

第 1–3 条是原话第 2 条的三项（式子、封顶与贴边、图片的后果），第 4 条对应原话第 3 条，第 5 条对应原话第 7 条，第 6 条是外观不退化。准入见 `references/contracts.md` §二。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md` §1.1 / §2.2 / §2.9 / §5.4（式子、图片适配、抽屉手势、结果态底层结构）；`.docs/tasks/ui-design-spec.md` 第 175–186 行（2026-12-12T09:11 那条式子当年怎么被核对过，含 basePad 的来历）；`.docs/tasks/mobile-fixes.md` §2.8（本支要保留的那两条验收细节）；`.docs/subagent-overlay.md`（门禁、设备、构建前置）。`.docs/STATUS.md` 只作背景（用户 20:21 原话：含大量过时内容）。
- 交付物：`src/**` 代码改动 2 个文件；单测/集成测试改动 3 个文件；真机探针脚本与日志、拖动中与横屏截图（`.dsh-tmp/stage-geometry/`，不进 git）；任务文档 §1–§4。
---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| `src/lib/layout.ts:127`–`:130` | 图片区高加封顶：`stageH = min(body − 实时抽屉高, body − 导入面板高)`；先算 `pickerStageH` 再夹 `stageH`（用户 2026-12-13T20:5x 的式子） |
| `src/lib/layout.ts:41`–`:45` | `Layout` 去掉 `stageRestH` / `basePad` 两个字段（垫层改成弹性元素后它们没有消费者），`stageH` 注释改成「跟手 + 封顶」 |
| `src/lib/layout.ts:74`–`:81`、`:86`–`:95` | `dragDrawerH` 与 `computeLayout` 的文档同步改口径（旧文档写「底边恒等于抽屉上沿」，现在是「跟手，不超过封顶点」） |
| `src/App.tsx:772` | 新增弹性垫层 `base-pad`（用户 2026-12-13T20:58 的方案）：`flex: 1` / `minHeight: 0`、无底色，夹在图片区与选图区之间 |
| `src/App.tsx:782`–`:784` | 结果态选图区不再绝对定位（删 `top: stageRestH` + `zIndex: 0`），回到流里、由垫层顶到内容区底部 |
| `src/App.tsx:736`–`:738` | 删 `base` 的 `padding-bottom` 与那条 220ms 补间：旧的「垫高」是 padding，只会把选图区往上推 |
| `src/App.tsx:743`–`:751` | 删图片区的 `position: relative` + `zIndex: 1`：它与选图区不再重叠，留着会让人以为还在互相盖 |
| `src/App.tsx:724`–`:729` | 分栏右栏的 `import-slot` 改成 `flex: 1 1 0` / `minHeight: 0` / `overflowY: auto`：矮屏手机横屏时页签内容在栏内滚动，不再溢出屏幕 |
| `src/App.tsx:567` | 删 `basePad` 局部变量 |
| `src/lib/layout.test.ts`、`src/integration/drawer-drag.test.tsx`、`src/integration/layout.test.tsx` | 见 2.2 |

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `src/lib/layout.test.ts:61` 拖动中：取景区底边跟抽屉上沿走，抽屉自己不换高 | 跟手段：`dragDrawerH: 433` ⇒ `stageH = 752 − 433 = 319`，`drawerH` 不变 | 与下一条共用 M1（它守跟手段，删封顶不咬它） |
| `src/lib/layout.test.ts:70` 抽屉拖到比导入面板还矮时封顶 | 封顶点 `= body − 面板高`：`dragDrawerH` 50 / 0 / 100 三种都夹在 652 | **M1**（删掉 `Math.min(…, pickerStageH)`）→ `AssertionError: expected 702 to be close to 652` |
| `src/lib/layout.test.ts:95` 面板高超过内容区时被夹住 | 封顶值为 0 的极端边界：`dragDrawerH: 10` 时 `stageH` 仍是 0 | **M1** → `AssertionError: expected 742 to be +0` |
| `src/integration/drawer-drag.test.tsx:48` 拖动中图片区底边跟着抽屉上沿走 | 30/50/60px 三档 `data-stage-h` = 249/269/279；抽屉高恒 533；≤60 松手回弹 | —（同上，守跟手段） |
| `src/integration/drawer-drag.test.tsx:71` 拖到比导入面板还矮时封顶 | 桩住面板高 367 后 `data-stage-h` = **385**（而不是 519） | **M1** → `Expected the element to have attribute`（219/519 与 385 不符） |
| `src/integration/drawer-drag.test.tsx:96` 结果态选图区不再绝对定位 | 垫层在 stage 与 panel 之间、`flexGrow=1`、选图区 `position: static` | **M2**（删掉垫层元素）→ `Unable to find an element by: [data-testid="base-pad"]` |
| `src/integration/drawer-drag.test.tsx:113` 拖动中被 Esc 打断 | 离开结果态后 `transform` 与图片区高都复位（沿用上一版接线） | —（M1/M2 都不咬它） |
| `src/integration/layout.test.tsx:123` 800×360 横屏：右栏导入页签改成可滚动 | `overflowY: auto`、`minHeight: 0`、`flexGrow: 1` | **M3**（删掉这组样式）→ `AssertionError: expected 'visible' to be 'auto'` |

### 2.3 门禁输出

```
$ npm test
 Test Files  35 passed (35)
      Tests  261 passed (261)
exit 0

$ npx tsc --noEmit
(无输出)
exit 0
```

没跑的与为什么：层依赖门禁本项目没有；`cargo test` 不用跑（本支没改 Rust）；`npx playwright test` 的 webServer 写死 `http://localhost:1420` + `reuseExistingServer: true`，而 1420 此刻被 theme-contrast 的 dev server 占着 —— 连上去等于测另一支的代码，所以本轮用真机探针替代，e2e 留给 G5 在主干跑。构建：`npx tauri android build --debug --target aarch64 --apk` → 1 个 APK（`src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`），装到真机 `3460316519002W0` 后跑的探针见 2.8。

### 2.4 设计一致性（有设计稿时）

看图助手（一次性，只比对图、不读文档）给的差异表，原样照抄：

| 组 | 项 | 设计稿 | 实现 | 判定 |
|---|---|---|---|---|
| 1 | ① 顶栏 | 53px | 48px | 一致 |
| 1 | ② 空态虚框 | 300×200 | 252×189 | 宽度偏窄 |
| 1 | ② 取景区高 | 422px | 448px | 高度偏高 |
| 1 | ④⑤ 导入面板 | 起 500，说明 1 行 | 起 524，说明 2 行贴底 | 有差异 |
| 2 | ① 顶栏 | 53px | 48px | 一致 |
| 2 | ② 图区高 | 213px | 217px | 一致 |
| 2 | ③ 抽屉 | 顶 267、占 67% | 顶 265、占 67% | 一致 |
| 3 | ① 顶栏 | 53px | 40px | 高度偏矮 |
| 3 | ② 取景区 | 67–348 | 54–345 | 一致 |
| 3 | ④ 右栏 | x480、占 40% | x480、占 40% | 一致 |

逐条判（差异都是「线框遗留」或「内容驱动」，没有本支引入的布局变化）：

- **顶栏 53 / 53 / 53**：样张是线框，画的时候顶栏还是 53；已批的 spec §5.9 与 §7.4 把顶栏内容高钉成竖屏 48 / 横屏 40，实现按 spec。属**有意差异**（spec 明确作废了样张的那个数）。
- **空态虚框 300×200 → 252×189**：spec §2.2 明写「样张帧里画的 300×200 只是示意尺寸，**不按它**」，实现按 `min(容器宽 × 70%, 37.5μ)` = `min(252, 300)` = 252、高 = 宽 × 3/4。属**有意差异**。
- **第 1 组「面板起 524 / 说明 2 行」**：`import-hint` 那行文案在实现里折成两行（MUI 字号 + 360 宽），面板内容高 369；样张的说明只有一行。取景区高 = 内容区 − 面板高，所以跟着差 26px（助手把取景区量成 448 是它在图上找边界找偏了，实现实测 383）。属**内容驱动**，位置关系（面板贴内容区底部）一致。
- **第 2、3 组**（竖屏结果、横屏结果）是本支真正会影响的帧：图区、抽屉比例、右栏宽都一致。

截图（各自一张，供审核者分别看，不拼图）：
- 设计件渲染：`F:/programing/ocr2_wt/stage-geometry/.dsh-tmp/stage-geometry/evidence/design-v-picker.png`、`design-v-result.png`、`design-v-landscape.png`
- 实现（浏览器，同视口 DPR 1）：`after-picker-portrait.png`、`after-result-portrait.png`、`after-result-landscape.png`
- 实现（真机，DPR 3）：`device-portrait-rest.png`、`device-portrait-drag-160.png`、`device-portrait-drag-300.png`、`device-portrait-fastdrag.png`、`device-landscape-import.png`

### 2.5 自审（T2/T3 八条）

> 级别：T2　跳过：无（I0 调研者未派，自己跑探针；规划批准已由用户 21:0x 给）

1. **变异**：三处，都做了「改坏 → 跑受影响测试 → 贴失败断言原文 → 复原」。
   - M1 删掉封顶（`stageH` 不再夹 `pickerStageH`）→ `layout.test.ts` 两条红（`expected 702 to be close to 652`、`expected 742 to be +0`），`drawer-drag.test.tsx` 一条红（`data-stage-h` 不是 385）。
   - M2 删掉垫层元素 → `drawer-drag.test.tsx` 红：`Unable to find an element by: [data-testid="base-pad"]`。
   - M3 删掉分栏 `import-slot` 的滚动样式 → `integration/layout.test.tsx` 红：`expected 'visible' to be 'auto'`。
2. **接线**：①「跟手」靠 `sheet` 上报的 `dragDrawerH`（`src/App.tsx:100` → `src/lib/layout.ts:126`），删掉 `onDragHeight` 则 `drawer-drag` 第一条红；②「封顶」靠 `src/lib/layout.ts:130` 的 `Math.min`，删掉则两条红（M1）；③「选图区贴底」靠 `src/App.tsx:772` 的垫层，删掉则第三条红（M2）；④「横屏可滚」靠 `src/App.tsx:726` 的样式，删掉则横屏用例红（M3）。
3. **用例名 vs 断言**：`跟着抽屉上沿走` ↔ 三档 `data-stage-h` + 抽屉高不变；`封顶` ↔ 385（不是 519）；`不再绝对定位` ↔ `position: static` + 垫层夹在中间 + `flexGrow=1`；`变成可滚动` ↔ `overflowY/minHeight/flexGrow` 三个断言；`Esc 打断` ↔ `transform` 与高度都复位。都有对应断言，没有「名字有动词、断言没有」。
4. **测试的价值**：`封顶` 两条坏了用户会看到「下拉时图片被放大到整屏」（就是这次报的第 2 条）；`垫层` 那条坏了用户会看到「图片区和抽屉之间露出选图区」（第 3 条）；横屏那条坏了用户会看到「右栏内容被挤出屏幕、点不到」（第 7 条）。夹具只用了现成的 demo 数据（14 行 2 段），没有堆无关数据。
5. **注释 vs 事实**：核过——`layout.ts` 里「min(body − 实时抽屉高, body − 导入面板高)」与代码一致；`src/App.tsx:769-771` 的注释说「缝里是垫层的页面底色」，真机实测 24 次采样里 12 次有缝、12 次命中都是 `base-pad`（见 2.8 第 4 条）；`importMaxH` 仍只在抽屉形态用；grep 了 `stageRestH` / `basePad`，源码里已无残留（`Sheet` 的 `onDragHeight` 仍在且本支没动它）。
6. **静默路径**：最要紧的一条——**面板量不到高时封顶会失效**（`importPanelH = 0` ⇒ 封顶点 = 内容区高 ⇒ 图片又能长到整屏），这时界面不报错，只是回到旧行为。现有实现每帧都在量（ResizeObserver + 节点换挂重接），但这是「没有一句话」的失败模式，记在这里；要彻底堵住得给量不到时一个兜底（不在本轮验收里）。
7. **最薄弱的一处**：jsdom 测不到真实 flex 布局，三条测试只钉住「喂进去的值与节点接线」；真正的几何（垫层吃掉多少、封顶点在哪）只有真机/浏览器探针能证。也就是说如果哪天有人把垫层的 `flex: 1` 改成 `flex: 0 1 auto`，单测仍然全绿，只有探针会发现。
8. **边界**：没有把别的模块内部当自己的用（只读 `layout.*`）；没触发 `modules.md` 的重构条件；不改任何落盘格式；没有越过 §1.3 的文件所有权（改的就是声明的 5 个文件 + 任务文档，`src-tauri/gen/android/gradlew` 是构建工具的换行副作用，已 `git checkout` 还原）。

### 2.6 顺带发现（不在本支修）

- **构建环境：没有 `npm.bat`**。tauri 的 android gradle 插件在 Windows 上直接找 `npm.bat`（本机只有 `npm.cmd` / `npm.ps1`），于是 `:app:rustBuildArm64Debug` 报 `A problem occurred starting process 'command 'npm.bat''`。本轮用 `.dsh-tmp/stage-geometry/bin/npm.bat`（转调 `npm.cmd`）前置 PATH 绕过。建议写进 overlay。
- **构建环境：cargo registry 里的 Kotlin 增量缓存会让插件 build.rs 崩**。`~/.cargo/registry/src/.../tauri-2.13.0/mobile/android/build` 里残留 398 个 Kotlin 缓存文件时，`tauri-plugin-*/build.rs` 报 `failed to copy tauri-api to the plugin project`（os error 2）。删掉那个 `build` 目录后一次通过。三支并行时会同时写同一个 registry 目录，更容易撞。
- **构建前置**：除 overlay 已记的 `resources/models/**` 与 `jniLibs/<abi>/libonnxruntime.so`，新 worktree 还缺 `src-tauri/icons/**` 与 `res/mipmap-*`（缺了 AAPT 直接失败）；本轮从主仓/ocr2 拷入（都被 gitignore）。
- **真机开局在锁屏**：`adb install` 报 `INSTALL_FAILED_ABORTED: User rejected permissions`，`input swipe` 解锁后才装上。派活给真机前先确认设备已解锁。
- 分栏形态的 `import-slot` 变成可滚动后，它的 `clientHeight` 是可视高而不是内容高：从横屏转回竖屏的那一帧，封顶点会用旧值（一帧），随后按新挂载的盒子重算。
- 极矮屏（内容区 < 图片区 + 选图区）时垫层为 0、选图区溢出底部 —— 既有边界，本支没加补偿。
- `src/lib/layout.ts` 末尾补了换行（原文件缺），属顺手，非行为改动。
- **过程留痕（必须写进文档的偏离）**：`apply_patch` 的默认工作目录是主仓 `F:\programing\ocr2`（不是 worktree），我一次把 `layout.ts` 的补丁打进了主仓。发现后立刻 `git checkout -- src/lib/layout.ts` 还原，并核对主仓 `git status --porcelain` 为空（当时主仓没有别的未提交改动，所以还原是干净的，没覆盖任何人的工作）。之后所有补丁改用绝对路径，并在每次落盘后核 `git -C <worktree> status`。

### 2.7 收尾证据

```
$ Get-NetTCPConnection -LocalPort 1431 -State Listen   # 我起的 dev server 用的端口
0                                                       # 已停
$ (Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'stage-geometry' -and $_.Name -match 'node|java|gradle|cargo' } | Measure-Object).Count
0                                                       # 本 worktree 没有残留进程
$ adb -s 3460316519002W0 forward --remove tcp:9333
(无输出)                                                  # CDP 端口转发已撤
$ git status --porcelain                                 # 提交后应为空
```

设备侧：APK 已装（`com.ppocr.shell`），应用停在竖屏结果态；转屏设置已恢复（`accelerometer_rotation 1`、`user_rotation 0`）。

### 2.8 验收对照

全部在真机 `3460316519002W0`（vivo V2157A，Android 14，WebView Chrome、DPR 3、视口 360×800 CSS px）上用 CDP 探针实测。命令：`node .dsh-tmp/stage-geometry/device.mjs 3460316519002W0 probe|fast|landscape`（脚本连 `adb forward tcp:9333 localabstract:webview_devtools_remote_<pid>`，用 `Runtime.evaluate` 读 rect、`Input.dispatchTouchEvent` 真触摸拖动）。真机读数：顶栏 80（含上内边距 32）、内容区 **720**、导入面板 **369**、抽屉 **512**、封顶线 431。

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 竖屏结果态：图片区高 == min(内容区高 − 导入面板实测高, 内容区高 − 实时抽屉高)，误差 ≤1px；5 个拖动位置读数都成立 | `probe`：dy=0 → `min(720−369, 720−512) = 208`，实测 208（差 0.00）；dy=80 → `min(351, 288) = 288`，实测 288；dy=120 → `min(351, 328) = 328`，实测 328；dy=160 → `min(351, 368) = 351`，实测 351；dy=200 → 351/351；dy=300 → 351/351 | 达成 |
| 2 | 封顶与贴边：抽屉高 ≥ 导入面板高 时 `stage-slot.bottom == sheet.top`（≤1px）；抽屉高 < 导入面板高 时 `stage-slot.bottom == content.bottom − importSlot.clientHeight`（≤1px） | 同一组读数：dy=0/80/120 取景区底边 288/368/408 == 抽屉上沿 288/368/408（差 0.00）；dy=160/200/300 取景区底边恒 **431** == 封顶线 `800 − 369 = 431`（差 0.00），抽屉上沿 448/488/588 继续下移 | 达成 |
| 3 | 图片渲染高 == 按 contain 适配「图片区高 − 32」的值（≤1px）；到封顶点后不再变大 | 6 次读数图片都是 **328×148**；样张图 3264×1472，`scale = min((360−32)/3264, (208−32)/1472, 1) = 0.1005` ⇒ 328×148 ✓；封顶后仍是 328×148（宽度先到上限，没有再放大） | 达成 |
| 4 | 快速下拉且抽屉高 ≥ 导入面板高 + 1px 的采样点上，[图片区底边, 抽屉顶边] 区间内 `elementFromPoint` 命中元素不得是导入面板及其子元素；该子集 ≥ 12 次采样 | `fast`：12 次 `touchMove`（每次 10px），页内同帧采样得 24 个点，抽屉高 512→392 全程 ≥ 370，其中 12 个点有缝（10.00px）、12 个点无缝；**12 个有缝点命中全是 `base-pad < base < content < app`**，0 次命中 `import-*`；截图 `device-portrait-fastdrag.png` | 达成 |
| 5 | 横屏 800×360：右栏底边 ≤ 视口高；导入页签内容超高时 `import-slot` 可滚动，滚到底后提示行底边 ≤ 视口高；横竖两个方向都 `documentElement.scrollWidth == innerWidth` | `landscape`：视口 800×360、`colBottom 360`（= 视口底）；`slotClientH 252 < slotScrollH 369`、`overflowY: auto`；提示行滚动前底边 475.83、`scrollTop = 117` 后 **358.83 ≤ 360**；`scrollW 800 == innerW 800`。竖屏：`innerWidth 360 == scrollWidth 360`（`probe` 的 viewport 读数）。截图 `device-landscape-import.png` | 达成 |
| 6 | 已批样张不退化：竖屏选择器 / 竖屏结果 / 横屏结果三帧，实现截图与设计件渲染图逐帧对照无明显差异 | 看图助手表见 §2.4：第 2、3 组（结果帧）全部一致；第 1 组的三处差异都是「线框遗留（顶栏 53）」或「spec 明确不按样张（虚框 300×200）」或「文案折行导致面板高不同」，无本支引入的布局变化 | 达成 |

**更正（2026-12-13T22:0x，回应审核 F1）**：第 4 条当时报的是「12 次 × 10px」，比 §1.7 拍板的判定方式「8 次 × 30px」细一档；两种位移都实测过，结论一致，拍板口径的读数补在这里 —— 真机 8 次 `touchMove` × 30px：有效采样（实时抽屉高 ≥ 面板高 + 1px = 370）10 个（5 个位置 × 2 次采样），其中 4 个有缝 30.00px，`elementFromPoint` 4/4 命中 `base-pad < base < content < app`，**0 次命中 `import-*`**；抽屉高降到 362（< 369）之后才开始命中 `import-rerun` —— 这正是「抽屉高 < 选图区高 才露出来」的预期边界。两种位移的读数与截图都在 `.dsh-tmp/stage-geometry/evidence/`（`device-portrait-fastdrag.png` / `device-fast30.png`）。

---

## §3 审查意见（审核者 reviewer-stage-geometry@2026-12-13T21:45+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮（T2）

判定：**可合并**（P0 0 / P1 0 / P2 0 / P3 3）

审了哪些项（T2 全测）：C1 验收对账、C2 变异 3 条、C3 接线、C4 静默路径、C5 话术核对、C6 复跑、C7 真机、D1 设计一致、C8 模块边界。下面都是我当场跑/当场看的结果，没有引用 §2 的声明。

**C2 变异**（三处都复现，每处 `git checkout -- <文件>` 后 `git status --porcelain -- <文件>` 为空）

- M1 删 `src/lib/layout.ts:130` 的 `Math.min(…, pickerStageH)` → `layout.test.ts` 两条红（`expected 702 to be close to 652`、`expected 742 to be +0`），`drawer-drag.test.tsx` 一条红（`Expected the element to have attribute`）。
- M2 删 `src/App.tsx:772` 的 `<Box data-testid="base-pad">` → `Unable to find an element by: [data-testid="base-pad"]`。
- M3 删 `src/App.tsx:726` 分栏 import-slot 的 sx → `expected 'visible' to be 'auto'`。

**C6** `npx vitest run` 全量 35 files / 261 tests passed，exit 0；`npx tsc --noEmit` 无输出 exit 0。与 §2.3 一致。

**C1** §1.7 六条四要素齐全（来源 / 判定方式 / 前提 / 拍板 21:0x），每条都能被一条可复现命令或一条测试钉住；反向核没找到「删掉也不会有验收变红」的多余功能——垫层的消费者是验收 4（M2 已证）、分栏可滚动的消费者是验收 5（M3 已证）、封顶的消费者是验收 1/2（M1 已证）。新增测试没有测私有函数、常量或日志文案。

**C3** 跟手 = `Sheet.onDragHeight → dragDrawerH → src/lib/layout.ts:126/130`；封顶 = `:130` 的 min；贴底 = `src/App.tsx:772` 的垫层；横屏可滚 = `src/App.tsx:726`。核了父链：`src/components/SideColumn.tsx:39` 那层真是 `flex: 1 / minHeight: 0 / column`，`flex: 1 1 0` 不是写了没人认的样式。

**C4** 唯一的静默路径是「量不到面板高 ⇒ 封顶失效」，§2.5 第 6 条已自述，且只持续到第一次 measure；没发现新的静默失败/拒绝/跳过路径。

**C7 / D1** 三对设计件与实现截图分别打开比对（design-v-picker ↔ after-picker-portrait、design-v-result ↔ after-result-portrait、design-v-landscape ↔ after-result-landscape）：结果帧的图片区高、抽屉顶边、右栏起 x480 占 40% 一致；差异只有 §2.4 已报的三处，且三处都是既有——顶栏按 spec §5.9 / §7.4 作废了样张的 53、空态虚框 spec §2.2 明写不按样张 300×200、面板高差 24 由提示行折行决定；本支 diff 没有碰这三处。真机四张截图分别能证明贴边、封顶、快拖无面板像素、横屏滚到底提示行仍在视口内。设计锁实测 sha256 `1FD9DD36…A5C1`，与 `DESIGN.lock` 一致。

**设备侧自己复跑**（`3460316519002W0`，脚本 `.dsh-tmp/stage-geometry/review-fast30.mjs`，截图 `.dsh-tmp/stage-geometry/evidence/review-fast30.png`）：按 §1.7 #4 拍板的口径（8 次 touchMove × 30px）重跑——静止读数 content 720 / panel 369 / drawer 512 / panelTop 431.17 与 §2.8 完全一致；14 个有效采样（实时抽屉高 ≥ 370）里 4 个有缝（30.00px），`elementFromPoint` 4/4 命中 `base-pad < base < …`，0 次命中 `import-*`。该项达成。设备已恢复 `accelerometer_rotation=1` / `user_rotation=0`，`adb forward --remove tcp:9333` 已撤。

P3（不打回；前两条给 lead，第三条留档）：

```
F1(P3) .docs/tasks/stage-geometry.md:300 | repro: node .dsh-tmp/stage-geometry/device.mjs 3460316519002W0 fast（脚本 155 行 i*10） | 期望: 与 §1.7 #4 的判定方式同口径（8 次 × 30px） | 实际: §2.8 记的是 12 次 × 10px | 影响: 无行为影响（我按 30px 重跑仍 4/4 命中垫层），但证据口径与拍板对不上，建议补记两种位移读数。
F2(P3) .docs/tasks/stage-geometry.md:66 / :68 / :137 | §1.1 第 2 条来源写「用户原话 2026-12-13T20:5x」、§1.5 写「用户 2026-12-13T20:58」，而 §0 只落了 20:20 / 20:21 / 20:27 三条 | 期望: 每条需求的来源都能在 §0 逐字查到 | 实际: 封顶边界还能从 20:27 的 min 式子追回，垫层方案的 20:58 追不到 | 影响: §0 归 lead，建议补录原话或把来源改指 20:27——用户在意「阳奉阴违」，这条别长期悬着。
F3(P3) 已声明、留给用户裁定的现象：拖动中图片区与抽屉之间仍有一帧（30px/帧时实测 30px）页面底色的缝。它不含选图区像素（验收 4 的口径正是这条），但 §1.1 第 3 条「实时跟随，误差 ≤1px」只在静止读数上成立。要连这一帧也消掉必须动 src/components/Sheet.tsx（§1.3 禁区），不在本支。
```

---

## §4 修复记录

<!-- owner 写。对每条 finding 的回应。 -->

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F1(P3) 证据口径 | §2.8 补记拍板口径（8 次 × 30px）的实测：有效采样 10 个、4 个有缝 30.00px、命中全是 `base-pad`、0 次 `import-*`；两种位移（12×10px 与 8×30px）结论一致 | `src/integration/drawer-drag.test.tsx:96`（垫层在、选图区不在流里） | M2（删垫层）→ 该条红；真机两种位移各自 0 次命中 `import-*` |
| F2(P3) 来源可追 | 本支**不改 §0**（归 lead）：已请 lead 把用户 2026-12-13T20:5x（封顶边界）与 20:58（垫层方案）的原话补进 §0；在补录之前，§1.1 / §1.5 里这两处来源的口径是「lead 原样转达的用户原话」，不是本支自拟 | — | — |
| F3(P3) 一帧底色缝 | 接受、不改：缝隙里是页面底色（垫层），不含选图区像素；要连这一帧也消掉必须改 `src/components/Sheet.tsx`（§1.3 禁区）。已留在 §2.5 第 6 条与本行，供用户裁定 | — | — |

---

## §5 收尾

- 闸口记录：G0 建档 `1bf548f`（§0 用户原话）→ 用户 20:27 补公式原话（`a4d9ae7`）→ §1 定稿 `ba669f0`、按 20:5x 口径重写 `6a47892`、垫层方案实测 `c30ce49`（闸门 exit 0）→ 用户 21:0x「批准那6条验收」→ 实现 `1eb8d84` → 审核 `reviewer-stage-geometry@2026-12-13T21:45+08:00` 判**可合并**（P0 0 / P1 0 / P2 0 / P3 3）→ §4 回应 `eac4c37` → §2.8 第 6 行补结果 `1906a11`。
- 裁定：① 用户 20:5x 更正「min 里的结果区 = 拖动中的实时抽屉高」，`mobile-fixes` §2.8 第 3、4 条**均保留**，本支原「推翻第 3 条」作废；② 用户 20:58 提的「图片区与选图区之间塞 0 高容器」被采纳为实现（弹性垫层 `base-pad`），替代原计划的静态遮盖层与绝对定位；③ 用户 2026-12-13T22:0x 对「拖动中一帧页面底色缝（30px）」答「没感觉到」，接受，**不扩范围**到 `src/components/Sheet.tsx`；④ 无其它偏离、无越界。
- 合并：`90a5500`（`--no-ff`），`Review: reviewer-stage-geometry@2026-12-13T21:45+08:00`
- 合并后门禁（主干实测）：`npm test` 35 files / **261 tests passed**、`npx tsc --noEmit` exit 0、`npx playwright test` **2 passed**、`cargo test --manifest-path src-tauri/Cargo.toml --test merge -j 1` **2 passed**。全绿。
- 验收：**6/6 达成**（§2.8 六行逐行「达成」，真机 `3460316519002W0` 实测：内容区 720 / 导入面板 369 / 抽屉 512 / 封顶线 431）。
- 清理：worktree `git status --porcelain` 为空、无 junction → `git worktree remove F:\programing\ocr2_wt\stage-geometry` → `git branch -d task/stage-geometry`（was `1906a11`）。`git worktree list`：

```
F:/programing/ocr2                    90a5500 [main]
F:/programing/ocr2_wt/theme-contrast  abdb156 [task/theme-contrast]
F:/programing/ocr2_wt/zoom-input      2259132 [task/zoom-input]
```

- 遗留：① 快拖时仍有一帧页面底色的缝（30px 位移时 30px 宽，不含选图区像素），用户已接受；要彻底消掉须动 `src/components/Sheet.tsx` 让图片区高与抽屉位移同帧写入，属另一次改动。② 静默路径「导入面板量不到高 ⇒ 封顶失效」（此时回到旧行为，不报错）；现有实现每帧量，但无兜底。③ jsdom 测不到真实 flex 几何，三条测试只钉「喂进去的值与接线」，几何真值由真机探针证明（审核已复跑）。

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：<G2 第 3 步 / G3 待复审>
已批：<设计锁 hash 与批准时间>
未做：<下一步动作，一条命令>
勿动：<本任务禁区>
文档：.docs/tasks/stage-geometry.md §0–§5
```