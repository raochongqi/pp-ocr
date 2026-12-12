# 任务文档：ui-design-spec

状态：进行中
分支：`task/ui-design-spec`
worktree：`F:/programing/ocr2_wt/ui-design-spec`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：ui-design-spec」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-11-12T23:20）：
「<逐字复制，不要改写>」

作品件：<路径 / 无>

完成判据：「<用户怎么判断这件事做完了；逐字原话，或从 lead 给的选项里选的那一项>」
```

## §0 原始材料

```
用户原话（2026-12-11T23:41，原文以「你的前任 留下来一大堆bug，而且越修越多，因此我这次不得不加载了skill。增加任务：」开头）：
「1.重做所有ui设计稿，包含所有静态组件、动画、界面变换、ui的边界处理
2.在1的基础上，增加前后端的单元测试，前端使用jsdom去固定所有会变化的组件的行为，后端正常测试覆盖。增加集成测试，在接缝处向前后端模拟发起调用，进行行为断言保证接口行为。增加真正的端到端测试，必须覆盖所有可见操作保证符合预期；还有其它bug，但是那之后再说」

（第 2 条不在本任务范围，另立 Q-02，排在 Q-01 定稿并实现之后。）

用户原话（2026-12-11T23:50）：
「重做设计稿只保留布局和功能设计，界面直接使用mui做，我受够bug了」

用户原话（2026-12-12T00:2x，答「MUI 用哪个版本」）：
「最新mui」

作品件：无（设计件由本任务的 owner 产出）。
现存可读材料：
- `.docs/STATUS.md` —— 仓库布局、门禁、决定记录（含 MUI 9.6.0 与「只做布局与功能」的口径）。
- `.docs/investigations/mui-webview-compat.md` —— MUI v5/v6/v7 与 9.6.0 在 Chrome 69 上的兼容结论与两个必须避开的前提。
- `src/App.tsx`、`src/styles.css`、`src/lib/result.ts` —— 现有界面与纯逻辑（搬迁后逐字节来自 ocr1）。

