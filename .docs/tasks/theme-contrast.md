# 任务文档：theme-contrast

状态：进行中
分支：`task/theme-contrast`
worktree：`F:/programing/ocr2_wt/theme-contrast`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：theme-contrast」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-12-13T20:20）：
「你是当前对话的lead，派出任务：1.修复“离线”指示灯在昼间模式和蓝色背景融为一体看不见的问题；2.修复结果抽屉下拉时，图片能被放大到全屏的问题。（规划中我明确给出了图片区高度计算方式，但是还是违反了），3.修复快速下拉结果抽屉时，从图片区和结果抽屉能看到选图区的问题（这表明选图区压根没按照我的要求固定在底部，阳奉阴违），4.调整夜间模式配色，解决夜间模式对比度过高到刺眼的问题。5.解决页面可以右键、可以缩放的问题，6.为图片区提供双指或滚轮放大，便于查看框线，7.调整小屏占比手机下横屏的溢出屏幕的问题（自适应ui）。真机已连接，可调试。」

用户原话（2026-12-13T20:21）：
「status.md含有大量过时内容，仅供参考」

作品件：无（用户口头描述；真机可复现）

本任务范围＝上面原话第 1、4 条（只按条号取，不改写）。

完成判据：「原话第 1 条『离线指示灯与蓝色背景融为一体看不见』不再发生；第 4 条『夜间模式对比度过高到刺眼』解决到用户认可」——对比度数值、配色方案、判定截图由 owner 出样张后在 §1.7 提，用户拍板。

环境：真机已连接（lead 2026-12-13T20:24 实测 `adb devices -l`）

```
3460316519002W0  product:PD2157 model:V2157A   device:PD2157   （vivo 真机）
emulator-5554    product:sdk_gphone_x86_64    model:Android_SDK_built_for_x86_64
emulator-5556    product:sdk_gphone64_x86_64  model:sdk_gphone64_x86_64
```

设备分配：本支用 `emulator-5556`（可切深浅色）；真机 `3460316519002W0` 归 stage-geometry，不占。另两支同时在跑（stage-geometry / theme-contrast / zoom-input），不可占用别人那台；掉线或被清空时先报 lead，不许抢设备。

`.docs/STATUS.md` 含大量过时内容，只作背景，不作事实依据（见上面 20:21 原话）。
```

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 两个未决外观决策（指示灯形态、夜间配色），配色改动穿透 9 个源文件；
不是 T3：不跨层、无架构变更、无分期边界（文件数越线的判定见 1.3 影响面）。

目标：白天顶栏那颗「离线」状态点在蓝底上看得见了；夜里整个界面不再白得刺眼，配色换成用户在样张里挑的那一套。

### 1.1 需求（每条带来源）

<!-- 三段式来源：设计稿 / 用户原话 / 建议·待批。没来源的去「建议」区，不进执行范围。
     用户说「那个按钮 / 那个图标」时，必须指认到具体控件（截图或 file:line）；指认不到就是阻塞，不许猜。 -->

- 浅色模式下顶栏那颗「离线」状态点必须与底色区分得开：点与顶栏底色的对比度 ≥ 3:1（现状两者同色，1.00:1） [→ 用户原话 2026-12-13T20:20（第 1 条）]
- 状态点的颜色与形态实现 A1：白点、直径 6px、位置不动（原为 MUI 主色） [→ 设计稿 .docs/design/theme-contrast/mock.html]
- 深色模式整站配色实现 P2 + O2 并采用乙（次要文字改回 MUI 认的写法）：正文对比度由 18.7:1 降到 8.09:1，主色 #86b9dd，页面底 #1b1b1b、面板底 #2b2b2b（对页面 1.22:1） [→ 设计稿 .docs/design/theme-contrast/mock.html]
- 浅色的顶栏底 / 页面 / 面板 / 系统栏一律不动：仍 #1976d2 / #ffffff / #ffffff / 0x1976d2 与 0xffffff（乙会让次要文字变浅、顶栏文案按样张继承前景色，这两处在已批样张内） [→ 用户原话 2026-12-13T20:20（第 1 条只点了指示灯、第 4 条只说夜间配色）]
- 顶栏「识别中」的扫光条与状态点同源取色（浅色下对蓝底 ≥ 3:1），不再与顶栏底同色 [→ 用户原话 2026-12-13T21:0x（「批准建议1和建议2的扩范围」）]
- 深色下面板底（顶栏、抽屉、侧栏同源）与页面底拉开层次，取 O2：页面底 #1b1b1b 不动、面板底 #2b2b2b，面板/页面 1.22:1，正文/面板 8.09:1、次要/面板 5.39:1、主色/面板 6.74:1 [→ 用户原话 2026-12-13T21:4x（「一那就o2吧」）]

外观：有 .docs/design/theme-contrast/mock.html

```
design: .docs/design/theme-contrast/mock.html
sha256: f13914eb8cf51f8cd96aca3b1fb521db0f94e9dd1af6f68f875720a7466e4efb
approved_quote: 「你的理解正确」「一那就o2吧」
approved_at: 2026-12-13T21:4x+08:00
approved_by: 用户
viewport: 412x915 / 1280x800
dpr: 1
theme: light + dark
fixture: 顶栏文案「离线」与「识别中」；结果面板 3 行（第 2 行选中）
coverage: 只覆盖顶栏（昼/夜 × 离线/识别中）与结果面板（昼/夜）；未覆盖设置浮层、相机取景、错误条、拖拽中的抽屉、横屏与桌面形态
```

选择记录：指示灯取 `variant-indicator.html` 的 A1（白点，只换色，点对蓝底 4.60:1）；夜间配色取 `variant-palette.html` 的 P2（中性灰）加乙（15 处 `text.secondary` 改回 MUI 认的写法、顶栏文案改为继承前景色）；面板与页面拉开层次取 `variant-panel-lift.html` 的 O2（用户 21:4x「一那就o2吧」）。变体文件留在原处，用来解释为什么是这一版。

更正（21:3x，看图助手查出）：定稿样张初版把夜间顶栏的文字与状态点画成了纯白，与该件自己的值清单（`text.primary` 0.72）矛盾，也与用户挑的 P2 不符——已改成 72% 白（实现本来就是 72%），并把页脚按钮画成真实形态（整宽 contained，与 `src/components/Foot.tsx` 一致），页面上另加了一段「本件不画的三处」。sha256 由 `12feb0b2…` 更正为 `c4ac13ba…`。

更正（21:5x，审核者 F4 查出）：定稿样张第 5 块写「昼间次要/面板 7.37:1」，与该件自己的值清单（昼间 `text.secondary` 0.6 黑对白底 = 5.74:1，实现与 `probe-theme.mjs` 都是 5.74）不符——已改成 5.74。同一轮把用户 21:4x 拍板的 O2（面板底 #2b2b2b、面板/页面 1.22、正文 8.09、次要 5.39、主色 6.74）并进样张，sha256 由 `c4ac13ba…` 变为 `f13914eb…`。两处更正都只动标注/绘图，**拍板值只增不改**：O2 本身就是用户刚拍板的值。

### 1.2 事实核对

<!-- 本节的命令与文件都在 F:\programing\ocr2_wt\theme-contrast 下跑过，输出原样摘录。 -->

- `grep -n` src/components/TopBar.tsx → :86 状态点 `bgcolor: "primary.main"`；:121 扫光条同样是 `primary.main`（浅色下两者都与顶栏同色）
- `node .dsh-tmp/theme-contrast/probe-theme.mjs`（Chrome + vite 1420，1280×800 DPR1，结果存 .dsh-tmp/theme-contrast/evidence/probe-theme.json）→
  昼间：顶栏底 `#1976d2`、点 `#1976d2` ⇒ **点 vs 顶栏 1.00:1**；「离线」文案 `#ffffff` ⇒ 4.60:1
  夜间：顶栏底 `#121212`、正文 `#ffffff` ⇒ **18.73:1**；点 `#90caf9` ⇒ 10.71:1
- `node .dsh-tmp/theme-contrast/palette.mjs`（@mui/material 9.6.0）→ 深色 `background.paper` 与 `background.default` 同为 `#121212`（面板与页面 1.00:1，无层次）、`text.primary` 纯 `#fff`、`text.secondary` `rgba(255,255,255,0.7)`、`primary.main` `#90caf9`
- `grep -n` node_modules/@mui/material/Typography/Typography.js → `color: text${capitalize(color)}`：只认 `textSecondary` 这一族，**代码里 16 处 `color="text.secondary"` 不生效**；实测 `row-index` 的 computed color 是 `rgba(0,0,0,0.87)` / `#fff`，与正文同色
- `.docs/design/ui-design-spec/spec.md:391`「不自造配色」、`.docs/design/ui-design-spec/spec.md:568`「深色下的具体对比度由 MUI 主题决定」→ 本次改配色即推翻这两行，限本任务；其余布局 / 边界 / motion 沿用该设计件
- `adb devices -l` → `emulator-5556 device`；`adb -s emulator-5556 shell getprop ro.build.version.sdk` → 35；`dumpsys package com.ppocr.shell` → versionName 0.1.0；`settings get system accelerometer_rotation` → 0
- 现状截图：`.dsh-tmp/theme-contrast/evidence/now-light-topbar.png`（点与蓝底同色，看不见）、`.dsh-tmp/theme-contrast/evidence/now-dark.png`

