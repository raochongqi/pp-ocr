# 任务文档：vector-boxes

状态：进行中
分支：`task/vector-boxes`
worktree：`F:/programing/ocr2_wt/vector-boxes`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：vector-boxes」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-12-16T15:41）：
「有一些问题：1.在结果抽屉中间档时，把抽屉向上抬会导致底部的文件选择区从应用底部露出来，说明没有固定bottom=0使容器高度动态变化。2.能不能添加一个设置项使用”矢量识别框“？如果图片上文件区域比较密集，1px的框放大之后会变成数px导致遮挡」

本任务范围＝原话第 2 条（设置项「矢量识别框」）。

作品件：无（用户口头描述）

完成判据：「原话第 2 条：设置里增加「矢量识别框」选项；开启后图片区域密集时 1px 的框放大后不再变成数 px 遮挡」——具体判定方式由 owner 在 §1.7 提出、用户拍板。

环境事实（lead 2026-12-16T15:41 实测，不是需求）：
- 主干 main = `debda42`；Windows 与 Android 包刚在 15:24 重建（未含本任务修复）。
- `adb devices -l`：emulator-5554、emulator-5556 在线（均 Android 8.0 / API 26 / WebView 69），真机未连接。
- 设备分配（lead）：本支用 emulator-5556；另一任务 drawer-lift-leak 用 emulator-5554，不要互相占设备。
```

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 新增一个用户可见的设置项，并改变放大后识别框的渲染方式与屏幕线宽（功能行为改变，按 references/tiers.md「任一为是 ⇒ 至少 T2」）。

目标：设置里多一个「矢量识别框」开关；打开后把图片放大到 4×，行框与版面区域框仍和 1× 一样细（1 CSS px），不会随放大变成数 px 盖住密集的文字区域；关掉则回到现在的样子。

### 1.1 需求（每条带来源）

- 设置浮层新增一项「矢量识别框」，右侧是开关（沿用「版面识别」那一行的结构：`Typography variant="body2"` 标题 + `Switch`，`aria-label="矢量识别框"`、`data-testid="settings-vector-boxes"`） [→ 用户原话 2026-12-16T15:41 第 2 条]
- 打开「矢量识别框」后，在取景区把图片放大（1×–4× 的任意倍数）时，识别框在屏幕上的线宽保持 1 CSS px（与 1× 时一样细），不随放大倍数变粗 [→ 用户原话 2026-12-16T15:41 第 2 条「1px的框放大之后会变成数px导致遮挡」]
- 这条规则同时覆盖行框（box-line）与版面区域框（box-region），在段落 / 段内 / 行三种已有的显示条件下都生效 [→ 用户原话 2026-12-16T15:41 第 2 条「识别框」][→ 设计稿 §2.2]
- 矢量框的几何仍随图片一起缩放、保持同一坐标系；颜色与选中语义与现在一致：行框未选 primary.light / 选中 error.main、选中行底色 action.selected；区域框全选 error.main、展开 primary.main + action.selected 底色、其余 primary.light；点行框仍选中该行、点区域框仍整段选中/取消 [→ 用户原话 2026-12-16T15:41 第 2 条][→ 设计稿 §2.2]
- 关闭「矢量识别框」时保持现有渲染与行为不变（HTML 元素的 1px 边框、放大时线宽随图片一起变粗、所有既有交互） [→ 用户原话 2026-12-16T15:41 第 2 条「添加一个设置项使用“矢量识别框”」——不打开就不改变现状]

外观：无
<!-- 设置行沿用现有三行的结构与样式（同样的标题字样式、分隔线、右侧 Switch），没有新的颜色 / 间距 / 位置数值；矢量模式只去掉用户指出的「放大后线宽随倍数变粗」，颜色、底色与布局全部沿用现有设计（.docs/design/ui-design-spec）。 -->

### 1.1.1 待裁定（owner 的提议，请用户一句话确认）

1. 默认值：提议**默认关**（用户说「添加一个设置项使用“矢量识别框”」，读作 opt-in；不打开时行为与现在完全一致）。
2. 是否记住：提议像「识别模型」「版面识别」那样持久化到 localStorage（键 `ppocr.vectorBoxes`，值 `on` / `off`），下次启动保持上次的选择。
3. 管哪些框：提议管取景区里全部识别框——行框 `box-line` 与版面区域框 `box-region`，三种视图（段落 / 段内 / 行）都管，不是只管行框。

（用户若回「可以 / 按你提议的来」，三项按上列落；有不同意见按用户原话改。）

**裁定（用户 2026-12-16T16:03，lead 原样转达）**：原话「vector-boxes：1.默认开；2.行；3.是；4.可以；暂定批准4项验收标准。」
1. 默认值 = **默认开**（覆盖 owner 原提议的默认关）：没存过值时开关是开的，识别框用矢量渲染。
2. 用 localStorage 记住（键 `ppocr.vectorBoxes`，值 on / off），下次启动保持上次选择。
3. 管取景区全部识别框：行框 `box-line` + 版面区域框 `box-region`，段落 / 段内 / 行三种视图。
4. 浏览器探针为主证据：可以。4 项验收标准：用户 2026-12-16T16:03 暂定批准。

### 1.1.2 建议·待批（不进执行范围）

- 在「矢量识别框」标题下加一行副文案（例如「放大后框线不变粗」）解释作用 [→ 建议·待批]
- 把空态取景虚线框与四角角标也换成矢量框（那是取景语汇，不是识别框） [→ 建议·待批]

### 1.2 事实核对

- `Select-String -Path src/components/Stage.tsx -Pattern 'border: 1|borderColor:|bgcolor:'` → 识别框现在是 HTML `Box`：区域框 `src/components/Stage.tsx:183`（`border: 1`）、`:184`（颜色）、`:186`（`bgcolor: hot ? "action.selected" : "transparent"`）；行框 `src/components/Stage.tsx:213`（`border: 1`）、`:214`（颜色）、`:215`（底色）。两者都按百分比绝对定位在 `stage-image` 里（`src/components/Stage.tsx:163` 起的框层）。
- `Select-String -Path src/components/ImageZoom.tsx -Pattern 'useState<ZoomView>|transform: |props.children'` → `src/components/ImageZoom.tsx:35` 缩放状态 `view` 是 ImageZoom 的内部 state；`src/components/ImageZoom.tsx:217` 的 `transform: translate(...) scale(view.scale)` 作用在包住 `props.children` 的 `zoom-inner` 上（`src/components/ImageZoom.tsx:222`）。Stage 拿不到当前倍数；HTML 的 `border: 1` 在 CSS transform 下被一起放大（视觉上 = 1 × scale）。
- 试验（`.dsh-tmp/vector-boxes/exp/ns.html`、`ns.mjs`、`ns-analyze.py`；Playwright + 系统 Chrome，dpr=1 截图后用 Pillow 沿垂直边扫像素算覆盖率）：祖先 div `transform: scale(4)` 时——HTML `border:1px` 的红边覆盖率 **4.000 CSS px**；同一祖先里的 SVG `rect` 写 `stroke-width="1" vector-effect="non-scaling-stroke"` 的蓝边覆盖率仍是 **4.000 CSS px**（`non-scaling-stroke` 不抵消祖先 HTML 的 CSS transform，不能只靠它）；改成 `stroke-width="0.25"`（= 1/4）、不带 vector-effect 的绿边覆盖率 **1.004 CSS px**；1× 下 `stroke-width="1"` 覆盖率 **1.004 CSS px**。结论：矢量模式用 SVG `rect`，`stroke-width = 1 / 当前倍数`（SVG 用户单位）才能让屏幕线宽恒为 1 CSS px。
- MUI `sx` 只把 `color` / `bgcolor` / `backgroundColor` 映射到 palette（读过 `node_modules/@mui/system/palette/palette.js`；`stroke` / `fill` 不在其中）⇒ SVG 的描边/填充颜色要用 `useTheme()` 的 `theme.palette.*` 真值，不能写 `stroke: "error.main"`。
- `Select-String -Path src/components/SettingsPopover.tsx -Pattern 'Typography variant="body2"|data-testid="settings-'` → `src/components/SettingsPopover.tsx:52` 识别模型、`:78` 版面识别、`:92` 移除末尾换行符，共三项；开关范例是 `:83`–`:88`（`slotProps={{ input: { "aria-label": "…" } }}`、`data-testid`）。
- `Select-String -Path src/App.tsx -Pattern 'useState.*localStorage|setItem\('` → 设置状态在 `src/App.tsx:62`（model）、`:63`（layoutOn）、`:65`（stripLineBreaks，不持久化）；写 localStorage 在 `src/App.tsx:205`、`:210`。`Stage` 两处调用在 `src/App.tsx:754`、`:799`；`SettingsPopover` 在 `src/App.tsx:847`–`:857`。
- `Select-String -Path .docs/tasks/zoom-input.md -Pattern '框线不随缩放变粗'` → `.docs/tasks/zoom-input.md:176` 当时就记过「可选做法是把框线宽按 1/scale 反向补偿…等你定」；本次用户原话第 2 条就是这个决定，按设置项交付。
- 现有断言依赖默认模式的 HTML 边框：`src/components/Stage.test.tsx:117`–`:123` 读 div 的 `borderColor` / `borderTopWidth`；`src/integration/results.test.tsx:155` 读 `box-region` 的 `borderTopColor` ⇒ 默认（关）必须继续渲染 HTML 框，矢量框只在开启时替换渲染。
- 设计稿 `.docs/design/ui-design-spec/spec.md:450` 把「边框与细线 1/2/3」列为 px 白名单（物理含义）；现在的 1× 线宽就是 CSS 1px（在 2.625 DPR 的设备上约 2.6 个物理像素），用户口中的「1px 的框」指它 ⇒ 本任务的「不变粗」= 各倍数下保持这个 1 CSS px 的屏幕覆盖宽，不改成 1 物理像素。
- 基线：`npx vitest run src/components/Stage.test.tsx src/components/SettingsPopover.test.tsx src/components/ImageZoom.test.tsx` → `Test Files 3 passed (3)` / `Tests 31 passed (31)`，exit 0。
- `src/test/setup.ts` 只在 `afterEach` 里 `localStorage.clear()`，不在 `beforeEach` 清 ⇒ 新增持久化用例要在自己的 `beforeEach` 里先清 localStorage，避免前一个用例写下的值串进来。
- 设备：`adb devices -l` → emulator-5556 device（本支分配）；`adb -s emulator-5556 shell dumpsys package com.ppocr.shell` → versionName=0.1.0、lastUpdateTime=2026-12-16 14:08:36（旧包，不含本支改动）。本 worktree 没有 `src-tauri/target`、没有 `jniLibs`，要上模拟器得先补本地件并重编 debug 包（见 overlay）；本轮以浏览器探针截图为主证据，设备复验若不做，§2.8 如实写「没法验 + 缺什么」。

- **更正（用户 2026-12-16T16:03 拍板默认开后）**：上一行「默认（关）必须继续渲染 HTML 框」的口径被用户改成了**默认开**（§1.1.1 裁定）。HTML 渲染分支仍保留并正确（关闭开关、或 Stage 单测 `vectorBoxes=false` 时走它），但 `src/integration/results.test.tsx:155`、`src/integration/results.test.tsx:157`、`src/integration/results.test.tsx:170`、`src/integration/results.test.tsx:175` 这四处读 HTML `borderTopColor` 的断言不再成立，需按矢量渲染改（文件加入所有权，见 §1.3 更正）。
- 注：本节引用的文件行号是改动前（`8ee60d3` 基线）的位置，改动后的行号见 §2.1；--verify-refs 只查行号存在，不查内容是否仍指同一处。
### 1.3 范围

- 文件所有权：`src/App.tsx`、`src/components/Stage.tsx`、`src/components/ImageZoom.tsx`、`src/components/SettingsPopover.tsx`、`src/components/Stage.test.tsx`、`src/components/SettingsPopover.test.tsx`、`src/components/ImageZoom.test.tsx`、`src/integration/vector-boxes.test.tsx`（新建）、`src/integration/results.test.tsx`、`.docs/tasks/vector-boxes.md`
- 禁止触碰：`src-tauri/**`、`.docs/design/**`（已批件只读）、`.docs/tasks/` 里其它任务文档、本任务 §0 与 §5（lead 写）、`src/lib/style-guard.test.ts`（不放宽白名单）、`src/lib/zoom.ts`（缩放数值规则不变）
- 历史已批：`src/components/Stage.tsx` 的框线视觉（`border: 1`、颜色语义、action.selected 底色）沿用 `.docs/design/ui-design-spec/spec.md` §2.2 与已合并的 select-copy（用户 2026-12-14 拍板）——本次不改这些值；设置浮层的行样式沿用 ui-design-spec 与 select-copy 新增的第三行——本次在其后追加第四行（用户原话第 2 条）。不推翻任何已批设计。
- 预计时长：3 小时
- 影响面：`Stage` 的 props 新增必填 `vectorBoxes: boolean`（`src/App.tsx:754`、`:799` 两处同步）；`SettingsPopover` 的 props 新增 `vectorBoxes: boolean` 与 `onVectorBoxes: (on: boolean) => void`（`src/App.tsx:847` 同步）；`ImageZoom` 新增导出 `useZoomScale(): number`（children 仍是 ReactNode，不改签名）；`App` 新增 `vectorBoxes` state 与 localStorage 键 `ppocr.vectorBoxes`。会变长的文件：`Stage.tsx` 227 → 约 310、`ImageZoom.tsx` 226 → 约 240、`SettingsPopover.tsx` 104 → 约 122、`App.tsx` 872 → 约 882。文件数：4 个源文件 + 5 个测试文件 = 9（另加任务文档）；预计净行 +130～180。**更正（用户 2026-12-16T16:03 把默认从关改成开后）**：`src/integration/results.test.tsx` 里 4 处写死 HTML `borderTopColor` 的断言必须联动改成矢量渲染的 `stroke` 属性断言，加入所有权。阈值申报（默认 600 行/文件、8 文件、+150 净行）：文件数 9 > 8 —— 条号 1.3 / 阈值 8 / 实际 9 / 原因：默认开是用户拍板，既有 results 断言与新默认冲突，必须改这个已有测试文件 / 代价：多审一个已有测试文件、无生产逻辑 / 补救：§2.2 的变异证据逐条对账；净行若超 +150 在 §2 再申报（单文件远低于 600）。

### 1.4 结构动作（宏观）

选中：**扩接口**（并在 Stage 内部收一份框描述），因为缩放状态已经在 `ImageZoom` 里、设置状态已经在 `App` 里，二者各有一个现成的拥有者；缺的只是「把当前倍数给到框」与「框的样式规则只写一份」。

| 由谁吸收 | 什么时候 | 必须写出来 |
|---|---|---|
| **扩接口** | ImageZoom 已拥有缩放状态（`src/components/ImageZoom.tsx:35`），但 children 拿不到倍数；设置状态由 App 拥有（`src/App.tsx:62` 的既有模式） | `ImageZoom` 内部新建 `ZoomScaleContext`，导出 `useZoomScale(): number`（默认 1）；Stage 增加必填 `vectorBoxes: boolean`；SettingsPopover 增加 `vectorBoxes: boolean` 与 `onVectorBoxes(on)`；App 增加 `vectorBoxes` state（初始值读 `localStorage["ppocr.vectorBoxes"] !== "off"`，**默认开**：没存过值时为开，存过 "off" 才关）与写回 effect。旧调用点：`src/App.tsx:754`、`src/App.tsx:799`（Stage 两处）与 `src/App.tsx:847`（SettingsPopover 一处）同步传参。 |
| **建接口（Stage 内）** | 同一套框的颜色 / 底色 / 点击规则要在 HTML div 与 SVG rect 两种渲染下都成立 | `Stage.tsx` 内先用同一张描述表算出每个框的 `{testId, x, y, w, h, stroke, fill, onClick}`（区域框与行框各一段，只此一份），再按 `vectorBoxes` 渲染成现有 `Box`（div + `border:1`）或 SVG `rect`（`strokeWidth = 1 / useZoomScale()`）；不复制两套颜色判定 |

**三件必答**：

1. **缝在哪**——`src/components/Stage.tsx` 的框描述表（区域框与行框的样式/命中都在这里决定）；缩放倍数的来源是 `src/components/ImageZoom.tsx` 的 `useZoomScale`。下次改框线颜色、命中或线宽规则只改这两处。
2. **公开符号怎么变**——新增导出 `useZoomScale`（ImageZoom.tsx）；`StageProps` 加必填 `vectorBoxes: boolean`；`SettingsPopoverProps` 加必填 `vectorBoxes: boolean`、`onVectorBoxes: (on: boolean) => void`；没有删除任何导出；`App` 内部新增 state 与 localStorage 键。
3. **不建整个新模块**——改动落在已有组件与既有状态拥有者里；把框的规则收成一份是「建接口」的微观动作（不建就会把同一套颜色规则复制成 HTML/SVG 两份）。命中「同一判别式出现第 2 份 ⇒ 建接口」的审计点因此在 Stage 内部消化，不留「不建」。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 加 `ZoomScaleContext` 与导出 `useZoomScale()`，在 `zoom-inner` 内 Provider 给 `view.scale`；先在 `ImageZoom.test.tsx` 写红：探针子组件读到的倍数随捏合变化（1 → 2.5） | `src/components/ImageZoom.tsx`、`src/components/ImageZoom.test.tsx` | — |
| 2 | `Stage.tsx` 把区域框与行框的样式/命中规则收成一张描述表；加 `vectorBoxes: boolean`；开时用 SVG `rect` 渲染（`strokeWidth = 1 / useZoomScale()`、几何内缩半个 stroke），关时输出与现在相同的 HTML `Box`。先在 `Stage.test.tsx` 写红：开时 `box-line` / `box-region` 是 SVG `rect` 且位于 `svg` 内，1× 的 `stroke-width` 为 1、滚轮放大到 4× 后为 0.25；开时点 rect 仍回调 `onPickBox` / `onPickRegion` | `src/components/Stage.tsx`、`src/components/Stage.test.tsx` | 1 |
| 3 | 设置浮层追加第四行「矢量识别框」开关（`data-testid="settings-vector-boxes"`、`aria-label="矢量识别框"`），新增两个 props；先在 `SettingsPopover.test.tsx` 写红（四项都在、按传入值 checked、点击交回取反值） | `src/components/SettingsPopover.tsx`、`src/components/SettingsPopover.test.tsx` | — |
| 4 | `App.tsx` 加 `vectorBoxes` state（**默认开** `localStorage.getItem("ppocr.vectorBoxes") !== "off"`、读写 `ppocr.vectorBoxes`）、两处 Stage 传 `vectorBoxes`、SettingsPopover 传值与回调；新建 `src/integration/vector-boxes.test.tsx` 写红：没存过值时默认就是矢量框（SVG 里的 `box-line` rect）、localStorage 为 on；关掉开关后回到 HTML 框、localStorage 为 off；`localStorage.setItem("ppocr.vectorBoxes", "off")` 重挂 App 仍是 HTML 框；再打开后回到矢量框 | `src/App.tsx`、`src/integration/vector-boxes.test.tsx` | 2、3 |
| 5 | 浏览器探针 `.dsh-tmp/vector-boxes/probe.mjs`：Playwright + 系统 Chrome（412×915、DPR 2.625、demo 数据）跑 on/off × 1×/4× 四组，1× 与 4× 截图后用 Pillow 沿行框与区域框顶边的垂线算屏幕覆盖率（physical ÷ dpr → CSS px），并做 4× 对齐与真实点击选中；输出 JSON + 截图到 `.dsh-tmp/vector-boxes/evidence/` | `.dsh-tmp/vector-boxes/**` | 4 |
| 6 | 受影响单测 + 类型：`npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/components/SettingsPopover.test.tsx src/integration/vector-boxes.test.tsx src/integration/results.test.tsx`、`npx tsc --noEmit`；再按 §2 自审做变异证据 | —（验证） | 4 |

**拆的规矩**：每一步后代码都能编译（1 只加导出并接线、2 在 Stage 用 1 的导出、3 独立、4 把 2/3 接进 App）；5–6 是验证。步数 6，未超 T2 的 8 步。

### 1.6 容易错忘漏的地方（≥3）

- `vector-effect="non-scaling-stroke"` 抵消不了祖先 HTML 的 CSS transform（上面 1.2 实测 4× 仍是 4.000 px）：必须用 `stroke-width = 1 / 当前倍数`；只写 `vector-effect` 拿不到不变粗。
- MUI `sx` 不把 `stroke` / `fill` 映射到 palette：写 `stroke: "error.main"` 会输出非法颜色；SVG 的描边 / 填充要用 `useTheme()` 的 `theme.palette.error.main` / `primary.light` / `primary.main` / `action.selected` 真值。
- jsdom 不排版也不做 transform，`getComputedStyle(div).borderTopWidth` 读到的恒是 1px、看不出放大变粗；单测只能钉「rect 的 `stroke-width` 属性 = 1/倍数」，像素级线宽必须靠浏览器截图量（§1.7 #2）。
- 当前倍数要从 ImageZoom 的 state 来（`useZoomScale` 走 React context，值变才重渲染）；在 Stage 里一次性读 `data-zoom-scale` 会拿到过期值，放大后框线粗细不更新。非矢量模式不要变成 context 消费者（否则每次缩放都重渲染全部 HTML 框）。
- HTML 的 border 画在盒子内侧，SVG stroke 默认以路径为中心向外扩半个线宽：rect 几何要按 `stroke / 2` 内缩（用户单位），否则框线会压到框外 / 贴图片顶边时被裁；极小框 `width/height` 用 `Math.max(0, …)` 兜底。
- 框层的父容器是 `pointerEvents: "none"`（`src/components/Stage.tsx:164` 起）：SVG 根继承 none，`rect` 必须自己 `pointer-events: all`（并保留 `cursor: pointer`）才点得到；区域框仍排在行框前面、行框在上（与现在 DOM 顺序一致），段内视图里点区域框要能落到区域框。
- 点击吞掉逻辑在 `ImageZoom` 根节点的 `onClickCapture`（`src/components/ImageZoom.tsx:190`）：SVG rect 的 click 必须照常冒泡到 root；放大拖动后的第一次 click 仍要被吞，原地点击仍要选中。
- **更正（用户 2026-12-16T16:03 拍板默认开后）**：`vectorBoxes` 默认开，App 默认在结果区渲染 SVG 框；HTML 的 `border: 1` 只留在 `vectorBoxes=false` 分支，由 Stage.test.tsx 里旧用例（helper 默认 false）守住。既有 `src/integration/results.test.tsx:155`、`src/integration/results.test.tsx:170`、`src/integration/results.test.tsx:157`、`src/integration/results.test.tsx:175` 四处 `borderTopColor` 断言是默认关时的写法，默认开后必须同步改成矢量框的 `stroke` 属性断言（颜色值 `#d32f2f`）或行为断言；`results.test.tsx` 因此加入所有权（见 §1.3 更正）。不改 `border: 1` 的值。
- 设置状态要像 `layoutOn` 一样从 localStorage 初始化并写回（键名别用 `vector-boxes` 这类不一致的命名）；测试的 `beforeEach` 自清 localStorage（setup 只在 afterEach 清）。设置打开时取景区在 Modal 底下仍然挂载，放大倍数不重置；切回关闭时 HTML 框按当前倍数渲染（框线会立刻变粗，这是预期的现状）。
- 高 DPR 下的「1px」是 CSS 1px（在 412×915、DPR 2.625 的探针里约 2.625 物理像素），不是 1 物理像素；量的时候用「物理像素覆盖率 ÷ DPR」报 CSS px，别把 2.625 当成变粗。
- 背景图里有浅灰文字块（demo 图的 `#d8d5cc`），探针扫线用「蓝度 = (B−R)/(245−66)」或纯色区取线，避免把灰块算进框线覆盖；扫描线要选在框顶边附近无灰块的区域（行 1 / 区域 2 的顶边上方是空白）。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 设置浮层出现第四项「矢量识别框」开关；默认开（没存过值时就是开的）；关掉后关闭设置再打开、以及刷新页面后仍为关；再打开后刷新为开 | [→ 用户原话 2026-12-16T15:41 第 2 条] | `npx vitest run src/components/SettingsPopover.test.tsx src/integration/vector-boxes.test.tsx` 全绿；浏览器探针点击 `settings-vector-boxes` 前后读 `aria-checked` 与 `localStorage["ppocr.vectorBoxes"]`，刷新后重开设置再读；截图 `.dsh-tmp/vector-boxes/evidence/after-settings-on.png` | 系统 Chrome；默认开 + localStorage 持久化（用户 2026-12-16T16:03） | 用户 2026-12-16T16:03 暂定批准 |
| 2 | 开启「矢量识别框」后，图片放大到 4× 时行框与版面区域框在屏幕上的线宽与 1× 时相同（都约 1 CSS px），不随倍数变粗；关闭时 4× 的线宽约为 1× 的 4 倍（现状） | [→ 用户原话 2026-12-16T15:41 第 2 条] | `node .dsh-tmp/vector-boxes/probe.mjs`（Playwright + 系统 Chrome，视口 412×915、DPR 2.625、demo 数据）：1× 与 4× 各截一张图，用 Pillow 沿行框 / 区域框顶边的垂线算边框覆盖率（物理像素 ÷ DPR = CSS px）；输出 on/off × 1×/4× 四组：on 两档相差 ≤ 0.3 CSS px，off 的 4× ≥ 3× 的 1×；截图 `.dsh-tmp/vector-boxes/evidence/after-vector-on-4x.png`、`after-vector-off-4x.png` | 系统 Chrome（Playwright channel chrome）；dpr=2.625 的 412×915 竖屏视口；demo 数据 | 用户 2026-12-16T16:03 暂定批准 |
| 3 | 开启后框仍随图片同倍率缩放对齐；放大 4× 后点行框能勾选/取消对应行、段落视图点区域框能整段选中/取消；颜色语义与关闭时一致（未选浅蓝、选中红、展开深蓝 + 浅底） | [→ 用户原话 2026-12-16T15:41 第 2 条][→ 设计稿 §2.2] | 同一探针：4× 时读选区 rect 与 `stage-image` 的 `getBoundingClientRect`（宽高比 = 取景区倍数，误差 ≤ 0.5 px）；用真实鼠标点一个行框与一个区域框后读对应 `row` checkbox 的 checked 与 rect 的 `stroke` 属性；截图 `.dsh-tmp/vector-boxes/evidence/after-vector-on-4x-selected.png`；`npx vitest run src/components/Stage.test.tsx src/components/ImageZoom.test.tsx` 全绿 | 同 #2；demo 数据（2 段 14 行） | 用户 2026-12-16T16:03 暂定批准 |
| 4 | 关闭「矢量识别框」时维持现有外观与交互不回归：HTML 行框 / 区域框的 1px 边框、放大后同倍率变粗、勾选与视图切换照旧 | [→ 用户原话 2026-12-16T15:41 第 2 条（设置项不打开时现状不变）] | `npx vitest run src/components/Stage.test.tsx src/components/SettingsPopover.test.tsx src/components/ImageZoom.test.tsx src/integration/results.test.tsx` 全绿；`npx tsc --noEmit` exit 0；探针 off 组数据同 #2 | 系统 Chrome + jsdom；同 #2 | 用户 2026-12-16T16:03 暂定批准 |

说明：设备侧（emulator-5556 / Android 8 / WebView 69）复验不在上表：旧包不含本支改动，本 worktree 没有 `src-tauri/target` 与 Android 本地件，要验需重编 debug 包；浏览器探针与它同类 Blink 行为，作为本轮主证据，若时间允许再补设备截图并在 §2.8 记「达成」。

### 1.8 参考与交付

- 参考文档：`src/components/Stage.tsx` / `Stage.test.tsx` / `ImageZoom.tsx` / `SettingsPopover.tsx`（要改的实现与测试）；`.docs/tasks/zoom-input.md:176`（「框线不随缩放变粗」的旧提议）；`.docs/design/ui-design-spec/spec.md` §2.2 / §5.9（框线坐标系与 px 白名单）；`.docs/subagent-overlay.md`（门禁、DPR、设备事实）
- 交付物：代码（1.3 清单 4 个源文件）+ 测试（3 个既有测试文件改动 + `src/integration/vector-boxes.test.tsx`）+ 探针脚本与截图（`.dsh-tmp/vector-boxes/`，进程产物不进 git）+ 任务文档 §1/§2/§4。无设计稿变更、不派看图助手。

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| `src/components/ImageZoom.tsx:11-23` | 新增 `ZoomScaleContext`（默认 1）与导出 `useZoomScale()`；`src/components/ImageZoom.tsx:237` 在 `zoom-inner` 里用 Provider 把当前 `view.scale` 给到子内容，矢量框的线宽补偿读它 |
| `src/components/Stage.tsx:34` | `StageProps` 新增必填 `vectorBoxes: boolean` |
| `src/components/Stage.tsx:109-156` | `DrawnBox` + `HtmlBoxes`：区域框 / 行框的归一化矩形、颜色（theme 真值）、底色、回调、testId 收成一张描述表；HTML 分支保持 `border: 1` 与原 transition、原命中顺序 |
| `src/components/Stage.tsx:158-200` | `VectorBoxes`：同一份描述画成 `svg` 的 `rect`；`strokeW = 1 / useZoomScale()`（`:169`），矩形按 `strokeW / 2` 内缩（`:183-186`），`strokeWidth = strokeW`（`:188`），`pointerEvents: all` 可点，`data-testid="vector-boxes"` |
| `src/components/Stage.tsx:252-287` | 组装描述表：区域框在前、行框在后；区域 `all → error.main / hot → primary.main / else primary.light`、底色 `hot ? action.selected : transparent`；行 `on → error.main`、底色 `on ? action.selected : transparent` |
| `src/components/Stage.tsx:303` | 渲染二选一：`vectorBoxes ? <VectorBoxes …/> : <HtmlBoxes …/>` |
| `src/components/SettingsPopover.tsx:21-26` | props 新增 `vectorBoxes` 与 `onVectorBoxes` |
| `src/components/SettingsPopover.tsx:104-115` | 第四行「矢量识别框」+ `Switch`（`data-testid="settings-vector-boxes"`、`aria-label="矢量识别框"`），受控 `checked` / `onChange` |
| `src/App.tsx:66-67` | `vectorBoxes` state：`localStorage.getItem("ppocr.vectorBoxes") !== "off"` ⇒ 没存过值默认开，存过 off 才关 |
| `src/App.tsx:217-219` | 写回 `ppocr.vectorBoxes` = on / off（像 model / layout 一样记住） |
| `src/App.tsx:770`、`src/App.tsx:816`、`src/App.tsx:861`、`src/App.tsx:865` | 两处 Stage 传 `vectorBoxes`；SettingsPopover 传 `vectorBoxes` 与 `onVectorBoxes={setVectorBoxes}` |
| `src/components/ImageZoom.test.tsx:185-200` | 新增 `useZoomScale` 探针用例（1 → 2.5） |
| `src/components/Stage.test.tsx:27`（helper 默认 `vectorBoxes: false`）、`:163-210` | 旧 HTML 用例继续守 `border: 1` 现状；新增 4 条矢量框用例（SVG 结构、4× 补偿、点击、颜色语义） |
| `src/components/SettingsPopover.test.tsx:8-19`（helper props）、`:24-31`、`:80-96` | 四项都在 + 第四项受控开关行为 |
| `src/integration/vector-boxes.test.tsx:1-80`（新文件） | App 级：默认开、关掉回 HTML、off / on 重开仍在、默认开下点段落框全选/取消 |
| `src/integration/results.test.tsx:154-158`、`src/integration/results.test.tsx:170-177` | 默认开下原 `borderTopColor` 断言改为 SVG rect 的 `stroke` 断言（颜色 `#d32f2f`），守的仍是「点段落框整段选中 / 取消」（桌面 + 手机抽屉） |
| `.docs/tasks/vector-boxes.md` | §1 用户 16:03 裁定与随之的更正、§2 结果、§4 修复 |

改动统计（不含任务文档）：4 个源文件 + 5 个测试文件（含新文件 80 行）；`+365 / −72`，净 `+293`。

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么（坏了用户看到什么） | 变异证据（改坏后红在哪条） |
|---|---|---|
| `src/components/ImageZoom.test.tsx:186`「子内容读到的倍数跟着缩放变…」 | 缩放倍数没经 context 下发时，矢量框永远按 1× 画线宽（4× 时又变粗 4 倍） | M1 去掉 Provider → `1 failed`：`Expected element to have text content: 2.5 Received: 1` |
| `src/components/Stage.test.tsx:167`「开启后行框与区域框画在 SVG 里，1× 的线宽是 1」 | 开关开着却还是 HTML 框 / 没有 SVG：「矢量识别框」没生效 | M2 渲染短路成 `HtmlBoxes` → `4 failed｜12 passed`：`Unable to find an element by: [data-testid="vector-boxes"]`、`AssertionError: expected 'div' to be 'rect'` |
| `src/components/Stage.test.tsx:178`「放大到 4× 时线宽反向补偿到 1/4…」 | 4× 时线宽不反向补偿：框线仍是 4 CSS px 盖住密集文字 | M3 `strokeW = 1` → `1 failed｜15 passed`：`expect(element).toHaveAttribute("stroke-width", "0.25")` / Received `stroke-width="1"`；M1 去掉 Provider → 同条红（Received `"1"`） |
| `src/components/Stage.test.tsx:186`「开启后点 rect 仍走原回调…」 | 矢量框点不中或丢了 onClick：放大后点框不勾选 | M4 去掉 rect 的 `onClick` → `1 failed｜15 passed`：`expected "vi.fn()" to be called with arguments… Number of calls: 0` |
| `src/components/Stage.test.tsx:198`「颜色语义不变…」 | 选中红 / 未选浅蓝 / 展开深蓝 + 浅底在矢量模式下丢失：用户分不清选中态 | M5 区域去掉 `all → error.main` → `2 failed｜14 passed`：`expect(element).toHaveAttribute("stroke", "#d32f2f")` 失败、`expected 'rgb(66, 165, 245)' to be 'rgb(211, 47, 47)'` |
| `src/components/SettingsPopover.test.tsx:24`「打开时显示四项设置」 | 设置里没有第四项「矢量识别框」：用户找不到开关 | M6 标题改成「矢量框」→ `1 failed｜8 passed`：`Unable to find an element with the text: 矢量识别框` |
| `src/components/SettingsPopover.test.tsx:80`「第四项…按传入值勾选，点一下把取反后的值交回去」 | 开关点了不回传 / 回传错值：用户关不掉也开不了 | M6b `onChange` 恒传 `true` → `1 failed｜8 passed`：`expect(onVectorBoxes).toHaveBeenLastCalledWith(false)` 不满足（收到 true） |
| `src/integration/vector-boxes.test.tsx:21`「没存过值时默认开…」 | 默认开（用户 16:03 拍板）不成立 / 结果区不是 SVG rect / 没落盘 on | M7 初始值改 `useState(false)` → `4 failed｜1 passed`：`AssertionError: expected 'div' to be 'rect'`；M8 写错 key → `3 failed｜2 passed`：`expected null to be 'on'` |
| `src/integration/vector-boxes.test.tsx:34`「默认开时点段落框仍能整段选中、再点取消…」 | 默认矢量框下 App 的点击链路（SVG rect → onPickRegion → 选中态）断了 | M5 → `1 failed`：`expected '#42a5f5' to be '#d32f2f'`；M7 → `expected null to be '#d32f2f'` |
| `src/integration/vector-boxes.test.tsx:45`「关掉开关：识别框回到 HTML 框并记住 off」 | 关掉后不是 HTML 现状 / 没记住 off | M7 → `expected 'on' to be 'off'`；M8 → `expected null to be 'off'` |
| `src/integration/vector-boxes.test.tsx:57`「存过 off 时重开 App 仍是关…再打开开关后回到矢量框并记 on」 | off 没被记住 / 再打开后没切回矢量框 / 没记 on | M9 初始值恒 `true` → `1 failed｜4 passed`：`AssertionError: expected 'rect' to be 'div'`；M8 → `expected 'off' to be 'on'`；M7 该条通过（false 恰与存储 off 同值，已由 M9 补红） |
| `src/integration/vector-boxes.test.tsx:72`「已经存过 on 时重开 App 默认就是矢量框」 | 存过 on 没被读回：用户下次打开又回到粗 HTML 线 | M7 → `expected 'div' to be 'rect'` |
| `integration/results.test.tsx` 两条段落框用例（改断言为 `stroke`） | 默认开后既有「点段落框第一下整段全选、第二下取消」（桌面 + 手机抽屉）仍成立 | M5 → `-t "段落框"`：`2 failed｜16 skipped`，`expected '#42a5f5' to be '#d32f2f'` |

**红 → 绿**：实现前跑 `npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/components/SettingsPopover.test.tsx src/integration/vector-boxes.test.tsx src/integration/results.test.tsx` → `Failed Tests 12`（当时 5 个文件共 59 条：ImageZoom 1、Stage 3、SettingsPopover 2、vector-boxes 4、results 2；红因含 `useZoomScale is not a function`、`Unable to find … vector-boxes`、`Unable to find the text: 矢量识别框`、`expected 'div' to be 'rect'`、`stroke` 属性为 null）。实现后同一组全绿（最终受影集合见 2.3）。12 组变异（M1–M9，含 M6b）逐条改回并用 grep 核对（`const strokeW = 1 / scale`、`ZoomScaleContext.Provider value={view.scale}`、rect 的 `onClick={b.onClick}`、`stroke: all ? …`、`onChange={(event) => props.onVectorBoxes(event.target.checked)}`、`ppocr.vectorBoxes` 写回与 `!== "off"` 初始值均在原位）。

### 2.3 门禁输出

```
$ npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/components/SettingsPopover.test.tsx src/lib/style-guard.test.ts src/lib/component-test-coverage.test.ts src/integration
 Test Files  13 passed (13)
      Tests  136 passed (136)
vitest exit=0
$ npx tsc --noEmit
（无输出）
tsc exit=0
```

跑的是受影响集合：改动组件（ImageZoom / Stage / SettingsPopover）的 3 个同名测试 + 2 个守门测试 + `src/integration` 全部 8 个文件（因为改了 App.tsx，所有走 `renderApp` 的集成用例都受影响）。全量测试留给 lead 合并后在主干跑（owner 不跑全量）。

### 2.4 设计一致性（有设计稿时）

外观：无（§1.1），本任务无设计件 / 设计锁，不派看图助手；`vectorBoxes` 只改用户指出的「放大后线宽随倍数变粗」，颜色、底色、布局、设置行样式全部沿用现有实现，未新增外观数值。

实现截图（`.dsh-tmp/vector-boxes/evidence/`，供审核者用绝对路径打开）：
- `after-settings-on.png`（默认开时的四项设置；第四项「矢量识别框」在最下面，开关为开）
- `after-vector-on-1x.png`、`after-vector-on-4x.png`（开启，行视图 1× / 4×，4× 线仍细）
- `after-vector-on-region-4x.png`（开启，段落视图区域框 4×）
- `after-vector-on-4x-selected.png`、`after-vector-on-4x-region-selected.png`（4× 下点击后选中红）
- `after-vector-off-4x.png`、`after-vector-off-region-4x.png`、`after-vector-off-1x.png`（关闭对照：4× 粗约 4 CSS px）

### 2.5 自审（T2/T3 八条；T1 只做 1/5/6）

> 级别：T2　跳过：无。I0 由 owner 自己 grep + 对照实验；验收 4 条用户 2026-12-16T16:03 暂定批准；全量测试不在 owner（lead 合并后在主干跑）；设备侧见 1.7 说明。

1. **变异**：§2.2 的 12 组（M1、M2、M3、M4、M5、M6、M6b、M7、M8、M9，其中 M1/M5/M7 各命中多条）全部「改坏 → 指定测试红 → 改回 → 重跑绿」。改回后 `npx vitest run …` → `Test Files 13 passed (13)` / `Tests 136 passed (136)`、tsc exit 0。
2. **接线**：`src/App.tsx:67` 初始默认开 → `:770`/`:816` 传 `vectorBoxes` → `src/components/Stage.tsx:303` 条件渲染 → `src/components/Stage.tsx:169` `1 / scale`；缩放侧 `src/components/ImageZoom.tsx:237` Provider → `useZoomScale()`（`:21-22`）→ `src/components/Stage.tsx:169`；设置侧 `src/components/SettingsPopover.tsx:112` onChange → `src/App.tsx:865 onVectorBoxes={setVectorBoxes}` → `src/App.tsx:218` 写 localStorage。删/换任一环会红：M1（Provider）→ ImageZoom + Stage 4× 红；M2（条件）→ Stage 4 条红；M4（rect onClick）→ 点击红；M7/M8/M9（初始值 / 写回）→ vector-boxes 集成红。
3. **用例名 vs 断言**：逐条核对（名字里的动词/形容词都落实到断言）：`画在 SVG 里` → `tagName === "rect"` + `closest("svg")`；`线宽是 1` / `补偿到 1/4` → `stroke-width` 1 → 0.25 且 `data-zoom-scale=4`；`走原回调` → `onPickRegion(regions[0])` / `onPickBox(2)` 且 rect 标签；`颜色语义不变` → 选中行 `stroke #d32f2f` + `fill rgba(0,0,0,0.08)`、未选 `#42a5f5` / `transparent`、全选区域红、展开区域 `#1976d2` + 浅底；`默认开` → 开关 checked true + tagName rect + `localStorage="on"`；`记住` → localStorage 断言 + 重开/重挂后仍生效。没有发现名不副实的用例。
4. **测试的价值**：每条都能说出「X 坏了用户会看到 Y」（§2.2 第二列）。没有测私有函数 / 常量 / 日志文案；夹具沿用现有 `lines`（2 条）/ `regions`（1 条）/ demo（14 行 2 段），没有堆新语料，删掉 90% 也只会影响同一句断言。新集成文件 80 行（<200 行）。5 条集成用例给了单例 15000ms 超时：默认 5000ms 时首次跑出现 `TestTimeoutError`（实测该文件在机器忙时 5.3s；正常一轮 1.6–2.2s/条），是放宽超时而非删断言。
5. **注释 vs 事实**：grep 核过 —— `src/components/Stage.tsx:169` 确为 `const strokeW = 1 / scale;`；`src/components/Stage.tsx:188` `strokeWidth={strokeW}`；`src/App.tsx:67` 初始值 `!== "off"`；`src/App.tsx:218` 写回键 `ppocr.vectorBoxes`；`src/components/SettingsPopover.tsx:110` `data-testid="settings-vector-boxes"`；颜色断言对照 theme：`#d32f2f` = error.main、`#42a5f5` = primary.light、`#1976d2` = primary.main、`rgba(0, 0, 0, 0.08)` = `node_modules/@mui/material/styles/createPalette.js:49` 的 action.selected（light）。「约 1 CSS px」的实测为 0.964–1.000（§2.8 #2）。§1.2 的行号是改动前基线的，见 §1.2 末尾注。
6. **静默路径**：纯渲染 / 本地状态，没有网络或 IO 的失败分支；localStorage 任何非 `off` 值都当开（不白屏）；`useZoomScale` 在 Provider 外默认 1（退化为 1× 线宽）；极小框宽高 `Math.max(0, …)` 兜底。开关不渲染或回调不接会被 M2 / M6 / M6b / M8 的测试拦住。没有需要新增的报错文案。
7. **最薄弱的一处**：设备侧未验——emulator-5556（Android 8 / WebView 69）没跑过（本 worktree 没有 `src-tauri/target` 与 Android 本地件，旧包不含改动；§1.7 已定浏览器探针为主证据）；像素只抽了行 9 的顶边与区域 2 的底边两条边（DPR 2.625、412×915、demo 数据），没有逐框全量量；WebView 69对 `stroke-width=0.25` + 祖先 `scale(4)` 的栅格化结果未实测（同 Blink 内核预期一致）。
8. **边界**：没有把别的模块内部当自己的用（只用 `useZoomScale` 这个导出与 theme palette）；无 `any`；props 都是对象；`Stage.tsx` 310 行 < 600；**越过两条默认阈值**（文件 9 > 8、净行 +293 > +150）已按格式申报如下；落盘只新增 localStorage 键 `ppocr.vectorBoxes`（on/off），旧版本忽略、非法值当开 ⇒ 回退安全，无旧数据迁移、不需要版本号；没有改所有权之外的文件（`results.test.tsx` 已在 §1.3 更正里加入）。

阈值申报：条号 §1.3 / 阈值：文件数 8、净行 +150（overlay 未配置，用 references 默认值） / 实际：文件 9（4 源 + 5 测试），净行 +293（`+365 / −72`，含新测试文件 80 行；不含任务文档） / 原因：新增一个设置项 + 第二种框渲染方式，必须在 Stage 内把规则收成一张描述表（+143 行）；用户把默认从关改开后，既有 results.test.tsx 4 处 `borderTopColor` 断言必须联动改；4 个测试文件有增改、另加一个集成测试文件 / 代价：审核面比预估多 1 个测试文件、约 110 行，无新依赖 / 补救：§2.2 的 12 组变异 + §2.8 的 4 条验收逐条实测；生产改动只落 4 个文件，单文件最大 Stage.tsx 310 行。

### 2.6 顺带发现（不在本支修）

- 探针观察到：取景区里图片横向比视口窄时（1× 到约 2.6×）`clampView` 把 x 恒夹 0，滚轮以偏离中心的点为锚时横向锚点不固定（纵向同受此 clamp 规则）——既有 zoom-input 的缩放语义，不属本支。本支的框对齐 / 线宽不受影响（1×↔4× 相对图片中心漂移 ≤ 0.000007 CSS px）。不改。
- 设备 emulator-5556 上装的是 14:08 的旧包，不含本支改动；没有构建/重装 APK（见 §1.7 说明与 §2.5 第 7 条）。

### 2.7 收尾证据

```powershell
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'vector-boxes.*(vitest|vite\.js|playwright|headless)|--port 1427|playwright_chromiumdev_profile' } | Select-Object ProcessId,Name
# 输出只有这条 pwsh 命令自己 + 承载它的 DeepSeek Harness.exe；无 node / vite / chrome / playwright 进程
$ Get-NetTCPConnection -LocalPort 1427 -ErrorAction SilentlyContinue
# 无输出（探针结束后已停掉 npm run dev 与 vite 子进程，端口关闭）
```

探针 / 分析脚本 / 截图 / JSON 都在 `.dsh-tmp/vector-boxes/`（被 `.gitignore` 忽略；`git status --porcelain` 不列它）。后台 job `pwsh-4c52bcc679d24b47`（npm run dev）与 `pwsh-0d82ba25922a402c`（轮询）均已 killed，子进程另按命令行手动停掉并确认 1427 不可达。

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 设置浮层出现第四项「矢量识别框」开关；默认开（没存过值时就是开的）；关掉后关闭设置再打开、以及刷新页面后仍为关；再打开后刷新为开 | `npx vitest run src/components/SettingsPopover.test.tsx src/integration/vector-boxes.test.tsx` → 14 passed (14)，exit 0（含 SettingsPopover 9 + vector-boxes 5）；`node .dsh-tmp/vector-boxes/probe.mjs` 的 settings 场景实测 `defaultChecked:true → afterOff {checked:false, stored:"off"} → afterReloadOff {checked:false, stored:"off"} → afterOn {checked:true, stored:"on"} → afterReloadOn {checked:true, stored:"on"}`；截图 `.dsh-tmp/vector-boxes/evidence/after-settings-on.png`（四项菜单、开关开） | 达成 |
| 2 | 开启「矢量识别框」后，图片放大到 4× 时行框与版面区域框在屏幕上的线宽与 1× 时相同（都约 1 CSS px），不随倍数变粗；关闭时 4× 的线宽约为 1× 的 4 倍（现状） | `node .dsh-tmp/vector-boxes/probe.mjs`（Playwright + 系统 Chrome，412×915、DPR 2.625、demo 数据，等布局稳定 900ms）→ `python .dsh-tmp/vector-boxes/analyze.py .dsh-tmp/vector-boxes/evidence`（Pillow 沿垂线算蓝度覆盖率 ÷ DPR）：**开·行框** 1× 0.992 → 4× 0.964 CSS px（Δ0.028 ≤0.3）；**开·区域框** 1× 1.000 → 4× 0.994（Δ0.006）；**关·行框** 1× 0.985 → 4× 3.993（4.054 倍 ≥3）；**关·区域框** 1× 0.994 → 4× 3.999（4.023 倍 ≥3）。实测位置：行 9 的顶边（扫描窗口 ±2.5 CSS px）与区域 2 的底边（±5.5/±2.5）；1× 行框只有约 5.85 CSS px 高，首版窗口把下边框也扫进来（1.958），收窄后 0.992。原始数据取行 9 / 区域 2 的归一化位置（`probe.json` 的 rect1/rect4 均照抄）；截图 `.dsh-tmp/vector-boxes/evidence/after-vector-on-1x.png`、`after-vector-on-4x.png`、`after-vector-off-4x.png`、`after-vector-off-region-4x.png` | 达成 |
| 3 | 开启后框仍随图片同倍率缩放对齐；放大 4× 后点行框能勾选/取消对应行、段落视图点区域框能整段选中/取消；颜色语义与关闭时一致（未选浅蓝、选中红、展开深蓝 + 浅底） | 同一探针（开启）：矩形包围盒 4×/1× 宽度比 = 4.000000（行）、3.9999998（区域），框中心相对图片的归一化位置 1×↔4× 漂移 ≤ 0.000008 CSS px（≤0.5）；4× 下真实鼠标点行框 → `stroke:"#d32f2f"`、对应第 9 行 checkbox `checked:true`；再点 → `#42a5f5` / false；段落视图 4× 点区域框 → `stroke:"#d32f2f"`，再点 → `#42a5f5`；颜色对比：行框未选 `#42a5f5`、选中 `#d32f2f` + `fill rgba(0,0,0,0.08)`，区域全选 `#d32f2f`、展开 `#1976d2` + 浅底（Stage.test 用例断言）。`npx vitest run src/components/Stage.test.tsx src/components/ImageZoom.test.tsx` → 2 files / 28 tests passed，exit 0。截图 `.dsh-tmp/vector-boxes/evidence/after-vector-on-4x-selected.png`、`after-vector-on-4x-region-selected.png` | 达成 |
| 4 | 关闭「矢量识别框」时维持现有外观与交互不回归：HTML 行框 / 区域框的 1px 边框、放大后同倍率变粗、勾选与视图切换照旧 | `npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/components/SettingsPopover.test.tsx src/lib/style-guard.test.ts src/lib/component-test-coverage.test.ts src/integration` → `Test Files 13 passed (13)` / `Tests 136 passed (136)`，`vitest exit=0`；`npx tsc --noEmit` 无输出、`tsc exit=0`；探针 off 组：tagName=div、1× 0.985/0.994 → 4× 3.993/3.999 CSS px（约 4 倍，同现状）；off 1× 截图 `.dsh-tmp/vector-boxes/evidence/after-vector-off-1x.png`。既有 results.test 的段落框用例仍在（断言已按默认矢量框改为 stroke） | 达成 |

结论：**4/4 达成**（用户 2026-12-16T16:03 暂定批准 4 项；眼睛可复查的图见 §2.4 清单）。设备侧复验不在验收内、未做（原因见 §1.7 说明与 §2.5 第 7 条）；§2.3 的门禁是受影响集合，全量留给 lead 在主干跑。

---

## §3 审查意见（审核者 vector-reviewer@2026-12-16T16:37:37+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮

findings：无（P0 / P1 / P2 均为 0）。

```
判定：可合并
P0：0   P1：0   P2：0   P3：2（不打回）

已测：
  C1 验收对账    过：§0 有完成判据；§1.7 四条均带来源/判定方式/前提/拍板（用户 2026-12-16T16:03 暂定批准），各自被测试 + 探针命令/截图钉住；反向查新测试、useZoomScale、localStorage 持久化均能追回用户 16:03 裁定，无越界功能。
  C2 变异抽查    过：实抽 3 条，改坏→红→git checkout -- <文件>→git status --porcelain 为空。① Stage.tsx `strokeW = 1 / scale`→`1`：Stage.test 1 failed|15 passed（Expected "0.25" Received "1"）；② ImageZoom.tsx `value={view.scale}`→`1`：ImageZoom+Stage 2 failed|26 passed；③ App.tsx `!== "off"`→`=== "off"`：integration/vector-boxes 1 failed|4 skipped（expected 'div' to be 'rect'）。
  C3 接线        过：`src/components/Stage.tsx:303` 条件渲染 + `src/components/ImageZoom.tsx:237` Provider → `Stage.tsx:168-169` useZoomScale / 1÷scale；变异②红在 Stage 4× 用例与 ImageZoom 探针。
  C4 静默路径    过：纯渲染/本地状态，无网络或 IO 失败分支；非 off 值当开不白屏；Provider 外 useZoomScale 默认 1；`Math.max(0, …)` 兜底极小框；无新增失败文案需求。
  C5 话术核对    过：grep `strokeW`、`ZoomScaleContext.Provider value`、`ppocr.vectorBoxes`、`settings-vector-boxes`、Stage.tsx:303、App.tsx:67/218 与 §2.1 一致；diff 文件列表与 §1.3/§2.1 所有权一致；`git diff --stat` 680 增 72 删（含本文档 315 行）= 代码 +365/−72、净 +293、新文件 80 行，与 §2.1 相符。
  C6 复跑门禁    过：`npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/components/SettingsPopover.test.tsx src/lib/style-guard.test.ts src/lib/component-test-coverage.test.ts src/integration` → 13 files / 136 tests passed，exit 0；`npx tsc --noEmit` exit 0；还原后 `Stage+ImageZoom+integration/vector-boxes` → 3 files / 33 tests passed，`git status --porcelain` 为空。
  C7 真机点击    有：分别打开 after-settings-on.png（第四行「矢量识别框」开关开）、after-vector-on-4x.png / after-vector-off-4x.png（开：细线；关：约 4× 粗）、after-vector-on-1x.png、after-vector-on-4x-selected.png 等；探针是真实 Playwright + 系统 Chrome 的滚轮/点击；coverage.json 载 on 0.992→0.964 / 1.000→0.994 CSS px，off 0.985→3.993 / 0.994→3.999 CSS px，归一化中心漂移 ≤1e-5 CSS px、宽比 4.000。
  D1 设计一致    N/A：§1.1 写「外观：无」，无设计件/设计锁；颜色、底色、设置行结构沿用既有实现，只按用户原话改放大后的线宽。
  C8 模块边界与抽象 过：层级 0 违规（style-guard + component-test-coverage 绿）；无 reach-in，唯一新导出 useZoomScale 由 Stage 使用；扩接口的旧调用点 App.tsx:770/816/861 全部更新；Stage 内 DrawnBox 描述表 + HtmlBoxes/VectorBoxes 共用一份颜色/命中/几何规则，无第二份判别式；无 any、无位置参数堆叠。阈值 9 文件 / +293 净行已按格式申报。

P3（不打回）：
- 设备侧（emulator-5556 / Android WebView 69）未复验，仅浏览器 Chrome 探针（用户 16:03 同意以浏览器探针为主证据，§1.7 已说明）。
- 像素覆盖率只量了行 9 顶边与区域 2 底边两条边，未逐框全量扫描；不影响本轮判定。

最重的一条：无（无 P0 / P1 / P2）。
修完回看：无（可合并）。
```

---

## §4 修复记录

<!-- owner 写。对每条 finding 的回应。 -->

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|

---

## §5 收尾

- 闸口记录：G1 通过（用户 2026-12-16T16:03 暂定批准 4 条验收；默认开、localStorage 记住、管全部识别框、浏览器探针为主）；G3 第 1 轮可合并（审核者 vector-reviewer@2026-12-16T16:37:37+08:00；P0=0 / P1=0 / P2=0 / P3=2，不打回）。
- 裁定：无偏离申报；默认值由 owner 提议的「默认关」经用户 2026-12-16T16:03 改为「默认开」；设备侧复验未做（用户同意以浏览器探针为主证据）。
- 合并：`fb045ca103e3ebecb2ce5a3d93cd2ebb23f1eaa6`，`Review: vector-reviewer@2026-12-16T16:37:37+08:00`
- 合并后门禁（2026-12-16 主干）：`npm test` → Test Files 40 passed (40) / Tests 330 passed (330)，exit 0；`npx tsc --noEmit` → exit 0；`npx playwright test` → 2 passed，exit 0；`cargo test --manifest-path src-tauri/Cargo.toml`（默认并行，全 target）→ exit 0。
- 验收：4/4 达成（按浏览器探针；设备侧未复验，用户同意）。
- 清理：worktree `git status --porcelain` 为空 → `git worktree remove F:\programing\ocr2_wt\vector-boxes` → `git branch -d task/vector-boxes`（`Deleted branch task/vector-boxes (was ff72e6f)`）；list 输出：

```
worktree F:/programing/ocr2
HEAD fb045ca103e3ebecb2ce5a3d93cd2ebb23f1eaa6
branch refs/heads/main

worktree F:/programing/ocr2_wt/drawer-lift-leak
HEAD cb859b966e0d5cf79f27f6d1500af4d8a933aaba
branch refs/heads/task/drawer-lift-leak
```

（drawer-lift-leak 是另一条在途任务，未动）

- 遗留：设备侧（emulator-5556 / Android WebView 69）未复验，用户同意浏览器探针为主证据；像素只抽了行 9 顶边与区域 2 底边两条边。不阻塞验收。

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：G5 已完成（合并 + 全量门禁 + 清理 + §5）
已批：外观：无（设计锁不适用）；验收 4 条用户 2026-12-16T16:03 暂定批准（默认开）
未做：无
勿动：无
文档：.docs/tasks/vector-boxes.md §0–§5
```
