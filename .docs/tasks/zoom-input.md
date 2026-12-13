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

追加原话（2026-12-13T21:1x，用户就「页面可以缩放」的复现路径与右键口径的答复）：

```
「手机上双指就能缩放页面，你看在api35这个模拟器上我就放大成功了。右键边界对的」
```

追加原话（2026-12-13T22:3x，用户批准扩范围；同轮另有「批准验收标准」一句，用于 §1.7 第 7 条的拍板）：

```
「这个确实忘了，扩范围，增加平移」
```

（lead 2026-12-13T23:0x 补录：审核者第 4 轮 P3 指出 §1.1 引用了这两条而 §0 未收；以上为用户原话逐字。）

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 改变交互行为（取景区新增双指/滚轮缩放；页面级禁用缩放与右键菜单），新增 2 个模块、改 3 个前端文件，手势语义与缩放范围要用户拍板。

目标：手机上能用双指、桌面上能用滚轮把取景区放大到看清框线；同时页面上右键不再弹出浏览器菜单、整页不再能被缩放。

### 1.1 需求（每条带来源）

- 取景区支持双指捏合放大 [→ 用户原话 2026-12-13T20:20 第 6 条「为图片区提供双指或滚轮放大」]
- 取景区支持滚轮放大 [→ 用户原话 2026-12-13T20:20 第 6 条「为图片区提供双指或滚轮放大」]
- 放大后可以平移取景区内容：触屏用单指拖动，桌面用鼠标左键按住拖动 [→ 用户原话 2026-12-13T22:3x「这个确实忘了，扩范围，增加平移」]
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
- 用户 2026-12-13T21:1x 定手段（lead 原样转达）：「撤回方案。先尝试 `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />`，如果不行再说，因为只有新版Android会有这个问题，但是新版Android又支持这个参数」→ 实现手段**只有这一行 meta**：不做全局 `touch-action`，不改 `MainActivity.kt`，不给 WebView 设 `setSupportZoom`。
- 撤回记录：此前 §1.2 写的「三层」（meta + 全局 touch-action + 原生 WebSettings）与 §1.3 的热区申报，按用户 21:1x 原话一并撤回；`src-tauri/gen/android/**` 回到「禁止触碰」。
- 若这行 meta 在 API 35 / 真机上不生效：按用户原话「如果不行再说」，**停下报 lead**（附 `visualViewport.scale` 与截图），不自行改回原生方案、也不自行加 `touch-action`。备选见 §1.9。
- emulator-5554 的「本来就不缩放」不能当作修好了的证据：它只能证明改动没把老 WebView 弄坏；真正的判定要在 API 35（`emulator-5556`，theme-contrast 合完交接）或真机上做。

### 1.3 范围

- 文件所有权：
  - `index.html`（viewport meta + 页面级 `touch-action` 全局样式）
  - `src/main.tsx`（安装右键守卫，2 行）
  - `src/lib/host-guards.ts`、`src/lib/host-guards.test.ts`（新增）
  - `src/lib/zoom.ts`、`src/lib/zoom.test.ts`（新增）
  - `src/components/ImageZoom.tsx`、`src/components/ImageZoom.test.tsx`（新增）
  - `src/components/Stage.tsx`（图片容器外包一层 Zoom，1 处）
- 禁止触碰：`src/App.tsx`（三支共用，本支一行都不改）、`src/lib/layout.ts` 与 `src/components/Sheet.tsx`（stage-geometry 所有权）、`src/theme.ts` / `src/components/TopBar.tsx` / `src/lib/system-bars.ts`（theme-contrast 所有权）、`src-tauri/src/**`、`src-tauri/gen/android/**`（热区：用户 2026-12-13T21:1x 撤回原生方案后，本支一行不动）、`src-tauri/Cargo.toml`、`.docs/subagent-overlay.md`
- 热区申报：**无**（原方案的 `MainActivity.kt` 改动已按用户 21:1x 原话撤回）。
- 预计时长：4 小时（含两端证据；Android debug 包构建约 15 分钟）
- 影响面：新增导出 1 个类型 + 2 个常量 + 4 个纯函数（`src/lib/zoom.ts`）、1 个组件（`ImageZoom`）、1 个安装函数（`installContextMenuGuard`）；`Stage` 的 props 签名不变；无落盘格式变化。
- 越界申报：**文件数 11、净行 +675（新增 678 / 删除 3）**，同时越过默认的 8 文件与 +150 净行两条预算（`git diff --numstat $(git merge-base main HEAD) -- . ':!.docs'`）。理由：三块纯逻辑（缩放数值、手势层、右键守卫）与入口接线各要一条测试才守得住，测试文件本身就占 5 个；实现部分 425 行、测试部分 154 行。

### 1.4 结构动作（宏观）

选中：**建接口**，因为「缩放数值规则」与「手势接线」是两件事，前者必须能脱离 DOM 单测、后者只被取景区用一次；不做更彻底那档（把 Stage 改造成通用可缩放画布）的代价是将来若要给结果列表也做缩放，还得再抽一次。

1. **缝在哪**：
   - 数值规则 → `src/lib/zoom.ts`（`clampScale` / `zoomAround` / `panBy` / `clampView`）
   - 手势与变换的应用 → `src/components/ImageZoom.tsx`（`Stage` 只负责把图片与框线包进去）
   - 页面级禁用（右键菜单）→ `src/lib/host-guards.ts` 的 `installContextMenuGuard(window)`，由 `src/main.tsx` 一次性安装
   - 页面级禁用（手机双指缩放整页）→ 只有一层：`index.html` 的 viewport meta（用户 2026-12-13T21:1x 定手段，不写全局 `touch-action`、不动原生）
2. **公开符号怎么变**：新增 `ZoomView` 类型、`ZOOM_MIN` / `ZOOM_MAX` 常量、`clampScale` / `zoomAround` / `panBy` / `clampView` 四个函数、`installContextMenuGuard` 一个函数、`ImageZoom` 一个组件；改签名 0 个、删调用点 0 个（`Stage` 的 props 不变）。
3. **不建的话**：数值规则 inline 在组件里，只能挂 DOM 才验得了「捏合锚点对不对」「平移会不会出界」；下一次调倍数上限或锚点算法，得改组件并重跑整屏交互用例。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 新增 `src/lib/zoom.ts`：`ZoomView` 类型 + 2 常量 + 4 纯函数（夹紧倍数、以锚点缩放、平移、边界夹紧） | 新文件 | — |
| 2 | 新增 `src/lib/zoom.test.ts`（先红）：锚点不动、倍数夹紧、平移不出界、1× 时不允许平移 | 新文件 | 1 |
| 3 | 新增 `src/components/ImageZoom.tsx`：原生 `touchstart/touchmove/touchend`（双指捏合 + 单指拖动）+ 原生 `wheel`（`passive: false`）+ 原生 `mousedown/mousemove/mouseup`（放大后鼠标左键按住拖动平移）→ 设置内层 `transform: translate(...) scale(...)`；移动超过阈值后抑制随之而来的 click | 新文件 | 1 |
| 4 | `src/components/Stage.tsx`：把 `stage-image` 那层包进 `ImageZoom`（图片与框线一起缩放），props 不变 | `src/components/Stage.tsx:151` | 3 |
| 5 | 新增 `src/components/ImageZoom.test.tsx`：双指张开使 scale 上升、滚轮使 scale 上升、放大后拖动不平移出界、拖动后不触发 click | 新文件 | 3 |
| 6 | 页面级：新增 `src/lib/host-guards.ts` + `src/lib/host-guards.test.ts`（`contextmenu` 一律 `preventDefault`，重复安装不叠加）；`src/main.tsx` 安装；`index.html` 的 viewport meta 换成用户给的那一行（`width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no`），不增删参数 | 新文件、`src/main.tsx:5`、`index.html:6` | — |
| 7 | 两端证据：Android debug 包装 emulator-5554 做双指注入；API 35（`emulator-5556`，theme 合完交接）复验「双指不再放大整页」；桌面包 + CDP 滚轮/右键 | `.dsh-tmp/zoom-input/**` | 4、6 |

### 1.6 容易错忘漏的地方（≥3）