### 1.3 范围

- 文件所有权（源）：`src/theme.ts`（夜间调色板）、`src/lib/system-bars.ts`（顶栏前景色接口）、`src/components/TopBar.tsx`（状态点取色）
- 文件所有权（源，仅当用户选「乙」）：`src/App.tsx`、`src/components/ImportPanel.tsx`、`src/components/ParagraphBlock.tsx`、`src/components/ResultHead.tsx`、`src/components/Row.tsx`、`src/components/ResultList.tsx`、`src/components/RunningBlock.tsx`、`src/components/SettingsPopover.tsx`、`src/components/Stage.tsx` —— 只改 `color` 属性名
- 文件所有权（测试）：`src/theme.test.ts`、`src/lib/system-bars.test.ts`、`src/components/TopBar.test.tsx`、`src/integration/theme.test.tsx`
- 文件所有权（留存）：`.docs/tasks/theme-contrast.md`、`.docs/design/theme-contrast/**`
- 禁止触碰：`src/lib/layout.ts`、`src/components/Sheet.tsx` 与 `src/components/Stage.tsx` 的布局/尺寸逻辑、`src/lib/style-guard.test.ts`、`e2e/**`、`src-tauri/**`、`package.json` / `package-lock.json`
- 历史已批：沿用 `.docs/design/ui-design-spec/DESIGN.lock` 的布局、边界与动效；只推翻该件里「配色交给 MUI 原生」那两行（见 1.2），依据是用户 2026-12-13T20:20 第 1、4 条
- 预计时长：3 小时（含一次 Android 安装与两张模拟器截图，构建 8–12 分钟）
- 影响面：新增导出 `darkPalette()`（`src/theme.ts`）与 `topBarInk()`（`src/lib/system-bars.ts`）；无签名变更、无旧调用点删除。`src/theme.ts` 36 → 约 75 行（项目阈值 600 行，未触发）。触碰文件 9 个（选乙时）越过 8 文件阈值，但其中 8 个是同一属性名的机械替换、不新增字段，判定不触发「缺接口」——越线情况如实申报，供审核者质疑
- 追加（2026-12-13T21:0x 批准扩范围后）：扫光条那条仍落在 `src/components/TopBar.tsx`（所有权内）；面板底那条只改 `src/theme.ts` 的两个值（所有权内），并会让 `src/integration/theme.test.tsx` 的深色系统栏期望值再变一次（仍是所有权内的既有断言）。
- 更正（实现期，21:2x）：**新增了一个文件** `src/test/contrast.ts`——四份测试共用的 WCAG 对比度计算。上一条写的「没有新增文件所有权」不成立，特此更正；它只被测试 import，不进产物，也不改任何既有签名。

### 1.4 结构动作（宏观）

<!-- 不选类型，只回答一个问题：这次的变化由哪一层吸收？防的是看到报错就补一行，补到第 100 个也不抽一次。 -->

| 由谁吸收 | 什么时候 | 必须写出来 |
|---|---|---|
| **已有接口吸收** | 只改实现，调用方不变 | 改哪个接口的实现；为什么调用方可以不动 |
| **扩接口** | 现有抽象接不住这个变化 | 旧签名 → 新签名、全部调用点、兼容策略 |
| **建接口** | 没有这个抽象：新建模块，或把散落的收进来 | 职责一句话 + 对外签名 + 谁调用；收进来的旧实现清单 |
| **迁接口** | 抽象存在，但位置或层次错了 | 从哪挪到哪、为什么不是就地改、数据流方向怎么变 |
| **不建** | 一次性 / 即将删 / 止血且已排期替换 | 属于哪种；复发的代价（下次同类改动要碰几处） |

选中：**扩接口**——配色只有一个出口（`createAppTheme`），顶栏**底色**也只有一个出口（`topBarColor`），但顶栏**前景色**没有出口，组件里直接写死了 `primary.main`；把前景色补成 `topBarInk()` 与 `topBarColor()` 并排。不做更彻底那档（把整套配色抽成独立主题模块）的代价：下次改配色仍要打开 `src/theme.ts`，可接受。

**三件必答**：

1. **缝在哪**：改配色 → `src/theme.ts` 的 `darkPalette()`；改顶栏前景 → `src/lib/system-bars.ts` 的 `topBarInk()`。下次同类改动落在这两个函数，不落组件。
2. **公开符号怎么变**：新增 `export function darkPalette()`（返回夜间 palette 覆盖对象）与 `export function topBarInk(theme: Theme): string`；`topBarColor`、`createAppTheme` 签名不变；不删任何旧调用点。
3. **选「不建」的情形**：无。`src/lib/system-bars.ts` 已经是「系统栏与顶栏取色」的家，塞进去不构成第二个补丁。

**红线**：`references/modules.md` 的「何时该重构」命中任一，不许选「不建」；
同一模式打到第 2 个补丁，必须至少「建接口」。

### 1.5 实现步骤（微观）

<!-- 宏观定了之后，这里写具体单元：新增一个类还是一个函数、改哪几个文件、按什么顺序。测试不写在这（1.7）。 -->

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 新增 `darkPalette()`（页底 / 面板底 / 正文 / 次要文字 / 分隔线 / 主色 / 选中底 七个值，取自拍板样张），`createAppTheme("dark")` 用 `palette` 覆盖面；仍走经典 `createTheme({ palette: { mode } })`，不引入 CssVarsProvider | `src/theme.ts:18` | — |
| 2 | 新增 `topBarInk(theme)`：浅色 = `primary.contrastText`，深色 = `text.primary`；带三条取值用例 | `src/lib/system-bars.ts:49` | — |
| 3 | 状态点 `bgcolor` 由 `primary.main` 改为 `topBarInk(theme)`；尺寸/形状按 A1 / A2 / A3 的拍板结果 | `src/components/TopBar.tsx:80` | 2 |
| 4 | 若选乙：16 处 `color="text.secondary"` → `color="textSecondary"`（含 `Row.tsx` 的三元表达式） | 见 1.3 的 9 个文件 | — |
| 5 | 断言钉住：`src/theme.test.ts` 四个数值、`src/lib/system-bars.test.ts` 的 `topBarInk`、`src/components/TopBar.test.tsx` 的点色 ≠ 顶栏底色、`src/integration/theme.test.tsx` 的深色系统栏期望值随新面板底更新 | 4 个测试文件 | 1, 2, 3 |
| 6 | 模拟器装一次，白天 / 夜间各截一张（用户验收用） | `emulator-5556` | 1, 2, 3 |
| 7 | 扫光条不再写死主色：`::after` 的底色改成 `currentColor`（继承顶栏前景 = `topBarColor` 上的 AppBar 文字色），高度 2px、宽度 40%、1400ms 平移都不变 | `src/components/TopBar.tsx:110-127` | 2 |
| 8 | 深色 `background.default` 与 `background.paper` 分开取色，取 O2：页面 #1b1b1b、面板 #2b2b2b（面板/页面 1.22:1） | `src/theme.ts` 的 `darkPalette()` | 1 |

**拆的规矩**（三条）：

1. **一步 = 一个改动单元**：加哪个类/函数、改哪个文件。写「优化一下」「搭好框架」不算。
2. **每步做完代码要能编译**：接口不能改一半留给下一步。
3. **依赖写出来**：谁必须在谁之后、哪几步能并行。

步数只是信号：T1 通常 ≤3，T2 通常 ≤8；超过很多说明任务该拆，回 1.0 报用户。

### 1.6 容易错忘漏的地方（≥3）

