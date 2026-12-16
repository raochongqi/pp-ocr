# 任务文档：zoom-rerender

状态：进行中
分支：`task/zoom-rerender`
worktree：`F:/programing/ocr2_wt/zoom-rerender`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：zoom-rerender」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-12-16T10:39）：
「/subagent-driven-dev @F:\programing\ocr2\.docs\STATUS.md 增加两个任务：1.发现bug:图片区的图片会被缩放，这时候再放大就会失真，说明放大的时候不是真的重渲染图片。2.竖屏情况下60px就会关闭结果窗口，用户反馈难用，改为3档：1/3，2/3，屏幕底部才关闭」

本任务范围＝原话第 1 条（图片区放大后失真）。

作品件：无（用户口头描述）

完成判据：「原话第 1 条所述 bug：图片区的图片放大后不再失真（用户原话『说明放大的时候不是真的重渲染图片』）」——具体怎么判定由 owner 在 §1.7 提出、用户拍板。

环境事实（lead 2026-12-16T10:4x 实测，不是需求）：
- 主干 main = `31d0518`。
- `adb devices -l` 现在没有任何设备（真机与模拟器均未连接）；要设备验证需先找用户。
```

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 改的是用户可见的渲染结果（取景区放大后的清晰度），要在设备上按用户的真实操作复验；只动 1 个源文件 + 1 个测试文件，无新依赖、无接口变化、无新外观决策，不到 T3。跳过：I0 调研者（自己读代码 + 探针实验，见 1.2）、G1 外观变体与设计锁（外观：无，无未决设计决策）。

目标：在取景区把图片放大后，看到的是按放大后尺寸从原图重新取样的画面，而不是把适配态那张小图拉伸出来的糊图；放大倍数、平移、框线对齐与点击勾选都照旧。

### 1.1 需求

- 放大取景区的图片时，必须按放大后的目标尺寸从原图重新渲染（重新光栅化/取样）；不得把 1× 适配时那张低位图拉伸放大导致失真。 [→ 用户原话 2026-12-16T10:39]
- 只修「放大后失真」这一件事：既有缩放交互不变——倍数 1×–4×、双指/滚轮以锚点缩放、放大后拖动平移、框线与图片同一坐标系、放大后单击框线仍勾选。 [→ 设计稿 §2.2 + 已批 zoom-input §1.7 第 1–3、6–7 条]
- 静止的 1× 图片态仍按设计稿等比适配：缩放比 = min(可用宽/图宽, 可用高/图高, 1)，不放大，居中，四周 16 内边距；框线坐标与图片同一坐标系。 [→ 设计稿 §2.2]

外观：无

本任务不改布局、配色、控件或静止态外观（只改缩放层的合成/光栅方式）；静态取景区沿用已批 `ui-design-spec`，缩放交互沿用已批 `zoom-input`——沿用，不推翻。

### 1.2 事实核对

- 现状：`src/components/ImageZoom.tsx:210-219` 的 `zoom-inner` 用内联 `style` 写 `transform: translate(x,y) scale(s)`，同时 `sx` 带 `willChange: "transform"`（第 218 行）。`src/components/Stage.tsx:145-159` 按适配尺寸算 `w`/`h` 并把 `img` 固定为 `width: w, height: h`，再包进 `ImageZoom`；`src/App.tsx:305-306` 的 `image` 就是原图 data URL（`src/App.tsx:378` 取图），不是缩略图。
- 模拟器实测（设备 emulator-5554，lead 分配本支；Android 8.0 / API 26 / WebView 69.0.3497.100，1080×2400，密度 420 → CSS 视口 412×915、dpr 2.625；emulator-5556 归 drawer-snap，未碰）：修前 debug 包（HEAD 471b6e6，`npx tauri android build --debug --target x86_64 --apk` exit 0）识别 3000×4000 测试图用时 5.29 s，结果态 `stage` 矩形 [0,72,412,233]、1× 时 `img` 矩形 [130.5,88,151,201]；CDP 在取景区派发滚轮放大到 `data-zoom-scale=4` 后 `zoom-inner` computed `willChange = transform`、`img` 矩形 [-96,-212,604,804]；`adb exec-out screencap -p` 截图，棋盘格区域（x 330–750，y 192–798）量得 std 20.7、相邻像素梯度 p99 38、中间灰度占比 99.3% → 细棋盘格糊成一片灰（`.dsh-tmp/zoom-rerender/evidence/baseline-4x.png` 待归档自 `exp/app-baseline-4x.png`）。
- 同设备 Chrome 69 探针页（`.dsh-tmp/zoom-rerender/exp/test.html`：412 宽取景区 + 同样的 1×→4× `translate+scale` 结构，4× 截图取景框内棋盘格区域）：`will-change: transform` 时 std 50.1、梯度 16.79、中间灰度 85.1%；去掉 `will-change` 后 std 113.4、梯度 29.33、中间灰度 18.8%；按 4× 真实排版（`width/height` 放大 4 倍）参照 std 113.4、梯度 29.43、中间灰度 18.1% → 去掉 `will-change` 与「按目标尺寸重排」的清晰度一致，元凶是合成层按 1× 光栅化后拉伸。
- 现代 Chromium 对照（桌面 Playwright 系统 Chrome，视口 412×915 / dpr 2.625、取景区强制 412×233 与 App 同几何）：`will-change: transform` 的 4× 截图 std 109.5，去掉后 106.5、按 4× 排版参照 106.3 —— 现代 Chromium 自己会重光栅化，修前修后都清晰；去掉 `will-change` 不会让它变差。这条不单列为验收项（修前不红）。
- 构建环境：本 worktree 按 overlay 从主仓已有副本补齐 gitignored 的 `src-tauri/resources/models`、`src-tauri/icons`、`res/mipmap-*`、`jniLibs/x86_64/libonnxruntime.so`（`.gitignore` 已覆盖，不进提交）；`npx tauri android build --debug --target x86_64 --apk` exit 0。构建后 `git status --porcelain` 只剩 ` M src-tauri/gen/android/gradlew`（构建副作用，提交前还原）。
- 既有测试基线：`npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/lib/zoom.test.ts` → `Test Files 3 passed (3)` / `Tests 30 passed (30)`，exit 0；jsdom 不做光栅化，30 条全绿也拦不住这个 bug。
- 已批设计核对：`Select-String .docs/design/*/DESIGN.lock -Pattern 'zoom|Stage|ImageZoom'` 无命中；`.docs/design/ui-design-spec/spec.md:109-110` 只规定静态适配与框线坐标系（沿用）。缩放层的光栅化方式没有设计锁。

### 1.3 范围

- 文件所有权：
  - `src/components/ImageZoom.tsx`（唯一实现改动，1 处样式）
  - `src/components/ImageZoom.test.tsx`（新增 1 条回归测试）
  - `.docs/tasks/zoom-rerender.md`（任务文档 §1/§2/§4）
  - `.dsh-tmp/zoom-rerender/**`（证据与临时脚本，不入 git）
- 禁止触碰：`src/components/Stage.tsx`、`src/lib/zoom.ts`、`src/lib/zoom.test.ts`、`src/components/Stage.test.tsx`、`src-tauri/**`（含 `src-tauri/gen/android/**` 手改源文件）、`.docs/design/**`、`.docs/tasks/` 下其它任务文档、`.docs/STATUS.md`、`.docs/subagent-overlay.md`。
- 预计时长：90 分钟（止损基线）
- 影响面：无接口变化；无新增/删除导出；不触发重构条件；无落盘格式变化。历史已批：沿用 `ui-design-spec`（取景区 §2.2）与 `zoom-input`（缩放交互），不推翻。

### 1.4 结构动作（宏观）

选中：**已有接口吸收** —— `ImageZoom` 的 props（`contentW/contentH/viewportW/viewportH/children`）与 `src/lib/zoom.ts` 的数值规则已经能表达正确的缩放；缺陷只在 zoom-inner 的样式把这一层锁成了按 1× 光栅化的合成层，调用方 `Stage` 不需要动。

- 缝在哪：`src/components/ImageZoom.tsx:218` 的 `sx={{ flex: "0 0 auto", willChange: "transform" }}`——缩放状态到 DOM 样式的唯一出口，下次图层/清晰度问题先看这里。
- 公开符号怎么变：无。导出仍为 `ImageZoom`、`ImageZoomProps`；`src/lib/zoom.ts` 不动；调用点 0 处改动。
- 不建：不适用（不是一次性止血）。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 先加一条红测试：放大后 `zoom-inner` 的 computed `willChange` 不得是 `transform`（不许把缩放层锁成固定光栅的合成层） | `src/components/ImageZoom.test.tsx` | — |
| 2 | 删掉 `zoom-inner` 的 `willChange: "transform"`；在原位置留一句为什么不能加回来的注释 | `src/components/ImageZoom.tsx:218` | 1 |
| 3 | 跑受影响测试 + 类型：`npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/lib/zoom.test.ts`、`npx tsc --noEmit` | —（验证） | 2 |
| 4 | 重编 debug 包（`npx tauri android build --debug --target x86_64 --apk`）装 emulator-5554，重跑放大到 4× 的探针、截图并量指标；对照修前截图 | `.dsh-tmp/zoom-rerender/**` | 2 |

### 1.6 容易错忘漏的地方（≥3）

- **改完 JS 忘了重编/重装 APK**：设备上跑的仍是修前包 → 截图会是「修前」的证据。每次改完重跑 `npx tauri android build --debug --target x86_64 --apk` + `adb install -r`，装后确认 `dumpsys package com.ppocr.shell` 的 `lastUpdateTime` 并读 `getComputedStyle(zoom-inner).willChange`（应为 `auto`）。
- **把 jsdom 当清晰度证据**：jsdom 不排版也不光栅化，只能守住样式回归（`willChange` 断言）；清晰度必须在设备截图上量（同一张图、同一视口、同一区域，修前/修后对比）。
- **滚轮事件同步连发只生效一次**：`ImageZoom` 的 `onWheel` 读 `viewRef.current.scale`，后者在 effect 里才更新；同步 for 循环派发 8 次只到 1.3499×（实测）。设备探针必须 120 ms 间隔派发，并断言最终 `data-zoom-scale` 等于 4。
- **结果态的取景区很小**：412×233 CSS px，1× 的图只有 151×201；4× 时可见的只是原图中间一条（约 x 477–2523、y 1412–2572）。清晰度测试图的细纹（6 px 棋盘格）必须落在原图中心，否则截到空白会误判为「糊」。
- **别引入别的强制合成属性**：`translateZ(0)`、`backface-visibility: hidden` 等同样会把图层固定成合成层，不能拿来替代 `will-change`；也不要给 `img` 加 `image-rendering` 之类的局部补丁。
- **构建副作用**：`tauri android build` 会把 `src-tauri/gen/android/gradlew` 改脏（`git status` 的 ` M`），提交前 `git checkout -- src-tauri/gen/android/gradlew` 还原；按 overlay 从主仓补的 models/icons/mipmap/jniLibs 是 gitignored 本地件，不进提交。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 取景区放大后按放大后的目标尺寸重新渲染原图、不再是把 1× 图拉伸：4× 时 6px 棋盘格细纹清晰可辨——截图棋盘格区域 亮度标准差 ≥ 80、相邻像素梯度 p99 ≥ 150、中间灰度像素占比 ≤ 40%（修前实测 20.7 / 38 / 99.3%） | [→ 用户原话 2026-12-16T10:39] | emulator-5554 装本支 debug 包 → 识别 3000×4000 棋盘格测试图 → 在取景区以 120 ms 间隔派发滚轮事件放大到 `data-zoom-scale=4` → `adb exec-out screencap -p` 截屏 → 脚本量截图区域 x 330–750、y 192–798 的 std / 梯度 p99 / 中间灰度占比，并贴出修前、修后两张原图 | emulator-5554（Android 8.0 / WebView 69，1080×2400，dpr 2.625）竖屏结果态；测试图 `.dsh-tmp/zoom-rerender/exp/test.png`；探针脚本 `.dsh-tmp/zoom-rerender/exp/*`（过程产物） | 用户 2026-12-16T11:27（「zoom-render批准，算验收」） |
| 2 | 既有缩放交互与适配不回归：1×–4× 的滚轮/捏合缩放、放大后拖动平移、框线与图片同缩放同对齐、放大后单击框线仍勾选；静止 1× 仍按设计稿等比适配 | [→ 设计稿 §2.2 + 已批 zoom-input §1.7 第 1–3、6–7 条] | `npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/lib/zoom.test.ts` 全绿、`npx tsc --noEmit` exit 0；emulator-5554 4× 截图里框线仍贴图片同边、放大后点一条行框变红（截图） | 同 1 | 用户 2026-12-16T11:27（「zoom-render批准，算验收」） |

### 1.8 参考与交付

- 参考文档：`src/components/ImageZoom.tsx` / `src/components/ImageZoom.test.tsx`（要改的实现与测试）；`src/components/Stage.tsx:140-160`（适配尺寸与 img 的固定宽高）；`.docs/tasks/zoom-input.md`（已批的缩放交互与既有测试）；`.docs/subagent-overlay.md`（门禁命令、模拟器/构建事实）；`.docs/design/ui-design-spec/spec.md:103-114`（§2.2 静态适配）。
- 交付物：代码（`src/components/ImageZoom.tsx` 删 `will-change` + 注释；`src/components/ImageZoom.test.tsx` 新增 1 条）、任务文档 §1/§2/§4、`.dsh-tmp/zoom-rerender/evidence/` 下修前/修后截图与指标输出。无设计稿变更、不派看图助手。


## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| `src/components/ImageZoom.tsx:218-220` | zoom-inner 的 `sx` 删掉 `willChange: "transform"`（并在原地留下不能加回来的注释）：不再把缩放层锁成按 1× 光栅化的合成层，放大时浏览器按当前倍数重新光栅化、从原图取样。唯一一处实现改动。 |
| `src/components/ImageZoom.test.tsx:42-48` | 新增 1 条回归测试「放大后内层不带 will-change: transform，不把缩放层锁成 1× 光栅」。 |
| `.docs/tasks/zoom-rerender.md` | §1 任务书与规划（含用户 2026-12-16T11:27 的批准）、§2 编写结果、§4。 |

（代码改动只有 `src/components/ImageZoom.tsx` 与 `src/components/ImageZoom.test.tsx` 两个文件；另一个 tracked 变动是本任务文档。）

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `src/components/ImageZoom.test.tsx:42`「放大后内层不带 will-change: transform，不把缩放层锁成 1× 光栅」 | 放大后 zoom-inner 的 computed `willChange` 不得是 `transform`——即不许把缩放层锁成按 1× 光栅化的合成层。jsdom 不做光栅化，清晰度本身由 §2.8 #1 的设备截图量；这条只守住「代码层不要再次引入」 | **修前（红）**：`npx vitest run src/components/ImageZoom.test.tsx` → `Tests  1 failed | 10 passed (11)`，`AssertionError: expected 'transform' not to be 'transform' // Object.is equality`，失败在 `src/components/ImageZoom.test.tsx:47`。**修后（绿）**：同一命令 `Tests  11 passed (11)`。**再加回变异**：把 `src/components/ImageZoom.tsx:220` 的 `sx` 临时改回 `{ flex: "0 0 auto", willChange: "transform" }` → 同一用例红（`1 failed`，同一断言），删回后 `11 passed` |

### 2.3 门禁输出

```
$ npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/lib/zoom.test.ts
 ✓ src/lib/zoom.test.ts (8 tests)
 ✓ src/components/Stage.test.tsx (12 tests)
 ✓ src/components/ImageZoom.test.tsx (11 tests)
 Test Files  3 passed (3)
      Tests  31 passed (31)
VITEST_EXIT=0

$ npx tsc --noEmit
（无输出）
TSC_EXIT=0

$ pwsh -NoProfile -File C:/Users/1/.agents/skills/subagent-driven-dev/scripts/check-alignment.ps1 .docs/tasks/zoom-rerender.md --verify-refs
✓ 引用完整：3 条要求全部可追溯
✓ 引用目标都存在
EXIT=0
```

只跑了受影响的 3 个测试文件（T2 owner 规矩：全量 `npm test` 留给 lead 在合并后跑）。

### 2.4 设计一致性（有设计稿时）

不适用：§1.1 声明「外观：无」，本次不改布局、配色、控件或静止态设计，没有设计稿/DESIGN.lock，也不派看图助手。设备截图（同一张图、同一视口、同一取景区）供审核者直接打开看：
- 修前 4×：`F:/programing/ocr2_wt/zoom-rerender/.dsh-tmp/zoom-rerender/evidence/baseline-4x.png`（截取段 `baseline-4x-crop.png`）
- 修后 4×：`F:/programing/ocr2_wt/zoom-rerender/.dsh-tmp/zoom-rerender/evidence/after-4x.png`（截取段 `after-4x-crop.png`）
- 修后 4×（下锚点，含红条、文字与区框；点击前）：`.../evidence/after-4x-bottom.png`；点击后区框变红：`.../evidence/after-4x-clicked.png`

### 2.5 自审（T2）

> 级别：T2　跳过：I0 调研者（owner 自己读代码 + 探针实验，§1.2）、G1 外观变体/设计锁（外观：无）。未跳任何审核项。

1. **变异**：新增用例先写、先跑 → 红在 `src/components/ImageZoom.test.tsx:47`：`AssertionError: expected 'transform' not to be 'transform' // Object.is equality`（`1 failed | 10 passed`）；实现改好后同一文件 `11 passed`。再把 `willChange: "transform"` 放回 `src/components/ImageZoom.tsx:220` → 同一条用例同一断言红（`1 failed`），删回后 `11 passed`。
2. **接线**：新断言读的是 `ImageZoom` 真实渲染出的 `[data-testid="zoom-inner"]` 的 computed `willChange`（不是常量、不是 mock）；它的值只由 `src/components/ImageZoom.tsx:220` 的 `sx` 决定。把 `willChange` 放回这一行，新用例红（上条实证）；设备侧 `after-4x-state.json` 的 `wc: auto` 是同一路径在真实 WebView 的输出。
3. **用例名 vs 断言**：用例名是「放大后内层不带 will-change: transform，不把缩放层锁成 1× 光栅」——断言 ① `pinch` 后 `data-zoom-scale` 为 2.5（确实处在放大态）② computed `willChange` ≠ `transform`。名字里的每一项都有断言对应；不声称 jsdom 里量了清晰度（那在 §2.8 #1）。
4. **测试的价值**：若有人把 `will-change`（或等价的强制合成）加回缩放层，用户会看到放大后棋盘格/文字糊成一片灰（修前 §2.8 #1：20.7 / 38 / 99.3%）；这条测试在单测层钉住这个回归。没有加夹具数据（沿用原 `setup()` 的 200×100 内容 / 100×100 取景区）。
5. **注释 vs 事实**：`grep -n "willChange\|will-change" src` → `src/components/ImageZoom.tsx:218-219`（新注释）、`src/components/ImageZoom.test.tsx:46-47`（注释 + 断言）、`src/components/Sheet.tsx:136`、`src/App.css:36`（其它文件的既有用法，不属本支）。数字逐项对过：`4×` 来自 `data-zoom-scale=4`（`after-4x-state.json`）、`1×` 来自 `after-1x-state.json`、`6px 棋盘格` 是 `exp/gen.py` 画的测试图；`std 113.6 / p99 255 / 17.8%` 与 `20.7 / 38 / 99.3%` 来自 `evidence/metrics.txt` 的实测输出。
6. **静默路径**：本次没有新增失败/拒绝/跳过分支，也没有新增用户文案。若某个引擎在去掉 `will-change` 后仍不重光栅化，用户只会看到仍然糊的图、没有任何提示——这正由 §2.8 #1 的指标（同一路径修前/修后）抓住；无错误可上报，故没有加提示。
7. **最薄弱的一处**：只在 emulator-5554（Android 8.0 / WebView 69）上做了修前/修后实测，桌面现代 Chrome 只做了探针页对照（修前就清晰），**没有真机、也没有其它 WebView 版本**（真机未连接）；另外只量了放大静止后的清晰度，没有量连续捏合/滚轮过程中去掉合成层后的帧率（可能每帧重光栅化更耗 CPU，未测）。
8. **边界**：没有把别的模块内部当自己的用（只用了 `Stage`/`zoom.ts` 的公开行为）；未触发重构条件；无落盘格式变化；代码只改 `src/components/ImageZoom.tsx` 与 `src/components/ImageZoom.test.tsx` 两文件，全在 §1.3 文件所有权内，无越界申报；构建把 `src-tauri/gen/android/gradlew` 改脏，已 `git checkout --` 还原。

### 2.6 顺带发现（不在本支修）

- `src/components/Sheet.tsx:136` 的抽屉层也带 `willChange: "transform"`（以及 `src/App.css:36` 的 `will-change: filter`）：本支没动、也没验证它们是否造成同类清晰度问题；按文件所有权只记在这里。
- 去掉 `will-change` 后 1× 适配态在 WebView 69 的探针页上也比修前清楚（修前 std 51.3 / p99 150 → 修后 58.6 / 255，同探针页同一区域）——顺带改善，不是独立验收项。
- 现代桌面 Chrome（Playwright 系统 Chrome，2026 当前版本）上 `will-change: transform` 的 4× 也基本清晰（std 109.5 vs 去掉后 106.5），所以这个 bug 主要在旧 WebView 上暴露；本支的验收只压在 emulator-5554 的 WebView 69 实测上。

### 2.7 收尾证据

```
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'vitest|vite|tauri|playwright|gradlew|http.server|cdp\.mjs|ocr-tauri' -and $_.Name -notin 'pwsh.exe','DeepSeek Harness.exe' }
（无输出）
$ (Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Measure-Object).Count
0
```

收尾前已 `gradlew --stop`（1 Daemon stopped）、杀掉实验用的 `python -m http.server 8765`（pid 27992）、移除 `adb reverse tcp:8765` 与 `adb forward tcp:9333`；后台 job 均结束。`.dsh-tmp/` 被 git 忽略，截图/探针脚本全在 `.dsh-tmp/zoom-rerender/` 下。

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 取景区放大后按放大后的目标尺寸重新渲染原图、不再是把 1× 图拉伸：4× 时 6px 棋盘格细纹清晰可辨——截图棋盘格区域 亮度标准差 ≥ 80、相邻像素梯度 p99 ≥ 150、中间灰度像素占比 ≤ 40%（修前实测 20.7 / 38 / 99.3%） | emulator-5554（WebView 69.0.3497.100）装本支 debug 包（`lastUpdateTime=2026-12-16 11:32:05`）→ 识别 `exp/test.png`（3000×4000）→ 在取景区以 120ms 间隔派发滚轮事件×12 到 `data-zoom-scale=4`（状态：`wc=auto`、transform `translate(0px, 1.5px) scale(4)`、img `[-96,-212,604,804]`，`evidence/after-4x-state.json`）→ `adb exec-out screencap -p` 截图 `evidence/after-4x.png` → 同区域 x330–750 / y192–798 实测 **std 113.6、梯度 p99 255、中间灰 17.8%**；修前同条件为 **std 20.7、p99 38、中间灰 99.3%**（`evidence/baseline-4x.png`、`baseline-4x-state.json`）。三项阈值全部满足，`evidence/metrics.txt` 留档，裁切图 `after-4x-crop.png` / `baseline-4x-crop.png` | 达成 |
| 2 | 既有缩放交互与适配不回归：1×–4× 的滚轮/捏合缩放、放大后拖动平移、框线与图片同缩放同对齐、放大后单击框线仍勾选；静止 1× 仍按设计稿等比适配 | `npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/lib/zoom.test.ts` → `Test Files 3 passed (3)` / `Tests 31 passed (31)`，exit 0；`npx tsc --noEmit` → exit 0（无输出）。设备：1× 时 stage `[0,72,412,233]`、img `[130.5,88,151,201]` 居中（左右各 130.5，上下各 16）；下锚点 4× 时 img `[-96,-478.4648,604,804]`、box-region `[127.25,134.16,128.44,107.31]`，相对位置与 1× 的四项最大差 0.000218，img 与 box 都放大 4.00 倍（`evidence/alignment.json`）；4× 时 `adb shell input tap 503 493` 命中区框中心 → borderTopColor `rgb(66, 165, 245)` → `rgb(211, 47, 47)`（`evidence/after-4x-clicked-state.json`，截图 `evidence/after-4x-clicked.png`） | 达成 |

结果只许四种：**达成 / 未达成 / 没法验 / 不适用**。

---


## §3 审查意见（审核者 zoom-owner/zoom-reviewer）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮（审核者 zoom-owner/zoom-reviewer，2026-12-16）

```
判定：可合并
P0：0   P1：0   P2：0   P3：1（不打回）
```

已测：
- **C1 验收对账：过**。§0 有用户原话；§1.7 两条均有来源 / 判定方式 / 前提 / 用户 2026-12-16T11:27 拍板。新增的一条测试对准验收 #1 的 will-change 回归；未增加功能或静默扩范围。
- **C2 变异抽查：过（3/3 都红）**。逐次改坏 `src/components/ImageZoom.tsx` → 跑 `npx vitest run src/components/ImageZoom.test.tsx` → `git checkout -- src/components/ImageZoom.tsx` → `git status --porcelain -- src/components/ImageZoom.tsx` 为空：① 加回 `willChange: "transform"` → 新增用例红（1 failed / 10 passed，`src/components/ImageZoom.test.tsx:47`）；② 反转 `onWheel` 的缩放方向 → 4 failed / 7 passed；③ `onMouseUp` 将 `swallowRef.current` 置 `false` → 「鼠标拖动过的松手不再当作点击，原地点击仍然生效」红（1 failed / 10 passed）。
- **C3 接线：过**。改动落到 `src/components/ImageZoom.tsx:220` 的缩放层 `sx`；加回 `willChange: "transform"` 新增用例即红；设备证据 `after-4x-state.json` 的 `wc:auto` 同一路径。
- **C4 静默路径：过**。只删一条样式，无新增失败 / 拒绝 / 跳过分支或用户文案。
- **C5 话术核对：过**。`git diff --name-status 31d0518..HEAD` 只有任务文档、`ImageZoom.tsx`、`ImageZoom.test.tsx`；`git grep -n -E "willChange|will-change|translateZ|backface-visibility|image-rendering" -- src` 命中与 §2 一致；测试数、指标、对齐数据、截图哈希可复核。P3 见下。
- **C6 复跑门禁：过**。`npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/lib/zoom.test.ts` → 3 files / 31 tests passed，exit 0；`npx tsc --noEmit` → exit 0；`check-alignment.ps1 .docs/tasks/zoom-rerender.md --verify-refs` → 3 条可追溯、目标存在，exit 0。
- **C7 设备截图：过**。分别打开 `baseline-4x.png`、`after-4x.png`、`after-4x-bottom.png`、`after-4x-clicked.png`、`after-1x.png`：修前棋盘格糊，修后细纹清晰，4× 下锚点红框与勾选可见，1× 居中适配。`emulator-5554` 在线，`com.ppocr.shell` 的 `lastUpdateTime=2026-12-16 11:32:05`、WebView 69.0.3497.100 与前提一致。自行用 `sharpx.py` 重算 x330–750 / y192–798：修前 std 20.7 / p99 38 / 中灰 99.3%，修后 113.6 / 255 / 17.8%，三项阈值全过；状态数据复核 4× 图与框线同步放大、相对位置最大差约 0.00017～0.00022。
- **D1 设计一致：N/A**。§1.1 声明「外观：无」，仅修渲染 bug，无设计件；未改布局、配色、控件或静止态。
- **C8 模块边界与抽象：过**。无新增 import / export / 接口 / 依赖；仅一条 `sx` 改动和一条测试；缝位与 §1.4 一致，调用点零变化，无 reach-in、无重复补丁。

F1(P3) `src/components/ImageZoom.tsx:218-219` | repro: 对照 §1.2 的现代 Chromium 探针（有 `will-change: transform` 时 4× std 109.5，仍清晰） | 期望: 注释限定在目标 WebView 69 的语境 | 实际: 注释写成 `will-change: transform` 普遍会把图层锁成 1× 光栅化、会糊 | 影响: 后续维护者可能把旧 WebView 的机制误读为浏览器普遍行为；不影响本次用户可见结果，不打回。

最重的一条：无阻塞项；仅 F1(P3) 注释限定语境。
修完回看：无（可进 G5）。

---

## §4 修复记录

<!-- owner 写。对每条 finding 的回应。 -->

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F1(P3) | `src/components/ImageZoom.tsx:218-219` 的注释收紧语境：写成「旧 WebView 69 上」会锁成 1× 光栅化合成层，并注明现代 Chromium 本就会自行重光栅化、这一层不需要合成提示；同时把 `src/components/ImageZoom.test.tsx:46` 的同类注释也加上「旧 WebView 上」限定。仅注释，不改代码与行为 | 无新增测试（仅注释，无逻辑改动）；受影响 3 个测试文件仍全绿、tsc exit 0 | 不适用（仅注释；原新增用例的变异证据不变，见 §2.2） |

---

## §5 收尾

- 闸口记录：G1 通过（用户 2026-12-16T11:27 批准两条验收）；G3 第 1 轮可合并（审核者 zoom-owner/zoom-reviewer；P0=0 / P1=0 / P2=0 / P3=1，已修）。
- 裁定：无。字段校正：#2 来源由「用户原话 2026-12-16T10:39」更正为「设计稿 §2.2 + 已批 zoom-input §1.7 第 1–3、6–7 条」；用户 2026-12-16T11:27「zoom-render批准，算验收」把 #2 计为验收。
- 合并：`c4438f7c09c9ca49fe7187938135eba522809ff5`，`Review: zoom-owner/zoom-reviewer`
- 合并后门禁（2026-12-16 主干）：`npm test` → Test Files 39 passed (39) / Tests 311 passed (311)，exit 0；`npx tsc --noEmit` → exit 0；`npx playwright test` → 2 passed，exit 0；`cargo test --manifest-path src-tauri/Cargo.toml`（默认并行，全 target）→ exit 0。
- 验收：2/2 达成。
- 清理：worktree `git status --porcelain` 为空 → `git worktree remove F:\programing\ocr2_wt\zoom-rerender` → `git branch -d task/zoom-rerender`（`Deleted branch task/zoom-rerender (was 51a1618)`）；list 输出：

```
worktree F:/programing/ocr2
HEAD c4438f7c09c9ca49fe7187938135eba522809ff5
branch refs/heads/main

worktree F:/programing/ocr2_wt/drawer-snap
HEAD 74df810beed77fa45d72a4fd315deff6ae7855b5
branch refs/heads/task/drawer-snap
```

- 遗留：仅 emulator-5554（Android 8.0 / WebView 69）实测，无真机与其它 WebView 版本；未量连续捏合/滚轮过程中的帧率。均不阻塞验收，不单立队列项。

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：G5 已完成（合并 + 全量门禁 + 清理 + §5）
已批：外观：无（设计锁不适用）
未做：无
勿动：无
文档：.docs/tasks/zoom-rerender.md §0–§5
```