- **Chrome 69 的运行时 API 不会随 esbuild target 降级**：`vite.config.ts` 只降语法。手势只用 `TouchEvent` + `WheelEvent`，不碰 `PointerEvent` 的双指语义。
- **React 的 `onWheel` 挂的是被动监听**，`preventDefault()` 不生效；滚轮必须 `addEventListener("wheel", h, { passive: false })` 原生挂，否则桌面会同时滚页面。
- **抽屉拖动监听在 `document` 上**（`src/components/Sheet.tsx:93`）：图片手势必须收在 Stage 内部，别用 document 级监听，否则竖屏结果态下拉抽屉会被图片拖动抢走事件。
- **放大后单击必须仍然勾选框线**：拖动结束浏览器会合成一次 click，要用「位移阈值 + `onClickCapture` 抑制」两件一起做。
- **取景区尺寸会变**（旋转、抽屉拖动，`layout.ts` 归 stage-geometry）：每次尺寸变化后必须 `clampView`，否则放大态会滑出裁剪区留白。
- **换图 / 重新识别 / 回选择器要复位缩放**，否则上一张的 3× 会带到下一张。
- **不要顺手加全局 `user-select: none`**：§2.8 要求 OCR 文本可选，`src/components/Row.tsx:52` 与 `src/integration/results.test.tsx:112` 都在守它。
- **第二根手指中途抬起**：要停止捏合并定格在最后一帧，不能回落到 1×（否则画面突然跳）。
- **平移的三条口径（owner 定，写死在这里）**：① 1× 时拖动是无动作——图片正好适配取景区，没有可移动的半幅；② 鼠标拖动与手指拖动共用同一个 `panBy` 与同一套边界，不各写一份位移规则；③ 平移一律夹在「图边不出取景区」的半幅内（`clampView`），所以拖不出留白，缩回 1× 时平移归零。
- **别拿 emulator-5554 当「页面缩放已修好」的证据**：那台是 WebView 69，页面捏合本来就没开；判定只能在 API 35 或真机上做。meta 不生效时按用户原话停下报 lead，不许自己补 `touch-action` 或原生 WebSettings（§1.9 备选，等用户裁定）。
- **meta 按用户原话逐字落地、不增删参数**：`viewport-fit=cover` 因此被去掉；本应用不读 `env(safe-area-inset-*)`——系统栏由原生 `systemInsetsCss` 上报、`src/lib/layout.ts:7` 明确写了「前端不读 env()」，所以去掉它不动让位逻辑。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 手机上在取景区双指捏合，图片被放大（框线跟着一起放大） | [→ 用户原话 2026-12-13T20:20 第 6 条] | emulator-5554 + CDP：`/dev/input/event1` 注入真实双指张开后读 `[data-testid="stage-image"]` 的 `transform`，含 `scale(>1)`；另存放大前后截图各一张 | 模拟器 API 26 / WebView 69 / 已装本支 debug 包 / 竖屏结果态 | 用户 2026-12-13T21:0x |
| 2 | 桌面上在取景区滚轮，图片被放大 | [→ 用户原话 2026-12-13T20:20 第 6 条] | 桌面包 + CDP `Input.dispatchMouseEvent(mouseWheel)` → `transform` 含 `scale(>1)` | Windows / WebView2 ≥ 130 / 结果态 | 用户 2026-12-13T21:0x |
| 3 | 放大后框线与图片仍对齐（同一坐标系） | [→ 设计稿 §2.2] | 放大 2× 后读 `box-line` 与 `stage-image` 的 `getBoundingClientRect`，两者比例 = 2×（误差 ≤1px） | 同 1 | 用户 2026-12-13T21:0x |
| 4 | 页面本身不可缩放（手机双指不再放大整页；桌面 Ctrl+滚轮 / Ctrl+加号也不放大） | [→ 用户原话 2026-12-13T20:20 第 5 条 + 用户原话 2026-12-13T21:1x] | 手机上：API 35 模拟器装本支 debug 包，`/dev/input` 注入真实双指张开后读 `visualViewport.scale`，恒为 `1`（`emulator-5554` 上同一手势同样为 `1`，但那台改前就是 1，只算回归）；桌面：`Ctrl+滚轮`×5 与 `Ctrl+加号`×3 后 `devicePixelRatio` / `visualViewport.scale` 不变 | 手机侧：API 35（`emulator-5556`，theme-contrast 合完由 lead 交接）+ 本支 debug 包；桌面侧：Windows + WebView2 ≥ 130。**改动前同机双指能放大，证据是用户 2026-12-13T21:1x 的演示与原话** | 用户 2026-12-13T21:0x |
| 5 | 右键不弹出浏览器菜单 | [→ 用户原话 2026-12-13T20:20 第 5 条] | 桌面包右键（CDP `Input.dispatchMouseEvent` button=right）→ `contextmenu` 事件 `defaultPrevented === true`，并截屏确认没有菜单 | Windows / WebView2 | 用户 2026-12-13T21:0x |
| 6 | 缩放不破坏既有交互：放大后单击框线仍勾选、竖屏抽屉仍能下拉收起、识别中/换图后回到 1× | [→ 设计稿 §2.2 + §2.9] | `npm test` 相关用例 + 放大后点击一次行框的截图（该行变红） | 同 1 | 用户 2026-12-13T21:0x |
| 7 | 桌面上放大后按住鼠标左键拖动可以平移图片；1× 时同样拖动无动作；平移不出图片边界 | [→ 用户原话 2026-12-13T22:3x「这个确实忘了，扩范围，增加平移」] | 桌面包（WebView2）+ CDP：先滚轮到约 2×，再在取景区内 `mousePressed → mouseMoved×8 → mouseReleased` 做一条约 120px 的水平拖动，读 `[data-testid="zoom-inner"]` 的 `data-zoom-x` 前后差值（期望与拖动距离同号、绝对值相等，误差 ≤2px）并截图；随后在 1× 上做同一条拖动，`data-zoom-x` 恒为 `0`；再把图片拖到边界外，`data-zoom-x` 停在 `(内容宽×倍数 − 取景区宽)/2` 不再增大 | 前提：Windows + WebView2 ≥ 130 的桌面包，鼠标即可（不要求触摸板 / 触摸屏）；结果态、行视图、有识别框 | 用户 2026-12-13T22:3x |