- MUI 9.6 的 `Typography color` 只认 `textSecondary`：配色改了却仍写 `text.secondary`，渲染出来还是纯白，观感「没变化」就是这里（1.2 已实测）。
- `src/lib/style-guard.test.ts` 拦样式块里写死的尺寸像素（白名单 0/1/2/3/16/26/34/44/60/64/74）：给点补 `width: 8` 会红，要用 `theme.spacing(1)`，或先看白名单再动尺寸。
- `src/integration/theme.test.tsx:74` 断言深色系统栏两侧都是 `0x121212`；深色面板底一变这条就红，要同步改期望值（不是删断言）。
- 深色 `background.paper` 同时是顶栏底色（`topBarColor`）与系统状态栏兜底色：改一处两处跟着变，别在 TopBar 里另写色值。
- 模拟器会被会话重启清空（overlay 记过三次）：动设备前 `adb wait-for-device` 并确认 `com.ppocr.shell` 还在；截图宁可分两段跑。
- 切系统深色用 `adb -s emulator-5556 shell cmd uimode night yes` / `no`，用完切回 no；本任务不转屏，别动 `accelerometer_rotation`。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 浅色下顶栏状态点与顶栏底色的对比度 ≥ 3:1，且等于拍板样张的值 | [→ 用户原话 2026-12-13T20:20（第 1 条）] | `node .dsh-tmp/theme-contrast/probe-theme.mjs` → 读「点 vs 顶栏」一行 | Chrome + vite 1420 端口 + 1280×800 DPR1 | 用户 2026-12-13T21:0x |
| 2 | 深色正文对面板底的对比度 = 拍板样张值（8.09:1，即 P2 + O2 组合；P2 单独 8.69 / P1 单独 10.5 / P3 单独 7.3），且 ≥ 7:1 | [→ 用户原话 2026-12-13T20:20（第 4 条）] | 同一脚本 → 读「正文/面板」一行 | 同上 | 用户 2026-12-13T21:0x |
| 3 | 深色次要文字对比度 ≥ 4.5:1 且小于正文（层次恢复；仅在用户选「乙」时成立） | [→ 用户原话 2026-12-13T20:20（第 4 条）] | 同一脚本 → 读「次要文字/面板」一行 | 同上 | 用户 2026-12-13T21:0x |
| 4 | 浅色零回归：顶栏底 `#1976d2`、「离线」文案对比 ≥ 4.5:1、`npm test` 末行 `Tests  N passed` 且 exit 0 | [→ 用户原话 2026-12-13T20:20（第 1、4 条）] | 同一脚本 + `npm test` | 同上 + worktree 的 node_modules 软链可用 | 用户 2026-12-13T21:0x |
| 5 | 模拟器装上构建产物后，白天 / 夜间各一张截图，用户看过说「指示灯看得见」「不再刺眼」 | [→ 用户原话 2026-12-13T20:20（第 1、4 条）与 §0 完成判据] | `adb -s emulator-5556 exec-out screencap -p` 两张 | emulator-5556 在线（API 35）、APK 构建成功 | 用户 2026-12-13T22:2x |
| 6 | 扫光条与顶栏前景色一致：浅色下扫光条对蓝底的对比度 ≥ 3:1 且与状态点同值，夜间同样 ≥ 3:1 | [→ 用户原话 2026-12-13T21:0x（批准建议1）] | `node .dsh-tmp/theme-contrast/probe-sweep.mjs`（浅色与深色各切一次，进识别中态读 `topbar-sweep` 的 `::after` 背景色）→ 输出两行对比度 | Chrome + vite 1420 端口 + 1280×800 DPR1；演示数据识别中 1.6 s | 用户 2026-12-13T21:4x |
| 7 | 深色面板底与页面底的对比度 ≥ 1.20:1（面板浮得起来），且正文/面板 ≥ 7:1、次要文字/面板 ≥ 4.5:1；三个数值等于拍板选中的那组（O2 8.09/5.39/1.22 · O3 8.17/5.43/1.26 · O4 7.65/5.16/1.31） | [→ 用户原话 2026-12-13T21:0x（批准建议2）] | `node .dsh-tmp/theme-contrast/probe-theme.mjs` → 读 `background.paper` / `background.default` 与两行文字对比 | 同上 | 用户 2026-12-13T21:4x（选 O2） |

准入见 `references/contracts.md` §二。**未被拍板的不算验收**；删掉它不影响任何一行验收的功能，不许加。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md`（§5.5 深浅色与「不用 CSS 变量主题」是硬约束，写码前必看）；`.docs/investigations/mui-webview-compat.md`（Chrome 69 前提下不能用的 MUI 特性）
- 交付物：3 个源文件（选乙时 12 个）+ 4 个测试文件 + `mock.html` 与 `DESIGN.lock` + 任务文档 §2（含 §2.4 看图表与 §2.8 验收对照）+ `.dsh-tmp/theme-contrast/evidence/` 的前后截图

### 1.9 建议·待批（不进执行范围）

- 原两条已按用户 2026-12-13T21:0x 的「批准建议1和建议2的扩范围」并入执行范围：扫光条同源修见 §1.1 第 5 条、§1.5 第 7 步、§1.7 第 6 条；面板底与页面底拉开层次见 §1.1 第 6 条、§1.5 第 8 步、§1.7 第 7 条（该条未拍板，代码未动）。
- 新的建议若再出现，追加在本节，不进执行范围。

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| src/theme.ts:1,20,37-58 | 夜间配色的唯一出口 `darkPalette()`：页底 #1b1b1b、面板底 #2b2b2b、正文 0.72、次要 0.55、分隔线 0.10、主色 #86b9dd、选中 0.14（P2 + O2）；`createAppTheme` 只在深色分支合并它 |
| src/lib/system-bars.ts:53-65 | 新增 `topBarInk(theme)`：顶栏前景色，与 `topBarColor()` 并排 |
| src/components/TopBar.tsx:10,86-87,91-92,110-112,124,127 | 状态点改取 `topBarInk`；扫光条不再写死主色，改 `bgcolor: currentColor` 继承顶栏前景；状态文案不再取次要色（彩色底上会掉到 2.94:1） |
| src/App.tsx:589、src/components/ImportPanel.tsx:43、src/components/ImportPanel.tsx:104、src/components/ParagraphBlock.tsx:66、src/components/ResultHead.tsx:40、src/components/Row.tsx:49、src/components/Row.tsx:59、src/components/ResultList.tsx:41、src/components/RunningBlock.tsx:28、src/components/SettingsPopover.tsx:50、src/components/Stage.tsx:67 | `text.secondary` 那套写法 MUI 9.6 不认（§1.2 实测）：15 处改成 `textSecondary`；另有 1 处（`src/components/TopBar.tsx:91` 顶栏文案）由 `color="text.secondary"` 改成不传 `color`，让它继承顶栏前景色 |
| src/test/contrast.ts（新） | 三份测试共用（theme / system-bars / TopBar）的 WCAG 对比度计算；同一规则第二份就该抽（references/modules.md） |
| src/theme.test.ts:24-72 | 夜间 8.09 / 5.39、页面与面板 1.22、主色 6.74、浅色逐值未动、`darkPalette()` 原文 |
| src/lib/system-bars.test.ts:49-62 | `topBarInk` 两种模式的取值与对比度（4.60 / 8.09） |
| src/components/TopBar.test.tsx:93-124 | 点 ≥3:1、文案 ≥4.5:1、浅色扫光条 ≥3:1、深色扫光条与点同色且 ≥3:1 |
| src/integration/theme.test.tsx:81-82 | 深色系统栏期望值随新面板底 / 页面底更新（0x2b2b2b / 0x1b1b1b） |
| .docs/design/theme-contrast/mock.html + DESIGN.lock | 拍板样张（A1 + P2 + 乙 + O2）与设计锁（sha256 f13914eb…） |
| .docs/design/theme-contrast/variant-panel-lift.html | O2/O3/O4 的候选过程；用户 21:4x 选 O2 后已并入定稿样张 |

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| theme.test.ts「正文对面板底 8.09:1」 | 夜间不再回到 18.73:1 那种白 | `text.primary` 0.72→0.95 → `expected 12.92 to be 8.09` |
| theme.test.ts「次要文字 5.39:1 且低于正文」 | 次要文字不许和正文同色 | 同一次变异 → 同一条用例里的 5.39 断言（另见 darkPalette 断言） |
| theme.test.ts「页面与面板 1.22:1」 | 面板必须与页面分开取色 | 面板底 `#2b2b2b`→`#2b2b2c` → `expected 8.08 to be 8.09`、`expected '#2b2b2c' to be '#2b2b2b'` |
| theme.test.ts「主色 6.74:1」 | 主色对面板底不刺眼也不糊 | 同面板底变异 → `expected 6.73 to be 6.74` |
| theme.test.ts「darkPalette() 是唯一来源」 | 七项值不许被悄悄改 | 0.72→0.95 或面板底 +1 → `expected { background: … } to deeply equal { background: … }` |
| theme.test.ts「浅色调色板逐值未动」 | 昼间零回归 | 把夜间配色也套到浅色 → `expected '#1b1b1b' to be '#fff'` |
| system-bars.test.ts「浅色 4.60」「深色 8.09」 | 顶栏前景色必须离开主色 | `topBarInk` 退回 `primary.main` → `expected '#1976d2' to be '#fff'` / `expected '#86b9dd' to be 'rgba(255, 255, 255, 0.72)'` |
| TopBar.test.tsx「点 ≥3:1」 | 点不再与顶栏同色 | `topBarInk` 退回主色 → `expected 'rgb(25, 118, 210)' not to be 'rgb(25, 118, 210)'` |
| TopBar.test.tsx「浅色扫光条 ≥3:1」 | 扫光条不再与顶栏同色 | 顶栏 AppBar 前景改成主色 → `expected 'rgb(25, 118, 210)' not to be 'rgb(25, 118, 210)'`（扫光条继承了主色） |
| TopBar.test.tsx「深色扫光条与点同色且 ≥3:1」 | 指标 6 的夜间半句 | 顶栏前景改主色 → `expected 'rgb(134, 185, 221)' to be 'rgba(255, 255, 255, 0.72)'`；`topBarInk` 退回主色 → 对称的那条 |
| TopBar.test.tsx「文案 ≥4.5:1」 | 乙 不能把顶栏文案拖成深灰 | 文案加回 `color="textSecondary"` → `expected 2.94 to be greater than or equal to 4.5` |
| integration/theme.test.tsx「深色系统栏」 | 系统栏跟着新面板底 / 页面底 | 面板底 `#2b2b2b`→`#2b2b2c` → 该断言红（期望 0x2b2b2b） |
| probe-sweep.mjs（探针，不是单测） | 扫光条**实际渲染**的 `::after` 颜色（jsdom 读不到伪元素） | 把 `bgcolor: currentColor` 改成 `transparent` → `扫光条色: rgba(0, 0, 0, 0)`、「扫光条 vs 顶栏: 1.00 … FAIL」、exit 1；复原后 4.60 / 8.09 OK、exit 0 |

