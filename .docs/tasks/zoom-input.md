# 任务文档：zoom-input

状态：进行中
分支：`task/zoom-input`
worktree：`F:/programing/ocr2_wt/zoom-input`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：zoom-input」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-12-13T20:20）：
「你是当前对话的lead，派出任务：1.修复“离线”指示灯在昼间模式和蓝色背景融为一体看不见的问题；2.修复结果抽屉下拉时，图片能被放大到全屏的问题。（规划中我明确给出了图片区高度计算方式，但是还是违反了），3.修复快速下拉结果抽屉时，从图片区和结果抽屉能看到选图区的问题（这表明选图区压根没按照我的要求固定在底部，阳奉阴违），4.调整夜间模式配色，解决夜间模式对比度过高到刺眼的问题。5.解决页面可以右键、可以缩放的问题，6.为图片区提供双指或滚轮放大，便于查看框线，7.调整小屏占比手机下横屏的溢出屏幕的问题（自适应ui）。真机已连接，可调试。」

用户原话（2026-12-13T20:21）：
「status.md含有大量过时内容，仅供参考」

作品件：无（用户口头描述；真机可复现）

本任务范围＝上面原话第 5、6 条（只按条号取，不改写）。

完成判据：「原话第 5 条『页面可以右键、可以缩放』的问题消失；第 6 条『图片区可用双指或滚轮放大以便查看框线』可用」——缩放范围、手势语义、右键在桌面/移动两端的行为由 owner 在 §1.7 提，用户拍板。

环境：真机已连接（lead 2026-12-13T20:24 实测 `adb devices -l`）

```
3460316519002W0  product:PD2157 model:V2157A   device:PD2157   （vivo 真机）
emulator-5554    product:sdk_gphone_x86_64    model:Android_SDK_built_for_x86_64
emulator-5556    product:sdk_gphone64_x86_64  model:sdk_gphone64_x86_64
```

设备分配：本支用 `emulator-5554`；真机 `3460316519002W0` 归 stage-geometry、`emulator-5556` 归 theme-contrast，不占。另两支同时在跑（stage-geometry / theme-contrast / zoom-input），不可占用别人那台；掉线或被清空时先报 lead，不许抢设备。