编号说明：平移那条起草时编为第 8 条，lead 2026-12-13T22:5x 要求改为连续编号 **7**（上表与 §2.8 已一并改；判据原文未改动，用户 2026-12-13T22:3x 批的是文字不是编号）。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md` §2.2（取景区与框线坐标系）、§2.8（文本可选）、§2.9（抽屉手势）；`.docs/subagent-overlay.md` 的热区与门禁表。
- 交付物：代码（`src/lib/zoom.ts`、`src/lib/host-guards.ts`、`src/components/ImageZoom.tsx`、`src/components/Stage.tsx`、`src/main.tsx`、`index.html`）；测试（`zoom.test.ts`、`host-guards.test.ts`、`ImageZoom.test.tsx`）；证据（`.dsh-tmp/zoom-input/evidence/` 下放大前后截图、CDP 输出、桌面右键截图）。

### 1.9 建议·待批（不进执行范围）

- **双击复位**：现在只接双指与滚轮，双击不接。要我加「双击在 1× / 2× 之间切换」请说一句。
- **倍数指示**：放大后没有倍数读数。加它等于新增控件，要走设计件，本轮不做。
- **meta 不生效时的两档备选**（用户 21:1x「如果不行再说」，由用户裁定，本支不自行采用）：A 全局 `html, body { touch-action: pan-x pan-y }`（纯 web，不碰原生）；B 覆写热区文件 `MainActivity.kt` 的 `onWebViewCreate` 设 `setSupportZoom(false)`。
- **桌面鼠标拖动平移**（审核者 P3）：现在桌面只能滚轮缩放（以指针为锚点，能看框线但换角要先缩小再放大）。加它就是本支之外的新交互，等你一句话。
- **框线不随缩放变粗**：可选做法是把框线宽按 1/scale 反向补偿，让放大后线仍是 1 个屏幕像素；与「框线跟随图片」的直觉冲突，等你定。

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| `src/lib/zoom.ts:1`（新增 105 行） | 缩放/平移的数值规则：倍数夹在 [1,4]（`clampScale`）、以锚点缩放且锚点下的点不动（`zoomAround`）、平移边界夹紧（`clampView` / `panBy`）。纯函数，不依赖 DOM，能脱离组件单测 |
| `src/lib/zoom.test.ts:1`（新增 80 行） | 守上面四条规则的 8 条断言（见 §2.2） |
| `src/components/ImageZoom.tsx:1`（新增 ~230 行） | 手势层：原生 `touchstart/touchmove/touchend`（双指捏合、放大后单指拖动）+ 原生 `wheel`（`passive: false`）+ 原生 `mousedown/mousemove/mouseup`（放大后鼠标左键按住平移，移动与松手挂在 document 上，拖出取景区不会断手）；手指与鼠标共用同一个 `panStep` → `panBy`，边界规则只有一份；把状态写成内层 `transform` 与 `data-zoom-*`；拖动超过 6px 后吞掉随之合成的 click |
| `src/components/ImageZoom.test.tsx:1`（新增 ~190 行） | 守 9 条：双指按指距比例放大且锚点在中点、滚轮双向夹紧、手指平移与 1× 拖不动、拖动后不触发点击、取景区变小自动夹回边界；鼠标拖动 4 条（1× 无动作、放大后位移一致、拖到边界停住、拖完不当作点击） |
| `src/components/Stage.tsx:156` | 把图片与框线整体包进 `ImageZoom`（同一坐标系一起缩放）；`key={props.screen}` 让换图/重跑后回到 1× |
| `src/lib/host-guards.ts:1`（新增 39 行） | `contextmenu` 一律 `preventDefault`（桌面右键 / 移动端长按都不弹 WebView 自己的菜单）；WeakSet 保证 dev 热更新重跑不叠加监听 |
| `src/lib/host-guards.test.ts:1`（新增 40 行） | 守 3 条：装上就拦、卸掉不拦、重复安装只挂一个监听 |
| `src/main.tsx:10` | 应用外壳上安装右键守卫（一次） |
| `src/components/Stage.test.tsx:66`（+8 行） | 接线断言：图片与框线外面必须包着可缩放层（`data-testid=zoom` 包住 `stage-image` 与 `box-region`） |
| `src/main.test.tsx:1`（新增 24 行） | 入口接线断言：`main.tsx` 挂载后右键事件被取消——删掉 `src/main.tsx:10` 这一行它就红（App 与 Chrome 69 微任务补丁都 mock 掉） |
| `index.html:6` | viewport meta 换成用户 2026-12-13T21:1x 给的那一行：`width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no`（按 lead 转达「不自行增删参数」，原 `viewport-fit=cover` 被去掉；前端不读 `env(safe-area-inset-*)`，见 `src/lib/layout.ts:7`） |
| `src-tauri/gen/android/**/MainActivity.kt` | **未改**：用户 21:1x 原话「撤回方案」，原生 WebSettings 那一档已撤（diff 为空，见下） |

热区 diff（`git diff HEAD~1 -- src-tauri/gen/android` 输出为空）：

```
$ git diff --stat HEAD~1 HEAD -- src-tauri/gen/android
（无输出）
```
### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `zoom.test.ts` 夹在 1× 与 4× 之间 | 捏合缩放不会缩得比适配还小，也不会超过 4× | 变异：`clampScale` 去掉下限 `Math.max(ZOOM_MIN, …)` → 红在「夹在 1× 与 4× 之间」（`8 tests \| 1 failed`） |
| `zoom.test.ts` 平移边界（4 条） | 1× 不许平移、放大后只能移到图边贴取景区边、某边更窄时保持居中、平移按增量累加并在边界停住 | 变异：`clampView` 去掉半幅夹紧（`halfX = content.w * scale`）→ 红在「放大后只允许移到…」「某一边…保持居中」「平移按增量累加」（`3 failed`） |
| `zoom.test.ts` 以锚点缩放（3 条） | 双指中点下的那一点缩放前后不动；越上限按 4× 算；缩回 1× 平移归零 | 变异：`zoomAround` 忽略传入锚点（改用取景区中心）→ 红在「双指中点下的那一点在缩放前后停在原处」「缩回 1× 时平移归零」（`2 failed`） |
| `ImageZoom.test.tsx` 拖动后不触发点击 | 放大后拖动松手不会顺手勾选框线；原地点击仍然生效 | 变异：`onClickCapture` 去掉吞点击（`if (true) return;`）→ 红在「放大后拖动过的松手不再当作点击」（`1 failed \| 4 passed`） |
| `host-guards.test.ts` 装上就拦 | 右键 `contextmenu` 被 `preventDefault` | 变异：守卫处理器改成不调 `preventDefault` → 红在「安装后 contextmenu 被拦掉」（`1 failed \| 2 passed`） |
| `ImageZoom.test.tsx` 双指 / 滚轮 / 平移 / 夹回（其余 4 条） | 1×→2.5×（指距 40→100）、滚轮 1.43×/格并夹在 [1,4]、放大后单指拖动 x−20 y−10、取景区 100→700 后 x 夹到 −50 | 同上表四条纯函数变异会连带打红（组件只是把纯函数接上 DOM）；组件自身的接线变异见「拖动后不触发点击」 |
| `ImageZoom.test.tsx` 鼠标拖动（4 条） | 1× 拖不动；放大到 2.5× 后按住左键拖 (−20, −10) 位移一致；拖 500px 停在半幅 200；拖完松手的 click 不勾选框线 | 变异：去掉 `el.addEventListener("mousedown", onMouseDown)` → 红「位移与拖动距离一致」「拖到边界外停住」「鼠标拖动过的松手不再当作点击」（`3 failed`） |
| `ImageZoom.test.tsx` 放大拖动→缩回 1× 后第一次点击仍生效 | 拖动留下的「吞点击」标记不许跨到下一次交互（审核者 F11 的回归） | 修复前红（`1 failed \| 9 passed`）；修复后绿。`swallowRef` 现在按下即清、松手无条件重算 |
| `zoom.test.ts` 1× 时不许平移（同一规则的唯一住处） | 1× 无动作这条规则只有 `clampView` 一处实现；组件层的「1× 拖不动」由它兜底 | 变异：去掉 `clampView` 里的 `if (scale <= ZOOM_MIN) return {…, 0, 0}` → 红「1× 时图正好适配取景区，不许平移」（`1 failed \| 16 passed`）；组件层那条不红，说明它依赖的正是这个夹紧 |
| `Stage.test.tsx` 图片与框线外面必须包着可缩放层 | `ImageZoom` 真的接在取景区上（只测组件不够：删掉组件调用全绿等于没接） | 变异：把 `Stage` 里的 `<ImageZoom>` 换成普通 `Box` → 红「图片与框线外面必须包着可缩放层」（`1 failed \| 11 passed`） |
| `main.test.tsx` 挂载时装上右键守卫 | 入口真的调用了 `installContextMenuGuard`（守卫函数本身另有 3 条单测） | 变异：删掉 `src/main.tsx:10` 的 `installContextMenuGuard(window);` → 红「挂载时装上右键守卫：右键事件被取消，浏览器菜单不会弹」（`1 failed`） |
### 2.3 门禁输出

```
$ npx tsc --noEmit
tsc exit=0

$ npm test
 Test Files  39 passed (39)
      Tests  280 passed (280)
   Duration  31.13s