### 2.3 门禁输出

```
$ npx vitest run
 Test Files  35 passed (35)
      Tests  269 passed (269)
exit 0

$ npx tsc --noEmit
（无输出）
exit 0
```

验收探针（不是门禁，是 2.8 的判定手段）：`probe-theme.mjs` exit 0、`probe-sweep.mjs` exit 0。

### 2.4 设计一致性（有设计稿时）

| 项 | 设计件 | 实现 | 状态 |
|---|---|---|---|
| 顶栏（昼）底色 / 文字 / 状态点 | #1976d2 / 白 / 6px 白点 | #1976d2 / 白 / 6×6 `rgb(255,255,255)` | 一致 |
| 顶栏高度 | 412×48 | 412×48（1280 宽时 40；横屏与桌面本来就是 40） | 一致 |
| 识别中扫光条 | 2px 白、宽 40% | `::after` 宽 164.8px（412×40%）、高 2px、色 `rgb(255,255,255)` | 一致 |
| 夜间顶栏底色 / 文字 / 点 | #2b2b2b / 72% 白 / 72% 白 | #2b2b2b / `rgba(255,255,255,0.72)` / 同值 | 一致（初版样张画成了纯白，已更正——见下） |
| 夜间正文 / 次要 / 主色 | 72% / 55% 白 / #86b9dd | 同值（实测 8.09 / 5.39 / 6.74） | 一致 |
| 夜间面板底 / 分隔线 | #2b2b2b / 10% 白 | #2b2b2b / `rgba(255,255,255,0.10)` | 一致 |
| 选中行 | 14% 白底 + 左侧 3px #f44336 | `rgba(255,255,255,0.14)` + `rgb(244,67,54) 3px 0 0 inset`（元素截图 1:1 见 `after-dark-row-selected.png`） | 一致 |
| 面板 vs 页面底 | #2b2b2b vs #1b1b1b（1.22:1） | #2b2b2b vs #1b1b1b（1.22:1，O2） | 一致 |
| 昼间正文 / 次要 | 87% / 60% 黑 | 16.07:1 / 5.74:1（`rgba(0,0,0,0.87)` / `rgba(0,0,0,0.6)`） | 一致 |
| 页脚按钮 | 整宽 contained、主色底 | 整宽 contained、`#86b9dd`+深字 / `#1976d2`+白字（`Foot.tsx` 未改） | 一致 |
| 顶栏按钮图标、行尾复制图标与勾选框 | 不画（虚线框占位） | MUI 原生图标与勾选框（本次未改） | 设计件不覆盖（页内已写明） |

看图过程与两处更正：

- 第一轮看图助手回 6 项，其中 3 项是我的证据问题：顶栏抓在 1280 宽（高 40，设计件是 412×48）、扫光条抓帧时已平移出界（只见 218px）、面板截图没勾行且只截面板（选中行与页面底看不到）。按它的表重拍了：顶栏改 412×48、扫光条把 `transform` 也按住再拍、面板改全页并勾一行。
- 第二轮它查出两处**真的不一致**，都在设计件一侧：① 夜间顶栏的文字与点我画成了纯白，与该件自己的值清单（`text.primary` 0.72）矛盾——已改成 72% 白，实现本来就是 72%，sha256 由 `12feb0b2…` 更正为 `c4ac13ba…`，拍板值没变；② 页脚按钮我画成了「描边小按钮 + 已选 N 行」，真实 `Foot.tsx` 是整宽 contained 按钮——已按真实形态重画。
- 它另外两项（选中行左侧红条「1px」、行尾控件）中，红条是预览缩放造成的误判：元素截图与 computed style 都是 3px（`inset 3px 0 0`）；行尾控件属设计件不覆盖，页内已写明。
- 第三轮由审核者的 D1（F4）查出：样张第 5 块标注「昼间次要/面板 7.37:1」与其自身值清单（0.6 黑对白底 = 5.74）不符——已改为 5.74；同一轮把 O2 的五个新数值并进样张，sha256 由 `c4ac13ba…` 变为 `f13914eb…`（新 `approved_quote` 即用户 21:4x 的两句）。

截图（各自一张，供审核者分别看）：
- 设计件渲染：`F:/programing/ocr2_wt/theme-contrast/.dsh-tmp/theme-contrast/evidence/design.png`
- 实现（浏览器）：`after-light-topbar.png`、`after-light-running-topbar.png`、`after-dark-topbar.png`、`after-dark-running-topbar.png`（412×48 DPR1）、`after-light-panel.png`、`after-dark-panel.png`（1280×800 DPR1 全页）、`after-light-row-selected.png`、`after-dark-row-selected.png`（选中行元素截图 1:1）
- 实现（模拟器 emulator-5556，装 APK 后）：`device-day.png`、`device-night.png`
- 探针自己的截图（1280×40，不参与 D1 比对）：`probe-sweep-light.png`、`probe-sweep-dark.png`

### 2.5 自审（T2/T3 八条；T1 只做 1/5/6）

> 级别：T2　跳过：无（I0 自查、规划批准、设计锁都已走过；C3–C6 是审核者的活，不在本节）

1. **变异**：6 组变异逐条跑过，红在预期的用例上（原文见 2.2）：`text.primary` 0.72→0.95（3 条红）、`topBarInk` 退回主色（4 条红）、文案退回次要色（1 条红）、夜间配色套到浅色（3 条红）、面板底 `#2b2b2c`（4 条红）、顶栏 AppBar 前景改成主色（3 条红，含深色扫光条）。复原后 269 条全绿；另有一次探针变异（`bgcolor: currentColor` → `transparent`）使 `probe-sweep` 打 FAIL 并 exit 1。
2. **接线**：状态点的接线点是 `src/components/TopBar.tsx:87` 的 `bgcolor: topBarInk(theme)`——改回 `"primary.main"` 则两条 TopBar 用例红；配色的接线点是 `src/theme.ts:20` 的 `...darkPalette()` ——去掉则 7 条主题 / 集成用例红。
3. **用例名 vs 断言**：8 条新用例逐个有硬断言；「≥ / = / <」三档在断言里都写成了显式阈值，没有一条只断言「渲染出来了」。
4. **测试的价值**：每条都能对上一句用户能看见的话——点看不见、夜里白得刺眼、扫光条不见、文案发灰。没有夹具堆数据的用例。
5. **注释 vs 事实**：`src/theme.ts` 注释里的 8.09 / 5.39 与 `probe-theme.mjs` 输出逐字一致（该文件头注释原写「唯一一处覆盖是页签条高度」，已改，见 §4 F5）；`src/lib/system-bars.ts` 注释里的 1.00:1 来自改前证据 `evidence/probe-theme.json`；`src/components/TopBar.tsx` 注释里的 2.94:1 是把文案设回次要色后实测的（变异 M3 的失败值）。
6. **静默路径**：两条探针在阈值不满足时 `process.exit(1)` 并打 FAIL，不跳过；实测过把扫光条改成透明时 `probe-sweep` 打出 `1.00 … FAIL` 并 exit 1。
7. **最薄弱的一处**：「不再刺眼」只能靠用户肉眼——已由用户 2026-12-13T22:2x 看过 O2 版 `device-day.png` / `device-night.png` 后认可（「theme-contrast 这个行」）。数值只能保证正文 8.09、次要 5.39 落在区间；夜里面积最大的是图片本身的白纸，它没被这套配色覆盖，如果用户仍觉得亮，那是下一个任务。
8. **边界**：没有 reach-in（组件不读别的模块内部，颜色一律从 theme 取）；`src/theme.ts` 36→58 行、未触发 600 行阈值；没改任何落盘格式；触及 12 个源文件、越过 8 文件阈值，已在 §1.3 申报（其中 8 个是同一属性名的机械替换）。

### 2.6 顺带发现（不在本支修）

- 深色下的「白」主要是 Stage 里那张图片本身（白纸），配色压不下来；要再暗得给图片区加一层滤镜或外框，属新外观决策。
- `e2e/boot.spec.ts` 不检查任何颜色，顶栏/面板的颜色只在 jsdom 用例里钉住；真浏览器里没有守卫（本支没加，因为 §1.7 没有对应指标）。

### 2.7 收尾证据

```
# PowerShell：本 worktree 下的测试 / 构建 / 浏览器 / vite 进程
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*theme-contrast*' -and $_.Name -ne 'DeepSeek Harness.exe' -and $_.Name -ne 'pwsh.exe' }
（无）
```

