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

（据此：① **系统导航栏与通知栏必须让位**——这是硬要求；② **挖孔/刘海不单独处理**，不为它做额外逻辑；③ 其余按 lead 的建议：§1.7 三条验收批准、`spec.md:385`「左右安全区本轮不做」那句作废并改写、外观按「无」处理、三条顺带发现（设置浮层右侧、相机底部条、横屏反向）纳入范围。）

## §1 任务书与规划

### 1.0 定级与目标

定级：T2 —— 改的是用户可见的顶栏布局，且与已批设计稿里「左右安全区本轮不做」的条目冲突（见 1.1），要用户裁定；代码量本身只有 2 个源文件。

目标：横屏、三键导航把导航条放在屏幕右侧时，顶栏里的设置 / 主题按钮不再落进导航条；竖屏与横屏 × 手势导航与三键导航四种组合下，界面四周按系统栏实际占位让位，不多让也不少让。

### 1.1 需求（每条带来源）

- 横屏右侧让位：顶栏内所有带文字或可点的控件（应用名、状态文案、设置、主题按钮）都不得落在系统导航条矩形内；导航条在右侧时，顶栏内容的右内边距 = 右侧系统栏宽 + 原有 20px 内边距。[→ 用户原话 2026-12-13T09:55；用户附图 1：横屏顶栏的月亮按钮落在导航栏区域里，红框标出]
- 横屏左侧让位：导航条在屏幕左侧时（同一横屏、`user_rotation 3`），顶栏内容按左侧系统栏让位；这是同一条让位逻辑的对称分支。[→ 用户原话 2026-12-13T09:55「横竖屏均正确处理界面安全区」]
- 四组合下的安全区都正确：手势导航 × 竖屏 / 横屏、三键导航 × 竖屏 / 横屏，主容器四边让位量与系统栏实际占位一致，容器内元素不被系统栏遮挡。[→ 用户原话 2026-12-13T09:55；完成判据逐字：「手势导航与三键导航 × 竖屏与横屏，共四种组合，界面安全区都正确（内容不被系统栏遮挡、也不留多余空白）」]
- 不留多余空白：让位量等于系统栏实际占位，不重复让位。[→ 用户原话 2026-12-13T09:55 完成判据「也不留多余空白」]

外观：无

为什么写「无」：本次不新增视觉设计——顶栏底色仍通栏、内容内边距仍是 2.5μ = 20px（`.docs/design/ui-design-spec/spec.md:79`），只是把 spec 里已批准的「顶栏吃掉系统栏边距」从只吃上边，扩到四边（用户 2026-12-13 明确要求）。如果你认为这仍算外观变更、要先看样张，拍板时说一句，我补一版只画顶栏的静态样张。

#### 1.1.1 建议·待批（不在执行范围）

1. 设置浮层右侧落在导航条里：`src/components/SettingsPopover.tsx:36` 用固定 `right: 12px`，横屏三键下浮层右边界 903、安全区右边界 867，「完成」按钮右边界 889（探针实测，2026-12-13T10:12）。与顶栏同一类问题，修法是右偏移加 insets；要不要并进本任务，请用户定。
2. 相机取景底部条：`src/components/CameraView.tsx:107` 底部条贴 `bottom: 0`、不下让位，竖屏三键下会被导航条压住；未实测（模拟器相机未验证），先记着。
3. 横屏反向（`user_rotation 3`）纳入验收：代码对称改动免费，多一组截图约 20 秒；默认只作为补充证据，不单独立验收指标，除非你要求。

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

