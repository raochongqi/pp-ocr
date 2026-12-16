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
- 只修「放大后失真」这一件事：既有缩放交互不变——倍数 1×–4×、双指/滚轮以锚点缩放、放大后拖动平移、框线与图片同一坐标系、放大后单击框线仍勾选。 [→ 用户原话 2026-12-16T10:39]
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
| 1 | 取景区放大后按放大后的目标尺寸重新渲染原图、不再是把 1× 图拉伸：4× 时 6px 棋盘格细纹清晰可辨——截图棋盘格区域 亮度标准差 ≥ 80、相邻像素梯度 p99 ≥ 150、中间灰度像素占比 ≤ 40%（修前实测 20.7 / 38 / 99.3%） | [→ 用户原话 2026-12-16T10:39] | emulator-5554 装本支 debug 包 → 识别 3000×4000 棋盘格测试图 → 在取景区以 120 ms 间隔派发滚轮事件放大到 `data-zoom-scale=4` → `adb exec-out screencap -p` 截屏 → 脚本量截图区域 x 330–750、y 192–798 的 std / 梯度 p99 / 中间灰度占比，并贴出修前、修后两张原图 | emulator-5554（Android 8.0 / WebView 69，1080×2400，dpr 2.625）竖屏结果态；测试图 `.dsh-tmp/zoom-rerender/exp/test.png`；探针脚本 `.dsh-tmp/zoom-rerender/exp/*`（过程产物） | 未拍板 |
| 2 | 既有缩放交互与适配不回归：1×–4× 的滚轮/捏合缩放、放大后拖动平移、框线与图片同缩放同对齐、放大后单击框线仍勾选；静止 1× 仍按设计稿等比适配 | [→ 用户原话 2026-12-16T10:39] | `npx vitest run src/components/ImageZoom.test.tsx src/components/Stage.test.tsx src/lib/zoom.test.ts` 全绿、`npx tsc --noEmit` exit 0；emulator-5554 4× 截图里框线仍贴图片同边、放大后点一条行框变红（截图） | 同 1 | 未拍板 |

### 1.8 参考与交付

- 参考文档：`src/components/ImageZoom.tsx` / `src/components/ImageZoom.test.tsx`（要改的实现与测试）；`src/components/Stage.tsx:140-160`（适配尺寸与 img 的固定宽高）；`.docs/tasks/zoom-input.md`（已批的缩放交互与既有测试）；`.docs/subagent-overlay.md`（门禁命令、模拟器/构建事实）；`.docs/design/ui-design-spec/spec.md:103-114`（§2.2 静态适配）。
- 交付物：代码（`src/components/ImageZoom.tsx` 删 `will-change` + 注释；`src/components/ImageZoom.test.tsx` 新增 1 条）、任务文档 §1/§2/§4、`.dsh-tmp/zoom-rerender/evidence/` 下修前/修后截图与指标输出。无设计稿变更、不派看图助手。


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
- 设计件渲染：`F:/programing/ocr2_wt/zoom-rerender/.dsh-tmp/zoom-rerender/evidence/design.png`
- 实现：`F:/programing/ocr2_wt/zoom-rerender/.dsh-tmp/zoom-rerender/evidence/after-<state>.png`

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
文档：.docs/tasks/zoom-rerender.md §0–§5
```