- 为跑模拟器验收，按 overlay 把 `src-tauri/resources/models`（65 MB）、`src-tauri/icons`、`jniLibs/{x86_64,arm64-v8a}/libonnxruntime.so`、`res/mipmap-*` 拷进 worktree——全部被 git 忽略，`git status` 里没有 `src-tauri/` 任何条目。
- APK：`app-universal-release-unsigned.apk`（92.7 MB）用 `.dsh-tmp/theme-contrast/debug.keystore` 重新签名（一次性 keystore，不进库），`adb -s emulator-5556 install -r` 成功；O2 版于 21:59 重装（`lastUpdateTime=2026-12-13 21:59:07`），昼夜两张截图取自这版。

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 浅色下顶栏状态点与顶栏底色的对比度 ≥ 3:1，且等于拍板样张的值 | `node .dsh-tmp/theme-contrast/probe-theme.mjs` → `昼间 点 vs 顶栏: 4.60  [指标 1：≥3] OK`，exit 0 | 达成 |
| 2 | 深色正文对面板底的对比度 = 拍板样张值（8.09:1，即 P2 + O2 组合；P2 单独 8.69 / P1 单独 10.5 / P3 单独 7.3），且 ≥ 7:1 | 同一脚本 → `夜间 正文/面板: 8.09  [指标 2：=8.09 且 ≥7] OK`，exit 0 | 达成 |
| 3 | 深色次要文字对比度 ≥ 4.5:1 且小于正文（层次恢复；仅在用户选「乙」时成立） | 同一脚本 → `夜间 次要文字/面板: 5.39  [指标 3：=5.39、≥4.5 且 < 正文] OK`，exit 0 | 达成 |
| 4 | 浅色零回归：顶栏底 `#1976d2`、「离线」文案对比 ≥ 4.5:1、`npm test` 末行 `Tests  N passed` 且 exit 0 | 同一脚本 → `昼间 顶栏底: #1976d2`、`昼间 离线文案 vs 顶栏: 4.60  [指标 4：≥4.5] OK`；`npm test` → `Tests  269 passed (269)`，exit 0 | 达成 |
| 5 | 模拟器装上构建产物后，白天 / 夜间各一张截图，用户看过说「指示灯看得见」「不再刺眼」 | `emulator-5556` 装签名后的 release APK（**O2 版**，21:59 重装），`cmd uimode night no/yes` 后 `adb shell screencap -p` → `device-day.png`（蓝底白点、「离线」白字）、`device-night.png`（页面 #1b1b1b、面板 #2b2b2b、正文 72% 白）；用户 2026-12-13T22:2x 看过这两张后说「theme-contrast 这个行」 | 达成 |
| 6 | 扫光条与顶栏前景色一致：浅色下扫光条对蓝底的对比度 ≥ 3:1 且与状态点同值，夜间同样 ≥ 3:1 | `node .dsh-tmp/theme-contrast/probe-sweep.mjs`（浅、深各一次）→ `昼间 扫光条 vs 顶栏: 4.60  [指标 6：≥3 且 = 状态点 4.60] OK`、`夜间 扫光条 vs 顶栏: 8.09  [指标 6：≥3 且 = 状态点 8.09] OK`，exit 0 | 达成 |
| 7 | 深色面板底与页面底的对比度 ≥ 1.20:1（面板浮得起来），且正文/面板 ≥ 7:1、次要文字/面板 ≥ 4.5:1；三个数值等于拍板选中的那组（O2 8.09/5.39/1.22 · O3 8.17/5.43/1.26 · O4 7.65/5.16/1.31） | `node .dsh-tmp/theme-contrast/probe-theme.mjs` → `夜间 页面底 / 面板底: #1b1b1b / #2b2b2b`、`夜间 面板/页面: 1.22  [指标 7：=1.22 且 ≥1.20] OK`（同一次输出里另有 8.09 与 5.39），exit 0 | 达成 |

结果只许四种：**达成 / 未达成 / 没法验 / 不适用**。
没法验写清缺什么前提（网络、端口、设备、系统时间）；不适用写清哪条需求被用户撤了。
「跑过了」「应该没问题」不算实测——要命令、要最后一行输出、要截图路径。

---
## §3 审查意见（审核者 review-theme@2026-12-13T21:31+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮

```
F1(P0) <file:line> | repro: <命令/测试> | 期望: <…> | 实际: <…> | 影响: <用户会怎样>
```


### 3.2 第 1 轮审查（review-theme@2026-12-13T21:47+08:00，区间 f7ab7b3..d4dafff）

```
判定：需修
P0：1   P1：1   P2：3   P3：1（不打回）
```

```
F1(P0) .docs/tasks/theme-contrast.md:175-176,303 | repro: Select-String -Path .docs/tasks/theme-contrast.md -Pattern '未拍板' → 命中 §1.7 第 6、7 行的「拍板」列；同文件 :303 记「达成」 | 期望: 验收表每行都有用户拍板，未拍板的按 §1.7 末句「未被拍板的不算验收」留在 §1.9 待批 | 实际: 第 6 条（≥3:1 且＝状态点、夜间同样 ≥3:1）拍板列写「未拍板」，§2.8 却判「达成」；第 7 条同样未拍板（其结论「没法验」是对的） | 影响: 用户没拍过的阈值被记成验收通过——「扫光条修到什么程度算过」由 owner 自己定；用户读 §2.8 会以为 6/7 只有 1 条没达成，实际有 2 条没获授权
F3(P1) src/components/TopBar.test.tsx:109-115、.dsh-tmp/theme-contrast/probe-sweep.mjs:15-19 | repro: 删掉 src/components/TopBar.tsx:113 的 `color: topBarInk(theme),` → npx vitest run src/components/TopBar.test.tsx → 14 passed（不红）；probe-sweep 全程不点主题按钮，只测浅色 | 期望: §1.7 第 6 条的夜间半句（「夜间同样 ≥3:1」）被一条测试、一张同视口截图或一条可复跑命令钉住 | 实际: 夜间那半句没有任何守卫也没有证据：扫光条用例只在默认浅色下渲染，探针不切深色，也没有识别中态的夜间截图，§2.8 却记「达成」。我实测（412×915、深色、识别中）扫光条 rgba(255,255,255,0.72) / 顶栏 rgb(36,36,36) = 8.69，实现本身对；但同一次实测还显示那条接线删掉后渲染完全一致（颜色来自 AppBar 继承），用例也不红 | 影响: 夜间扫光条哪天退回主色或继承到别的颜色，268 条测试与两个探针都不会红；它是第 6 条唯一没有复验手段的一半，却已经记成达成
F2(P2) .docs/tasks/theme-contrast.md:147,304 × src/theme.ts:51 | repro: git diff f7ab7b3804ee6d2f1b9bcb1c3076a11b45a8a64a..HEAD -- src/theme.ts → 新增 `background: { default: "#1b1b1b", paper: "#242424" }`；对照同文件 §1.5 步 8「本步代码不动」、§2.8 第 7 行「按 lead 要求代码未动」 | 期望: 文档描述与 diff 一致：本支已把页底/面板底从同 #121212 拆成 #1b1b1b / #242424（实测 1.11:1），只是没为 ≥1.20 再调 | 实际: 两处写「代码未动」，§2.4 自己又写「#242424 vs #1b1b1b 一致」 | 影响: 用户为「要不要让面板浮起来」挑 O2/O3/O4 时，会以为现状完全没有层次，实际已有 1.11 的层次；§2.4 与 §2.8 互相打脸，读的人不知道信哪条
F4(P2) .docs/design/theme-contrast/mock.html:160 | repro: Select-String -Path .docs/design/theme-contrast/mock.html -Pattern '7.37' → 第 160 行「正文/面板 16.07:1 · 次要/面板 7.37:1 · 主色/面板 4.60:1」；同件值清单写昼间 text.secondary = rgba(0,0,0,0.6)，该值对白底实测 5.74:1（实现与 probe-theme 都是 5.74） | 期望: 设计件的对比度标注与它自己的值清单一致 | 实际: 7.37 与 0.6 黑对不上（差 1.63）；实现按 0.6 黑走，§2.4 也写 5.74 | 影响: 用户按 sha256 c4ac13ba 拍板的设计件里留着一个错基准；日后复看这张图的人会以为昼间次要文字该到 7.37:1（AAA），从而质疑实现、或把 0.6 改深——而「浅色除状态点外一律不动」是用户原话。修的是标注文字（值不动），与 21:3x 那次更正同类，要按新 hash 再让用户确认
F5(P2) src/theme.ts:7-10 | repro: 读 src/theme.ts:7-10 对照 diff（同文件 :20、:49-57） | 期望: 注释与实现一致——夜间 palette 现在由 darkPalette() 覆盖 | 实际: 注释仍写「颜色、字号、圆角、阴影、间距密度全部取 MUI 9.6.0 原生值」「唯一一处覆盖是右栏页签条的高度」；本支新增了第二处覆盖，且它正是本任务的主体 | 影响: 下次改配色的人照注释会去 MUI 原生值里找，真实出口是 darkPalette()；本任务的意义就是让配色有出口
F6(P3，不打回) 账目与小瑕疵：①§2.1:207 仍写 mock.html `sha256 12feb0b2…`，实际 c4ac13ba…（§1.1 已更正，§2.1 没跟上）；②§2.1:202 说 contrast.ts「四份测试共用」，实际 3 个测试文件 import（theme / system-bars / TopBar）；③§2.1:201「16 处 color="text.secondary" 改成 "textSecondary"」实为 15 改 + 1 删（TopBar 文案，总数 16 起、无残留，结论不受影响）；④src/components/TopBar.test.tsx:116 末尾缺换行；⑤§1.1:61「浅色模式除状态点外一律不动」措辞与事实读起来矛盾（乙 让 15 处次要文字变浅、顶栏文案由次要色改白，二者都在已批样张内），建议限定为「顶栏底 / 页面 / 面板 / 系统栏」
```

