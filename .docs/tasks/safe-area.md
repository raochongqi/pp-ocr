# 任务文档：safe-area

状态：进行中
分支：`task/safe-area`
worktree：`F:/programing/ocr2_wt/safe-area`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：safe-area」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-11-12T23:20）：
「<逐字复制，不要改写>」

作品件：<路径 / 无>

完成判据：「<用户怎么判断这件事做完了；逐字原话，或从 lead 给的选项里选的那一项>」
```

## §0 原始材料

```
用户原话（2026-12-13T09:55）：
「再派个任务处理这个右安全区的问题并验证手势导航和按钮导航下、横竖屏均正确处理界面安全区」

用户附的实拍（只此一张属于本任务）：
- 图 1（320×544 局部放大）：横屏状态下，顶栏右侧的主题按钮（月亮）落在系统导航栏那条区域里，红框标出——**右侧没让位**。

**范围更正（用户 2026-12-13T10:1x 原话）**：「“竖屏底部'拍照'被按钮压住”这是第二张的bug图片，属于第三个任务，这不是安全区问题」
即：竖屏底部导入行被导航按钮压住那张图属于 `rotation-layout` 任务，**不在本任务范围**。本任务只处理右侧让位与四种导航/方向组合的验证。

已知实现事实（lead 从既有交付记录核到，owner 自己复核）：
- 应用是 edge-to-edge，靠原生命令 `system_insets` 拿四边让位（`src-tauri/src/lib.rs`、`MainActivity.kt`）。
- 之前只在三键导航 + 固定竖屏/横屏下验过；**手势导航从未验证**，横屏右侧让位也只在部分帧里对过。

环境（模拟器已分配，别人不会用这台）：
- **emulator-5556**（Android 15 / WebView 124，1080×2400 / dpr 2.625 → CSS 412×915）归你独占。
- 导航形态用 `adb shell cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.gestural` / `...threebutton` 切换；切完等 SystemUI 重启几秒再量。
- 转屏只用 `settings put system user_rotation`，**禁止 `wm size`/`wm density`**。