exit 0
```

对照 **main 上** overlay 门禁表第 1 行的期望值（lead 在 main 的 `3df96ce` 修正为 `Test Files 35 passed (35)` / `Tests 257 passed (257)`；本 worktree 里那行还是旧值「末行 `Tests  13 passed (13)`」，合并时以 main 为准，请 lead 顺带更新）：本支新增 4 个测试文件、23 条用例（`zoom.test.ts` 8 + `host-guards.test.ts` 3 + `ImageZoom.test.tsx` 10 + `Stage.test.tsx` 新增 1 + `main.test.tsx` 1），35+4=39、257+23=280，与期望值同源不冲突；overlay 那一行的期望值需要 lead 在合并后按新基线更新。

只跑过的受影响集合（先跑的那一轮）：`src/components/Stage.test.tsx`、`src/integration/**`、`src/lib/style-guard.test.ts`、新增的四个测试文件。

净行口径（更正，第一轮写错过）：`git diff --numstat $(git merge-base main HEAD) -- . ':!.docs'` 逐文件相加 = 新增 678 / 删除 3 / 净 **+675**（含第 7 条平移的手势层与 4 条用例），代码 11 个文件（`index.html`、`src/main.tsx`、`src/main.test.tsx`、`src/components/Stage.tsx`、`src/components/Stage.test.tsx`、`src/components/ImageZoom.tsx`、`src/components/ImageZoom.test.tsx`、`src/lib/zoom.ts`、`src/lib/zoom.test.ts`、`src/lib/host-guards.ts`、`src/lib/host-guards.test.ts`）。第一轮写的「`HEAD~1` 相加 570/20」是 `c1ae068` 单提交的数，不是本支相对主干的数。
### 2.4 设计一致性（有设计稿时）

**不适用**：§1.1 声明「外观：无」——本次不新增控件、不改静止态布局与配色，缩放是运行期变换。没有设计件对照，也就不派看图助手。

仍然留给审核者看的实物（各自一张，不拼图）：
- 放大前（行视图，1×）：`.dsh-tmp/zoom-input/evidence/desktop-result-before-zoom.png`
- 桌面滚轮放大到 2.05×：`.dsh-tmp/zoom-input/evidence/desktop-zoomed.png`
- 放大后点中一条行框（该行转红）：`.dsh-tmp/zoom-input/evidence/desktop-zoomed-clicked.png`
- 右键之后（无浏览器菜单）：`.dsh-tmp/zoom-input/evidence/desktop-after-rightclick.png`、`.dsh-tmp/zoom-input/evidence/desktop-rightclick-window.png`

### 2.5 自审（T2/T3 八条；T1 只做 1/5/6）

> 级别：T2　跳过：无（I0、规划批准、外观批准都走过；C3–C6 由审核者做）。

1. **变异**：七处改坏、全部红在预期的那条 —— ① `clampScale` 去下限 → 红「夹在 1× 与 4× 之间」；② `clampView` 去半幅夹紧 → 红 3 条平移边界；③ `zoomAround` 忽略锚点 → 红「双指中点下的那一点…」「缩回 1× 平移归零」；④ `ImageZoom` 不吞 click → 红「放大后拖动过的松手不再当作点击」；⑤ 右键守卫不 `preventDefault` → 红「安装后 contextmenu 被拦掉」；⑥（接线）把 `Stage` 里的 `ImageZoom` 换成普通 `Box` → 红「图片与框线外面必须包着可缩放层」；⑦（接线）删掉 `src/main.tsx:10` 的 `installContextMenuGuard(window);` → 红「挂载时装上右键守卫」（第一轮这条不红，审核者 C3 打了 P1，已补）。
2. **接线**：两处接线都有单测钉住 —— `src/main.tsx:10` 的 `installContextMenuGuard(window)`（`src/main.test.tsx`）与 `src/components/Stage.tsx:156` 的 `<ImageZoom>`（`src/components/Stage.test.tsx`）；删掉任一处，对应那条会红（上一条的 ⑥⑦）。
3. **用例名 vs 断言**：逐条对过——「按指距比例放大，锚点取双指中点」= `scale 2.5` + `offset {-30,0}` 两条断言；「滚轮双向夹紧」= `>1`、`=4`、`=1` 三条；「拖动后不触发点击」= 计数 1→1；「取景区变小自动夹回」= `-135` 夹到 `-50`。没有名不副实的。
4. **注释 vs 事实**：文件头与函数注释里的每个数都核过——「倍数 [1,4]」对 `src/lib/zoom.ts:26`；「拖 6px 不算点击」对 `src/components/ImageZoom.tsx:6`；「滚轮一格约 1.43×」实测 `1.4333294145603401`（§2.8 第 2 条）；「WeakSet 防热更新叠加」对 `src/lib/host-guards.ts:19`；「前端不读 `env()`」对 `src/lib/layout.ts:7`。
5. **静默路径**：手势没有「失败」分支——支持就放大、不支持就没反应，不会报错也不会卡住。已知的两处静默：① 1× 时继续向下滚轮是空操作（无反馈，但不会坏事）；② 桌面没有触屏时双指路径根本触发不了（滚轮可用）。两者都不给提示，是有意的：这两条都不是错误路径。
6. **最薄弱的一处**：双指手势与抽屉下拉的交界。`src/components/Sheet.tsx:59` 的拖动监听挂在 `document` 上，命中区是抽屉顶边 ±10/40px；若两根手指里有一根落在那个窄条内，抽屉会同时开始拖动而图片也在缩放。我没改 Sheet（不属本支），也没加互斥锁——真实误触概率低，但确实没被测试覆盖。
7. **测试的价值**：每条新测试坏了之后用户真会看到差别——「放大到 4× 就停住」对应「再捏也没用」；「拖完不勾选」对应「滑一下就多选了一条」；「锚点不动」对应「双指按住标题却从页面中央放大」；「右键不弹菜单」对应「右键露出浏览器的返回/刷新」。没有一条是测私有函数或常量字面量的。
8. **边界**：没 reach-in（`ImageZoom` 只吃 props，`Stage` 没把 `zoom` 状态外泄）；重构触发未命中（`Stage` +4 行，新增文件都是单一职责，参数都收成了具名对象）；无落盘格式变化；越过默认 +150 净行的预算已在 §1.3 申报，实际净行见 §2.3。

### 2.6 顺带发现（不在本支修）

- 桌面 WebView2（dpr 1.5）上 `border: 1` 的框线 computed 出来是 `0.666667px`，不是 1px：页面在 1/1.5 的缩放里渲染。不影响框线判定（§2.8 第 3 条用的是矩形比例），但以后要量像素级尺寸时得记住这一层。
- `viewport-fit=cover` 按用户原话的 meta 被去掉了。本应用不读 `env(safe-area-inset-*)`（`src/lib/layout.ts:7`），系统栏让位靠原生 `systemInsetsCss`，所以没影响；但若以后有人想用 `env()` 做刘海适配，得先把它加回 meta。
- `emulator-5554` 是 Android 8 / WebView 69：整页捏合在那台机器上本来就无效（`setBuiltInZoomControls` 缺省关），所以它只能当「没把老机器弄坏」的回归机，验不了第 4 条。
- 桌面开发时 `tauri dev` 会顺手改 `src-tauri/gen/android/gradlew` 的权限位（git 视为改动）。构建后要 `git checkout -- src-tauri/gen/android/gradlew` 才不会把它带进提交。
- **Android 长按选中在 emulator-5554（WebView 69）上用注入触摸复现不出来**：同一手势在「守卫生效」与「document 捕获相位截住 contextmenu、守卫收不到」两种情况下都是零选区（`getSelection()` 为空、截图上没有选区手柄与工具栏），说明这不守卫造成的，是这台机器的注入路径不触发 WebView 的原生长按选区；真机/API 35 上是否可选中仍待验（§2.8 补充行）。

### 2.7 收尾证据

```
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'vitest|vite|tauri|playwright|ocr-tauri|gradlew' } |
    Select-Object ProcessId, Name, cmd

ProcessId : 12484
Name      : DeepSeek Harness.exe
cmd       : "D:\dsh\DeepSeek Harness.exe" ... \dsh-subprocess-local\lib\runner.js
ProcessId : 16888
Name      : pwsh.exe
cmd       : pwsh.exe -NoLogo -NoProfile -NonInteractive -Command "[Console]::OutputEn…"
```

输出里只有这条命令自己（`pwsh`）与宿主进程，没有 vitest / vite / tauri / playwright / gradle 残留。`tauri dev` 的桌面进程与 `tauri android build` 都已退出；模拟器上的 `com.ppocr.shell` 是验收用的 debug 包，留在设备上供复验。

工作区：`git status --porcelain` 除本节的文档改动外为空；`src-tauri/gen/android/gradlew` 被 android 构建顺手改过权限位，已 `git checkout` 还原（见 §2.6）。

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 手机上在取景区双指捏合，图片被放大（框线跟着一起放大） | emulator-5554（Android 8 / WebView 69）+ 本支 debug 包：`/dev/input/event1` 注入真实双指张开（raw 6398/16383，半距 1500→3000）→ `data-zoom-scale` `1 → 2`；反向捏合（6000→1500）回到 `1`；另一轮 1500→6000 到上限 `4`。截图：`evidence/android-result-before-zoom.png`（1×）、`evidence/android-zoomed.png`（2×） | 达成 |
| 2 | 桌面上在取景区滚轮，图片被放大 | 桌面包（WebView2 159）+ CDP `Input.dispatchMouseEvent(mouseWheel, deltaY=-240)` ×2 → `data-zoom-scale` `1 → 2.0544`，`transform: translate(0px, 0px) scale(2.05443)`；截图 `evidence/desktop-zoomed.png` | 达成 |
| 3 | 放大后框线与图片仍对齐（同一坐标系） | 桌面同一张图放大前后读 `box-line` 相对 `stage-image` 的矩形：`{x:24.6,y:36.93,w:134.68,h:36.93}` → `{x:50.55,y:75.86,w:276.69,h:75.86}`；比例 2.0549 / 2.0545 / 2.0542，缩放倍数 2.0544，误差 ≤0.01px | 达成 |
| 4 | 页面本身不可缩放（手机双指不再放大整页；桌面 Ctrl+滚轮 / Ctrl+加号也不放大） | 手机（`emulator-5556`，Android 15 / WebView 124，本支 debug 包）用 CDP `Input.dispatchTouchEvent` 注入真实双指（20 步 × 30ms）：舞台内 `visualViewport.scale` `1 → 1`（同一次手势里图片 1×→4×，说明触摸确实到达页面）；舞台外（结果列表上）`1 → 1`。**阳性对照**（同一台 WebView、同一条注入）：对照页用 `width=device-width, initial-scale=1` → `visualViewport.scale 1 → 5`；换成应用这一行 meta → `1 → 1`——差别就是这行 meta。桌面：`Ctrl+=`×3 + `Ctrl+滚轮`×5 → `devicePixelRatio 1.5 → 1.5`、`visualViewport.scale 1 → 1`。截图：`evidence/p35-stage-pinch.png`、`evidence/p35-page-pinch.png`、`evidence/p35-control-zoomed.png`（permissive 到 5×）、`evidence/p35-control-restrictive.png` | 达成 |
| 5 | 右键不弹出浏览器菜单 | 桌面包（结果态）CDP 右键一次（press+release） → 冒泡相位计数器 `evidence/desktop-rightclick.json`：`{"fired":2,"prevented":2}`，即**每个 `contextmenu` 都被 `defaultPrevented`**；改前基线同一操作是 `fired 3 / prevented 0`。同一时刻的真窗口截图 `evidence/desktop-rightclick-window.png` 与页面截图 `evidence/desktop-after-rightclick.png` 都没有菜单 | 达成 |
| 6 | 缩放不破坏既有交互：放大后单击框线仍勾选、竖屏抽屉仍能下拉收起、识别中/换图后回到 1× | 设备上 2× 时 `adb shell input tap` 命中一条行框 → `selectedBox {count:1, border:rgb(211,47,47), width:2px}`（该行转红），截图 `evidence/android-zoomed-clicked.png`；桌面同理截图 `evidence/desktop-zoomed-clicked.png`；抽屉拖动与勾选回归由 `npm test` 覆盖（`src/integration/drawer-drag.test.tsx` 等，`npm test` 39 文件全绿；条数以门禁输出为准，见 §2.3）；换图/重跑回 1× 由 `src/components/Stage.test.tsx` 的接线用例与设备上「重新识别后 zoom=1」共同钉住 | 达成 |
| 7 | 桌面上放大后按住鼠标左键拖动可以平移图片；1× 时同样拖动无动作；平移不出图片边界 | 桌面包（WebView2 159）+ CDP：① 1× 时 `mousePressed → mouseMoved×8 → mouseReleased` 拖 120px，`data-zoom-x` 恒为 `0`；② 滚轮放大到 2.0544× 后同一条 120px 拖动，`data-zoom-x` `0 → 120`（同号、绝对值相等、误差 0px）；③ 再拖 600px，停在 `148.098` = `(图宽 1064 − 取景区宽 768)/2`，即边界公式的精确值。归档 `evidence/desktop-pan.json`；截图 `evidence/desktop-pan-1x.png`、`evidence/desktop-pan-zoomed.png`、`evidence/desktop-pan-boundary.png` | 达成 |

编号说明：§1.7 与本节都是 **7 行，编号连续 1–7**。平移那条起草时编为第 8 条，lead 2026-12-13T22:5x 要求改成连续编号 7（判据原文一个字未改，用户批的是文字不是编号）。

**补充（§1.1 第 6 条「长按选中 OCR 文本保持现状」，不属于 §1.7 六条指标但被审核者点名要证据）**：

- 桌面（WebView2，守卫在位）：`Input.dispatchMouseEvent` 从行文本左端拖到右端 → `window.getSelection()` = 「第一章总则」，行文本 computed `user-select: text`；截图 `evidence/desktop-text-selection.png`。**选中可用，守卫没挡选区。**
- Android（emulator-5554 / WebView 69）：用 `/dev/input/event1` 注入真实长按（down→1000ms→up），`touchstart`/`touchend` 间隔 1117ms 证明手势到达页面，`contextmenu` 触发 1 次，但 `getSelection()` 为空、截图上没有选区手柄与工具栏（`evidence/android-longpress-text.png`）。**对照实验**：在 `document` 捕获相位 `stopPropagation()` 截住 `contextmenu`（等价于「没装守卫」，守卫在 window 冒泡相位收不到），同一手势结果完全相同——`getSelection()` 仍为空、同样无选区 UI（`evidence/android-longpress-bypass.png`）。
- Android（emulator-5556 / API 35 / WebView 124）：同一套实验复现同样结果——注入长按 down→up 间隔 1088ms、`contextmenu` 1 次、`getSelection()` 空；绕过守卫后仍为空（`evidence/p35-longpress-text.png`、`evidence/p35-longpress-bypass.png`）。
- 结论：**两台模拟器（WebView 69 / 124）上用注入触摸都复现不出 WebView 的原生长按选区，且与本支的守卫无关**（绕过守卫结果完全相同）。桌面拖动选中可用。真机上「用手指长按选中」仍**没法验**——注入长按不是真手指，缺的前提是真机手动长按一次；这是本支唯一「没法验」的现状行为，已报 lead。

结果只许四种：**达成 / 未达成 / 没法验 / 不适用**。
没法验写清缺什么前提（网络、端口、设备、系统时间）；不适用写清哪条需求被用户撤了。
「跑过了」「应该没问题」不算实测——要命令、要最后一行输出、要截图路径。

---

## §3 审查意见（审核者 `lead/reviewer-zoom@2026-12-13T22:05+08:00`）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮（审核者 `lead/reviewer-zoom`，2026-12-13T22:05，基线 `0347284`）

```
判定：需修
P0：0   P1：4   P2：2   P3：1（不打回）

已测：
  C1 验收对账    不过：§1.7 六条都有拍板，但第 4 条没有任何测试/截图钉住（F1）
  C2 变异抽查    3 条都红在预期用例（src/lib/zoom.ts:33 / src/components/ImageZoom.tsx:142 / src/lib/host-guards.ts:22）
  C3 接线        不红：删掉 src/main.tsx:10 后全量 38 文件 / 274 条仍全绿（F2）
  C4 静默路径    1× 时滚轮/拖动是无反馈空操作，无报错分支；可接受
  C5 话术核对    右键证据 4/2 ≠ §2.8 的 1/1、净行命令不可复现、文件数 8 ≠ 10（F3/F5）
  C6 复跑门禁    npm test 38 passed / 274 passed，tsc --noEmit exit 0
  C7 真机截图    有：Android 1×/2×/点中一行、桌面 1×/2×/点中一行、桌面右键窗口；缺「长按选中仍可」（F4）与第 4 条手机侧（F1）
  D1 设计一致    N/A —— §1.1 写「外观：无」，本次无静止态布局/配色变化，也无设计件可对
  C8 模块边界    0 违规：Stage props 未变、无 reach-in、无多余导出

最重的一条：第 4 条验收（手机页面不可缩放）仍是「没法验」，而用户正是在 API 35 上拍到的这个问题。
修完回看：emulator-5556 交接后补第 4 条的数字与截图；右键接线补一条会红的断言。
```

F1(P1) `.docs/tasks/zoom-input.md` §2.8 第 4 行 / `index.html:6` | repro: emulator-5556（API 35）装本支 debug 包，`/dev/input/event1` 注入真实双指张开后读 `visualViewport.scale` 并截图 | 期望: 恒为 `1` 的数字 + 截图；meta 不生效则按 §1.2 停下报 lead | 实际: §2.8 自述「没法验」，设备在 theme-contrast 手上；桌面半边我复测过（`Ctrl+=`×3 + `Ctrl+滚轮`×5 → `devicePixelRatio 1.5→1.5`、`visualViewport.scale 1→1`） | 影响: 用户第 5 条问题在手机上是否消失没有证据，完成判据不成立。

F2(P1) `src/main.tsx:10` | repro: 删掉 `installContextMenuGuard(window);` 后跑 `npm test` | 期望: 至少一条测试红 | 实际: `Test Files 38 passed (38) / Tests 274 passed (274)` 全绿 | 影响: 以后任何一次 `main.tsx` 重构删掉这行，右键菜单静默回来，门禁不变红。§2.5 第 2 条已自述，按 C3 仍须补。

F3(P1) §2.8 第 5 行 / `.dsh-tmp/zoom-input/evidence/desktop-evidence.json` | repro: 读该 JSON 的 `contextmenu` 字段与 §2.8 对照 | 期望: 归档证据就是 §2.8 引用的那一次，且窗口截图与右键同一状态 | 实际: JSON 是 `{"fired":4,"prevented":2}`，§2.8 写 `{fired:1, prevented:1}`；`desktop-rightclick-window.png` 是空态（picker）画面，而右键是在结果态做的。我在当前 HEAD 上复测（CDP 右键 ×3 + 真窗口截图）：每次 1 个 `contextmenu`、冒泡相位 `defaultPrevented=true`、画面无菜单 —— 功能没问题，是留档证据撑不起声明 | 影响: 按 JSON 读会得出「两次右键没被拦」的相反结论。

F4(P1) `.docs/tasks/zoom-input.md` §1.1 第 6 条 / `src/lib/host-guards.ts:22` | repro: emulator-5554（本支设备）结果态行视图长按一段正文 | 期望: 一张长按选中/复制的截图，或 §2.8 写「未验收 + 原因」 | 实际: 两者都没有；`src/integration/results.test.tsx:112` 只断 `user-select` 样式，jsdom 也不跑 `main.tsx` 的守卫 | 影响: 全局 `contextmenu.preventDefault()` 正压在 Android 长按链路上，用户可能丢掉「长按选中复制」，而这是 §1.1 写着的需求（C7）。

F5(P2) §1.3 越界申报 / §2.1 改动清单 / §2.3 净行 | repro: `git diff --numstat f7ab7b3..HEAD`、`git diff --numstat HEAD~1 HEAD`、`git show --numstat c1ae068` | 期望: 文件数与净行按实际写，清单列全 | 实际: 实际改了 10 个代码文件（`index.html`、`src/main.tsx`、`Stage.tsx`、`Stage.test.tsx`、`ImageZoom.tsx`、`ImageZoom.test.tsx`、`src/lib/zoom.ts`、`zoom.test.ts`、`host-guards.ts`、`host-guards.test.ts`），申报写「文件数 8，未越过 8 文件阈值」；`Stage.test.tsx`（+8）不在 §2.1 清单里；§2.3 写「`git diff --numstat HEAD~1 HEAD` 逐文件相加：新增 570 / 删除 20 / 净 +550」，同一命令实测 84 / 29（570 / 21 是 `git show --numstat c1ae068` 的数） | 影响: 越界申报不实，lead 无法据此裁定。

F6(P2) `src/lib/zoom.test.ts:9-10` | repro: 把 `ZOOM_MAX` 改成 5，只有这两行红 | 期望: 断言行为（上限行为已由 `clampScale(9)===4` 覆盖），删掉这两行 | 实际: `expect(ZOOM_MIN).toBe(1)` / `expect(ZOOM_MAX).toBe(4)` 在断言常量字面量 | 影响: 无用户影响，属 C1「测常量」。

F7(P3) `src/components/ImageZoom.tsx:1` | repro: 桌面上用鼠标按住取景区拖 | 期望: 放大后能用鼠标平移 | 实际: 只挂了 touch 拖动，桌面只能滚轮缩放（锚点跟着指针，仍能看框线） | 影响: 2× 时想看的另一角要先缩小再重新放大；不在 §1.7 验收范围内，供用户裁定。

输入完整性：只收到 SKILL.md 路径 + 任务文档 + diff，没有实现说明之类的引导材料；scoped 到 `f7ab7b3..HEAD` 全量看过。

### 3.2 第 2 轮（同一审核者 `lead/reviewer-zoom`，2026-12-13T22:22，基线 `2259132`；增量 `0347284..HEAD`）

```
判定：需修
P0：0   P1：1   P2：2   P3：1（不打回）

已测（复审只跑受影响项 + 2 条新变异）：
  C1 验收对账    第 1–3、5、6 条仍成立；第 4 条仍「没法验」（F1 未闭合）
  C2 变异抽查    src/main.tsx:10 删除 → src/main.test.tsx 红（1 failed）；ZOOM_MAX 改 5 → 两条行为断言红（2 failed | 6 passed）；两次都 checkout 还原、git status --porcelain 为空
  C3 接线        通过：src/main.tsx:10 现由 src/main.test.tsx 钉住（上一轮 F2 关闭）
  C4 静默路径    增量无新分支
  C5 话术核对    §1.3 的 582 / 3 / 11 与 §2.3 口径我复算一致；§2.8 第 5 行的 {2,2} 与 desktop-rightclick.json 一致；§2.8 第 6 行与 §2.3 的 overlay 引用仍对不上（F9/F10）
  C6 复跑门禁    npx tsc --noEmit exit 0；npm test 39 passed / 275 passed
  C7 真机截图    desktop-rightclick-window.png 已是结果态且无菜单；desktop-text-selection.png 里行 01 确有选区；android-longpress-text.png 确无选区 UI（与对照实验一致）
  D1 设计一致    N/A（外观：无）
  C8 模块边界    增量无跨模块依赖；main.test.tsx 只 mock 入口的两个依赖，不 reach-in

最重的一条：第 4 条仍是「没法验」——现在只剩它一条挡着合并。
修完回看：交接后在同一台 API 35 上把第 4 条与长按选中一起判；§4.1 那句简写改成全路径后跑一次 --verify-refs。
```

上一轮 7 条的处理（逐条复验）：F2 关闭（删 src/main.tsx:10 → src/main.test.tsx 红，我实测）；F3 关闭（desktop-rightclick.json `{fired:2, prevented:2}`、窗口截图已是结果态、画面无菜单）；F4 关闭（桌面选区截图成立，Android 的对照实验把「守卫导致无法选中」排除，剩余部分已按「未验收 + 原因」写进 §2.8，与第 4 条同批设备复验）；F5 关闭（582 / 3 / 11 与我复算一致，§2.1 补齐两个文件）；F6 关闭（常量断言已删，ZOOM_MAX=5 现在会打红两条行为断言）；F7 按 owner 裁量记 §1.9，不打回。**F1 仍未闭合**，理由不变：没有 API 35 上的 `visualViewport.scale` 与截图，完成判据第 4 条无法成立。

F8(P2) `.docs/tasks/zoom-input.md` §4.1 闸门段 | repro: `pwsh -File <技能目录>/scripts/check-alignment.ps1 .docs/tasks/zoom-input.md --verify-refs` → 仍 exit 3，四行「引用指向不存在的文件」 | 期望: exit 0 | 实际: §3.1 里的四处简写我已按请求补成全路径（`src/lib/zoom.ts:33` / `src/components/ImageZoom.tsx:142` / `src/lib/host-guards.ts:22` / `src/main.tsx:10`）；剩下的命中来自 §4.1 自己那句「（四个只写文件名与行号、不带目录的 token 是简写）」。证据：把本文件复制到 `.dsh-tmp/zoom-input/review/doc-norefs.md`、只把这四个反引号 token 去掉 → `✓ 引用目标都存在`、exit 0；原文 → exit 3 | 影响: 闸门过不去，lead 合并前会被卡住。改那句（写全路径或去掉反引号 token）即可，我不改别人的段落。

F9(P2) `.docs/tasks/zoom-input.md` §2.8 第 6 行 | repro: `npm test` → `Tests 275 passed` | 期望: 引用当前门禁数字 | 实际: 「抽屉拖动与勾选回归由 `npm test` 覆盖（…，38 文件 274 条全绿）」，本轮加了 `src/main.test.tsx` 后是 39 文件 / 275 条 | 影响: 验收对照表里留了个旧数字，核表的人会以为门禁没重跑。

F10(P3) `.docs/tasks/zoom-input.md` §2.3 第 2 段 | repro: 读 `.docs/subagent-overlay.md` 门禁表第 1 行 | 期望: 引用与原文一致 | 实际: 写成「overlay 门禁表第 1 行的期望值（`Test Files 35 passed (35)` / `Tests 257 passed (257)`）」，overlay 原文是 `末行 Tests  13 passed (13)`；35 / 257 是 main 的当前基线 | 影响: 读者按 §2.3 去核 overlay 会核不到；建议改成「main 当前基线」并请 lead 更新 overlay 那一行。

### 3.3 第 3 轮（同一审核者 `lead/reviewer-zoom`，2026-12-13T22:58，基线 `2cc43e0`；增量 `2259132..HEAD`）

```
判定：需修
P0：0   P1：0   P2：1   P3：2（不打回）

已测（复审只跑受影响项 + 1 条新变异 + 1 条临时探针）：
  C1 验收对账    7 条（1–6、8）都有来源 / 判定方式 / 前提 / 拍板；第 4 条这轮补成「达成」，第 8 条有用户 22:3x 的扩范围原话
  C2 变异抽查    去掉 `el.addEventListener("mousedown", onMouseDown)` → 3 failed | 6 passed，正是 §2.2 声明的那三条
  C3 接线        通过：mousedown / mousemove / mouseup 三处接线都在组件内，去掉 mousedown 会红
  C4 静默路径    1× 时鼠标拖动无动作（§1.6 口径里写了）；但拖动之后 1× 上的第一次点击会被吞（F11）
  C5 话术核对    desktop-pan.json 的 1× / 2.0544× / 边界三组数与 §2.8 第 8 行一致；§2.8 第 6 行的条数又落后一轮（F12）
  C6 复跑门禁    npx tsc --noEmit exit 0；npm test 39 passed / 279 passed
  C7 真机截图    desktop-pan-1x / zoomed / boundary 三张都在（我看过 zoomed：图片右移、左缘被裁，与 x=+120 一致）；p35-control-zoomed.png 确是 5× 的对照页
  D1 设计一致    N/A（外观：无；平移是运行期变换，没新增控件）
  C8 模块边界    panStep 被手指与鼠标两条路径共用，边界规则仍只有 clampView 一份；无新导出、无 reach-in

最重的一条：鼠标拖动之后的「吞掉这次点击」标记在 1× 上清不掉，用户在 1× 上第一次点框线没反应（F11）。
修完回看：F11 修好后重跑 src/components/ImageZoom.test.tsx；§2.8 的两个小账顺手改掉。
```

上一轮 F1 / F8 / F9 / F10：

- **F1 关闭**：第 4 条现在「达成」。§2.8 第 4 行的写法站得住——应用页在结果列表上（那一带没有 `touch-action: none`）捏合同样 `1 → 1`，同一台 WebView 换成 permissive meta 就到 `5×`，所以「touch-action / 右键守卫」这些别的解释都排掉了；注入方式从 `sendevent` 换到 CDP `Input.dispatchTouchEvent` 并给了假阴性的对照，可信。
- **F8 关闭**：§3.2 那条里最后四个简写 token 我已改成描述，`--verify-refs` 现在 `✓ 引用完整：8 条要求全部可追溯` / `✓ 引用目标都存在`、exit 0。
- **F9 关闭**（数字随后又落后一轮，见 F12）。
- **F10 关闭**：`3df96ce` 上 overlay 那行确为 `Test Files 35 / Tests 257`，本 worktree 里还是旧的 `13 passed`，§2.3 的写法与事实一致。

F11(P2) `src/components/ImageZoom.tsx:135`（`onMouseDown` 的 1× 提前 return）与 `src/components/ImageZoom.tsx:153`（`onMouseUp` 的 `if (!mouseRef.current) return;`）| repro: 在 `src/components/ImageZoom.test.tsx` 末尾临时加一条用例（我跑完已 `git checkout --` 还原）：`fireEvent.wheel(root, { deltaY: -240, clientX: 50, clientY: 50 })` 放大 → 用该文件已有的 `drag(root, { x: 60, y: 50 }, { x: 20, y: 30 })`（mousedown 在取景区、mousemove / mouseup 在 document，等价于松手落在取景区外、浏览器不会在取景区内合成 click）→ 滚回 `data-zoom-scale = 1` → `await userEvent.click(content)` | 期望: `onClick` 调用 1 次 | 实际: 0 次（`1 failed \| 9 skipped`）。原因：`swallowRef` 只在 `onMouseUp` 里重算（`src/components/ImageZoom.tsx:156`），而 1× 时 `onMouseDown` 与 `onMouseUp` 都提前 return；触摸那条路径每次 `touchend` 都会重算，鼠标这条不会 | 影响: 放大拖动、松手落在取景区外、再缩回 1× 之后，第一次点框线没反应，要点第二下。修法：把重算挪到与倍数无关的位置（`mousedown` 一进来就 `movedRef.current = 0`，`mouseup` 无论是否在拖都按 `movedRef` 重算），或在倍数变化时清掉这个标记。

F12(P3) `.docs/tasks/zoom-input.md` §2.8 第 6 行（第 279 行）与第 280 行 | repro: `npm test` → `Tests 279 passed`；看 279–281 行 | 期望: 数字与门禁一致，第 8 行与 1–6 在同一张表里 | 实际: 第 6 行写「39 文件 275 条全绿」，本轮加了 4 条鼠标用例后是 279；第 280 行多了一个空行，第 8 条会被渲染成另一张表 | 影响: 核表的人会以为门禁没重跑；不影响验收结论。建议数字改成 279（或只写「39 文件全绿」），删掉那行空行。

F13(P3) `.docs/tasks/zoom-input.md` §0 / §1.1 / §1.7 | repro: 读 §0 与 §1.1 新增那条 | 期望: 扩范围的原话能从 §0 引出来 | 实际: 原话只出现在 §1.1 / §1.7 的引用里，时间写「2026-12-13T22:3x」；§0 没有这条，也没像 21:1x 那几条那样注明「lead 原样转达」 | 影响: 追溯链少一环。建议 lead 把这条原话补进 §0、时间写准。

遗留（不打回，P3）：真机「手指长按选中 OCR 文本」仍无证据——两台模拟器（WebView 69 / 124）上用注入长按都复现不出，绕过守卫结果完全相同，说明不是本支引入；需要真机手指长按一次，建议 §5 记成「用户真机自验」。

### 3.4 第 4 轮（同一审核者 `lead/reviewer-zoom`，2026-12-13T23:08，基线 `107b10c`；增量 `2cc43e0..HEAD`）

```
判定：可合并
P0：0   P1：0   P2：0   P3：2（不打回）

已测（复审只跑受影响项 + 1 条变异 + 2 条临时探针 + 1 次真机复核）：
  C1 验收对账    7 条（1–7）来源 / 判定方式 / 前提 / 拍板齐全；编号 8→7 只改标签、判据原文未动，用户 22:3x 批的文字不变
  C2 变异抽查    把 `if (!mouseRef.current) return;` 加回 `onMouseUp` → 红「放大后拖动、再缩回 1× 后…」（1 failed | 9 passed）；基线 10 passed
  C3 接线        通过：mousedown / mousemove / mouseup 与 panStep 的接线都有用例钉住
  C4 静默路径    修完后 1× 与放大态的点击都不会被上一次拖动吃掉（另跑了两条探针确认）
  C5 话术核对    §2.3 的 39 / 280 与门禁一致；§2.8 第 6 行的条数又落后 1 条（P3-1）；§2.3 净行段仍写「第 8 条」（P3-2）
  C6 复跑门禁    npx tsc --noEmit exit 0；npm test 39 passed / 280 passed
  C7 真机截图    我补了一次「桌面包 4× 时真实点击框线」：`selectedBox {count:1, border:rgb(211,47,47), width:2px}`，截图 `.dsh-tmp/zoom-input/review/click-2x.png`——§2.8 第 6 行那张截图早于 mouse 三件套，这条现在补上了
  D1 设计一致    N/A（外观：无）
  C8 模块边界    本轮只在 ImageZoom 内改动，无新导出、无 reach-in
```

**F11 关闭**：修法与上一轮给的方向一致（`onMouseDown` 一进来清 `movedRef`、`onMouseUp` 去掉提前 return 无条件重算 `swallowRef`），repro 也固化成了常驻用例。我按反向变异确认它真守着这条：把 `if (!mouseRef.current) return;` 加回去 → 恰好红那一条（`1 failed \| 9 passed`），基线 `10 passed`。

另外两条临时探针（跑完都 `git checkout --` 还原，未进提交）：

- 2× 上一次完整点击（mousedown + mouseup + click）仍然生效（jsdom，`1 passed`）——修复没有把放大态的点击一起吞掉。
- 桌面包真机复核：粘贴样张 → 切「行」视图 → 滚轮到 4× → CDP 真实 `mousePressed → mouseReleased` 点一条行框 → `selectedBox {count:1, border:rgb(211,47,47), width:2px}`（截图见 C7）。第 3 轮 mouse 三件套落地后，「放大态点击是否还被拦」一直没有当前代码的证据，这条补上了。

P3 遗留（不打回）：

- **P3-1** `.docs/tasks/zoom-input.md` §2.8 第 6 行（第 282 行）写「39 文件 279 条」，本轮加了 1 条用例后是 280。建议以后只写「39 文件全绿」，别再跟条数——这个数已经改过三次。
- **P3-2** `.docs/tasks/zoom-input.md` §2.3 净行段（第 223 行）还写「含第 8 条平移」，编号已改 7。

两条口径备忘：① §3.3 里的「第 8 条」是第 3 轮当时的事实，属历史记录，不回头改；本轮起以 1–7 为准。② §0 缺扩范围原话是 lead 的段落，owner 已请他补——不影响本支能否合并，但 §5 收尾时最好补上，否则追到用户原话这一段只有 §1 的二手引用。真机「手指长按选中」仍待用户在真机上手动确认（两台模拟器注入都不出选区、绕过守卫结果相同，不是本支引入）。

结论：P0 / P1 / P2 全为 0，7 条验收全部达成，门禁与变异都过得去，**可以合并**。合并后请在主干按 §5 更新 overlay 门禁表基线（本支 39 文件 / 280 条）。

---

## §4 修复记录

### 4.1 第 1 轮（回应 §3.1）

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F1(P1) 第 4 条验收没法验 | 未改判定方式（§1.7 第 4 条不在 owner 权限内改动）。桌面半边证据补齐（`Ctrl+=`×3 + `Ctrl+滚轮`×5 → `dpr 1.5→1.5`、`vv 1→1`，与审核者复测一致）；手机半边仍缺 API 35 设备。已报 lead 请求 `emulator-5556` 交接，交接后同一串命令补数字与截图。**这属于设备阻塞，不是实现缺口**，按用户 21:1x「如果不行再说」的原话，meta 是否在 API 35 生效也必须在那台机器上判定 | 交接后现场跑 | — |
| F2(P1) 右键接线无测试 | 新增 `src/main.test.tsx`：mock 掉 `App` 与 `lib/compat`，`await import("./main")` 后派发 `contextmenu`，断言 `defaultPrevented === true` | `src/main.test.tsx`（1 条） | 删掉 `src/main.tsx:10` 的 `installContextMenuGuard(window);` → 红「挂载时装上右键守卫：右键事件被取消，浏览器菜单不会弹」（`1 failed`） |
| F3(P1) 右键证据自相矛盾 | 在结果态重跑一次干净留档：`evidence/desktop-rightclick.json`（`{fired:2, prevented:2}`，每个事件都被取消）、`evidence/desktop-rightclick-window.png`（与右键同一时刻的真窗口截图，画面是识别结果、无菜单）、`evidence/desktop-after-rightclick.png`。§2.8 第 5 行改成引用这三份。第一轮 `fired:4/prevented:2` 是两条历史计数器叠在一起（旧脚本在捕获相位也装了一个），已作废 | — | — |
| F4(P1) 长按选中无证据 | 补了三条实测（§2.8 补充块）：桌面拖动选中成立（`getSelection()` = 「第一章总则」，截图 `desktop-text-selection.png`）；Android 注入长按不产生选区（`getSelection()` 空、无选区 UI）；**对照实验**把 `contextmenu` 在捕获相位截住（守卫收不到）后同一手势结果完全相同 → 与本支守卫无关。已在 §2.6 记为「本机注入路径不触发原生长按选区，真机待验」 | — | — |
| F5(P2) 越界申报不实 | §1.3 改为「文件数 11、净行 +579（新增 582 / 删除 3）」并写明用的命令；§2.1 补上 `Stage.test.tsx`（+8）与 `main.test.tsx`（新增 24）；§2.3 净行口径改成 `git diff --numstat $(git merge-base main HEAD) -- . ':!.docs'`，并注明第一轮那个 570/20 是 `c1ae068` 单提交的数 | — | — |
| F6(P2) 断言常量 | `src/lib/zoom.test.ts` 删掉 `expect(ZOOM_MIN).toBe(1)` 与 `expect(ZOOM_MAX).toBe(4)` 两行；常量只作为参数出现在行为断言里。顺手把「越过上限时按 4× 算」的 `expect(view.scale).toBe(ZOOM_MAX)` 也改成字面量 `toBe(4)`——用常量当断言右值等于自己证自己（改常量时那条不会红），清理后同步删掉 `ZOOM_MAX` / `ZOOM_MIN` 两个导入 | `src/lib/zoom.test.ts`（8 条仍在） | 改 `ZOOM_MAX = 5`：红「夹在 1× 与 4× 之间」（`clampScale(9)` 得到 5）与「越过上限时按 4× 算」（`scale` 得到 5）两条行为断言 |
| F7(P3) 桌面无鼠标拖动平移 | 不做，理由：滚轮缩放以指针为锚点，已经能把想看的位置移到视野内；「鼠标拖动平移」不在 §1.7 任何一条指标里，按「验收指标之外的功能先报后做」的规矩，已记入 §1.9 备选，等用户裁定 | — | — |

复跑（修完）：`npx tsc --noEmit` exit 0；`npm test` → `Test Files 39 passed (39)` / `Tests 275 passed (275)`。

闸门：`check-alignment.ps1 .docs/tasks/zoom-input.md` → exit 0（✓ 引用完整：7 条要求全部可追溯）。带 `--verify-refs` 时第一轮曾 exit 3：命中来自第 1 轮 §3.1 与本节早先那句话里的简写路径（只写文件名与行号、不带目录）。§3.1 已由审核者在第 2 轮补成全路径，本节这句也改掉了。重跑仍 exit 3，但命中已只剩 §3.2 的 F8 条目——它原文引用了本节旧句里的四个简写反引号 token（审核者的段落，owner 不改）。验证：把本文件复制到 `.dsh-tmp/zoom-input/review/doc-norefs2.md`、只删掉 §3.2 那四个旧 token → `✓ 引用目标都存在` exit 0；原文 → exit 3。已把「请在第 3 轮顺手删掉那四个引用」写进复审请求。


---

### 4.2 第 2 轮（回应 §3.2）

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F1(P1) 第 4 条验收未闭合 | **已闭合**：lead 在 `theme-contrast` 合完后把 `emulator-5556` 交接给我，装上本支 debug 包后补测（详见 §2.8 第 4 行）。关键是用 CDP `Input.dispatchTouchEvent` 注入双指——`sendevent` 注入在这台机上驱动不了 WebView 的页面捏合（对照页也不缩放，属假阴性），换 CDP 后才拿到阳性对照 | 交接后现场跑 | 同一 WebView 上的配对实验：permissive meta → `visualViewport.scale 1→5`；应用那一行 meta → `1→1`。注入方式本身有效（5 倍那次就是它做的） |
| F8(P2) `--verify-refs` exit 3 | 改掉 §4.1 闸门段里那句简写；§3.1 的四处简写已由审核者自己补成全路径。现在剩余命中只剩 §3.2 的 F8 条目——它原文引用了本文件旧句里的四个简写 token，是审核者的段落，owner 不改；已在复审请求里请它第 3 轮删掉那四个引用 | — | 复现：本文件复制到 `.dsh-tmp/zoom-input/review/doc-norefs2.md`、只删 §3.2 那四个旧 token → `✓ 引用目标都存在` exit 0；原文 exit 3 |
| F9(P2) §2.8 第 6 行数字陈旧 | 「38 文件 274 条」改成「39 文件 275 条」 | — | 与 `npm test` 末行一致 |
| F10(P3) overlay 期望值口径 | §2.3 改成「**main 上** overlay 门禁表第 1 行（lead 在 main 的 `3df96ce` 修正为 35/257；本 worktree 里还是旧值 `Tests 13 passed (13)`，合并时以 main 为准）」，并请 lead 更新 overlay | — | `Select-String .docs/subagent-overlay.md -Pattern '前端单测'` → 本 worktree 确为旧值 |
### 4.3 第 3 轮（回应 §3.3）

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F11(P2) 鼠标拖动后的「吞点击」标记在 1× 上清不掉 | 按审核者给的修法改 `src/components/ImageZoom.tsx`：`onMouseDown` 一进来就 `movedRef.current = 0`（不再等放大分支），`onMouseUp` 去掉提前 return、无条件按本次位移重算 `swallowRef`。这样「松手落在取景区外、浏览器不补 click」也不会把标记留到下一次 | `src/components/ImageZoom.test.tsx`「放大后拖动、再缩回 1× 后，第一次点框线仍然生效」 | 修复前该用例红（`1 failed \| 9 passed`，与审核者复现一致）；修复后 10 条全绿 |
| P3-1 §2.8 第 6 行条数陈旧 + 第 280 行空行把第 7 条切出表格 | 条数改成 `39 文件 279 条`（当时值）；删掉那行空行，平移那条现在与 1–6 同表；同时按 lead 2026-12-13T22:5x 的要求把平移那条的编号 8 → **7**，§1.7 与 §2.8 编号连续 1–7，两处各加一句编号来源说明 | — | 表格行数 7 行、编号集合 {1..7}；`--verify-refs` exit 0 |
| P3-2 §0 缺扩范围原话 | **不改**：§0 是 lead 的段落，owner 只读。已在给 lead 的报告里点名请他补（时间戳建议按他转达的那句写全）。 | — | — |
| 遗留（不打回）真机长按选中待验 | 接受：两台模拟器（WebView 69 / 124）注入长按都不出选区、绕过守卫结果相同，非本支引入。建议 §5 记「真机手指长按选中由用户自验」。 | — | — |
### 4.4 第 4 轮（回应 §3.4，判定：可合并）

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F11 关闭确认 | 审核者反向变异（把 `if (!mouseRef.current) return;` 加回 `onMouseUp`）→ 恰好红「放大后拖动、再缩回 1× 后…」，证明固化的 repro 真守着这条 | `src/components/ImageZoom.test.tsx`（10 条） | `1 failed \| 9 passed`（加回旧逻辑）↔ `10 passed`（当前） |
| P3-1 §2.8 第 6 行条数反复过期 | 不再写死条数：改成「`npm test` 39 文件全绿；条数以门禁输出为准，见 §2.3」 | — | — |
| P3-2 §2.3 净行段仍写「第 8 条」 | 改成「第 7 条」 | — | — |
| §3.3 两处「第 8 条」 | **不改**：那是第 3 轮当时的事实记录，属历史；本轮起以 1–7 为准 | — | — |

本节两处 P3 只有文档字面改动，代码零改动；改完复跑 `npx tsc --noEmit` exit 0、`npm test` 39 文件 280 条全绿、`check-alignment --verify-refs` exit 0。
## §5 收尾

- 闸口记录：G0 建档 `b7e7780` → §1 与 6 条验收 `ef689c8`（闸门 exit 0）→ 用户 21:1x 指认「手机双指可缩放整页、右键边界对的」并撤回原生方案改走 meta（`index.html`）→ 用户 21:0x「批准那6条验收」→ G2 `0347284` → 第 1 轮审核 P1×4/P2×2/P3×1 → 用户 22:3x「这个确实忘了，扩范围，增加平移」→ 第 7 条验收草案 `9253b4e` → 用户 22:3x「批准验收标准」→ `2cc43e0`（平移 + 第 4 条 API 35 实测）→ 第 2/3/4 轮 → 编号连续化与 F11 修复 `d466f98` → §0 补录 `37ff21b` → 第 4 轮判**可合并**。
- 裁定：① 用户 21:1x 撤回 owner 的 `MainActivity.kt` 原生 `WebSettings` 方案，改为 meta viewport（`index.html`），**热区改动撤销、`MainActivity.kt` diff 为空**；② 用户 22:3x 扩范围增加桌面鼠标拖动平移，单列为第 7 条（原编号 8，lead 按要求改为连续编号，判据原文未改）；③ 用户 21:1x 认可右键口径（不弹浏览器菜单、语料仍可选可复制）。
- 合并：`b77c4d4`（`--no-ff`，`src/components/Stage.tsx` 自动合并、无冲突），`Review: lead/reviewer-zoom@2026-12-13T22:05+08:00`
- 合并后门禁（主干实测）：`npm test` 39 files / **296 tests passed**、`npx tsc --noEmit` exit 0、`npx playwright test` **2 passed**、`cargo test --manifest-path src-tauri/Cargo.toml --test merge -j 1` **2 passed**。全绿。
- 验收：**7/7 达成**（§2.8 七行逐行「达成」：双指 1→2、滚轮 2.0544、框线误差 ≤0.01px、页面 scale 恒 1 且有阳性对照 1→5、右键 prevented 2/2、交互回归 280 条、平移 120px / 边界 148.098）。
- 清理：worktree `git status --porcelain` 为空、无 junction → `git worktree remove F:\programing\ocr2_wt\zoom-input` → `git branch -d task/zoom-input`（was `37ff21b`）。`git worktree list`：

```
F:/programing/ocr2                b77c4d4 [main]
F:/programing/ocr2_wt/icon-plate  9d8ae10 [task/icon-plate]
```

- 遗留：① **真机手指长按选中 OCR 文本未验**——两台模拟器的注入路径都复现不出（绕过守卫结果相同，非本支引入），记「待用户真机自验」；② 双指手势与抽屉下拉共用 document 触摸，真实误触概率低但未被测试覆盖（owner 自审 §2.5 最薄弱处）；③ 桌面没有缩放后的快捷复位操作，不在本轮范围。

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：<G2 第 3 步 / G3 待复审>
已批：<设计锁 hash 与批准时间>
未做：<下一步动作，一条命令>
勿动：<本任务禁区>
文档：.docs/tasks/zoom-input.md §0–§5
```