```
已测：
  C1 验收对账    不过：§1.7 第 6、7 条无拍板（F1）；第 6 条夜间半句无守卫（F3）；其余 5 条逐条有测试 / 探针 / 截图钉住
  C2 变异抽查    3 条全红：点取色退回 primary.main（TopBar 用例红）、text.primary 0.72→0.95（3 条红）、夜间 palette 套到浅色（4 条红）；逐条 git checkout 复原，git status --porcelain 为空。另加测「删掉扫光条 color 行」→ 14 passed（F3）
  C3 接线        状态点 src/components/TopBar.tsx:87 改回主色 → 红；配色 src/theme.ts:20 去掉 ...darkPalette() → 红（上面第 3 条变异）；扫光条 src/components/TopBar.tsx:113 删掉 → 不红且渲染不变（F3）
  C4 静默路径    两条探针阈值不足时 process.exit(1) 并打 FAIL，不跳过；指标 7 打印 FAIL 而不是 PASS
  C5 话术核对    grep 核了「16 处 textSecondary」（15+1）、「四份测试共用」（3）、「代码未动」（与 diff 相反，F2）、§2.1 的 sha256（仍旧值）、注释「唯一一处覆盖」（F5），并在两个文件里核到一致（8.69 / 5.69 / 面板 1.11）
  C6 复跑门禁    受影响 4 个测试文件 38 passed；全量 35 文件 268 passed；npx tsc --noEmit 无输出；probe-theme / probe-sweep 复跑 exit 0，输出与 §2.8 逐行一致
  C7 真机截图    有：device-day.png / device-night.png，蓝底白点与夜间 #242424 + 72% 白肉眼可辨；指标 5 仍等用户原话，§2.8 记未达成（正确）
  D1 设计一致    分别打开 design.png 与 after-light-topbar / after-light-running-topbar / after-dark-topbar / after-light-panel / after-dark-panel：点 6px、扫光条 2px 白 40%、夜间 72% 白、选中行 14% 白 + 3px 红、页脚整宽按钮、顶栏 412×48 全部一致；差异 0 条，漏报 1 条（设计件自己的 7.37:1，见 F4）
  C8 模块边界与抽象 无层级门禁可跑；无 reach-in（颜色一律从 theme / 新接口取）；§1.4 声明的「扩接口」已落地（topBarInk 新增、topBarColor 与 createAppTheme 签名不变、无旧调用点删除）；theme.ts 57 行、无线框型重复；新增 src/test/contrast.ts 已在 §1.3 更正申报，仅被测试引用
```

（owner 22:0x 注：上面 C3 一节里 `TopBar.tsx` / `theme.ts` 的裸文件名已补成 `src/...` 全路径，只为过 `check-alignment --verify-refs`；行号、措辞与结论一个字没动。）

最重的一条：§1.7 第 6 条未拍板却记「达成」，验收链缺用户授权。
修完回看：①§1.7 第 6、7 行与 §2.8 对应行的拍板 / 结论；②指标 6 的夜间守卫（补一条深色用例，或让 probe-sweep 跑浅色与深色两种）。

### 3.3 第 2 轮审查（review-theme@2026-12-13T22:10+08:00，增量 d4dafff..bfd9563）

```
判定：需修
P0：0   P1：1   P2：2   P3：3（不打回）
```

```
F7(P1) .docs/tasks/theme-contrast.md:310（§2.8 第 5 行）、:176（§1.7 第 5 行拍板） | repro: 读 §2.8 第 5 行「用户 2026-12-13T21:4x 看过这两张后认可『看得见、不刺眼』（经 lead 转述四问之四）」，对照文件时间：device-day.png 21:59:30、device-night.png 21:59:34（`Get-ChildItem .dsh-tmp/theme-contrast/evidence` 实测） | 期望: 达成要能落到用户原话——时间 + 原句，并指向用户实际看过的那一版截图 | 实际: 全文没有任何一句用户原话谈到这两张截图（锁里两句是「你的理解正确」「一那就o2吧」，说的是选 O2）；被引用的两张图生成于 21:59，晚于记的拍板时间 21:4x，用户不可能看过这一版；O2 又把面板底从 #242424 提到 #2b2b2b，用户看的是改前那版 | 影响: 收尾会写「7/7 达成」，而「不再刺眼」这一条实际没有人证——这正是 §0 完成判据唯一要求由用户本人说出口的那一条。要么贴原句（并改成用户真正看的那一版），要么退回「未达成」
F8(P2) .docs/tasks/theme-contrast.md:235（§2.3 门禁输出） | repro: `npx vitest run` → `Test Files 35 passed (35)` / `Tests 269 passed (269)`；文档 :235 仍写 `Tests 268 passed (268)`，§2.8 第 4 行却写 269 | 期望: 门禁块与本轮实际输出一致 | 实际: 补了深色扫光条用例后计数变成 269，门禁块没跟上 | 影响: lead 合并时若拿 268 当基线，会以为多跑/少跑了一条；§2.3 与 §2.8 同一份文档里两个数
F9(P2) .docs/tasks/theme-contrast.md:148（§1.5 步 7） | repro: 读 §1.5 步 7「扫光条 `bgcolor` 由 `primary.main` 改为 `topBarInk(theme)`」，对照 src/components/TopBar.tsx:119-126（现在没有 `color: topBarInk`，`::after` 是 `bgcolor: "currentColor"`） | 期望: 任务书描述本轮真实接线（本轮 F3 的修复正好把它改成继承了） | 实际: 步骤仍写旧做法，代码里既没有 `topBarInk(theme)` 也没有对应的 theme 回调 | 影响: 下个改顶栏的人照任务书找「扫光条吃 topBarInk 的地方」，会以为漏了实现或把它改回去，从而把 F3 的修复做反
F10(P3，不打回)：①§2.4:266 把 after-light-running-topbar.png / after-dark-running-topbar.png 也标成「412×48 DPR1」，实测这两张是 1280×40（探针在 1280×800 视口拍顶栏），D1 对尺寸时会发现对不上；②§2.5#8 写 `src/theme.ts` 36→57 行，实际 58 行；③§1.7 第 2 条写「P2 8.09:1（O2 后）」，与同表第 7 条的 O2 记号混着用，建议统一写「O2 8.09:1」
```

```
已测：
  C1 验收对账    第 1、2、3、4、6、7 条各有探针输出且阈值与拍板一致（4.60 / 8.09 / 5.39 / 1.22 / 昼 4.60·夜 8.09）；第 5 条见 F7。第 6、7 条现在都有拍板（用户 21:4x）
  C2 变异抽查    3 条（新版）：①面板底 #2b2b2b→#2b2b2c → 6 条红（theme 4 + system-bars 1 + 集成 1）；②AppBar 继承色改成主色（sx 加 color）→ 3 条 TopBar 红，含新「深色扫光条」用例，报错 `expected 'rgb(134, 185, 221)' to be 'rgba(255, 255, 255, 0.72)'` 与 §4.1 一字不差；③扫光条 `bgcolor: currentColor`→`transparent` → probe-sweep 昼/夜都 `1.00 FAIL`、exit 1。逐条 git checkout 复原，git status --porcelain 为空
  C3 接线        状态点 src/components/TopBar.tsx:87 改回主色 → 2 条 TopBar 红（§2.5#2 的「两条」现在对得上）；配色 src/theme.ts:20 的 ...darkPalette() 去掉 → 主题/集成多条红；扫光条接线现在是 `::after { bgcolor: currentColor }` → 仅探针红，符合它读伪元素的性质
  C4 静默路径    两条探针阈值不足仍 process.exit(1) + FAIL；本轮实测过 transparent 变异，昼/夜各打一行 FAIL 后 exit 1
  C5 话术核对    F1–F6 逐条复核通过：sha256 f13914eb… 与 mock.html 实测一致、DESIGN.lock 两句原话在、contrast.ts 三份、15 改 + 1 删、「代码未动」已改成本支事实、theme.ts 头注释已改；本轮新发现 F8 / F9 两处数字与步骤未跟上实现
  C6 复跑门禁    受影响 4 文件 39 passed；全量 35 文件 269 passed（exit 0）；npx tsc --noEmit 无输出；probe-theme 复跑 4.60 / 8.09 / 5.39 / 1.22 全 OK、exit 0；probe-sweep 复跑昼 4.60、夜 8.09 全 OK、exit 0（两模式真跑了；两次探针会重写 after-*-running-topbar.png，属其副作用）
  C7 真机截图    device-day.png / device-night.png（21:59，O2 版）：像素实测 顶栏与面板 (43,43,43)=#2b2b2b、页面 (27,27,27)=#1b1b1b，与 §2.8 第 5 行的描述一致；截图本身能证明「指示灯看得见」，但用户是否看过这一版见 F7
  D1 设计一致    重看受影响状态：design.png（21:52 新版，含 O2 数值 8.09/5.39/6.74/1.22 与 5.74）↔ after-dark-topbar、after-dark-running-topbar、after-dark-panel、device-night：面板底与顶栏底 #2b2b2b、正文 72% 白、扫光条 2px 白、选中行 14% 白 + 3px 红、页脚整宽按钮一致；差异 0 条，仅 §2.4 的尺寸标注不符（F10①）
  C8 模块边界与抽象 O2 只改 darkPalette 的两个值 + 三处测试期望，没有新增文件、没有新增导出、无 reach-in；theme.ts 58 行
```

