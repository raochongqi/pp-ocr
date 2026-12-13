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
- 状态点的颜色与形态（A1 白点 6px / A2 白点 8px / A3 白圈）按用户从样张里挑中的那一版实现 [→ 设计稿 .docs/design/theme-contrast/variant-indicator.html]
- 深色模式整站配色换成用户在样张里挑中的那一套：正文对比度由 18.7:1 降到样张值，主色与面板底同步跟换 [→ 用户原话 2026-12-13T20:20（第 4 条）]
- 浅色模式除状态点外一律不动：顶栏底仍 #1976d2，页面与面板仍 #ffffff，系统栏仍 0x1976d2 / 0xffffff [→ 用户原话 2026-12-13T20:20（第 1 条只点了指示灯、第 4 条只说夜间配色）]

外观：待批

<!-- 用户从下面两份样张里挑定后，把本行改成「外观：有 .docs/design/theme-contrast/mock.html」，并在下面贴设计锁块（design / sha256 / viewport / approved_at / approved_by / approved_quote）。
     样张一：.docs/design/theme-contrast/variant-indicator.html —— A1 白点 / A2 白点 8px / A3 白圈
     样张二：.docs/design/theme-contrast/variant-palette.html —— 对照（现状）/ P1 10.5:1 / P2 8.7:1 / P3 7.3:1，各带「甲/乙」两写法 -->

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
| 1 | 浅色下顶栏状态点与顶栏底色的对比度 ≥ 3:1，且等于拍板样张的值 | [→ 用户原话 2026-12-13T20:20（第 1 条）] | `node .dsh-tmp/theme-contrast/probe-theme.mjs` → 读「点 vs 顶栏」一行 | Chrome + vite 1420 端口 + 1280×800 DPR1 | 未拍板 |
| 2 | 深色正文对面板底的对比度 = 拍板样张值（P1 10.5:1 / P2 8.7:1 / P3 7.3:1 之一），且 ≥ 7:1 | [→ 用户原话 2026-12-13T20:20（第 4 条）] | 同一脚本 → 读「正文/面板」一行 | 同上 | 未拍板 |
| 3 | 深色次要文字对比度 ≥ 4.5:1 且小于正文（层次恢复；仅在用户选「乙」时成立） | [→ 用户原话 2026-12-13T20:20（第 4 条）] | 同一脚本 → 读「次要文字/面板」一行 | 同上 | 未拍板 |
| 4 | 浅色零回归：顶栏底 `#1976d2`、「离线」文案对比 ≥ 4.5:1、`npm test` 末行 `Tests  N passed` 且 exit 0 | [→ 用户原话 2026-12-13T20:20（第 1、4 条）] | 同一脚本 + `npm test` | 同上 + worktree 的 node_modules 软链可用 | 未拍板 |
| 5 | 模拟器装上构建产物后，白天 / 夜间各一张截图，用户看过说「指示灯看得见」「不再刺眼」 | [→ 用户原话 2026-12-13T20:20（第 1、4 条）与 §0 完成判据] | `adb -s emulator-5556 exec-out screencap -p` 两张 | emulator-5556 在线（API 35）、APK 构建成功 | 未拍板 |

准入见 `references/contracts.md` §二。**未被拍板的不算验收**；删掉它不影响任何一行验收的功能，不许加。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md`（§5.5 深浅色与「不用 CSS 变量主题」是硬约束，写码前必看）；`.docs/investigations/mui-webview-compat.md`（Chrome 69 前提下不能用的 MUI 特性）
- 交付物：3 个源文件（选乙时 12 个）+ 4 个测试文件 + `mock.html` 与 `DESIGN.lock` + 任务文档 §2（含 §2.4 看图表与 §2.8 验收对照）+ `.dsh-tmp/theme-contrast/evidence/` 的前后截图

### 1.9 建议·待批（不进执行范围）

- 顶栏「识别中」的扫光条同样写死 `primary.main`，浅色下与底色同色、同样看不见（`src/components/TopBar.tsx:121`）；改法与状态点一致，一行同源 [→ 建议·待批]
- 深色下「面板底 = 页面底」同一个色阶（1.00:1），面板浮不起来；若要拉开层次需要另一次外观决策（改 elevation 或面板底单独取色） [→ 建议·待批]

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
- 设计件渲染：`F:/programing/ocr2_wt/theme-contrast/.dsh-tmp/theme-contrast/evidence/design.png`
- 实现：`F:/programing/ocr2_wt/theme-contrast/.dsh-tmp/theme-contrast/evidence/after-<state>.png`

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
文档：.docs/tasks/theme-contrast.md §0–§5
```