`.docs/STATUS.md` 含大量过时内容，只作背景，不作事实依据（见上面 20:21 原话）。
```

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 改变交互行为（取景区新增双指/滚轮缩放；页面级禁用缩放与右键菜单），新增 2 个模块、改 3 个前端文件，手势语义与缩放范围要用户拍板。

目标：手机上能用双指、桌面上能用滚轮把取景区放大到看清框线；同时页面上右键不再弹出浏览器菜单、整页不再能被缩放。

### 1.1 需求（每条带来源）

- 取景区支持双指捏合放大 [→ 用户原话 2026-12-13T20:20 第 6 条「为图片区提供双指或滚轮放大」]
- 取景区支持滚轮放大 [→ 用户原话 2026-12-13T20:20 第 6 条「为图片区提供双指或滚轮放大」]
- 放大的用途是看清框线，放大后框线与图片仍按同一坐标系对齐（框线随图片一起放大，不出现错位） [→ 用户原话 2026-12-13T20:20 第 6 条「便于查看框线」+ 设计稿 §2.2]
- 图片静止态仍按设计稿等比适配（缩放比 = min(可用宽/图宽, 可用高/图高, 1)），用户缩放叠在适配结果之上，不改变适配规则 [→ 设计稿 §2.2]
- 页面本身不可缩放：手机上双指捏合不再放大整页，桌面 Ctrl+滚轮 / Ctrl+加号同样不放大 [→ 用户原话 2026-12-13T20:20 第 5 条 + 用户原话 2026-12-13T21:1x「手机上双指就能缩放页面，你看在api35这个模拟器上我就放大成功了」]
- 右键（桌面）/长按（移动端）不弹出浏览器菜单，OCR 文本仍可长按选中复制 [→ 用户原话 2026-12-13T20:20 第 5 条 + 用户原话 2026-12-13T21:1x「右键边界对的」]
- 长按选中 OCR 文本、界面其它文字不可选，保持现状（不做全局 user-select: none） [→ 设计稿 §2.8]

外观：无

本次不新增控件、不改静止态布局与配色；缩放是对已批设计 `ui-design-spec` 取景区的运行期变换。

### 1.2 事实核对

- `Select-String index.html -Pattern 'viewport'` → `index.html:6` 只有 `width=device-width, initial-scale=1, viewport-fit=cover`，没有 `user-scalable` / `maximum-scale`。
- `grep -n 'contextmenu|touch-action|onWheel' src/` → 无 `contextmenu`、无 `wheel` 监听；`touch-action` 只出现在 `src/components/Sheet.tsx:143`（抽屉把手）。
- `grep -n 'userSelect' src/` → `src/components/ParagraphBlock.tsx:91`、`src/components/Row.tsx:52` 都是 `userSelect: "text"`（§2.8 的文本可选），`src/integration/results.test.tsx:112` 在守它。
- 取景区结构（`src/components/Stage.tsx:155`）：`data-testid="stage-image"` 容器按 `w = 图宽×scale`、`h = 图高×scale` 摆图，区域框与行框都按百分比定位在这个容器里（`src/components/Stage.tsx:161`）→ 缩放这一层，框线与图片天然同一坐标系。
- `wry 0.58.2`（`src-tauri/Cargo.lock` 锁定）`src/android/kotlin/WryActivity.kt:44` 有 `open fun onWebViewCreate(webView: WebView) { }`，`RustWebView.kt` 创建 WebView 时**没有**设置任何 zoom 相关 WebSettings；本项目 `MainActivity.kt` 也没有覆写它。
- `tauri.conf.json` 的窗口没有 `zoomHotkeysEnabled`（schema 缺省 `false`，Windows 上映射到 WebView2 的 `IsZoomControlEnabled` / `IsPinchZoomEnabled`）；`browserAcceleratorKeys` 缺省 `true`。
- emulator-5554 实测（本支设备）：Android 8.0 / API 26，WebView `69.0.3497.100`。用 `/dev/input/event1` 注入**真实双指张开**手势后，页面收到触摸（`touchStart` 3→5、`touchMove` 12→22），`visualViewport.scale` 恒为 `1` → 该 WebView 上页面捏合缩放本来就不生效。
- 桌面实测（本支 debug 包 + WebView2 159 / Chrome 159，CDP 直连）：真实 `Ctrl+=` ×3、`Ctrl+滚轮` ×5 之后 `devicePixelRatio` 恒为 `1.5`、`visualViewport.scale` 恒为 `1` → 桌面上页面缩放的既有通路也已被配置关掉。
- 桌面右键实测：CDP `Input.dispatchMouseEvent(button=right)` 后 `contextmenu` 事件触发 3 次、`defaultPrevented` 全为 `0` → 今天没有任何人阻止它，浏览器菜单会照常弹出（与你看到的一致）。
- 用户 2026-12-13T21:1x 实测（lead 原样转达）：「手机上双指就能缩放页面，你看在api35这个模拟器上我就放大成功了」→ **页面缩放确实存在，出现在 API 35 的现代 WebView 上**；与我在 WebView 69 上测到的「捏合不缩放」不矛盾，是 WebView 版本差异（老 WebView 的 `setBuiltInZoomControls` 缺省关，现代 WebView 缺省允许页面捏合）。
- 由此定实现路线：页面级禁用要做**三层**——`index.html` 的 `maximum-scale=1, user-scalable=no` + 全局 `touch-action` + Android 原生 `WebSettings.setSupportZoom(false)` / `setBuiltInZoomControls(false)`（覆写 `src-tauri/gen/android/app/src/main/java/com/ppocr/shell/MainActivity.kt:11` 的 `onWebViewCreate`）。原生的那层是**热区文件**，已在 §1.3 申报。
- emulator-5554 的「本来就不缩放」不能当作修好了的证据：它只能证明改动没把老 WebView 弄坏；真正的判定要在 API 35（`emulator-5556`，theme-contrast 合完交接）或真机上做。

### 1.3 范围

- 文件所有权：
  - `index.html`（viewport meta + 页面级 `touch-action` 全局样式）
  - `src/main.tsx`（安装右键守卫，2 行）
  - `src/lib/host-guards.ts`、`src/lib/host-guards.test.ts`（新增）
  - `src/lib/zoom.ts`、`src/lib/zoom.test.ts`（新增）
  - `src/components/ImageZoom.tsx`、`src/components/ImageZoom.test.tsx`（新增）
  - `src/components/Stage.tsx`（图片容器外包一层 Zoom，1 处）
  - `src-tauri/gen/android/app/src/main/java/com/ppocr/shell/MainActivity.kt`（覆写 `onWebViewCreate`，关掉 WebView 自身的页面缩放 —— **热区文件，见下**）
- 禁止触碰：`src/App.tsx`（三支共用，本支一行都不改）、`src/lib/layout.ts` 与 `src/components/Sheet.tsx`（stage-geometry 所有权）、`src/theme.ts` / `src/components/TopBar.tsx` / `src/lib/system-bars.ts`（theme-contrast 所有权）、`src-tauri/src/**`、`src-tauri/gen/android/**` 里除 `MainActivity.kt` 之外的任何文件、`src-tauri/Cargo.toml`、`.docs/subagent-overlay.md`
- **热区申报**：`src-tauri/gen/android/**` 是 overlay §热区 里点名的目录（「其中的 MainActivity.kt / proguard 规则 / ndkVersion 是手改的，只有 `tauri android init` 会重生成，重跑即丢改动」）。本支只在 `MainActivity.kt` 里**新增一个覆写方法**（`onWebViewCreate`），不碰 proguard / ndkVersion / 依赖，也不重跑 `tauri android init`；改动面 = 1 个文件、+8 行左右、无构建配置变化。依据：用户 2026-12-13T21:1x 确认页面缩放存在，而现代 WebView 的页面捏合只有 WebSettings 能可靠关掉（`user-scalable=no` 在 WebView 上不保证生效）。
- 预计时长：4 小时（含两端证据；Android debug 包构建约 15 分钟）
- 影响面：新增导出 1 个类型 + 2 个常量 + 4 个纯函数（`src/lib/zoom.ts`）、1 个组件（`ImageZoom`）、1 个安装函数（`installContextMenuGuard`）；`Stage` 的 props 签名不变；无落盘格式变化。
- 越界申报：新增净行预算估计 ~520 行（实现 ~270 / 测试 ~250），越过默认 +150 行，理由是新旧两块纯逻辑都要单测，且本项目的门禁是 `npm test` 全量跑；文件数 8，未越过 8 文件阈值。

### 1.4 结构动作（宏观）

选中：**建接口**，因为「缩放数值规则」与「手势接线」是两件事，前者必须能脱离 DOM 单测、后者只被取景区用一次；不做更彻底那档（把 Stage 改造成通用可缩放画布）的代价是将来若要给结果列表也做缩放，还得再抽一次。

1. **缝在哪**：
   - 数值规则 → `src/lib/zoom.ts`（`clampScale` / `zoomAround` / `panBy` / `clampView`）
   - 手势与变换的应用 → `src/components/ImageZoom.tsx`（`Stage` 只负责把图片与框线包进去）
   - 页面级禁用（右键菜单）→ `src/lib/host-guards.ts` 的 `installContextMenuGuard(window)`，由 `src/main.tsx` 一次性安装
   - 页面级禁用（手机双指缩放整页）→ 两层：web 层是 `index.html` 的 meta 与全局 `touch-action`；Android 层是 `MainActivity.kt` 的 `onWebViewCreate` 里 `setSupportZoom(false)` / `setBuiltInZoomControls(false)`（现代 WebView 的页面捏合只有这一层可靠）
2. **公开符号怎么变**：新增 `ZoomView` 类型、`ZOOM_MIN` / `ZOOM_MAX` 常量、`clampScale` / `zoomAround` / `panBy` / `clampView` 四个函数、`installContextMenuGuard` 一个函数、`ImageZoom` 一个组件；改签名 0 个、删调用点 0 个（`Stage` 的 props 不变）。
3. **不建的话**：数值规则 inline 在组件里，只能挂 DOM 才验得了「捏合锚点对不对」「平移会不会出界」；下一次调倍数上限或锚点算法，得改组件并重跑整屏交互用例。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 新增 `src/lib/zoom.ts`：`ZoomView` 类型 + 2 常量 + 4 纯函数（夹紧倍数、以锚点缩放、平移、边界夹紧） | 新文件 | — |
| 2 | 新增 `src/lib/zoom.test.ts`（先红）：锚点不动、倍数夹紧、平移不出界、1× 时不允许平移 | 新文件 | 1 |
| 3 | 新增 `src/components/ImageZoom.tsx`：原生 `touchstart/touchmove/touchend`（双指捏合 + 单指拖动）+ 原生 `wheel`（`passive: false`）→ 设置内层 `transform: translate(...) scale(...)`；移动超过阈值后抑制随之而来的 click | 新文件 | 1 |
| 4 | `src/components/Stage.tsx`：把 `stage-image` 那层包进 `ImageZoom`（图片与框线一起缩放），props 不变 | `src/components/Stage.tsx:151` | 3 |
| 5 | 新增 `src/components/ImageZoom.test.tsx`：双指张开使 scale 上升、滚轮使 scale 上升、放大后拖动不平移出界、拖动后不触发 click | 新文件 | 3 |
| 6 | 页面级禁用（web 两层 + 右键）：新增 `src/lib/host-guards.ts` + `src/lib/host-guards.test.ts`（`contextmenu` 一律 `preventDefault`，重复安装不叠加）；`src/main.tsx` 安装；`index.html` 加 `maximum-scale=1, user-scalable=no` 与 `html, body { touch-action: pan-x pan-y; overscroll-behavior: none; }` | 新文件、`src/main.tsx:5`、`index.html:6` | — |
| 7 | 页面级禁用（Android 原生层）：`MainActivity.kt` 覆写 `onWebViewCreate(webView)`，`settings.setSupportZoom(false)` / `setBuiltInZoomControls(false)` / `setDisplayZoomControls(false)`（热区，已申报） | `src-tauri/gen/android/app/src/main/java/com/ppocr/shell/MainActivity.kt:11` | — |
| 8 | 两端证据：Android debug 包（含原生层）装 emulator-5554 做双指注入；API 35（`emulator-5556`，theme 合完交接）复验「双指不再放大整页」；桌面包 + CDP 滚轮/右键 | `.dsh-tmp/zoom-input/**` | 4、6、7 |

### 1.6 容易错忘漏的地方（≥3）

- **Chrome 69 的运行时 API 不会随 esbuild target 降级**：`vite.config.ts` 只降语法。手势只用 `TouchEvent` + `WheelEvent`，不碰 `PointerEvent` 的双指语义。
- **React 的 `onWheel` 挂的是被动监听**，`preventDefault()` 不生效；滚轮必须 `addEventListener("wheel", h, { passive: false })` 原生挂，否则桌面会同时滚页面。
- **抽屉拖动监听在 `document` 上**（`src/components/Sheet.tsx:93`）：图片手势必须收在 Stage 内部，别用 document 级监听，否则竖屏结果态下拉抽屉会被图片拖动抢走事件。
- **放大后单击必须仍然勾选框线**：拖动结束浏览器会合成一次 click，要用「位移阈值 + `onClickCapture` 抑制」两件一起做。
- **取景区尺寸会变**（旋转、抽屉拖动，`layout.ts` 归 stage-geometry）：每次尺寸变化后必须 `clampView`，否则放大态会滑出裁剪区留白。
- **换图 / 重新识别 / 回选择器要复位缩放**，否则上一张的 3× 会带到下一张。
- **不要顺手加全局 `user-select: none`**：§2.8 要求 OCR 文本可选，`src/components/Row.tsx:52` 与 `src/integration/results.test.tsx:112` 都在守它。
- **第二根手指中途抬起**：要停止捏合并定格在最后一帧，不能回落到 1×（否则画面突然跳）。
- **别拿 emulator-5554 当「页面缩放已修好」的证据**：那台是 WebView 69，页面捏合本来就没开；现代 WebView（API 35 / 真机）缺省允许整页捏合，只有 `setSupportZoom(false)` 布得可靠，meta 的 `user-scalable=no` 在 WebView 上不保证生效。
- **原生层不能把取景区手势一起关掉**：`setSupportZoom(false)` 关的是 WebView 自己的页面缩放，DOM 的 touch 事件照收；若改成 `setOnTouchListener` 拦触摸，图片双指与抽屉下拉会一起死。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 手机上在取景区双指捏合，图片被放大（框线跟着一起放大） | [→ 用户原话 2026-12-13T20:20 第 6 条] | emulator-5554 + CDP：`/dev/input/event1` 注入真实双指张开后读 `[data-testid="stage-image"]` 的 `transform`，含 `scale(>1)`；另存放大前后截图各一张 | 模拟器 API 26 / WebView 69 / 已装本支 debug 包 / 竖屏结果态 | 未拍板 |
| 2 | 桌面上在取景区滚轮，图片被放大 | [→ 用户原话 2026-12-13T20:20 第 6 条] | 桌面包 + CDP `Input.dispatchMouseEvent(mouseWheel)` → `transform` 含 `scale(>1)` | Windows / WebView2 ≥ 130 / 结果态 | 未拍板 |
| 3 | 放大后框线与图片仍对齐（同一坐标系） | [→ 设计稿 §2.2] | 放大 2× 后读 `box-line` 与 `stage-image` 的 `getBoundingClientRect`，两者比例 = 2×（误差 ≤1px） | 同 1 | 未拍板 |
| 4 | 页面本身不可缩放（手机双指不再放大整页；桌面 Ctrl+滚轮 / Ctrl+加号也不放大） | [→ 用户原话 2026-12-13T20:20 第 5 条 + 用户原话 2026-12-13T21:1x] | 手机上：API 35 模拟器装本支 debug 包，`/dev/input` 注入真实双指张开后读 `visualViewport.scale`，恒为 `1`（`emulator-5554` 上同一手势同样为 `1`，但那台改前就是 1，只算回归）；桌面：`Ctrl+滚轮`×5 与 `Ctrl+加号`×3 后 `devicePixelRatio` / `visualViewport.scale` 不变 | 手机侧：API 35（`emulator-5556`，theme-contrast 合完由 lead 交接）+ 本支 debug 包；桌面侧：Windows + WebView2 ≥ 130。**改动前同机双指能放大，证据是用户 2026-12-13T21:1x 的演示与原话** | 未拍板 |
| 5 | 右键不弹出浏览器菜单 | [→ 用户原话 2026-12-13T20:20 第 5 条] | 桌面包右键（CDP `Input.dispatchMouseEvent` button=right）→ `contextmenu` 事件 `defaultPrevented === true`，并截屏确认没有菜单 | Windows / WebView2 | 未拍板 |
| 6 | 缩放不破坏既有交互：放大后单击框线仍勾选、竖屏抽屉仍能下拉收起、识别中/换图后回到 1× | [→ 设计稿 §2.2 + §2.9] | `npm test` 相关用例 + 放大后点击一次行框的截图（该行变红） | 同 1 | 未拍板 |

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md` §2.2（取景区与框线坐标系）、§2.8（文本可选）、§2.9（抽屉手势）；`.docs/subagent-overlay.md` 的热区与门禁表。
- 交付物：代码（`src/lib/zoom.ts`、`src/lib/host-guards.ts`、`src/components/ImageZoom.tsx`、`src/components/Stage.tsx`、`src/main.tsx`、`index.html`、`src-tauri/gen/android/app/src/main/java/com/ppocr/shell/MainActivity.kt`）；测试（`zoom.test.ts`、`host-guards.test.ts`、`ImageZoom.test.tsx`）；证据（`.dsh-tmp/zoom-input/evidence/` 下放大前后截图、CDP 输出、桌面右键截图）。

### 1.9 建议·待批（不进执行范围）

- **双击复位**：现在只接双指与滚轮，双击不接。要我加「双击在 1× / 2× 之间切换」请说一句。
- **倍数指示**：放大后没有倍数读数。加它等于新增控件，要走设计件，本轮不做。
- **Android 原生 WebSettings**：已按用户 2026-12-13T21:1x 的原话提进执行范围（§1.3 热区申报、§1.5 第 7 步），不再是建议。
- **框线不随缩放变粗**：可选做法是把框线宽按 1/scale 反向补偿，让放大后线仍是 1 个屏幕像素；与「框线跟随图片」的直觉冲突，等你定。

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
- 设计件渲染：`F:/programing/ocr2_wt/zoom-input/.dsh-tmp/zoom-input/evidence/design.png`
- 实现：`F:/programing/ocr2_wt/zoom-input/.dsh-tmp/zoom-input/evidence/after-<state>.png`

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
文档：.docs/tasks/zoom-input.md §0–§5
```