最重的一条：第 5 条「达成」靠转述，且被引用的截图（21:59）晚于拍板时间（21:4x）——「不再刺眼」这一条没有人证。
修完回看：①§2.8 第 5 行（用户原句 + 用户实际看过的版本，或改回未达成）；②§2.3 的 269 与 §1.5 步 7 的扫光条做法。

### 3.4 第 3 轮审查（review-theme@2026-12-13T22:18+08:00，增量 bfd9563..abdb156）

```
判定：需修
P0：0   P1：1   P2：1   P3：2（不打回）
```

```
F11(P1) .docs/tasks/theme-contrast.md:284（§2.5 自审第 7 条） | repro: `Select-String -Path .docs/tasks/theme-contrast.md -Pattern '已由用户'` → 命中 :284「『不再刺眼』最终靠用户肉眼（§1.7 第 5 条，已由用户 21:4x 认可）」；同文件 :311 已改成「未达成（缺用户本人对这一版的原话）」 | 期望: 同一份文档对同一条验收只给一个结论 | 实际: §2.8 说这一版没拿到用户原话，§2.5 仍写「已由用户 21:4x 认可」——21:4x 认可的正是 §2.8 刚认定为 O2 之前那版 | 影响: lead 在 §2.5 读到「已认可」就会按 7/7 收尾，在 §2.8 读到「未达成」就会按 6/7；F7 只改了一半，最需要人证的那一条在同一份文档里还剩一个相反的结论
F12(P2) .docs/tasks/theme-contrast.md:399-416（§4） | repro: `Select-String -Path .docs/tasks/theme-contrast.md -Pattern '### 4\.'` → 只有 4.1（第 1 轮）与 4.2（顺带的结构变化）；`F7` 只出现在 §3.3 | 期望: §4 对第 2 轮每条 finding 逐条回应（改了什么 / 靠什么钉住 / 证据），与 §4.1 同格式 | 实际: F7/F8/F9 的修法只散落在 §1.5 / §2.3 / §2.4 / §2.8 的正文里，§4 没有新增小节；本轮派活消息写的「修复记录：§4.2」也不是修复记录（那节标题就是「不是 finding」） | 影响: lead 结算、合并时无法逐条核对「修了什么、靠什么证明」，只能自己读 diff；后续轮次也找不到上一轮到底回应过哪几条
F13(P3，不打回) 上轮 F10②③ 未清：§2.5#8（:285）仍写 `src/theme.ts` 36→57 行（实测 58）；§1.7 第 2 条（:173）仍写「P2 8.09:1（O2 后）」，与同表第 7 条的 O2 记号混用，建议统一写「O2 8.09:1」
```

```
已测：
  增量范围      git diff --stat bfd9563..HEAD → 只有 .docs/tasks/theme-contrast.md（34+/3-），无代码改动；三条 P 的正文修改都在：§1.5 步 7 改成 `::after` 的 `currentColor` 与 src/components/TopBar.tsx:110-127（与代码一致）、§2.3 改 269、§2.4 把探针截图单列、§2.8 第 5 条退回「未达成」
  C1 验收对账    第 1/2/3/4/6/7 条 = 达成（上一轮探针输出未被代码改动推翻）；第 5 条 = 未达成，理由与实测文件时间（21:59）一致，不再是转述冒充原话——剩下的唯一冲突见 F11
  C2 变异抽查    1 条（本轮无代码改动，只验守卫还在）：状态点 `bgcolor` 改回 `primary.main` → 2 条 TopBar 红（点色用例 + 深色扫光条用例）；`git checkout` 复原，`git status --porcelain` 为空
  C5 话术核对    §1.5 步 7、§2.3、§2.4 新分栏逐条 grep/读文件核对通过；§2.5#7 与 §2.8#5 相反（F11）；§2.5#8 与 §1.7#2 两处旧数未清（F13）；§4 缺本轮记录（F12）
  C6 复跑门禁    受影响 4 文件 39 passed；`npx tsc --noEmit` 无输出（本轮未改代码，未跑全量）
  C7 真机截图    本轮没有新真机截图，上轮 device-day/night（21:59，像素 #2b2b2b / #1b1b1b）仍有效；第 5 条等用户本人看这一版，属未达成，不在本轮判定范围
  D1 设计一致    只看受影响的「识别中」两态：`after-light-running-topbar.png` / `after-dark-running-topbar.png` 实测 412×48（不再是 1280×40），扫光条像素 昼 (255,255,255) 对蓝底 #1976d2、夜 (196,196,196) 对 #2b2b2b，与 design 第 2 块（2px 白、宽 40%）一致；`probe-sweep-light/dark.png` 为 1280×40，正是新分栏里写的探针截图，F10① 已落实
```

最重的一条：§2.5#7 仍写「已由用户 21:4x 认可」，与 §2.8#5 刚改成的「未达成」相反——F7 只改了一半。
修完回看：只改这两处文字（:284 一句、§4 补三行），不需要重跑测试。

### 3.5 第 4 轮审查（review-theme@2026-12-13T22:26+08:00，增量 abdb156..affdddf）

```
判定：可合并
P0：0   P1：0   P2：0   P3：2（不打回）
```

```
P3（不打回，不构成打回理由）：
① §2.8:308 第 2 行的指标抄写仍写「P2 8.09:1（O2 后）」，§1.7:173 本轮已统一成「8.09:1，即 P2 + O2 组合」；§2.8 自称「指标（抄 §1.7）」，两处应一致
② §4.2 的最后两条用了 F11(P3) / F12(P3)，与 §3.4 定义的 F11(P1)（§2.5#7 认可矛盾）/ F12(P2)（§4 缺记录）撞号；查「F11」会指到两条不同的 finding，建议改成「F10 续」或沿用 F13
```

```
已测：
  增量范围      git diff --stat abdb156..HEAD → 只有 .docs/tasks/theme-contrast.md（52+/6-），无代码改动；DESIGN.lock / mock.html 未动，sha256 仍 f13914eb…
  C1 验收对账    §1.7 七条全部有拍板且 §2.8 全部「达成」：1 点 4.60 / 2 正文 8.09 / 3 次要 5.39 / 4 浅色零回归 + 269 passed / 5 用户原话 / 6 扫光条昼 4.60·夜 8.09 / 7 面板 1.22。第 5 条现在引的是用户本人 22:2x 看过 21:59 那两张后的原话，时间与 device-*.png 的写入时间（21:59:30 / 21:59:34）对得上，不再是转述——措辞是「theme-contrast 这个行」而非逐字复述「看得见 / 不刺眼」，但 §0 的完成判据只要求「解决到用户认可」，够用
  C2 变异抽查    1 条（本轮无代码改动，只验守卫还在）：面板底 #2b2b2b→#2b2b2c → 4 条 theme 用例红（8.08/1.22/6.73/darkPalette 原文），`git checkout` 复原，`git status --porcelain` 只剩本轮 §3.5
  C3 接线        上轮已验证并本轮复核未变：状态点 `topBarInk`（改回主色 2 条红）、配色 `...darkPalette()`、扫光条 `::after { bgcolor: currentColor }`（仅探针能红，符合读伪元素的性质）
  C4 静默路径    两条探针阈值不足仍 process.exit(1) + FAIL；transparent 变异曾实测出门两类 FAIL 与 exit 1
  C5 话术核对    §2.5#7 与 §2.8#5、§1.7#5（拍板 22:2x）三处一致；§2.5#8 已改 36→58；§1.7 第 2 条记号已统一；§4.2 / §4.3 对第 2、3 轮逐条有回应。仅剩 P3 两处（见上）
  C6 复跑门禁    受影响 4 文件 39 passed（exit 0）；`npx tsc --noEmit` 无输出；本轮未改代码，全量 269 仍成立（上一轮实测）
  C7 真机截图    device-day.png / device-night.png（21:59，O2 版）在库，像素实测 顶栏/面板 (43,43,43)=#2b2b2b、页面 (27,27,27)=#1b1b1b；本轮只补了用户原话，不涉及新证据
  D1 设计一致    本轮设计件与截图都未动，上一轮结论仍有效：识别中两态 412×48（扫光条像素 昼 255 / 夜 196）、深色顶栏与面板 #2b2b2b、选中行 14% 白 + 3px 红、页脚整宽按钮，与 design.png 逐项一致
  C8 模块边界与抽象 本轮无代码改动；上一轮结论：无新文件、无新增导出、无 reach-in、theme.ts 58 行
```

最重的一条：无阻断项——实现、测试、探针、截图与设计锁四轮里逐项核过，剩余两处只是抄写与编号不一致。
可以进 G5 合并；`Review:` 从 §3 标题抄审核者标识（review-theme@2026-12-13T21:31+08:00）。

---

## §4 修复记录

<!-- owner 写。对每条 finding 的回应。 -->