- 文件所有权：`src/components/TopBar.tsx`、`src/App.tsx`、`src/components/TopBar.test.tsx`、`src/integration/layout.test.tsx`、`.docs/tasks/safe-area.md`（本文档）
- 禁止触碰：`src/lib/layout.ts`（算式不动，只把已有 insets 接到顶栏）、`src-tauri/**`（原生已四边上报）、`src/components/SettingsPopover.tsx` 与 `src/components/CameraView.tsx`（建议·待批，拍板前不动）、`.docs/design/**`
- 预计时长：2 小时（含模拟器四组合实测、截图、送审）
- 影响面：`TopBarProps` 新增 `leftInset` / `rightInset`（必填），唯一调用点 `src/App.tsx:653`；`TopBar.tsx` 123 → 约 130 行，不触发重构；无落盘格式变更。
- 历史已批：
  - 沿用：`ui-design-spec` 的顶栏外观（`.docs/design/ui-design-spec/mock.html` + `DESIGN.lock`）。
  - **推翻**：`.docs/design/ui-design-spec/spec.md:385`「左右安全区本轮不做（用户 2026-12-12 明确）」——与本任务 2026-12-13 的原话直接冲突，按新原话执行；**这一条要用户拍板确认**。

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
- **未采信的 insets 必须回到 0**：原生回包越界时 `computeLayout` 整组丢弃（`src/lib/layout.ts:101`），顶栏要用 `layout.insets` 而不是原生原始回包；`src/integration/layout.test.tsx:45` 已有守卫用例会红。
- **jsdom 量不到矩形**：测试里 `getBoundingClientRect()` 全是 0，只能断言 `getComputedStyle` 的内边距；真实矩形只在设备上用探针量。
- **探针会连到上一个页面**：转屏后 Activity 重建、WebView 换 pid，`adb forward` 必须按新 pid 重连（`adb shell pidof com.ppocr.shell`）；不重连读到的是上一个方向的数字，看起来「已经修好」。
- **手势导航横屏没有侧栏**：`right` 是 0，不要因为「有导航形态」就给固定边距，否则手势横屏会多出一条空带。
- **转屏只用 `settings put system user_rotation`**（先 `accelerometer_rotation 0`），禁止 `wm size` / `wm density`。

### 1.7 验收指标（候选；拍板列全空，等用户逐条拍板）

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 四种组合下，顶栏内每个带文字或 aria-label 的元素外接框都不与系统栏矩形相交 | [→ 用户原话 2026-12-13T09:55 + 完成判据「内容不被系统栏遮挡」] | `node .dsh-tmp/safe-area/check-safe-area.mjs`：`adb shell dumpsys window displays` 取 `InsetsSource` 物理矩形 ÷ dpr 得安全区，CDP 探针取元素矩形，逐组打印发送 `combo … PASS/FAIL`，末行 `4/4 combos PASS`，exit 0 | emulator-5556（Android 15 / 1080×2400 / dpr 2.625）；本分支构建的 APK 已安装；WebView devtools 可连（`/proc/net/unix` 里有 `webview_devtools_remote_<pid>`） | 未拍板 |
| 2 | 四种组合下内容容器 `padding-left/right/bottom` 等于对应系统栏 CSS 宽（±1px），顶栏 Toolbar `padding-top/left/right` 等于「上边距 / 左边距+20 / 右边距+20」（±1px） | [→ 完成判据「也不留多余空白」] | 同一脚本后半段打印「实测 padding vs 系统栏」两列与 `4/4 combos PASS`，exit 0 | 同 1 | 未拍板 |
| 3 | insets 为 0 或越界时，顶栏内边距回到 20px（本改动不引入固定让位） | [→ 用户原话 2026-12-13T09:55「四种组合」的回归面] | `npx vitest run src/components/TopBar.test.tsx src/integration/layout.test.tsx` → 末行 `Tests  N passed`，exit 0 | 仓库 node_modules（junction，只读） | 未拍板 |

补充证据（不计入验收）：四组合各一张原图截图（1080×2400 / 2400×1080，不拼图）与横屏反向一张，路径写进 §2.4。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md` §1.3（顶栏通栏）、§5.4（安全区口径）；`src/integration/layout.test.tsx`（既有让位用例）；`.docs/subagent-overlay.md`（门禁命令）
- 交付物：代码（`TopBar.tsx`、`App.tsx`）+ 测试（两个测试文件）+ 设备实测日志与四张截图（`.dsh-tmp/safe-area/`，不入 git）+ §2.8 验收对照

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
- 设计件渲染：`F:/programing/ocr2_wt/safe-area/.dsh-tmp/safe-area/evidence/design.png`
- 实现：`F:/programing/ocr2_wt/safe-area/.dsh-tmp/safe-area/evidence/after-<state>.png`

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