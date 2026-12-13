# 任务文档：rotation-layout

状态：进行中
分支：`task/rotation-layout`
worktree：`F:/programing/ocr2_wt/rotation-layout`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：rotation-layout」。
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
「然后处理图2的布局错乱问题，实测在平板或手机模拟器上，冷启动应用，然后连续旋转屏幕4次（转一圈回来），底部ui就会卡出去。模拟器分配好」

复现步骤（用户给的，逐字）：冷启动应用 → 连续旋转屏幕 4 次（转一圈回到原方向）→ **底部 UI 会卡出去**（跑到屏幕外/被裁掉）。
用户附的图 2（583×1175，竖屏）：底部导入行被导航按钮压住，「拍照」只露一半，界面上还显示「加载模型中」。

环境（模拟器已分配，别人不会用这台）：
- **emulator-5554**（Android 8.0 / WebView 69，1600×2560 / dpr 2 → CSS 800×1280 竖屏）归你独占。
- 转屏只用 `settings put system user_rotation`（0 竖 / 1 横 / 2 倒竖 / 3 倒横），**禁止 `wm size` / `wm density`**——改屏幕分辨率会让整机看起来像布局崩了，上一轮就吃过这个误判。
- 冷启动用 `am force-stop` + `am start -W`。

完成判据（逐字，用户原话）：按上述步骤连续旋转 4 次后，底部 UI 不再卡出屏幕。
```

## §1 任务书与规划

### 1.0 定级与目标

定级：T2 —— 改的是用户可见布局（竖屏取景区 / 导入面板落在哪），缺陷在 App 里那段测量接线；不涉选型与新依赖，外观沿用已批设计件（不新增设计决策）。

目标：来回转几次屏之后，竖屏底部的导入面板仍旧贴在屏幕底部、三个入口都能点；不会再被整块推到屏幕外面。

### 1.1 需求（每条带来源）

<!-- 三段式来源：设计稿 / 用户原话 / 建议·待批。没来源的去 1.1.1，不进执行范围。 -->

- 冷启动后连续旋转 4 次（转一圈回到原方向），底部 UI 不许卡出屏幕：竖屏下导入面板完整在屏内 [→ 用户原话 2026-12-13T09:55]
- 竖屏选择器态的取景区高 = 内容高 − 顶栏 − 导入面板实测高；导入面板由内容撑开、底边贴视口底 [→ 设计稿 spec.md §1.1]
- 旋转 / 窗口缩放只换骨架、不丢状态；切回竖屏要按「切回之后」量到的值重排 [→ 设计稿 spec.md §1.4]
- 冷启动竖屏（没转过屏）本来就是对的：面板顶边落在取景区底边，这次不许把它挪动 [→ 设计稿 spec.md §1.1]
- 横屏 / 桌面的分栏形态与右栏宽度不受影响 [→ 设计稿 spec.md §1.2]

外观：有 .docs/design/ui-design-spec/mock.html

> 这一轮没有新的外观决策：取景区与导入面板的算式早就在设计件里，缺陷是「转屏后拿到的面板高不是面板的高」。
> 设计件与 `.docs/design/ui-design-spec/DESIGN.lock` 都没动（sha256 复核一致，见 1.2 四），锁块照抄那份 lock。
> 锁里记的比对视口是 360×800 / 800×360 / 1280×800；本轮设备是平板 800×1232 CSS。设计以 H 为基数（`.docs/design/ui-design-spec/spec.md:31`），随视口成立，所以我没有为平板另出设计件——若你认为平板要单独一张样张，说一声，这条改成「待批」。

```
design: .docs/design/ui-design-spec/mock.html
sha256: 1fd9dd36a9ceff61a7a8358b6ddb16f4005278574dd350dd1855b5b5cb21a5c1
viewport: 360x800 / 800x360 / 1280x800
dpr: 1
theme: light
fixture: 演示文档 14 行、2 段
approved_at: 2026-12-12T10:2x+08:00
approved_by: 用户
approved_quote: 「这太长了，我看不过来...我看设计图还行，初步定稿吧，补齐的八条暂定如此」
coverage: mock.html 九个帧（竖屏选择器/识别中/结果、横屏结果、桌面导入/结果、设置浮层、相机取景、错误条）；spec.md 未通读，用户原话「这太长了，我看不过来」；错误条「重试」控件为用户 2026-12-12T23:1x「批准保留」的有意扩展（spec.md §2.12 补充条；实拍不二进制入仓，证据文件名与时间戳见任务文档 §2.9 ②）
depends: 同目录 wire.css（线框样式，被 mock.html 引用但不单独锁；改它前须确认九帧渲染零变化）
```

### 1.1.1 建议·待批（不进执行范围）

- 结果态的 `basePad` 是同一个根因：转屏后也回落到 0。静止时被抽屉盖住看不出来，把抽屉往下拉会露出空档。修它几乎不额外花钱（同一处测量），但用户没点名，先记着 [→ 建议·待批]
- 把「量一个会换掉的盒子」收成一个公共 hook，并给全仓 3 处 ResizeObserver 加一条守卫用例，防下一次再犯 [→ 建议·待批]

更正（G2 实测，2026-12-13T10:4x）：上面第一条说「拉开抽屉会露空档」不成立 —— 结果态里面板顶边由取景区底边决定，`basePad` 只影响垫层预留，静止与下拉时的像素完全一样。真实影响只是内部数值错（改前 533.33、设计值 164.33），用户看不见，见 §2.6。

### 1.2 事实核对

**一、设备上复现（emulator-5554，独占；走用户给的那条路径）**

- 设备事实（`adb -s emulator-5554 shell dumpsys window displays` / `wm size` / `wm density` / `uiautomator dump`）：
  - Android 8.0.0、物理 2560×1600、320dpi、x86_64；`dumpsys package com.ppocr.shell` → versionName 0.1.0。
  - 这台 AVD 的**竖屏是 `user_rotation` 1 或 3**（0/2 是 2560×1600 横屏）——与 §0 里「1600×2560 竖屏」的写法不一致，按实测走。
  - WebView 的 CSS 视口是 **800×1232**（`uiautomator dump` 里 WebView bounds `[0,0][1600,2464]`，dpr 2），不是 §0 写的 800×1280；差的 48 CSS 是三键导航栏。
- 复现动作：`settings put system user_rotation 1` → `am force-stop` + `am start -W` → 连转 1→2→3→0→1，每步 `screencap`（脚本在 `.dsh-tmp/rotation-layout/`）。
- 结果（截图在 `.dsh-tmp/rotation-layout/evidence/`）：
  - `u0-cold-portrait.png`（冷启动竖屏，正常）：三行入口加提示行都在，面板顶边 y=959 CSS。
  - `u4-rot1.png`（转一圈回竖屏，坏）：**整块导入面板不见了**，取景区吃满整屏，只剩中间的虚线取景框。
- 与用户描述是同一处缺陷（底部 UI 被推出视口）；这台机器上推得更彻底：不是「只露一半」，是整块不见。

**二、同一份前端在桌面 Chrome 里的数字（可复跑）**

- `node .dsh-tmp/rotation-layout/probe.mjs`（Playwright + 系统 Chrome，Android UA，视口 800×1232 → 1280×800 → 800×1232 → 再转一圈）：

| 时点 | data-mode | stage-h | data-import-h | 面板矩形 |
|---|---|---|---|---|
| A 竖屏冷启动 | drawer | 910 | 274 | top=958，高 273.9 |
| B 横屏 | panes | — | —（面板换到右栏） | top=76，高 273.9 |
| C 回竖屏 | drawer | **1184** | **0** | **top=1232 = 视口底**，整块在屏外 |
| D 再转一圈 | drawer | 1184 | 0 | top=1232 |

- 手机视口（`node .dsh-tmp/rotation-layout/probe2.mjs`，360×800）：A＝stage 458 / import 294；C＝stage **752** / import **0**（面板 top=800）。同一条路径，同样的塌法。
- 测量机制本身是好的：结果态出现「重新识别此图片」后，同一个 import-slot 从 294 长到 369，`data-import-h` 跟着变（probe2 的 P-A 与 P-D）。坏的不是 ResizeObserver，是它**看着哪一个节点**。

**三、根因（代码）**

- `src/App.tsx:98`：effect 在挂载时把元素定死（`const el = importRef.current`），依赖数组只有 `[screen]`。
- 形态切换会换掉这个盒子：panes 分支的 `ref` 在 `src/App.tsx:708`，drawer 分支的在 `src/App.tsx:739` —— 两个不同的 DOM 节点。切走时旧节点被卸载、observer 仍盯着它，量得 0 写回 `importPanelH`；切回来时新节点挂上，effect 不重跑，没人量它。
- 后果只落在依赖面板高的那个数：`src/lib/layout.ts:112` 起 `pickerStageH = bodyH − importPanelH` 退化成 `bodyH`，面板被排到视口外。与 probe C 的 `stage-h 1184 = bodyH`、面板 `top 1232 = 视口底` 完全对上。
- 视口不是原因：切回竖屏后 `innerH` 是 1232、`data-mode` 也从 panes 回 drawer；坏掉的只有面板高这一个输入。

**四、设计依据与锁**

- `.docs/design/ui-design-spec/spec.md:43` 选择器态取景区高 = H − 顶栏 − 导入面板实测高；`.docs/design/ui-design-spec/spec.md:62` 导入面板内容撑开、贴底；`.docs/design/ui-design-spec/spec.md:85` 旋转只换骨架、不丢状态。
- 设计锁复核：`(Get-FileHash .docs/design/ui-design-spec/mock.html -Algorithm SHA256).Hash.ToLower()` → `1fd9dd36a9ceff61a7a8358b6ddb16f4005278574dd350dd1855b5b5cb21a5c1`，与 `DESIGN.lock` 记的一致。

**五、构建与验证手段（本机实测）**

- 本分支 Android 包：`npx tauri android build --debug --target x86_64 --apk`；本地资源按 overlay 从主仓补 `src-tauri/resources/models`、`src-tauri/icons`、`res/mipmap-*`，从 ocr1 补 `jniLibs/x86_64/libonnxruntime.so`（都不进 git）。
- release 包不开放 WebView 调试，读不到 DOM：设备上以截图判定，DOM 数字用桌面 Chrome 跑同一份前端取。

### 1.3 范围

- 文件所有权：
  - `src/App.tsx`（只有「量导入面板」那段接线）
  - `src/integration/layout.test.tsx`（新增 1 条用例）
- 禁止触碰：`src/lib/layout.ts`（算式不动）、`src/components/**`、`src/test/**`、`src-tauri/**`、`src-tauri/gen/android/**`、`.docs/design/**`、`package.json`、`package-lock.json`
- 历史已批：`src/App.tsx` 的竖屏骨架与算式来自 `mui-rewrite`（锁在 `.docs/design/ui-design-spec/DESIGN.lock`）→ **沿用，不推翻**：本任务不改设计，只修接线
- 预计时长：3 小时（含 1 次 debug APK 构建约 20 分钟 + 设备验证）
- 影响面：无接口 / 无导出变化、无落盘格式变化；`src/App.tsx` 约 +8/−6 行，测试 +1 条（约 30 行）；不触发重构阈值（全仓 3 处 ResizeObserver，本次只碰 1 处接线，抽公共 hook 在 1.1.1）

### 1.4 结构动作（宏观）

| 由谁吸收 | 什么时候 | 必须写出来 |
|---|---|---|
| **已有接口吸收** | 只改实现，调用方不变 | 改哪个接口的实现；为什么调用方可以不动 |
| **扩接口** | 现有抽象接不住这个变化 | 旧签名 → 新签名、全部调用点、兼容策略 |
| **建接口** | 没有这个抽象：新建模块，或把散落的收进来 | 职责一句话 + 对外签名 + 谁调用；收进来的旧实现清单 |
| **迁接口** | 抽象存在，但位置或层次错了 | 从哪挪到哪、为什么不是就地改、数据流方向怎么变 |
| **不建** | 一次性 / 即将删 / 止血且已排期替换 | 属于哪种；复发的代价（下次同类改动要碰几处） |

选中：**已有接口吸收**，因为缺陷在「谁在量、量的是哪个节点」，组件与算式都不用动；不做更彻底那档（把测量收成一个公共 hook）的代价是：下次别处再出同类问题要再想一遍，复发时同样改法再落一次（约 10 行）。

**三件必答**

1. **缝在哪**：`src/App.tsx:98` 起的「量导入面板」effect —— 下次同类接线改动就落在这一段。
2. **公开符号怎么变**：不变。`ImportPanel`、`Sheet`、`computeLayout` 的签名与调用方都不动，也没有新增导出。
3. **选「不建」的**：本次没选「不建」（见上，选的是「已有接口吸收」）。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 先写红用例：竖屏 → 横屏 → 竖屏后，取景区必须按「切回后量到」的高度让出（桩把两次的高度给成不同值） | `src/integration/layout.test.tsx` | — |
| 2 | 把测量接到当前挂载的盒子上：元素进 state，effect 依赖那个元素、卸载即断开；两处 `ref` 换成同一个 setter | `src/App.tsx:84`、`src/App.tsx:98`、`src/App.tsx:708`、`src/App.tsx:739` | 1 |
| 3 | 跑受影响的用例与类型：`npx vitest run src/integration/layout.test.tsx`、`npx tsc --noEmit` | — | 2 |
| 4 | 构建 debug APK 装 5554，跑复现脚本：冷启动竖屏 → 4 次旋转 → 5 张截图 + 像素判定 | `.dsh-tmp/rotation-layout/`（脚本，不入仓） | 3 |

### 1.6 容易错忘漏的地方（≥3）

- 回调式 ref 在卸载时会先收到 `null`：effect 里要先 `if (!el) return`，否则会把一个已断开的 observer 带到下一次挂载。
- 只把 `layout.mode` 加进依赖数组也能让这次复现变绿，但那是「列举已知会换盒子的触发」；同一个盒子在 running↔picker 时还会换内容，下次多一条分支就又漏。用例要钉「跟着当前挂载的元素量」，不是钉某个 mode 常量。
- 测试环境里 `ResizeObserver` 是空桩（`src/test/setup.ts:11`）：用例必须靠 effect 里的首次 `measure()`，不能写成只靠 RO 回调。
- 面板量到 0 与「还没渲染」在界面上同形（都被排到屏外）：设备判据要看面板矩形，不要只看 `data-stage-h`（release 包读不到 DOM）。
- 转屏只许 `settings put system user_rotation`；`wm size` / `wm density` 会改整机分辨率，上一轮就是这样把「布局崩了」误判成真。
- 面板高还喂着 `basePad` 与 `importMaxH`（`src/lib/layout.ts:116`、`src/lib/layout.ts:118`）：修完顺手看一眼结果态没有变样。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 冷启动竖屏后连续旋转 4 次（1→2→3→0→1）回到竖屏：导入面板三行入口完整显示在屏内，面板底边不被裁 | [→ 用户原话 2026-12-13T09:55] | 设备截图 `.dsh-tmp/rotation-layout/evidence/after-4rot.png`；同一条命令 `pwsh .dsh-tmp/rotation-layout/repro.ps1 -Assert` 末行 `PASS panel_bottom<=viewport_bottom` | emulator-5554 独占；APK 由本分支构建并安装；`settings put system user_rotation` 可写 | 用户 2026-12-13T10:1x（经 lead 转达「旋转任务5条批准」） |
| 2 | 只往返一次（竖→横→竖）也成立：面板整块在屏内 | [→ 用户原话 2026-12-13T09:55] | 同脚本 `-Rounds 1`，截图 `after-1round.png`，末行 `PASS` | 同 1 | 用户 2026-12-13T10:1x（经 lead 转达「旋转任务5条批准」） |
| 3 | 切回竖屏后取景区高 = 内容高 − 顶栏 − 导入面板实测高（不是整屏） | [→ 设计稿 spec.md §1.1] | `npx vitest run src/integration/layout.test.tsx` 末行 `Tests 10 passed`，exit 0（新增用例钉住这条） | worktree 的 `node_modules`（junction，只读）；jsdom | 用户 2026-12-13T10:1x（经 lead 转达「旋转任务5条批准」） |
| 4 | 不回归：冷启动竖屏（未转屏）面板顶边仍在取景区底边、底边贴视口底 | [→ 设计稿 spec.md §1.1] | 截图 `before-cold.png` / `after-cold.png` + 脚本输出面板 `top=958` / `bottom=1231.9`（CSS px，800×1232 视口） | 同 1 | 用户 2026-12-13T10:1x（经 lead 转达「旋转任务5条批准」） |
| 5 | 结果态：转一圈回竖屏后抽屉仍 2H/3，导入面板顶边贴抽屉顶边；把抽屉往下拉不露空档 | [→ 设计稿 spec.md §5.4] | 截图 `after-4rot-result.png`，抽屉顶边 266.7 CSS | 同 1 | 用户 2026-12-13T10:1x（经 lead 转达「旋转任务5条批准」，结果态那条也在批准范围内） |

> 判定脚本与截图都在 `.dsh-tmp/rotation-layout/`（过程产物，不入仓、随 worktree 消失）。脚本在 G2 里做，最终判定以截图为准、脚本只做机械复核。

准入见 `references/contracts.md` §二。**未被拍板的不算验收**；删掉它不影响任何一行验收的功能，不许加。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md`（§0.4 形态 / §1.1 竖屏骨架 / §1.4 形态切换 / §5.4 算式）；`src/lib/layout.ts`（算式的唯一住处）；`.docs/subagent-overlay.md`（门禁、构建命令、设备协调）。
- 交付物：`src/App.tsx` 与 `src/integration/layout.test.tsx` 的改动；设备截图 5 张（冷启动竖屏 / 转 1 / 转 2 / 转 3 / 转 4 次）落 `.dsh-tmp/rotation-layout/evidence/`；§2 结果与 §2.8 验收对照。

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| `src/App.tsx:84` | 导入面板盒子由 `useRef` 改成 state（`importEl`）：竖屏与分栏是两处 JSX，换形态时是另一个 DOM 节点，ref 抓一次就不知道它被换掉了 |
| `src/App.tsx:103` | 测量 effect 的依赖由 `[screen]` 改成 `[importEl]`：节点一换就重新接 observer 并立刻量一次，不再留着旧节点量到的 0 |
| `src/App.tsx:715` | 分栏右栏那个 `import-slot` 的 `ref` 换成 `setImportEl` |
| `src/App.tsx:746` | 竖屏那个 `import-slot` 的 `ref` 换成 `setImportEl` |
| `src/integration/layout.test.tsx:121` | 新用例：竖屏 → 横屏 → 竖屏，取景区必须按「切回后量到」的高度让出 |

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `src/integration/layout.test.tsx:121`「竖屏 → 横屏 → 竖屏：取景区按切回后重新量到的导入面板高让出」 | 形态切换后测量跟着「当前挂载的盒子」走；切回竖屏按新量到的高度让位，不许留上一次的数 | 把实现退回改前（`git checkout -- src/App.tsx`）跑同一条：`Expected the element to have attribute: data-stage-h="632"` / `Received: data-stage-h="385"`；恢复修复后 `Tests 10 passed` |

### 2.3 门禁输出

```
$ npx vitest run src/integration/layout.test.tsx
 Test Files  1 passed (1)
      Tests  10 passed (10)
exit 0

$ npm test
 Test Files  34 passed (34)
      Tests  237 passed (237)
exit 0

$ npx tsc --noEmit
（无输出）
exit 0

$ npx playwright test
  2 passed (2.4s)
exit 0
```

Rust 门禁不适用：`git diff --name-only` 只有 `src/App.tsx`、`src/integration/layout.test.tsx`、`.docs/tasks/rotation-layout.md`，没有 Rust 改动。
（overlay 里 e2e 记的「6 passed」是旧数，现在 `e2e/` 只有 2 条。）

### 2.4 设计一致性（有设计稿时）

<!-- 这张表来自 §五 的看图助手（≤10 行那张）；图片不进 owner 上下文。
     不一致的项自己先修，修完重拍受影响的状态、再问一次。不拼并排图。 -->

| 项 | 设计件 | 实现（实测） | 状态 |
|---|---|---|---|
| 选择器态取景区高 | H − 顶栏 − 导入面板实测高（`.docs/design/ui-design-spec/spec.md:43`） | 设备 887 = 1160 − 273；桌面 360×800 上 458 = 752 − 294 | 一致 |
| 导入面板贴底 | 内容撑开、底边贴视口底（`.docs/design/ui-design-spec/spec.md:62`） | 设备面板 959–1232，内容区底 1232 | 一致 |
| 结果态抽屉 | 内容高 × 2/3（`.docs/design/ui-design-spec/spec.md:40`） | 设备 805（1208 × 2/3 = 805.33） | 一致 |
| 结果态面板顶边 | 恒等于抽屉顶边（`.docs/design/ui-design-spec/spec.md:66`） | 设备面板 426.66 / 抽屉 426.67 | 一致 |
| 结果态垫层 | basePad = 抽屉高 − 面板高 | 改后 164.33（桌面 360×800 实测）；改前 533.33 | 一致（改前不一致，但静止时像素相同） |

**未派看图助手，理由**：这次没有重画任何区域——改的是「拿哪个盒子的高度」，不是高度本身；设计件九个帧的像素比对在 `ui-design-rewrite` 那轮做过，布局算式一个字符没动。冷启动竖屏的改前/改后截图布局完全一致（只有状态栏时钟不同）。

截图（各自一张，供审核者分别看，均在 `.dsh-tmp/rotation-layout/evidence/`）：
- 冷启动竖屏：改前 `before-cold.png` / 改后 `after-cold.png`
- 转一圈回竖屏：改前 `before-4rot.png`（面板整块不见了）/ 改后 `after-4rot.png`
- 只往返一次（改后）：`after-1round.png`
- 结果态：改后 `after-cold-result.png` / `after-4rot-result.png`

### 2.5 自审（T2/T3 八条；T1 只做 1/5/6）

> 级别：T2　跳过：看图助手（理由见 2.4 末段）；其余八条都做了

1. 变异：把 `src/App.tsx` 退回改前（`git checkout -- src/App.tsx`）→ 新用例红：`Expected the element to have attribute: data-stage-h="632"` / `Received: data-stage-h="385"`；恢复修复后同一条绿（10 passed）。设备侧同一变异：改前的包转一圈后 `importAttr "0"`、面板顶边 1232（视口外）。
2. 接线：接上是 `src/App.tsx:103` 的 `}, [importEl]);` 与两处 `ref={setImportEl}`（`src/App.tsx:715`、`src/App.tsx:746`）。只删任一处替换（退回 `ref={importRef}`）新用例就红——上面的变异做的正是这件事。
3. 用例名 vs 断言：名字里的「按切回后重新量到的…让出」对应断言 632 = 752 − 120；「旧盒子不能留着上次的数」对应「留着 367 会得到 385」，断言正好咬住。
4. 测试的价值：**X 坏了用户会看到 Y** ——这个数值错了，转屏回竖屏后导入面板被整块顶出屏幕（就是本任务的缺陷）。夹具只有一个桩值（367 → 120）与一条视口切换，没有堆数据。
5. 注释 vs 事实：`src/App.tsx:84-90` 与 `src/App.tsx:103-105` 里「两处 JSX / 换形态换节点」用 `grep -n "import-slot" src` 核过，确实只有 `src/App.tsx:715` 与 `src/App.tsx:746` 两处；本节与 §2.4 的每个数字都能在 §2.8 的实测输出里找到。
6. 静默路径：本改动没有新的失败分支——盒子还没挂上就先不量（`if (!importEl) return`），量到 0 也只是按 0 排版（面板会贴到视口底），不会崩、不会卡住；用户可见的兜底行为与改动前一致。
7. 最薄弱的一处：设备上「可见区」与 `innerHeight` 差 48 CSS（导航栏），靠原生 `system_insets` 的 bottom=48 补上。这台机器冷启动时报 1232/insets 24+0、转屏后报 1280/insets 24+48，两者算出的 bodyH 都是 1160，所以本次没被它绊住；但若某台机器报 insets 0 而窗口又是 edge-to-edge，面板会压到导航栏下（既有让位逻辑，不是本次引入）。
8. 边界：只动 App 的测量接线，没有 reach-in；全仓 3 处 ResizeObserver 只碰 1 处，抽取公共 hook 记在 §1.1.1（不越界）；没有触发重构条件；没有改落盘格式；没有越过任何阈值。

### 2.6 顺带发现（不在本支修）

- 设备上 `innerHeight` 冷启动报 1232、转屏后报 1280（导航栏那 48 从「窗口不含」变成「靠 insets 让位」）。两次算出的 bodyH 都是 1160，所以本条不受影响，但这套「窗口尺寸 + insets」的配合值得单独看一眼。
- 结果态：改前 `basePad` = 533.33（= 抽屉高 − 0），改后 164.33（= 抽屉高 − 面板高，设计值）。**静止时像素完全一样**，所以 §1.7 第 5 条是「不回归」性质的——原本就没有可见的坏，我 §1.1.1 里「拉开抽屉会露空档」的说法已在 §1.1.1 追加更正。
- overlay 里 e2e 的门禁期望写着「6 passed」，实际 `e2e/` 只有 2 条用例（`boot.spec.ts`）。

### 2.7 收尾证据

```
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'rotation-layout' }
PID 28772 "D:\dsh\DeepSeek Harness.exe" ...\dsh-subprocess-local\lib\runner.js
PID 22408 C:\Users\1\AppData\Local\Microsoft\WindowsApps\pwsh.exe -NoLogo ...

$ (Get-NetTCPConnection -LocalPort 1420 -ErrorAction SilentlyContinue | Measure-Object).Count
0

$ cd src-tauri/gen/android; .\gradlew --stop
1 Daemon stopped
```

（两条命中都不是任务的残留：一个是 harness 自己的 runner，一个是执行这条查询的 shell；vite 与 Gradle 守护进程都已停，1420 端口空。）

### 2.8 验收对照

<!-- owner 写，G2 报告前必须填完。§1.7 有几条这里就有几行；编号与指标原文照抄，不重新措辞。 -->

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 冷启动竖屏后连续旋转 4 次（1→2→3→0→1）回到竖屏：导入面板三行入口完整显示在屏内，面板底边不被裁 | `node .dsh-tmp/rotation-layout/devprobe.mjs after` → `STEP after:rot1 … "stageAttr":"887","importAttr":"273","panelBox":{"top":959,"bottom":1232}`；截图 `after-4rot.png`（面板三行 + 提示行都在）。改前同一探针：`"stageAttr":"1160","importAttr":"0","panelBox":{"top":1232,"bottom":1505}` | 达成 |
| 2 | 只往返一次（竖→横→竖）也成立：面板整块在屏内 | 同脚本 `STEP after:rot3`（横屏后第一次回竖屏）：`"stageAttr":"887","importAttr":"273","panelBox":{"top":959,"bottom":1232}`；截图 `after-1round.png` | 达成 |
| 3 | 切回竖屏后取景区高 = 内容高 − 顶栏 − 导入面板实测高（不是整屏） | `npx vitest run src/integration/layout.test.tsx` → `Tests  10 passed (10)`，exit 0；设备上 1160 − 273 = 887 与实测一致（改前是 1160，等于整条 body） | 达成 |
| 4 | 不回归：冷启动竖屏（未转屏）面板顶边仍在取景区底边、底边贴视口底 | `STEP after:cold-竖屏` 面板 `top:959 / bottom:1232`，与改前 `STEP before:cold-竖屏` 的 `top:959 / bottom:1232` 逐项相同；截图 `before-cold.png` / `after-cold.png` | 达成 |
| 5 | 结果态：转一圈回竖屏后抽屉仍 2H/3，导入面板顶边贴抽屉顶边；把抽屉往下拉不露空档 | `node .dsh-tmp/rotation-layout/devprobe-result.mjs after-result` → `STEP after-result:rot1：sheetAttr 805（1208×2/3）、sheet top 426.67、panel top 426.66`；截图 `after-4rot-result.png`。改前桌面复跑同几何（面板顶边不由那个数决定），改前错的是 `basePad` 533.33 → 改后 164.33；「拉开不露空档」在改前也成立，见 §1.1.1 的更正 | 达成 |

结果只许四种：**达成 / 未达成 / 没法验 / 不适用**。
没法验写清缺什么前提（网络、端口、设备、系统时间）；不适用写清哪条需求被用户撤了。
「跑过了」「应该没问题」不算实测——要命令、要最后一行输出、要截图路径。

---

## §3 审查意见（审核者 reviewer-1@2026-12-13T10:41:35+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮

```
F1(P0) <file:line> | repro: <命令/测试> | 期望: <…> | 实际: <…> | 影响: <用户会怎样>