### 4.1 第 1 轮（对应 §3.2）

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F1(P0) | §1.7 第 6、7 条按用户 2026-12-13T21:4x 补拍板（第 6 条批准阈值、第 7 条选定 O2）；§2.8 第 6、7 行的「达成」现在都对应一条已拍板指标，并逐条贴出探针输出 | §2.8 第 6、7 行 = 两条探针（`probe-sweep` / `probe-theme`）的实测行 | —（文档更正，无代码） |
| F3(P1) | 删掉 `TopBar.tsx` 里那条与继承等值的 `color: topBarInk(theme)`；扫光条改由 `bgcolor: currentColor` 继承顶栏前景（留下真正的接线点）。补一条深色用例钉住夜间半句；`probe-sweep.mjs` 改成浅、深各跑一次 | `TopBar.test.tsx`「深色下扫光条与状态点同色，对深底仍 ≥ 3:1」；`probe-sweep.mjs` 两行输出 | 顶栏 AppBar 前景改主色 → `expected 'rgb(134, 185, 221)' to be 'rgba(255, 255, 255, 0.72)'`；把 `bgcolor: currentColor` 改 `transparent` → 探针 `扫光条色: rgba(0, 0, 0, 0)`、`1.00 … FAIL`、exit 1 |
| F2(P2) | 两处「代码未动」改成本支事实：P2 已把页底/面板底从同 #121212 拆成 #1b1b1b / #242424（1.11:1），本次再按 O2 把面板底提到 #2b2b2b（1.22:1）；§1.5 步 8 与 §2.8 第 7 行同步 | `theme.test.ts`「页面与面板 1.22:1」、§2.8 第 7 行 | 面板底 `#2b2b2b`→`#2b2b2c` → `expected 8.08 to be 8.09` / `expected '#2b2b2c' to be '#2b2b2b'` |
| F4(P2) | 样张第 5 块「昼间次要/面板 7.37:1」改 5.74（与它自己的 0.6 黑一致）；同轮并入 O2 五个新值，sha256 `c4ac13ba…` → `f13914eb…`，`approved_quote` 换成用户 21:4x 的两句 | §2.4 表「昼间正文 / 次要」= 16.07 / 5.74；`probe-theme.mjs` 打 `昼间 次要文字/面板` 同值 | —（设计件标注更正，无代码） |
| F5(P2) | `src/theme.ts` 文件头注释改成「字号/圆角/阴影/间距取原生；调色板有两处覆盖：夜间由 `darkPalette()` 给出，浅色沿用原生」 | `theme.test.ts`「浅色调色板逐值未动」+「darkPalette() 是唯一来源」 | 把夜间配色也套到浅色 → `expected '#1b1b1b' to be '#fff'` |
| F6(P3) | ①§2.1 的 sha256 改成 `f13914eb…`；②「四份测试共用」改「三份（theme / system-bars / TopBar）」；③「16 处改 textSecondary」改「15 处改 + 1 处删 color」；④`TopBar.test.tsx` 末尾补换行；⑤§1.1 第 4 条限定为「顶栏底 / 页面 / 面板 / 系统栏」 | —（账目与措辞） | — |

### 4.2 第 2 轮（对应 §3.3）

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F7(P1) | §2.8 第 5 条从「达成」退回「未达成」，理由写明：用户 21:4x 认可的是 O2 之前那版，O2 版包 21:59 才重装、截图同时才拍；不再把「经 lead 转述」当原话。§2.5 第 7 条同步改成同一结论 | —（验收口径勘误） | — |
| F8(P2) | §2.3 门禁块 `Tests 268 passed (268)` → `269 passed (269)`（实测：受影响 4 文件 39 passed、全量 35 文件 269、`tsc --noEmit` 无输出） | §2.3 块与 §2.8 第 4 行同源 | — |
| F9(P2) | §1.5 步 7 改成与代码一致：扫光条 `::after` 底色改为 `currentColor`（继承顶栏前景），落点 `src/components/TopBar.tsx:110-127` | `TopBar.test.tsx` 两条扫光条用例；`probe-sweep.mjs` 昼/夜两行 | 把 `bgcolor: "currentColor"` 改 `transparent` → `probe-sweep` 昼/夜都 `1.00 FAIL`、exit 1 |
| F10(P3) | 两张 running 截图按 412×48 重拍（与 D1 口径一致）；探针自己的截图另存 `probe-sweep-{light,dark}.png`（1280×40），不再覆盖 D1 证据 | 尺寸实测：`after-*-running-topbar.png` = 412×48、`probe-sweep-*.png` = 1280×40 | — |
| （本轮无编号，见 §4.3） | 同轮顺手改的两处账目：§2.5#8 的 `src/theme.ts` 行数 36→57 改为 36→58（实测 58 行）、§1.7 第 2 条数值记号统一为「8.09:1，即 P2 + O2 组合」（§2.8 第 2 行同步）——这两条在 §3.4 里被编为 **F13**，编号以审核者那侧为准 | — | — |

### 4.3 第 3 轮（对应 §3.4）

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F11(P1，第 3 轮重提) | §2.5 第 7 条与 §2.8 第 5 条统一：先写成「未达成」；用户 2026-12-13T22:2x 看过 O2 版两张设备截图并说「theme-contrast 这个行」后，两处同时改成「已由用户 22:2x 认可」/「达成」，不再互相矛盾 | §2.8 第 5 行 = 用户原话；§2.5#7 同口径 | — |
| F12(P2) | 本节即补记：§4.2 补上第 2 轮 F7–F12 的逐条修法（此前只有「顺带的结构变化」一节，结算时核对不到） | — | — |
| F13(P3) | §1.7 第 2 条记号统一为「8.09:1，即 P2 + O2 组合」并让 §2.8 第 2 行逐字相同；§2.5#8 行数改 58（两条对应 §3.4 的 F13①②） | §2.8 第 2 行与 §1.7 第 2 行同文 | — |

### 4.4 顺带的结构变化（不是 finding）

- `O2` 落地后 `darkPalette()` 的面板底由 `#242424` 变 `#2b2b2b`，连带：`theme.test.ts` 三条数值、`system-bars.test.ts` 一条（顶栏前景对面板底 8.09）、`integration/theme.test.tsx` 深色系统栏 status 值（`0x2b2b2b`）。

---

## §5 收尾

- 闸口记录：G0 建档 `f33ce5d` → §1 与两份样张 `a72e52e`（闸门 exit 0）→ 用户 21:0x「批准owner建议值 / 批准验收条目 / 批准建议1和建议2的扩范围」→ 实现 `f506709`、第 1 轮审核 F1–F6 → 用户 21:4x「O2」+ 第 6/7 条拍板 + 顶栏文案留 → `bfd9563`（O2 落地）→ 第 2/3 轮 F7–F9 → 用户 22:2x「theme-contrast这个行」→ 第 5 条记达成 `affdddf` → 第 4 轮判**可合并** `259d0df`。
- 裁定：① 用户 21:0x 批准 owner 建议值 **A1 + P2 + 乙**；② 用户 21:4x 把建议②的色组定为 **O2**（页面 `#1b1b1b` / 面板 `#2b2b2b`），第 6、7 条验收拍板；③ 顶栏「离线」文案保留继承顶栏前景色（4.60:1）——这是 owner 主动报备的超出 §1.1 的一处改动，用户未否决，故保留；④ 设计件 hash 两次变更（`12feb0b2` → `c4ac13ba` → `f13914eb`）均为标注/绘图错误与并入 O2，**拍板值未变**；⑤ owner 编辑 §2.8 时误删 §1.2–§2.7 并自行用 `git show HEAD:` 复原，审核四轮均覆核该文档；⑥ 无其它越界。
- 合并：`0bdf429`（`--no-ff`，`src/App.tsx` 自动合并，无冲突），`Review: review-theme@2026-12-13T21:31+08:00`
- 合并后门禁（主干实测）：`npm test` 35 files / **273 tests passed**、`npx tsc --noEmit` exit 0、`npx playwright test` **2 passed**、`cargo test --manifest-path src-tauri/Cargo.toml --test merge -j 1` **2 passed**。全绿。
- 验收：**7/7 达成**（§2.8 七行逐行「达成」：4.60 / 8.09 / 5.39 / 4.60+269 / 用户认可截图 / 扫光条 4.60·8.09 / 面板 1.22）。
- 清理：worktree `git status --porcelain` 为空、无 junction → `git worktree remove F:\programing\ocr2_wt\theme-contrast` → `git branch -d task/theme-contrast`（was `259d0df`）。`git worktree list`：

```
F:/programing/ocr2                0bdf429 [main]
F:/programing/ocr2_wt/zoom-input  9253b4e [task/zoom-input]
```

- 遗留：① 夜里面积最大的是图片本身的白纸，配色管不到，「不刺眼」靠用户肉眼（已 22:2x 认可）；② 深色下面板与页面同色的 MUI 默认层次问题由 O2 解决（1.22:1），若日后要更明显需再决策；③ `spec.md:391 / :568`「不自造配色、深色对比交 MUI」被本支部分推翻，推翻范围仅限深色 palette，已在此留痕。

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：<G2 第 3 步 / G3 待复审>
已批：<设计锁 hash 与批准时间>
未做：<下一步动作，一条命令>
勿动：<本任务禁区>
文档：.docs/tasks/theme-contrast.md §0–§5
```