完成判据（逐字）：手势导航与三键导航 × 竖屏与横屏，共四种组合，界面安全区都正确（内容不被系统栏遮挡、也不留多余空白）。
```

用户原话（2026-12-13T10:3x，对四件待裁定的答复）：
「更正：导航栏和通知栏得让。挖孔屏这种不单独考虑。其余批准你的建议。」

（据此：① **系统导航栏与通知栏必须让位**——这是硬要求；② **挖孔/刘海不单独处理**，不为它做额外逻辑；③ 其余按 lead 的建议：§1.7 三条验收批准、`.docs/design/ui-design-spec/spec.md:385`「左右安全区本轮不做」那句作废并改写、外观按「无」处理、三条顺带发现（设置浮层右侧、相机底部条、横屏反向）纳入范围。）

## §1 任务书与规划

### 1.0 定级与目标

定级：T2 —— 改的是用户可见的顶栏布局，且与已批设计稿里「左右安全区本轮不做」的条目冲突（见 1.1），要用户裁定；代码量本身只有 2 个源文件。

目标：横屏、三键导航把导航条放在屏幕右侧时，顶栏里的设置 / 主题按钮不再落进导航条；竖屏与横屏 × 手势导航与三键导航四种组合下，界面四周按系统栏实际占位让位，不多让也不少让。

### 1.1 需求（每条带来源）

- 横屏右侧让位：顶栏内所有带文字或可点的控件（应用名、状态文案、设置、主题按钮）都不得落在系统导航条矩形内；导航条在右侧时，顶栏内容的右内边距 = 右侧系统栏宽 + 原有 20px 内边距。[→ 用户原话 2026-12-13T09:55；用户附图 1：横屏顶栏的月亮按钮落在导航栏区域里，红框标出]
- 横屏左侧让位：导航条在屏幕左侧时（同一横屏、`user_rotation 3`），顶栏内容按左侧系统栏让位；这是同一条让位逻辑的对称分支。[→ 用户原话 2026-12-13T09:55「横竖屏均正确处理界面安全区」]
- 四组合下的安全区都正确：手势导航 × 竖屏 / 横屏、三键导航 × 竖屏 / 横屏，主容器四边让位量与系统栏实际占位一致，容器内元素不被系统栏遮挡。[→ 用户原话 2026-12-13T09:55；完成判据逐字：「手势导航与三键导航 × 竖屏与横屏，共四种组合，界面安全区都正确（内容不被系统栏遮挡、也不留多余空白）」]
- 不留多余空白：让位量等于系统栏实际占位，不重复让位。[→ 用户原话 2026-12-13T09:55 完成判据「也不留多余空白」]
- 系统导航栏与通知栏都必须让位（四边都算）；挖孔 / 刘海不单独处理，不为它写额外逻辑或补偿。[→ 用户原话 2026-12-13T10:3x「更正：导航栏和通知栏得让。挖孔屏这种不单独考虑。」]
- 设置浮层在横屏三键下右侧不得落进导航条（原 1.1.1 建议 1，已批准）。[→ 用户原话 2026-12-13T10:3x「其余批准你的建议」]
- 相机取景的底部条与四角标记不得被导航条压住（原 1.1.1 建议 2，已批准，按「导航栏得让」执行）。[→ 用户原话 2026-12-13T10:3x「其余批准你的建议」]
- 横屏反向（导航条在左，`user_rotation 3`）纳入验收（原 1.1.1 建议 3，已批准）。[→ 用户原话 2026-12-13T10:3x「其余批准你的建议」]

外观：无

为什么写「无」：本次不新增视觉设计——顶栏底色仍通栏、内容内边距仍是 2.5μ = 20px（`.docs/design/ui-design-spec/spec.md:79`），只是把 spec 里已批准的「顶栏吃掉系统栏边距」从只吃上边，扩到四边（用户 2026-12-13 明确要求）。如果你认为这仍算外观变更、要先看样张，拍板时说一句，我补一版只画顶栏的静态样张。

#### 1.1.1 三条顺带发现（已于 2026-12-13T10:3x 全部批准，内容见 1.1 后三条）

1. 设置浮层右侧落在导航条里：`src/components/SettingsPopover.tsx:36` 用固定 `right: 12px`，横屏三键下浮层右边界 903、安全区右边界 867，「完成」按钮右边界 889（探针实测，2026-12-13T10:12）。→ 已批准，纳入本任务。
2. 相机取景底部条：`src/components/CameraView.tsx:107` 底部条贴 `bottom: 0`、不下让位；四角标记与提示文字同样贴屏幕边。→ 已批准，纳入本任务。
3. 横屏反向（`user_rotation 3`）：顶栏左侧标题落进左侧导航条（实测 x20–96 对 0–48）。→ 已批准，纳入验收。

### 1.2 事实核对

**代码**

- `grep -n "px: 2.5" src/components/TopBar.tsx` → `64:          px: 2.5,`；顶栏只吸收上边距（`src/components/TopBar.tsx:62` 的 `minHeight: contentH + topInset`、`src/components/TopBar.tsx:63` 的 `pt: topInset`），左右没有 insets。
- `src/App.tsx:659` 只把 `topInset={layout.insets.top}` 传给顶栏；左右只做在内容容器上（`src/App.tsx:680`、`src/App.tsx:681`、`src/App.tsx:682` 的 `pb/pl/pr`）。→ 结论：左右让位只做了内容区，顶栏完全没做。
- 原生侧已按四边上报：`src-tauri/gen/android/app/src/main/java/com/ppocr/shell/MainActivity.kt` 的 `systemInsetsCss()` 读 `systemBars()` 的 top/bottom/left/right，减掉窗口已让开的空间再除 density。本任务不改原生。
- 现有测试咬住了内容容器四边 padding（`src/integration/layout.test.tsx:33`），顶栏的左右内边距没有测试。
- 基线：`npx vitest run src/components/TopBar.test.tsx src/integration/layout.test.tsx` → `Tests  17 passed (17)`，exit 0（2026-12-13T10:13）。

**设备实测**（emulator-5556，Android 15，1080×2400，dpr 2.625 → CSS 412×915；2026-12-13T10:07–10:12）

- 系统栏真值：`adb shell dumpsys window displays` → `InsetsSource type=navigationBars frame=[2274,0][2400,1080]`（右 126px = 48 CSS px）、`type=statusBars frame=[0,0][2400,63]`（上 24 CSS px）。
- 三键 × 横屏（`user_rotation 1`）：原生 `system_insets` = `{top:24,bottom:0,left:0,right:48}`；顶栏 Toolbar 内边距 `{top:24,right:20,left:20}`；主题按钮 x=865–895，安全区右边界 = 915−48 = 867 → 30px 的按钮里有 28px 在导航条内，与附图 1 一致。设置按钮 825–855 安全。
- 三键 × 横屏反向（`user_rotation 3`）：原生 = `{top:24,bottom:0,left:48,right:0}`；顶栏内边距仍是 left 20 → 应用名 `PP-OCRv6` x=20–96 落在左侧导航条 0–48 内。
- 三键 × 竖屏：原生 = `{top:24,bottom:48,left:0,right:0}`；内容容器 `padding-bottom:48px`，导入面板底边 867 = 915−48 → 正确。
- 手势 × 竖屏 / 横屏：原生 = `{top:24,bottom:24,left:0,right:0}`；内容容器 `padding-bottom:24px`，无侧栏 → 正确。
- 截图（过程产物，`.dsh-tmp/safe-area/evidence/`）：`gestural-portrait.png`、`gestural-landscape.png`、`threebutton-portrait.png`、`threebutton-landscape.png`，另有 `threebutton-landscape-rev.png`。
- 用户附图已从会话附件取到并看过：图 1（320×544，横屏顶栏右下角局部放大）与上面的三键横屏读数一致；图 2 按 §0 更正不在本任务范围。
- 旁证（不属于本任务）：三键竖屏某次抓到导入面板底边 1140（越出安全区，也越出视口），属旋转 / 布局问题，按 lead 2026-12-13T10:1x 的口径移交 `rotation-layout`，本任务不碰。

### 1.3 范围

- 文件所有权：`src/components/TopBar.tsx`、`src/App.tsx`、`src/components/SettingsPopover.tsx`、`src/components/CameraView.tsx`、`src/components/TopBar.test.tsx`、`src/components/SettingsPopover.test.tsx`、`src/components/CameraView.test.tsx`、`src/integration/layout.test.tsx`、`.docs/tasks/safe-area.md`（本文档）、`.docs/design/ui-design-spec/spec.md`（按用户 2026-12-13T10:3x 改 §5.4 那条作废口径）
- 禁止触碰：`src/lib/layout.ts`（算式不动，只把已有 insets 接到各界面）、`src-tauri/**`（原生已四边上报）、`.docs/design/ui-design-spec/mock.html` 与 `DESIGN.lock`（设计锁哈希，不动）
- 预计时长：2 小时（含模拟器四组合实测、截图、送审）
- 影响面：`TopBarProps` 新增 `leftInset` / `rightInset`（必填），唯一调用点 `src/App.tsx:653`；`TopBar.tsx` 123 → 约 130 行，不触发重构；无落盘格式变更。
- 历史已批：
  - 沿用：`ui-design-spec` 的顶栏外观（`.docs/design/ui-design-spec/mock.html` + `DESIGN.lock`）。
  - **推翻（已裁定 2026-12-13T10:3x）**：`.docs/design/ui-design-spec/spec.md:385` 原「左右安全区本轮不做（用户 2026-12-12 明确）」作废，按用户 2026-12-13T10:3x 改写为「系统导航栏与通知栏必须让位；挖孔 / 刘海不单独处理」；同节 §5.4 首条补了左右两侧的同一规则。设计锁 `DESIGN.lock` 只锁 `mock.html`，本次未动它。

### 1.4 结构动作（宏观）

选中：**已有接口吸收** —— 变化由顶栏这个已有接口吸收。它已经用 props 吃进上边距（`src/components/TopBar.tsx:37`），左右是同一件事的两个方向；调用点只有 `src/App.tsx:653` 一处，调用方不必改结构。

- 缝在哪：`src/components/TopBar.tsx:64` 的 `px: 2.5` 拆成 `pl: 20 + leftInset`、`pr: 20 + rightInset`。下次同类让位仍落在这一个函数里，不会散到各页面。
- 公开符号：`TopBarProps` 增 `leftInset: number`、`rightInset: number`（必填，缺了编译就红，避免默认 0 悄悄失效）；无删除、无改名。
- 不做更彻底那档（四边让位统一收到根容器）的代价：全屏浮层（设置、相机）仍需各自处理；收益是顶栏底色继续画到屏幕边，符合 `.docs/design/ui-design-spec/spec.md:79`。那一档留给建议 1、2 拍板后再做。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | `TopBarProps` 加 `leftInset` / `rightInset`；Toolbar 的 `px: 2.5` 换成 `pl` / `pr` | `src/components/TopBar.tsx:64` | — |
| 2 | App 把 `layout.insets.left` / `right` 传给顶栏 | `src/App.tsx:653` | 1 |
| 3 | 补用例：左右内边距 = 20 + insets（0 的老用例照旧守） | `src/components/TopBar.test.tsx` | 1 |
| 4 | 补集成用例：横屏三键（right 48）下两个按钮的右边界 ≤ 视口宽 − 48 | `src/integration/layout.test.tsx` | 2 |
| 5 | 模拟器四组合实测（探针 + 截图），填 §2.8 | `.dsh-tmp/safe-area/` | 2 |

### 1.6 容易错忘漏的地方

- **`px` 与 `pl/pr` 打架**：Toolbar 现在写的是 `px: 2.5`，MUI `sx` 里两者同时存在时 `pl/pr` 覆盖 `px`，留下一个不生效的 20 兜底；改的时候要把 `px` 拆掉，别只补两行。
- **未采信的 insets 必须回到 0**：原生回包越界时 `computeLayout` 整组丢弃（`src/lib/layout.ts:101`），顶栏要用 `layout.insets` 而不是原生原始回包；`src/integration/layout.test.tsx:67` 已有守卫用例会红。
- **jsdom 量不到矩形**：测试里 `getBoundingClientRect()` 全是 0，只能断言 `getComputedStyle` 的内边距；真实矩形只在设备上用探针量。
- **探针会连到上一个页面**：转屏后 Activity 重建、WebView 换 pid，`adb forward` 必须按新 pid 重连（`adb shell pidof com.ppocr.shell`）；不重连读到的是上一个方向的数字，看起来「已经修好」。
- **手势导航横屏没有侧栏**：`right` 是 0，不要因为「有导航形态」就给固定边距，否则手势横屏会多出一条空带。
- **转屏只用 `settings put system user_rotation`**（先 `accelerometer_rotation 0`），禁止 `wm size` / `wm density`。

### 1.7 验收指标（已拍板）

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 四种组合 + 横屏反向下，顶栏内每个带文字或 aria-label 的元素外接框都不与系统栏矩形相交 | [→ 用户原话 2026-12-13T09:55 + 完成判据「内容不被系统栏遮挡」；反向经 2026-12-13T10:3x 批准] | `node .dsh-tmp/safe-area/check-safe-area.mjs`：`adb shell dumpsys window displays` 取 `InsetsSource` 物理矩形 ÷ dpr 得安全区，CDP 探针取元素矩形，逐组合打印 `combo … PASS/FAIL`，末行 `5/5 combos PASS`，exit 0 | emulator-5556（Android 15 / 1080×2400 / dpr 2.625）；本分支构建的 APK 已安装；WebView devtools 可连（`/proc/net/unix` 里有 `webview_devtools_remote_<pid>`） | 用户 2026-12-13T10:3x「其余批准你的建议」 |
| 2 | 四组合 + 横屏反向下内容容器 `padding-left/right/bottom` 等于对应系统栏 CSS 宽（±1px），顶栏 Toolbar `padding-top/left/right` 等于「上边距 / 左边距+20 / 右边距+20」（±1px） | [→ 完成判据「也不留多余空白」] | 同一脚本后半段打印「实测 padding vs 系统栏」两列与 `5/5 combos PASS`，exit 0 | 同 1 | 用户 2026-12-13T10:3x「其余批准你的建议」 |
| 3 | insets 为 0 或越界时，顶栏内边距回到 20px（本改动不引入固定让位） | [→ 用户原话 2026-12-13T09:55「四种组合」的回归面] | `npx vitest run src/components/TopBar.test.tsx src/integration/layout.test.tsx src/components/SettingsPopover.test.tsx src/components/CameraView.test.tsx` → 末行 `Tests  N passed`，exit 0 | 仓库 node_modules（junction，只读） | 用户 2026-12-13T10:3x「其余批准你的建议」 |
| 4 | 设置浮层展开态与相机取景态：控件外接框不与系统栏矩形相交（横屏两向 + 竖屏三键） | [→ 用户原话 2026-12-13T10:3x「其余批准你的建议」（建议 1、2）] | 同一脚本的 `--surface settings` 与 `--surface camera` 两组，末行 `settings PASS` / `camera PASS`；相机在模拟器上打不开则记「没法验」并在 §2.8 写清缺什么 | 模拟器虚拟摄像头可用、相机权限已授予、应用内相机不被系统占用 | 用户 2026-12-13T10:3x「其余批准你的建议」 |

补充证据（不计入验收）：四组合 + 反向各一张原图截图（1080×2400 / 2400×1080，不拼图）与设置浮层、相机取景截图，路径写进 §2.4。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md` §1.3（顶栏通栏）、§5.4（安全区口径）；`src/integration/layout.test.tsx`（既有让位用例）；`.docs/subagent-overlay.md`（门禁命令）
- 交付物：代码（`TopBar.tsx`、`App.tsx`）+ 测试（两个测试文件）+ 设备实测日志与四张截图（`.dsh-tmp/safe-area/`，不入 git）+ §2.8 验收对照

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| `src/components/TopBar.tsx:40`、`src/components/TopBar.tsx:42` | `TopBarProps` 加 `leftInset` / `rightInset`（必填，缺了编译就红） |
| `src/components/TopBar.tsx:70`、`src/components/TopBar.tsx:71` | 原来的 `px: 2.5` 拆成 `pl/pr = theme.spacing(2.5 + 系统栏宽 / μ)`：底色仍通栏，只收内容 |
| `src/App.tsx:667`、`src/App.tsx:668` | 把 `layout.insets.left/right` 传给顶栏 |
| `src/components/SettingsPopover.tsx:16`、`src/components/SettingsPopover.tsx:39` | 浮层右偏移 = `theme.spacing(1.5 + 系统栏宽 / μ)`（原来固定 1.5μ） |
| `src/App.tsx:772` | 传 `rightInset` |
| `src/components/CameraView.tsx:14` | 取景层接四边 insets |
| `src/components/CameraView.tsx:77` | 顶部提示按通知栏下移、左右收进安全区 |
| `src/components/CameraView.tsx:95`、`src/components/CameraView.tsx:97` | 四角标记按四边让位（2.25μ / 13.25μ 的设计值 + insets 折成的 μ） |
| `src/components/CameraView.tsx:110`–`src/components/CameraView.tsx:121` | 底部条：渐变底色仍画到屏幕边，条高加下边距、内容按 insets 让位 |
| `src/App.tsx:781` | 传 `insets` |
| `.docs/design/ui-design-spec/spec.md`（§5.4） | 按用户 2026-12-13T10:3x 的裁决改写：原「左右安全区本轮不做」作废，改成「系统导航栏与通知栏必须让位；挖孔 / 刘海不单独处理」 |

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `src/components/TopBar.test.tsx` 横屏三键：右侧系统栏 48 | 顶栏 `padding-right = 48+20`，左侧仍 20 | 把 `pr` 改回 `20px` → `FAIL … 横屏三键：右侧系统栏 48 时… AssertionError: expected '20px' to be '68px'` |
| `src/components/TopBar.test.tsx` 导航条在左侧 / 两侧为 0 | 左内边距对称、没有系统栏时回到 20 | 同一条变异只打右侧；左侧与 0 情形由这两条守住（改 20 这个常量会同时红） |
| `src/components/SettingsPopover.test.tsx` 横屏三键右偏移 | 浮层 `right = 48+12 = 60px` | `right` 改回 `theme.spacing(1.5)` → `FAIL … 横屏三键：右侧系统栏 48 时浮层右偏移… AssertionError: expected '12px' to be '60px'` |
| `src/components/CameraView.test.tsx` 底部条按 insets 让位 | `padding-bottom 48 / left 22 / right 70` | `pb` 改回 `0px` → `FAIL … 底部条按 insets 让位… AssertionError: expected '0px' to be '48px'` |
| `src/components/CameraView.test.tsx` 四角标记 | 左上 58/42、右下 26/154 | 四角改回 `theme.spacing(…)` → `FAIL … 四角标记按 insets 收进安全区… AssertionError: expected '18px' to be '58px'` |
| `src/integration/layout.test.tsx:45` 横屏三键 | 端到端接线（App → 顶栏 → padding） | App 那两个 prop 改成 0 → `FAIL … 横屏三键… AssertionError: expected '20px' to be '68px'`（两条同时红） |
| `src/integration/layout.test.tsx` 横屏反向 | 左侧对称接线 | 同上一条变异不影响它，它守的是反向那侧 |
| `src/integration/layout.test.tsx:67`（旧用例补断言） | insets 越界时左右也回 20 | 让位判断若改成采信原始回包 → 这条红 |

### 2.3 门禁输出

```
$ npx vitest run src/components/TopBar.test.tsx src/components/SettingsPopover.test.tsx src/components/CameraView.test.tsx src/integration/layout.test.tsx
 ✓ src/components/CameraView.test.tsx (7 tests)
 ✓ src/components/TopBar.test.tsx (11 tests)
 ✓ src/components/SettingsPopover.test.tsx (7 tests)
 ✓ src/integration/layout.test.tsx (11 tests)
 Test Files  4 passed (4)
      Tests  36 passed (36)
exit 0        # 2026-12-13T12:15，依赖恢复后补跑（含四角用例）

$ npx tsc --noEmit
（无输出）
exit 0        # 2026-12-13T10:27

$ npx tauri android build --target x86_64 --apk --debug
    Finished 1 APK at: src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk
exit 0        # 2026-12-13T10:42（冷 target，13 分钟）

$ adb -s emulator-5556 install -r …/app-universal-debug.apk
Success

$ node .dsh-tmp/safe-area/check-safe-area.mjs --surface main
5/5 combos PASS
exit 0

$ node .dsh-tmp/safe-area/check-safe-area.mjs --surface settings
5/5 combos PASS
exit 0

$ node .dsh-tmp/safe-area/check-safe-area.mjs --surface camera
5/5 combos PASS
exit 0        # 2026-12-13T12:38，脚本带方向断言后重跑（横屏三张 2400×1080、innerW 915）
```

依赖事故期间的补跑已回填：2026-12-13T12:15 的 `Tests 36 passed (36)` 覆盖了四角用例；四条实跑变异之外，四角那条的变异也在依赖恢复后补跑（见 §2.2）。

### 2.4 设计一致性

外观：无（用户 2026-12-13T10:3x 批准），没有设计稿比对；下面每张都是原尺寸、不拼图，供审核者逐张打开：

- 主界面：`.dsh-tmp/safe-area/evidence/check-main-{gestural-portrait,gestural-landscape,threebutton-portrait,threebutton-landscape,threebutton-landscape-rev}.png`
- 设置浮层：`.dsh-tmp/safe-area/evidence/check-settings-*.png`（5 张）
- 相机取景：`.dsh-tmp/safe-area/evidence/check-camera-*.png`（5 张；横屏三张是 2400×1080，竖屏两张 1080×2400，逐张核过尺寸）
- 改前对照（同一台模拟器、同一批组合）：`.dsh-tmp/safe-area/evidence/now-*.png`；用户附图 1：`.dsh-tmp/safe-area/evidence/user-photo-a.png`

### 2.5 自审（T2 八条）

> 级别：T2　跳过：无（外观按「无」处理，用户已批）

1. **变异**：5 条实跑并复原（顶栏 `pr`→20、浮层 `right`→12、相机 `pb`→0、App 接线→0、四角→`theme.spacing`），失败断言原文见 §2.2。
2. **接线**：`src/App.tsx:661` 是这条功能的唯一接缝；把它改成 0，`src/integration/layout.test.tsx` 的两条横屏用例同时红（已实测）。
3. **用例名 vs 断言**：五个新用例名字里的数字（68 / 60 / 48·22·70 / 58·42·26·154 / 20）都能在断言里找到对应；没有「验证正确」式的空名。
4. **测试的价值**：顶栏内边距坏了 → 横屏主题按钮落进导航条（用户附图 1 那个样子）；浮层偏移坏了 → 设置浮层和「完成」被导航条压；相机底部条坏了 → 快门 / 关闭被压；接线断了 → 三处一起坏。去掉任一条用例，对应故障在 jsdom 里就没人看得见。
5. **注释 vs 事实**：`20`=2.5μ、`18`=2.25μ、`106`=11μ+2.25μ、`88`=11μ、`12`=1.5μ、`22`=2.75μ 全部按 `theme.spacing` 换算逐个核过；新注释里没有「已修 / 等价 / 全部」这类无法核对的话；`MainActivity.kt` 的引用按白名单改成不带行号。
6. **静默路径**：原生读数失败或越界 → `computeLayout` 整组丢弃，顶栏回到 20、内容 padding 回到 0，与「没有系统栏」完全一致（`src/integration/layout.test.tsx:67` 咬住）；没有新增弹窗、没有吞掉错误、没有把 0 当成功。
7. **最薄弱的一处**：相机与浮层只在模拟器这一档 dpr（2.625）验过；真机的 inset / dpr 组合不同，四角标记与底部条的高度随下边距增长，极矮横屏窗下按钮区可能挤到取景区，这条没测。
8. **边界**：只通过 props 传值，没有读别的模块内部；`TopBar.tsx` 130 行、`CameraView.tsx` 145 行，都没触发重构条件；没有改落盘格式；`.docs/design/ui-design-spec/spec.md` 属设计件正文，按用户 2026-12-13T10:3x 授权改写，出处见 1.3。

### 2.6 顺带发现（不在本支修）

- **三键竖屏**：导入面板整块落到安全区外（`import-slot` 底边 1140，视口 915）。改前探针（2026-12-13T10:11）同样是 1140，与本改动无关；按 lead 2026-12-13T10:1x 的口径移交 `rotation-layout`，本次验收把它记成「旁证」不判定。
- **手势横屏**：右栏最后一行提示越过内容容器 padding 约 4.7px 进入下侧手势区（`import-hint` 底边 392.1，安全区底 388）。同属布局溢出，一并移交 `rotation-layout`。
- **环境事故（阻塞过复核）**：`F:/programing/ocr2/node_modules` 在 2026-12-13T11:02–11:05 之间被清空（`.bin` 消失、包数 121→0）；lead 已接手重装。最后一次依赖可用的绿跑是 10:53（35 passed），之后只多了一条四角用例没跑。

### 2.7 收尾证据

```
$ adb -s emulator-5556 forward --list
（无输出：验收期间用的 9222 端口转发已撤）

$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'vitest|adb |emulator' }
（只有这条查询自己；没有留下后台进程）
```

过程产物全在 `.dsh-tmp/safe-area/`（探针、验收脚本、截图、构建日志），被 git 忽略，随 worktree 删除；源树里只多了代码与测试。

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 四种组合 + 横屏反向下，顶栏内每个带文字或 aria-label 的元素外接框都不与系统栏矩形相交 | `node .dsh-tmp/safe-area/check-safe-area.mjs --surface main` → `5/5 combos PASS`，exit 0 | 达成 |
| 2 | 四组合 + 横屏反向下内容容器 `padding-*` 与系统栏一致、顶栏内边距 = 上边距 / 左边距+20 / 右边距+20（±1px） | 同一脚本的让位量断言 → `5/5 combos PASS`，exit 0 | 达成 |
| 3 | insets 为 0 或越界时，顶栏内边距回到 20px | `npx vitest run`（四个测试文件）→ `Tests  36 passed (36)`，exit 0（2026-12-13T12:15） | 达成 |
| 4 | 设置浮层展开态与相机取景态：控件外接框不与系统栏矩形相交 | `--surface settings` → `5/5 combos PASS`；`--surface camera` → `5/5 combos PASS`（2026-12-13T12:38 重跑，脚本逐个组合断言视口 = 412×915 / 915×412，横屏三张截图 2400×1080）；exit 0 | 达成 |

四条全部达成。时间分两段：设备侧主界面与设置浮层 2026-12-13T10:47–10:53；相机取景带方向断言重跑 12:37–12:38（主界面、设置浮层同版脚本复跑 12:40–12:41）；单测 12:15。补充证据见 §2.4 的截图清单。

---

## §3 审查意见（审核者 reviewer-safearea@2026-12-13T12:20+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮

```
F1(P0) <file:line> | repro: <命令/测试> | 期望: <…> | 实际: <…> | 影响: <用户会怎样>
```

（以上为文档自带占位，非 finding）

**判定：需修**　P0：0　P1：1　P2：0　P3：3（不打回）

F1(P1) `.dsh-tmp/safe-area/evidence/check-camera-*.png`、`.dsh-tmp/safe-area/probe-results/check-camera-*.json`、§2.8 第 4 条 | repro: `node .dsh-tmp/safe-area/check-safe-area.mjs --surface camera --combos threebutton-landscape`（同 `--combos gestural-landscape`、`--combos threebutton-landscape-rev`） | 期望: 组合名里的「横屏」在设备上真的成立（probe JSON `innerW=915`、截图 2400×1080） | 实际: 5 张 `check-camera-*.png` 全是 1080×2400，5 份 JSON 的 `innerW` 全是 412、导航条都在下边——gestural-landscape / threebutton-landscape / threebutton-landscape-rev 三个相机组合从未在横屏下跑过；脚本照样打印 `5/5 combos PASS`，因为它不校验方向 | 根因: `setCombo()` 先 `settings put system user_rotation` 再 `am start`，这时前台是竖屏锁定的桌面，转屏设置不落地；把 app 拉到前台后再设 `user_rotation`、等 4 s 才进横屏（我按这个顺序跑通了三个横屏相机组合） | 影响: §2.8 第 4 条把「相机取景态 · 横屏两向」标成「达成」，实际没有一张横屏相机截图；合并记录会写成验过而没验。
  · 产品侧我另行复核通过（不是这条 finding 的争论点，供修复时对照）：threebutton-landscape 下 `camera-bar` 0,324.2–915,412.2、关闭 22–86、快门 434.5–496.5，导航条 x≥866.3；threebutton-landscape-rev 下关闭 70–134、快门 482.5–544.5；gestural-landscape 与 threebutton 同值。三个横屏相机态里控件都不与系统栏相交。
  · 建议顺手给脚本加方向断言（每个 combo 期望 `innerW` 与屏幕方向，不符直接 FAIL），否则下一次同类改动还会静默 PASS。

F2(P3) `.docs/tasks/safe-area.md:248`（§2.5 #8） | repro: `(Get-Content src/components/TopBar.tsx).Count` → 129、`CameraView.tsx` → 144 | 期望: 引用行数与仓库一致 | 实际: 写「TopBar.tsx 130 行、CameraView.tsx 133 行」 | 影响: 数字过期；600 行阈值下结论不变，不打回。

F3(P3) `.docs/tasks/safe-area.md:174`（§2.1 末行） | repro: `src/App.tsx` 第 773 行才是 `insets={layout.insets}` | 期望 `src/App.tsx:773` | 实际: 写成 `:774` | 影响: 定位差一行，不打回。

F4(P3) `.docs/tasks/safe-area.md:9-23` | 模板 §0 与字面占位符「<逐字复制，不要改写>」还留在文档里，形成两个 §0 标题 | 期望: 只留 §0 的真实内容 | 实际: 模板块未删 | 影响: 读文档得先分辨哪段是模板；不打回。

已测（本支，diff `50a54f8..HEAD`，worktree `git status --porcelain` 为空）：

```
判定：需修
P0：0　P1：1　P2：0　P3：3（不打回）

已测：
  C1 验收对账    通过（第 4 条的横屏相机半边除外，见 F1）。§1.7 四条都带来源/判定方式/前提/拍板，§0 有完成判据；1/2 由 check-safe-area.mjs 钉住，3 由四个测试文件钉住。反向多查：相机提示、四角标记、底部条、设置浮层都能追回用户 2026-12-13T10:3x 的批准，没有无批复的功能或测试。
  C2 变异抽查    5 条实跑后 git checkout 复原，`git status --porcelain -- <file>` 均为空：TopBar `pr`→"20px"（TopBar 与 layout 同时红，expected '20px' to be '68px'）；App `rightInset={0}`（layout 红，同断言）；SettingsPopover `right`→theme.spacing(1.5)（红，'12px' to be '60px'）；CameraView `pb`→"0px"（红，'0px' to be '48px'）；四角 x→theme.spacing(2.25)（红，'18px' to be '58px'）。
  C3 接线        唯一缝是 `src/App.tsx:660-661`；把 `rightInset` 改成 0，`src/integration/layout.test.tsx` 横屏那条红。
  C4 静默路径    insets 越界时 computeLayout 整组丢弃，顶栏回 20、内容回 0（`src/integration/layout.test.tsx:67` 补的左右断言咬住）；没有新增吞错、弹窗或把 0 当成功。
  C5 话术核对    §2.2 五条变异失败文案与实跑逐字一致；§2.1 的 file:line 逐条核过，除 F3 外都对；§2.5 #8 的行数与仓库不符（F2）。
  C6 复跑门禁    `npx vitest run`（四个测试文件）→ Tests 36 passed (36)，exit 0；`npx tsc --noEmit` 无输出，exit 0。
  C7 真机截图    主界面 5 张、设置浮层 5 张与 probe JSON 对得上（横屏 2400×1080；主题按钮 817–847 / 反向 865–895；浮层 855 / 903，均在安全区内）；相机 5 张全是竖屏，横屏相机没有截图（F1）。三个横屏相机组合我在设备上补测，数值见 F1。
  D1 设计一致    N/A —— 任务书写「外观：无」（用户 2026-12-13T10:3x 批准）。DESIGN.lock 只锁 mock.html，本次只改 spec.md 正文，锁未失效。
  C8 模块边界    本项目未定义层级检查；无新增跨模块 import、无 any；三个组件的 prop 都是新增必填，调用点只有 `src/App.tsx` 一处且全部更新；`src/lib/layout.ts`、`src-tauri/**` 未动。

最重的一条：相机的「横屏两向」在证据里从未成立，但脚本和 §2.8 都写着 5/5 达成。
修完回看：F1 的三张横屏相机截图（贴进 §2.4，probe JSON 的 innerW 应为 915）+ 脚本方向断言；F2/F3 的引用订正。
```

### 3.2 第 2 轮（增量 `f925215..HEAD`，只有文档 + 过程脚本，源码零改动）

**判定：可合并**　P0：0　P1：0　P2：0　P3：3（不打回）

F1（第 1 轮 P1）复核 —— **已修**：`check-camera-*.png` 横屏三张已是 2400×1080（12:37–12:38），5 份 `check-camera-*.json` 的 `innerW` 与组合一致（915 / 412），导航条位置也对得上（threebutton-landscape 右 866.3–914.3、landscape-rev 左 0–48、gestural 下 387.4–411.4）。脚本三处改动逐条核过：`setCombo` 先 `am start` 再设方向（第 191–195 行）、`probe(exp)` 按期望视口筛页面且不符直接抛错（第 74–78 行）、相机收尾只点关闭（第 264–271 行）；不再存在「方向没落地也打 PASS」的路径。我用自己的副本独立重跑：`--surface main`（默认 5 组合）→ `5/5 combos PASS`；`--surface camera --combos gestural-landscape`（冷启方向）→ `1/1 PASS`，快门 458.5,313.2–520.5,375.2、取景条 300.2–412.2，与 §4.1 的数值一致。

F2（P3）—— **已改**：§2.5 #8 现为 129 / 144，与 `(Get-Content …).Count` 一致。

F3（P3）—— **我撤回**：`Select-String src/App.tsx -Pattern 'insets=\{layout.insets\}'` → `774`，`'<CameraView'` → `773`。我上轮用 `-Skip/-First` 手数行号差了一行，§2.1 原来的 `:774` 是对的，owner 不改是正确处置。

F4（P3）—— 归 lead：§0 按技能规定 owner 只读，模板块由 lead 删；不算本支问题。

F5(P3) `.dsh-tmp/safe-area/check-safe-area.mjs` 的 PASS/FAIL 依赖组合顺序 | repro: `node .dsh-tmp/safe-area/check-safe-area.mjs --surface camera --combos threebutton-landscape,gestural-landscape,threebutton-landscape-rev` → `2/3 combos PASS`，gestural-landscape 报「快门 434.5,337.2–496.5,399.2 落在导航栏 0,387.4–914.3,411.4 内」 | 期望: 同一组合不因先后顺序改变结论 | 实际: 这一组的前一组也是横屏（只有导航形态变、方向没变），app 的 insets 仍是上一组的三键值（同一时刻 `contentPad={right:48,bottom:0}`，物理导航条已在下边），相机条 `pb=0`，快门压进手势条 11.8px；把该组合单独冷启重跑 → `1/1 PASS`（条 88+24、快门 313.2–375.2） | 影响: 只是验收工具的顺序陷阱——**用户路径不受影响**，我按真实流程复核过：手势横屏冷启（`contentPad.bottom=24`）→ HOME → 改三键 → 回应用，`contentPad.right=48`、`toolbarPad.right=68`、主题按钮 817–847，insets 刷新正常；前台就地换导航形态只有脚本做得到（导航形态只能在设置里改，改时 app 已在后台）。建议脚本每个 combo 前 force-stop 再起，或在文件头记一行「组合间必须有一次转向」。

F6(P3) `.docs/tasks/safe-area.md:277` | §2.8 末尾「设备侧 2026-12-13T10:47–10:53，单测 12:15」与第 4 行新写的「12:38 重跑」不一致 | 期望: 设备时间是 10:47–10:53 与 12:37–12:42 两段 | 实际: 只写了前一段 | 影响: 读的人会以为相机证据仍是 10:52 那批；不打回。

本轮复测（源码与上一轮完全相同，`git diff f925215..HEAD -- src/` 为空）：

```
判定：可合并
P0：0　P1：0　P2：0　P3：3（不打回）

  C2 变异抽查    1 条：CameraView 底部条 `pr`→"22px" → CameraView 相关用例红（expected '22px' to be '70px'），`git checkout` 复原后 `git status --porcelain` 为空。
  C6 复跑门禁    npx vitest run（四个测试文件）→ Tests 36 passed (36)，exit 0。
  C7 真机截图    相机横屏三张 2400×1080 / 竖屏两张 1080×2400；主界面与设置浮层 12:40–12:42 重拍，横屏 2400×1080。
  C1/C3/C4/C5/C8/D1 与第 1 轮一致（源码零改动；§2.5 #8 已订正、§2.1 行号经复核原文正确）。
  F5 的单组合复跑：--surface camera --combos gestural-landscape → 1/1 PASS（冷启方向）。
```

最重的一条：第 1 轮的相机横屏证据已补齐并可复现，本轮只剩验收脚本的顺序陷阱（F5，用户路径不受影响）。
合并前可顺手做：F6 那句时间、F5 的脚本备注；都不阻塞。

---

## §4 修复记录

### 4.1 第 1 轮（回应 F1–F4）

**F1(P1) 相机横屏证据不成立 —— 认，已修。**

- 复现确认：5 份 `check-camera-*.json` 的 `innerW` 全是 412；脚本不校验方向，横屏组合直接静默 PASS。
- 根因与你判断一致，另外还有第二个：相机那组收尾时多补了一次返回键，应用被退回桌面，下一组 `setCombo` 就对着竖屏桌面设方向，整组都变竖屏。
- 改了脚本三处（`.dsh-tmp/safe-area/check-safe-area.mjs`，过程产物不进 git）：
  1. `setCombo` 改成「先 `am start` 拉前台 → 再 `accelerometer_rotation 0` + `user_rotation` → 等 4s」；
  2. 每个组合在 `COMBOS` 里带期望视口（412×915 / 915×412），探针实测不符就 `FAIL` 并打印「方向不对」，多页面时挑方向对的那张；探针失败自动重试 4 次（每次重连调试端口）；
  3. 相机收尾只点「关闭」、不再补返回键；打开 / 关闭改用页面内 `element.click()`——本次 `threebutton-portrait` 正好撞上 `rotation-layout` 的导入面板溢出（元素被顶到视口外），坐标点不到。
- 重跑（2026-12-13T12:38）：`--surface camera` → `5/5 combos PASS`，exit 0；横屏三张截图 2400×1080、对应 JSON `innerW=915`。
- 数值与你补测一致：threebutton-landscape 关闭 22–86 / 快门 435–496.5（导航条 x≥866.3）；landscape-rev 关闭 70–134 / 快门 483–544.5；gestural 与 threebutton 同值；`camera-bar` 0,324.2–915,412.2（88px 内容区 + 横屏下边距 0）。
- 同一版脚本把主界面与设置浮层也重跑了一遍（12:40）：`5/5`、`5/5`，全部组合的 `innerW` 与方向一致，截图 2400×1080 / 1080×2400 逐张核过。

**F2(P3) 行数 —— 认，已改**：§2.5 #8 改为 `TopBar.tsx` 129 行、`CameraView.tsx` 144 行（`(Get-Content …).Count` 实测）。

**F3(P3) App.tsx 行号 —— 不成立，附证据**：

```
$ Select-String -Path src/App.tsx -Pattern 'insets=\{layout.insets\}'
774:            insets={layout.insets}
$ Select-String -Path src/App.tsx -Pattern '<CameraView'
773
```

`774` 才是 `insets={layout.insets}`，`773` 是 `<CameraView` 那行；§2.1 原来的 `src/App.tsx:774` 是对的，不改。

**F4(P3) 模板 §0 还在 —— 属实，但不该我改**：那段模板块在 §0 里，§0 归 lead（技能规定 owner 只读）。已在回报里请 lead 删除，owner 不动 §0。

### 4.2 第 2 轮（回应 F5 / F6）

**F5(P3) 相邻组合只换导航形态时 insets 沿用上一组 —— 认，工具已改（脚本不进 git）**：

- `setCombo` 在设好方向后加一次冷启：`force-stop` → `start` → 再钉一次 `user_rotation` → 等 3s。这样每组读的都是当组的系统栏，不再继承上一组。
- 改完跑 `--surface camera`：`gestural-portrait` PASS、`gestural-landscape` PASS、`threebutton-portrait` PASS，到第四组时 **emulator-5556 掉线**（`adb reconnect` 后为 `offline`，`adb shell echo ok` 卡死），这一轮没跑完，后三组没有机器可复跑。
- 产品代码本轮零改动（`git diff f925215..HEAD -- src/` 为空），所以不影响 §2.8 的验收结论；F5 按你的判断记为工具问题——真实用户流程（HOME → 改导航形态 → 回应用）你已实测 `contentPad.right=48`、`toolbarPad.right=68`、主题按钮 817–847。
- 遗留：设备从 13:00 起 offline，若还需要在机上复跑，要先把模拟器拉起来。

**顺带订正（不改判定）**：§3.1 的 C4 行里引用 `layout.test.tsx` 时没带目录（闸门会报「引用指向不存在的文件」），已补成 `src/integration/layout.test.tsx` 的同一行号，审核判定原文未动。

**F6(P3) §2.8 时间不一致 —— 认，已改**：末尾改成两段时间（主界面/设置浮层 10:47–10:53；相机带方向断言重跑 12:37–12:38，主界面与设置浮层同版脚本复跑 12:40–12:41；单测 12:15）。

### 4.3 第 3 轮（全量门禁 `style-guard` 红）

**失败**：合并后在主干跑全量，`src/lib/style-guard.test.ts` 报 3 条，都在 `components/CameraView.tsx` 第 93 行与 `components/TopBar.tsx` 第 68 行——命中的值是 `18`、`106`、`20`。

**根因**：那三处命中全在**注释**里（`2.25μ = 18px`、`= 106px`、`= 20px`）。守卫扫的是 `sx={…}` 块内的整行文本，注释里的「数字紧跟 px」也算；我的代码本身写的是 `${… + 20}px` 这种，`\d+px` 匹配不到。验收时只跑了四个相关测试文件，没跑全量，所以漏了。

**修法（没有改守卫白名单）**：让位量一律折成 μ，用 `theme.spacing(…)` 表达，注释只写 μ：

- `TopBar`：`pl/pr = theme.spacing(2.5 + 系统栏宽 / MU)`（MU = 8，来自 `src/lib/layout.ts`）；
- `SettingsPopover`：`right = theme.spacing(1.5 + 系统栏宽 / MU)`；
- `CameraView` 四角：`theme.spacing(2.25 + insets / MU)`、下组 `theme.spacing(13.25 + insets / MU)`；
- `CameraView` 底部条：`pl/pr = theme.spacing(2.75 + insets / MU)`。

**行为不变**：这些都是原来那几个 px 值的 μ 等价表达（2.5μ=20、2.25μ=18、13.25μ=106、2.75μ=22、1.5μ=12），五个组件的单测断言值（68 / 60 / 48·22·70 / 58·42·26·154 / 20）一条没改、全绿。

**门禁（直接在被合并的树上跑）**：分支已重放到 `main`（`bc3a4ad`）之上，`npm test` → `Test Files 34 passed (34)`、`Tests 247 passed (247)`，exit 0；`npx tsc --noEmit` 无输出、exit 0。247 = 主干 237 + 本支新增 10 条。

**分支形状（这一步是必要的，否则合并会丢用例）**：主干对我的改动执行过 revert，于是相对 merge base（`cdd793b`）我的测试看起来「没改过」，而主干删了它们——普通 merge 会按「删除优先」把我新增的用例丢掉。我试合并验证过：那样合出来是 237 条、7 条红（`CameraView` 的 4 条 + `shell` 的 3 条，因为组件要 `insets` 而测试是旧的）。

所以我把分支内容重放到 `main` 之上：`git checkout -B task/safe-area main` + 从备份取回我改的 9 个文件 + `src/App.tsx` 手工合入我那 3 行（保留 rotation-layout 的 `importEl` 改动），原分支留了 tag `backup-safearea`。现在 `task/safe-area` = main + 1 个提交，可 ff 合并。

顺带说明：§1.2 里那条 `grep -n "px: 2.5"` 的输出（第 64 行）是规划时的事实，改成 μ 之后这行已不存在（现在是 `TopBar.tsx` 第 70、71 行的 `theme.spacing`）；§1 作为规划件保留原样，以这条说明为准。

重放时还发现一个问题并已避开：`src/integration/layout.test.tsx` 在主干被 `rotation-layout` 加了一条用例（竖屏→横屏→竖屏），我第一版整文件覆盖把它弄丢了（247 变 246）；已改成「以主干版本为底 + 加我这两条 + 越界断言补左右」，现在两条都在。

## §5 收尾

- 闸口记录：G0 建档 `b005cac` → 用户 2026-12-13T10:3x「其余批准你的建议」拍板 §1.7 四条 → 实现 → 审查 2 轮（第 1 轮需修 → 第 2 轮「可合并」，P0/P1/P2 全 0）→ 首次合并被 §5.9 守卫拦下、revert → owner 重放分支 → 再合。
- 合并：`ef1a985`（`--no-ff`），`Review: reviewer-safearea@2026-12-13T12:20+08:00`（从 §3 标题抄）。
- **首次合并为什么红**：主干全量 `npm test` 红在 `src/lib/style-guard.test.ts`（设计稿 §5.9 写死 px 守卫），命中三处全在注释里（`= 18px` / `= 106px` / `= 20px`）。按规程 `git revert -m 1`（`2e81a66`），主干回绿后才修。owner 没有改白名单，把让位量折成 `theme.spacing(2.5 + 宽度/MU)` 的等价写法，五个组件的断言值（68 / 60 / 48·22·70 / 58·42·26·154 / 20）一条未改。
- **分支重放**：主干做过 revert，相对 merge base（`cdd793b`）本支的测试「看起来没改过」而主干删了它们，普通 merge 会按「删除优先」吞掉 10 条用例。owner 把内容重放到 `main` 之上（`3225a64` + `7180de3`），原分支留 tag `backup-safearea`（`dbf7ffb`，合并后已删）。重放时还发现 `layout.test.tsx` 在主干被 `rotation-layout` 加过一条用例，第一版整文件覆盖把它弄丢，已改成「以主干为底 + 追加本支两条」。
- 合并后门禁（主干实测）：`npx tsc --noEmit` 无输出 exit 0；`npm test` ×2 → `34 passed` / `247 passed`（27.8 / 27.6 s）；`npm run build` exit 0；`npx playwright test` → `2 passed`；`cargo test -j 1` 全 target ok。
- 验收：**4/4 达成**（§2.8）。
- **交叉验证（lead 在合并后的树上实测，2026-12-13T14:03）**：`x86_64` debug universal APK（372.3 MB，构建 587 s）装 `emulator-5556`：
  - 旋转回归（自建探针 `rotation-4x.mjs`，连转 4 次回竖屏）：`RESULT PASS entries_in_view=3/3 panel_bottom=867 viewport_bottom=915`。同一个探针在不含 `rotation-layout` 修复的旧包上是 `FAIL panel_bottom=1140`，即判据能分清好坏。
  - `check-safe-area.mjs --surface main` / `settings` / `camera`：各 `5/5 combos PASS`，共 15/15。
- 旁证（本轮新看到、不在本指标内）：`gestural-landscape` 下 `import-hint` 的**元素盒子**边缘伸进手势条带，但截图里文字实际在安全区之上且该元素不可点；属 `rotation-layout` 的面板范围，真要修另立任务。
- 文档修正（lead 造成）：本文件曾有重复的 `## §0 原始材料`（G0 建档时模板未填、直接在后面追加真内容），合并时删掉占位块。
- 遗留：无阻塞项。设备侧数字在合并后的树上全部复现；相机在模拟器上可用（虚拟摄像头）。
- 清理：worktree `git status --porcelain` 为空 → `git worktree remove` → `git branch -d task/safe-area` → `git tag -d backup-safearea`。