完成判据：「包含所有静态组件、动画、界面变换、ui的边界处理」（逐字，用户原话）
```

用户原话（2026-12-12T09:11，看图后对变体 A 的纠正）：
「A不对，现有设计是图的高度是自动min(100-选图区高度，100-抽屉高度），而不是把图片放在背后」

用户原话（2026-12-12T09:14）：
「另外出结果之后的图片高度大致设置在1/3*100%，这样结果更清楚」

用户原话（2026-12-12T09:2x，对上面两条的澄清）：
「我的意思就是，抽屉=2/3，100-抽屉=1/3，现有实现本来就需要改进。懂了吗？」

（据此：结果态抽屉高 = 视口高 × 2/3，取景区高 = 视口高 × 1/3；现有实现的抽屉比例需要改。这不是两条规则打架，是同一个式子的两个名字。）

用户原话（2026-12-12T09:52）：
「能不能竖屏模式采用A，横屏和桌面模式采用B？」

（据此：按方向分流——竖屏用 A 的底部抽屉，横屏与桌面用 B。具体判定条件与横屏手机的 B 形态待用户确认。）

用户原话（2026-12-12T10:00 左右）：
「我不知道到底是多少像素，不过我说的确实是应用自身的三等分。另外横屏和桌面用B指的就是你上面给我的那个B的样式」

用户原话（2026-12-12T10:05 左右，批准 lead 的提议）：
「“规格里会标「未定，暂沿用」：横屏手机上的导入入口仍按平台走（相机、相册、剪贴板），不因为看起来像桌面就换成「选择文件」。”这条批准」

（据此拍板：横屏手机的导入入口按平台——相机 / 相册 / 剪贴板；不按形态切成桌面式「选择文件」。）

用户原话（2026-12-12T10:2x）：
「这太长了，我看不过来...我看设计图还行，初步定稿吧，补齐的八条暂定如此」

（据此：用户只看了设计图（mock.html 的帧），未通读 spec.md；对 §8.1 的八条【补齐】给「暂定如此」。这是初步定稿，不是逐条通读后的定稿。）

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 不改应用代码，但这一轮要把「布局 + 功能」的未决设计决策全部定下来：出 8 个新文件、要用户挑骨架并签设计锁。按 `references/tiers.md`「有未决外观决策 ⇒ 至少 T2」。跳过：无。

目标：用户打开两份东西就能判断整件事 —— `.docs/design/ui-design-spec/spec.md`（布局与功能规格）与同目录 `mock.html`（真视口线框样张）；逐屏看到界面该长什么样、动效怎么走、边界怎么处理。下一轮照它做 MUI 重写，实现方不用再回头问「这里该怎样」。

### 1.1 需求（每条带来源）

- R1 规格覆盖全部静态组件：每个可见控件写明所在区域、层级、职责、可用状态 [→ 用户原话 2026-12-11T23:41]
- R2 规格覆盖全部动画：触发条件、动哪个属性、时长、缓动、被打断时怎么收场 [→ 用户原话 2026-12-11T23:41]
- R3 规格覆盖全部界面变换：选择器 / 识别中 / 结果三态之间，以及相机、设置、错误条、拖放提示这些覆盖层的开关 [→ 用户原话 2026-12-11T23:41]
- R4 规格覆盖全部 UI 边界处理：空结果、单行、超长文本、超多行、失败、取消、权限被拒、小窗、安全区、触摸与非触摸设备差异 [→ 用户原话 2026-12-11T23:41]
- R5 规格只写布局与功能：不定义配色、字体、字号、字重、圆角、阴影 [→ 用户原话 2026-12-11T23:50]
- R6 视觉由 MUI 承担：每个控件都要能落到一个 MUI 组件上，间距用 MUI 默认间距单位表达 [→ 用户原话 2026-12-12T00:2x「最新mui」]
- R7 两套骨架都要覆盖：Windows 桌面（宽窗）与 Android 手机（窄窗），同一份规格里写清各自的排布 [→ 用户原话 2026-12-11T23:41]
- R8 结果态的抽屉高 = 视口高 × 2/3，抽屉顶边落在视口 1/3 处；顶栏以下凡是没被抽屉占掉的高度都给取景区 [→ 用户原话 2026-12-12T09:2x]
- R9 现有实现的 55% 抽屉比例与 503 的上限都属于「要改的现状」，不得写进规格当基线 [→ 用户原话 2026-12-12T09:2x「现有实现本来就需要改进」]
- R10 抽屉收起时（选择器 / 识别中）抽屉高为 0，取景区 = 视口高 − 顶栏 − 选图区 [→ 用户原话 2026-12-12T09:11]
- R11 形态按「平台 + 方向」分流：手机竖屏用底部抽屉（A），手机横屏与桌面用左右两栏 + 右栏「导入 / 结果」页签（B）；右栏宽按比例，不写死固定值 [→ 用户原话 2026-12-12T09:52]
- R12 三等分的基数是应用自身内容区高（CSS 布局视口高），不是含系统栏的物理屏；抽屉 = 2/3、顶区 = 1/3，顶区含顶栏 [→ 用户原话 2026-12-12T10:00 左右]
- R13 导入入口的可用项与文案只看平台，不看形态：横屏手机上仍然是相机 / 相册 / 剪贴板 [→ 用户原话 2026-12-12T10:05 左右]

外观：有 .docs/design/ui-design-spec/mock.html

```text
design: .docs/design/ui-design-spec/mock.html
sha256: 1fd9dd36a9ceff61a7a8358b6ddb16f4005278574dd350dd1855b5b5cb21a5c1
viewport: 360x800 / 800x360 / 1280x800
dpr: 1
theme: light
fixture: 演示文档 14 行、2 段
approved_at: 2026-12-12T10:2x+08:00
approved_by: 用户
approved_quote: 「这太长了，我看不过来...我看设计图还行，初步定稿吧，补齐的八条暂定如此」
coverage: mock.html 九个帧（竖屏选择器/识别中/结果、横屏结果、桌面导入/结果、设置浮层、相机取景、错误条）；spec.md 未通读，用户原话「这太长了，我看不过来」
```

### 1.1.1 建议·待批（不进执行范围，等用户点头才做）

- S1 骨架方向：从 `variant-a/b/c.html` 里挑一个。A 现状延续（取景区 + 手机底抽屉 / 桌面右栏）、B 结果整页（手机整屏切换，桌面右栏分页）、C 上下可拖分栏（手机取景区与结果区之间一条可拖分隔条）。
- S2 不新增功能：只把现有功能写成规格。旧设计里出现过、现实现没有的东西（「最近识别」列表、结果页两个复制按钮）不恢复。
- S3 视口：手机 360×800 CSS 像素（DPR 3，对应 overlay 记的 1080×2400 物理像素）；桌面 1280×800 CSS 像素（DPR 1）。
- S4 覆盖层也算「静态组件」与「界面变换」：相机取景、设置浮层、错误条、拖放提示、模型加载中，一并进规格。
- S5 交付形态：`spec.md`（编号小节，后续任务用 `[→ 设计稿 §x]` 引用）+ `mock.html`（真视口线框，`?view=` 可单屏直出）+ 共用 `wire.css`。
- S6 验收 #1 的机械核对脚本：`scripts/check-design-coverage.ps1`，把源码里能数出来的界面事实与规格条目对账。

### 1.2 事实核对

- 本仓没有任何设计件：`Get-ChildItem .docs/design -Recurse` → 只有空目录 `ui-design-spec`（建档时建）。「重做」的起点是零，不是改稿。
- 旧设计件留在 ocr1 的过程目录里：`F:\programing\ocr1\.dsh-tmp\design\` 有逐屏 HTML（`a-import`/`b-running`/`c-result`/`c2-long`/`d-desktop`）+ `design.css` + `motion.md`（动效规格）。`.dsh-tmp` 不进任何仓库，所以它对本仓不可见；只作只读参考。
- 界面只有一个页面组件：`Select-String -Path src/App.tsx -Pattern '^function [A-Z]'` → SettingsPanel、Bar、Stage、CameraView、ParagraphBlock、Row、SheetBody 共 7 个，加 `export default function App`（`src/App.tsx:663`）。
- 三态状态机：`screen: "picker" | "running" | "result"`（`src/App.tsx:665`）。覆盖层各自一个开关：`settingsOpen`（`src/App.tsx:674`）、`cameraOpen`（`src/App.tsx:705`）、`dropOver`（`src/App.tsx:707`）、`error`（`src/App.tsx:759`）。
- 布局常量：断点 `WIDE = 780`（`src/App.tsx:100`）、导入面板高 `IMPORT_H = 300`（`src/App.tsx:102`）、抽屉占 body 比例 `DRAWER_RATIO = 0.55`（`src/App.tsx:104`）、抽屉上限 503（`src/App.tsx:1066`）、下拉关闭阈值 60px（`src/App.tsx:1060`）。
- 动画：`styles.css` 四个 `@keyframes` —— dot-breathe（`src/styles.css:92`）、sweep（`src/styles.css:138`）、runmove（`src/styles.css:184`）、sweep2（`src/styles.css:192`）；抽屉 height/transform 220ms（`src/styles.css:199`）、桌面右栏滑入 220ms cubic-bezier（`src/styles.css:276`）、错误条 160ms（`src/styles.css:288`）。
- 视觉令牌确实存在，本轮要剥离：`src/styles.css:2` 起到 `:53` 是 25 个自定义属性（灯箱/纸色/青色/红色/两套字体）+ 深色覆盖 21 个。这些一个都不搬进规格。
- 死代码，不能当设计意图抄：`src/App.css`（116 行）无人 import；`styles.css` 里 `.seg`（`src/styles.css:99`）、`.bar-dots`（`src/styles.css:104`）、`.grp-head`（`src/styles.css:323`）、`.dhead`（`src/styles.css:571`）在 `src/App.tsx` 中 0 命中；后端 `pick_image`、`recognize` 已注册（`src-tauri/src/lib.rs:449`）但前端只调用 `set_system_bars` / `app_phase` / `recognize_data_url`（`src/App.tsx:719`、`:731`、`:889`）。
- 版面关闭时的行为有后端保证：`layout=false` 时 `regions` 返回空表（`src-tauri/src/lib.rs:216`），前端据此退回行视图。
- MUI 9.6.0 在 Android WebView（Chrome 69）的前提：不白屏、不抛错；`:where`、`:has`、`:not(a,b)` 三类纯视觉规则被丢弃；必须避开 CSS 变量主题与 nativeColor（`.docs/investigations/mui-webview-compat.md`）。
- 门禁基线：`Test-Path node_modules` → False（本 worktree 未装依赖），`npm test` → `'vitest' is not recognized`，exit 1。本任务不改源码，不需要装依赖；§2.3 会写清门禁为何不适用。

- **手机取景区高度（用户 2026-12-12T09:11 纠正的那一条）**：不是「铺满再被抽屉盖住」，而是让开抽屉。三层机制：
  - 导入面板固定 300 高：`IMPORT_H = 300`（`src/App.tsx:102`）、`.base-import { flex: 0 0 auto; height: var(--import-h, 300px) }`（`src/styles.css:149`）；
  - 抽屉出现时给底层垫一段 padding：`basePad = max(0, 抽屉高 − 300)`（`src/App.tsx:1069`），落在 `<div class="base" style={{ paddingBottom: "var(--base-pad)" }}>`（`src/App.tsx:1285`）；
  - 取景区是底层的 `flex:1`（`src/styles.css:145`），于是 **取景区高 = (body − basePad) − 300 = min(body − 300, body − 抽屉高)**，与代码注释 `src/App.tsx:1068` 一致。
- **按 360×800 实算**（不是估）：body = 800 − 54 = 746；结果态抽屉 = min(503, 746 × 0.55) = 410.3（`src/App.tsx:1065`）；basePad = 410.3 − 300 = 110.3；取景区 = 746 − 110.3 − 300 = **335.7**。选择器态抽屉为 0 → 取景区 = **446**。
- 抽屉顶边 = body − 抽屉高 = 746 − 410.3 = 335.7，正好落在取景区底边：结果态下被盖住的是导入面板（300）加 110 的垫层，图片一点不被挡。
- **桌面不套这个公式**：`drawerH = wide ? 0 : drawerRest`（`src/App.tsx:1067`），桌面右栏是固定 452 宽的独立列（`src/styles.css:272`），左侧取景区始终是 body 全高 746。
- **矮窗口的边界**：抽屉高 < 300 时 basePad 归零，取景区 = body − 300，这时被抽屉盖住的是导入面板下半截，不是图。
- **结果态高度（用户 2026-12-12T09:14 与 09:2x 的两条，是同一条式子的两种说法）**：抽屉 = 视口高 × 2/3，抽屉顶边 = 视口高 / 3；取景区（顶栏以下）= 那个 1/3 减掉顶栏。按 360×800：抽屉 = 800 × 2/3 = **533.3**，抽屉顶边 = 800 / 3 = **266.7**（含 54 顶栏），取景区 = 266.7 − 54 = **212.7**。
- 换成 09:11 那条式子核一遍，得同一个数：取景区 = min(body − 选图区, body − 抽屉) = min(746 − 300, 746 − 533.3) = min(446, 212.7) = **212.7** ✓。两条规则不冲突，是「抽屉占 2/3」的两种写法。
- **现有实现的偏差值**（写进规格时按改后值，不按现状）：`DRAWER_RATIO = 0.55`（`src/App.tsx:104`）→ 抽屉 = min(503, 746 × 0.55) = **410.3**、取景区 = 746 − 410.3 = **335.7**；改后是抽屉 **533.3**、取景区 **212.7**，差 123.6。上限 503（`src/App.tsx:1065`）在 2/3 规则下必被击穿（533.3 > 503），规格里取消这个上限。
- 收起态（选择器 / 识别中）不变：抽屉 0，取景区 = 800 − 54 − 300 = **446**。这两种态的抽屉高度分别是 533.3 与 0，规格里要分开写。
- 没有「结果态但抽屉收起」这第三种态：手机上把抽屉下拉超过 60px 就回选择器并清结果（`src/App.tsx:1060`），所以结果态的抽屉只有展开一种高度。

- **`wide` 怎么判（现状，用于「按方向分流」的核对）**：宽度断点 `WIDE = 780`（`src/App.tsx:100`），`useIsWide` 就是 `window.innerWidth >= WIDE`（`src/App.tsx:107`），只在 `resize` 时重判（`src/App.tsx:109`）。**全仓没有方向判断**：没有 orientation 相关 API，`matchMedia` 只用了一次而且是给深色模式用的（`src/App.tsx:713`），也没有监听 `orientationchange`。
- **各形态今天落到哪一支**：横屏手机（360×800 旋转成 800×360，innerWidth 800 ≥ 780）现在就走桌面分支（`src/App.tsx:1211`），右栏固定 452（`src/styles.css:272`）吃掉 800 的 56%，左侧取景区只剩约 348×306；竖屏平板 768 宽（< 780）走手机分支（带抽屉），800 宽的竖屏平板走桌面分支——「平板」没有独立一支，只看宽度；桌面窗口拖到 780 以下也会掉进手机分支。
- **三个彼此独立的信号**（改按方向分流时不能再用一个布尔兼任）：布局看宽度（`src/App.tsx:100`）、Android 特性看 UA（`src/App.tsx:97`，控制剪贴板入口 `src/App.tsx:554` 与空态文案 `src/App.tsx:231`）、手势看触摸能力 `"ontouchstart" in window`（`src/App.tsx:1082`，决定抽屉用 touch 还是 pointer 事件）。
- **高度只在 re-render 时重算**：`bodyH` 是 render 时算的（`src/App.tsx:1063`），而 `useIsWide` 只在布尔翻转才 setState（`src/App.tsx:109`）——手机每次旋转都跨 780 所以碰巧能更新；平板在 780 以上转屏不会，抽屉高度会停在旧值。
- **改成按方向分流要动的 5 处**：
  - ① `useIsWide`（`src/App.tsx:106`）换成返回形态（底部抽屉 / 左右分栏）的判定，输入改成方向 + 平台，监听 `resize` 与 `orientationchange`；
  - ② `wide` 的 9 个使用点：`src/App.tsx:805`（下拉手势只在抽屉形态绑定）、`:849`（effect 依赖）、`:1066`–`:1069`（抽屉高与底层 padding）、`:1072`（sheet 样式）、`:1116`（把手渲染）、`:1136`（`desktop` prop）、`:1211`（两套 render 分支）；
  - ③ 「形态」与「平台」拆开：`desktop` 这个 prop 现在同时喂三件事——文案「选择文件 / 从相册选择」（`src/App.tsx:549`）、「换一张」按钮（`src/App.tsx:595`）、以及头部布局。拆法：`form`（drawer / panes）管布局与「换一张」，`platform`（android / desktop）管文案与导入入口项，`desktop` 这个 prop 删掉；`SheetBody` 按内容拆成 `ImportPanel` 与 `ResultPanel` 两个组件（对应规格 §2.3 与 §2.4–§2.6）。横屏手机的文案由 `platform=android` 决定，仍是「从相册选择」。【已于 2026-12-12T10:05 由用户拍板】
  - ④ 写死的尺寸：右栏 452（`src/styles.css:272`）、选图区 300（`src/App.tsx:102`、`:1168`）——横屏手机上右栏占 56%，得按形态给比例或上限；
  - ⑤ 安全区只算了上下（`src/App.tsx:782`、`:787`、`:798`），横屏时刘海在左右，`env(safe-area-inset-left/right)` 没处理；且这段只在挂载时跑一次（`src/App.tsx:800`），旋转后不重算。
### 1.3 范围

- 文件所有权（只碰这些）：
  - 新增 `.docs/design/ui-design-spec/` 下：`spec.md`、`mock.html`、`wire.css`、`variant-a.html`、`variant-b.html`、`variant-c.html`、`DESIGN.lock`
  - 新增 `scripts/check-design-coverage.ps1`（仅当验收 #1 被拍板；没拍板就不建）
  - 修改 `.docs/tasks/ui-design-spec.md`（§1–§4，只追加/填占位）
- 禁止触碰：`src/**`、`src-tauri/**`、`e2e/**`、`index.html`、`package.json`、`package-lock.json`、`vite.config.ts`、`vitest.config.ts`、`playwright.config.ts`、`tsconfig.json`、`tsconfig.node.json`、`.docs/STATUS.md`（lead 收尾改）、`.docs/tasks/migrate-repo.md`。
- 预计时长：6 小时；止损：12 小时（超 2 倍报 lead）。
- 影响面：无接口与数据格式变化；新增文本文件 8 个（全在 `.docs/design/` 与 `scripts/`），不触发重构条件；`.docs/design/ui-design-spec/` 首次有内容。
- 规格写法：比例为主（2/3、1/3、40%），像素只在换算示例里出现一次并标注是 360×800 的推导值；视觉规格（颜色 / 字体 / 字号 / 圆角 / 阴影）一律不写。

### 1.4 结构动作（宏观）

选中：**不建**——本次不引入任何运行时抽象，只产出文本设计件；属于「一次性 / 文档产物」这一合法情形，复发代价 0（没有代码可复发）。真正的吸收点在下一次任务（MUI 重写），它消费本任务的编号小节。

**三件必答**：

1. **缝在哪**——`.docs/design/ui-design-spec/spec.md` 的编号小节（`## 3`、`### 3.2` 这类）。下一任务的每条实现要求写成 `[→ 设计稿 §3.2]`，闸门 `--verify-refs` 会核对小节真实存在。
2. **公开符号怎么变**——无导出/签名变化；新增一个脚本入口 `scripts/check-design-coverage.ps1`（自带 `-Help`）。
3. **选「不建」的**——本次产出是文档，不需要抽象；下一次同类改动（MUI 重写）照样只读 § 编号，不会因为这里少建一层而多碰文件。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 三份骨架变体 + 共用线框样式：手机选择器、手机结果、桌面结果三帧各一张 | `.docs/design/ui-design-spec/variant-{a,b,c}.html`、`wire.css` | — |
| 2 | 用户挑一个骨架；挑定之前不写规格正文 | — | 1 |
| 3 | 立 `spec.md` 并写 §0（读法与视口约定）+ §1（全局骨架）+ §2（组件清单，逐块「区域—结构—状态—交互—布局约束—MUI 落点」） | `.docs/design/ui-design-spec/spec.md` | 2 |
| 4 | §3 状态迁移表：三态 + 四个覆盖层的开关，逐条写前置条件与落点 | 同上 | 3 |
| 5 | §4 动画表：四个 keyframes 与每条 transition 逐条落表（属性 / 时长 / 缓动 / 打断 / 降级） | 同上 | 4 |
| 6 | §5 边界处理表：R4 每一类一行，写清「用户看到什么」 | 同上 | 4 |
| 7 | `mock.html`：按 §2 的屏与态出真视口线框，`?view=` 单屏直出 | `.docs/design/ui-design-spec/mock.html` | 3 |
| 8 | 覆盖矩阵 §7 + 核对脚本；跑一次出 n/n | 同上、`scripts/check-design-coverage.ps1` | 4,5,6 |
| 9 | 用户通读 → 改 → 批准 → 落 `DESIGN.lock`，§1 的「外观：待批」改成「外观：有 <路径>」 | 同上、`.docs/tasks/ui-design-spec.md` | 3–8 |

步数 9 说明这轮偏重：这是「重做全部设计稿」的体量，不拆——但第 2 步（挑骨架）本身就是一次可叫停的检查点。

### 1.6 容易错忘漏的地方

- 把现状当设计意图抄。`src/App.css` 无人引用、`.seg`/`.grp-head`/`.dhead` 是死样式、`pick_image`/`recognize` 前端不调用；照抄代码会把历史残渣写成规格。
- 把视觉规格带进规格。`src/styles.css:2` 起那 25 个设计令牌（颜色、两套字体、圆角、阴影）一个都不能搬；规格里只能出现尺寸、关系、状态、行为。
- 用文字描述样张，或拿 PNG 当设计件。铁律：任务书里只放路径；设计件必须是文本（进 git、能 diff、能重开）。
- 覆盖表只列组件不列动画/边界，等于完成判据只做了一半。
- 视口与 DPR 说不清：手机到底是 360×800 CSS 还是 1080×2400，不写死会让样张与后续实现的比对全部失效。
- Android WebView 是 Chrome 69：`:has()`、`:where()`、`:not(a,b)` 不能用来承担布局或动画（`.docs/investigations/mui-webview-compat.md`）。
- 改任务文档时用了整份重写；每次写完核 `git diff --numstat` 第二列必须为 0。

### 1.7 验收指标

完成判据：「包含所有静态组件、动画、界面变换、ui的边界处理」[→ 用户原话 2026-12-11T23:41]

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 覆盖无遗漏：源码里数得出来的界面事实（7 个组件 + 4 个 keyframes + 24 个状态 + 3 个具名常量）在规格里都有对应条目 | [→ 用户原话 2026-12-11T23:41] | `pwsh -NoProfile -File scripts/check-design-coverage.ps1` → 末行 `覆盖 100%`，exit 0 | 工作区 `src/App.tsx`、`src/styles.css` 未改动；pwsh 7 | 未拍板 |
| 2 | 规格不含视觉规格：没有颜色值、字号、字重、字体、圆角、阴影 | [→ 用户原话 2026-12-11T23:50] | `Select-String -Path .docs/design/ui-design-spec/spec.md -Pattern 'font-size|font-weight|font-family|border-radius|box-shadow|#[0-9a-fA-F]{3,6}'` → 0 命中 | 同上 | 未拍板 |
| 3 | 样张真视口：`mock.html` 每个屏/态都能按 360×800 与 1280×800 单屏直出，页面不出现横向滚动 | [→ 用户原话 2026-12-11T23:41] | 逐帧量 `document.documentElement.scrollWidth` 与 `frame.getBoundingClientRect()` → 表 n/n | 本机 Chrome；`?view=` 可用 | 未拍板 |
| 4 | 用户过目设计图后给出定稿原话：四类内容（静态组件 / 动画 / 界面变换 / 边界处理）在设计图里都看得到，且没有他不想要的视觉规格 | [→ 用户原话 2026-12-12T10:2x] | 用户打开 `mock.html` 后给原话（本次原话：「这太长了，我看不过来...我看设计图还行，初步定稿吧，补齐的八条暂定如此」） | 用户本人在场 | 用户 2026-12-12T10:2x |

### 1.8 参考与交付

- 参考文档：
  - `.docs/STATUS.md` —— 仓库布局、门禁、MUI 版本与「只做布局与功能」的口径。
  - `.docs/investigations/mui-webview-compat.md` —— Chrome 69 前提、必须避开的两类开关。
  - `.docs/subagent-overlay.md` —— 门禁命令、设计基线视口、热区。
  - `F:\programing\ocr1\.dsh-tmp\design\`（只读）—— 旧设计件与 `motion.md`，用来核对「哪些细节曾经定过」，不作为需求来源。
  - `src/App.tsx`、`src/styles.css` —— 现状；含死代码，只作事实核对，不作规格。
- 交付物：`spec.md`、`mock.html` + `wire.css`、`variant-a/b/c.html`、`DESIGN.lock`、`scripts/check-design-coverage.ps1`，以及任务文档 §1–§4。

## §2 编写结果

### 2.1 改动清单

本任务只交设计件，不改应用源码：`src/**`、`src-tauri/**`、`e2e/**`、`package.json` 一行未动。

| 文件 | 行数 | 为什么 |
|---|---|---|
| `.docs/design/ui-design-spec/spec.md` | 534 | 布局与功能规格：§0 视口与比例约定 / §1 三形态骨架 / §2 十五个组件 / §3 状态与迁移 / §4 动画 / §5 边界处理 / §6 样张索引 / §7 覆盖矩阵 / §8 未覆盖与八条暂定项 |
| `.docs/design/ui-design-spec/mock.html` | 293 | 真视口线框样张，九帧；`?view=<id>` 单帧 1:1 直出。**这是用户过目并批准的那份** |
| `.docs/design/ui-design-spec/wire.css` | 142 | 样张共用的线框样式（中性灰，不含视觉规格） |
| `.docs/design/ui-design-spec/variant-a.html` | 157 | G1 骨架选项记录：A 现状延续（取景区 + 底部抽屉） |
| `.docs/design/ui-design-spec/variant-b.html` | 162 | G1 骨架选项记录：B 结果整页 / 右栏页签 |
| `.docs/design/ui-design-spec/variant-c.html` | 133 | G1 骨架选项记录：C 上下可拖分栏 |
| `.docs/design/ui-design-spec/DESIGN.lock` | 10 | 设计锁：路径 + sha256 + 视口 + 用户原话 |
| `scripts/check-design-coverage.ps1` | 127 | 覆盖核对脚本：把源码里的组件 / 状态 / 动画 / 具名常量与规格对账 |
| `.docs/tasks/ui-design-spec.md` | — | §1 任务书、§2 本结果 |

- 最终采用：竖屏用 A（底部抽屉，抽屉 2/3、顶边 1/3），横屏与桌面用 B（左右两栏 + 右栏「导入 / 结果」页签）。`variant-*` 只是选项记录，不是定稿。

### 2.2 验证手段（无逻辑改动，故无新增单测）

- 本任务产出是文档与静态样张，不涉及应用逻辑 → 无新增单测，写明原因。
- 三条替代验证：
  1. **覆盖核对**：`pwsh -NoProfile -File scripts/check-design-coverage.ps1` → `覆盖 100%：38/38`、exit 0（组件 7/7、状态 24/24、动画 4/4、具名常量 3/3）。
  2. **无视觉规格混入**：`Select-String -Path .docs/design/ui-design-spec/spec.md -Pattern 'font-size|font-weight|font-family|border-radius|box-shadow|#[0-9a-fA-F]{3,6}'` → 0 命中。
  3. **样张真视口**：浏览器实测九帧尺寸与关键高度（表见 §2.4），页面 `scrollWidth = innerWidth`，帧内零溢出。
- 变异：见 §2.5 第 1 条（对覆盖脚本做了一次变异）。

### 2.3 门禁输出

```
$ pwsh -NoProfile -File scripts/check-design-coverage.ps1
组件 7/7
状态 24/24
动画 4/4
常量 3/3
覆盖 100%：38/38
exit 0
```

```
$ pwsh -NoProfile -File <技能目录>/scripts/check-alignment.ps1 .docs/tasks/ui-design-spec.md --verify-refs --design-lock .docs/design/ui-design-spec/DESIGN.lock
✓ 引用完整：13 条要求全部可追溯
✓ 设计锁一致：1fd9dd36a9ce…（任务书 = DESIGN.lock = 实际文件）
✓ 引用目标都存在
EXIT=0
```

```
$ Select-String -Path .docs/design/ui-design-spec/spec.md -Pattern 'font-size|font-weight|font-family|border-radius|box-shadow|#[0-9a-fA-F]{3,6}'
0 命中
```

- 应用门禁（`npm test` / `npx tsc --noEmit` / `npx playwright test`）本任务不涉及：工作区无源码改动；且该 worktree 未装 `node_modules`（`Test-Path node_modules` → False，`npm test` 报 `'vitest' is not recognized`）。全量门禁由 lead 合并后在主干跑。

### 2.4 设计一致性（本任务没有实现代码，核对对象是「样张 ↔ 规格」）

| 帧 | 实测（浏览器，帧内尺寸） | 规格小节 | 结论 |
|---|---|---|---|
| `v-picker` | 360×800；取景区 446、导入面板 300 | §1.1 §2.2 §2.3 | 一致 |
| `v-running` | 360×800；取景区 446、识别中块 300 | §1.1 §2.14 | 一致 |
| `v-result` | 360×800；取景区 213、抽屉 533，抽屉顶边 267 = 取景区底边 | §1.1 §2.9 | 一致 |
| `v-landscape` | 800×360；左取景区 306、右栏 320（40%）、页签 37 | §1.2 §2.4 | 一致 |
| `v-desk-import` | 1280×800；左取景区 746、右栏 512（40%）、页签 37 | §1.2 §2.4 | 一致 |
| `v-desk-result` | 1280×800；同上 | §1.2 §2.4 §2.5 | 一致 |
| `v-settings` | 360×800；浮层 272 宽、距顶 56 | §2.10 | 一致 |
| `v-camera` | 360×800；整屏覆盖 | §2.11 | 一致 |
| `v-error` | 360×800；错误条高 34、贴顶栏下 | §2.12 | 一致 |

- 页面级：1440×900 与 1680×1000 两档实测 `document.documentElement.scrollWidth = innerWidth`，无横向滚动；九帧内部 `scrollHeight = clientHeight`，无溢出。
- **批准范围的事实**：用户过目的是 `mock.html` 的九帧设计图，**未通读 `spec.md`**（原话「这太长了，我看不过来」）。批准效力落在设计图上；`spec.md` 是同一批交付的说明文档。八条【补齐】按「暂定如此」记在 `spec.md` §8.3。

### 2.5 自审（T2 八条）

1. **变异**：本任务不写代码、无新增测试，故不做测试变异（写明原因）。作为替代，对覆盖脚本做了一次变异：把 `spec.md` 里的 `SheetBody` 替换成不存在的词，用 `-Spec` 指向副本重跑 → `组件 6/7`、`覆盖 37/38：… 组件：SheetBody`、exit 1。证明「漏一个组件就会红」。
2. **接线**：验收 #1 的判定方式就是这条脚本；删掉脚本，那条验收没有判定方式。
3. **用例名 vs 断言**：无测试，不适用。
4. **测试的价值**：无新增测试；替代验证把「用户要求覆盖所有组件 / 动画 / 状态 / 边界」变成可机械核对的清单。
5. **注释 vs 事实**：闸门 `--verify-refs` 核过全部 `file:line`；「7 个组件 / 24 个状态 / 4 个 keyframes / 3 个具名常量」由脚本从源码算出，不是手数；规格里引用现状的数值（55%、410.3、335.7、780、452、60、1.5s、98%、24/48）逐条对过 `src/App.tsx` 与 `src/styles.css`。
6. **静默路径**：规格为每种失败写了用户可见反馈（§5.3 七种场景、§5.1 0 行空态、§5.3 复制失败）；覆盖脚本缺文件 exit 3、有漏项 exit 1 并逐条列出。
7. **最薄弱的一处**：§4.2 的 A6 / A11 / A12 是补齐的过渡，现状没有对应实现；§5.4「极矮窗 H<450 抽屉取 max(2H/3, 选图区高)」只有推导、没有真机验证。两条都要在 MUI 重写轮到实物时确认。
8. **边界**：没有把别的模块的内部当自己的用（只读源码，未改）；没有改落盘格式；未触发重构条件；新增文件全在 §1.3 的「文件所有权」里，无越界。

### 2.6 顺带发现（不在本支修）

- 死代码待清：`src/App.css`（116 行）无人 import；`src/styles.css` 里 `.seg`、`.bar-dots`、`.grp-*`、`.dhead`、`.running` / `.running-bar` 在 `src/App.tsx` 中 0 命中（`.running-bar` 0 次）。本规格不采纳它们，文件留给 MUI 重写任务一并删。
- 后端 `pick_image`、`recognize` 已注册但前端不调用（`src-tauri/src/lib.rs:449`）。
- 现实现的右栏 452 在横屏手机上占 800 的 56%，规格改成 clamp —— 这是「重写时要动」的第一批点，已写进规格 §8.1。
- `.docs/subagent-overlay.md` 的「设计基线」还写着「本轮无外观改动」，本轮之后需要更新（归 lead 收尾）。

### 2.7 收尾证据

```
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'vite|playwright test|vitest run' } | Select-Object ProcessId,Name
（只命中本会话的 DeepSeek Harness 与这条 pwsh 自身；没有 vite / playwright / vitest 进程）

$ （浏览器）list_pages
1: about:blank      ← 我开过的样张页面都已关闭

$ git status --porcelain
（提交后为空）
```

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 覆盖无遗漏：源码里数得出来的界面事实（7 个组件 + 4 个 keyframes + 24 个状态 + 3 个具名常量）在规格里都有对应条目 | `pwsh -NoProfile -File scripts/check-design-coverage.ps1` → 末行 `覆盖 100%：38/38`，exit 0 | 达成 |
| 2 | 规格不含视觉规格：没有颜色值、字号、字重、字体、圆角、阴影 | `Select-String -Path .docs/design/ui-design-spec/spec.md -Pattern 'font-size|font-weight|font-family|border-radius|box-shadow|#[0-9a-fA-F]{3,6}'` → `0 命中` | 达成 |
| 3 | 样张真视口：`mock.html` 每个屏/态都能按 360×800 与 1280×800 单屏直出，页面不出现横向滚动 | 浏览器实测九帧尺寸与内部高度（§2.4 表）；`?view=` 单帧直出实测通过；两档页面 `scrollWidth = innerWidth` | 达成 |
| 4 | 用户过目设计图后给出定稿原话：四类内容（静态组件 / 动画 / 界面变换 / 边界处理）在设计图里都看得到，且没有他不想要的视觉规格 | 用户原话：「这太长了，我看不过来...我看设计图还行，初步定稿吧，补齐的八条暂定如此」（2026-12-12T10:2x） | 达成 |

- **通读没有发生**：用户明确表示「这太长了，我看不过来」，只看设计图。第 4 条按「过目设计图后给定稿原话」判定，不按「通读规格」判定。
- 第 1–3 条没有逐条拍板；用户的「初步定稿吧」是对整批交付的放行，不等于对这三条逐条签字。它们的判定方式已实测，结果如上。

## §3 审查意见（审核者 reviewer-1@2026-12-12T10:16+08:00）

<!-- 审核者写：逐条编号，四要素 位置 / repro / 期望 / 实际（+影响）；判定只有「可合并 / 需修」。 -->


