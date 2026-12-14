# 状态：ocr2（PP-OCRv6 离线识别）

一句话：PP-OCRv6 的 Tauri 外壳。版面分析 + 文字识别全部在本机完成，不联网；产物是 Windows x64 桌面应用与 Android arm64 包。
本仓 2026-12-11 从 `F:\programing\ocr1\ocr-tauri\` 搬来，现在自己就是完整的应用仓库。

更新：2026-12-12

## 仓库布局

| 路径 | 是什么 |
|---|---|
| `src/` | 前端（React 19 + Vite）。`App.tsx` 是唯一页面，`lib/` 是纯逻辑与被单测覆盖的部分 |
| `src-tauri/` | Rust 侧（Tauri 2）。`src/lib.rs` 命令层、`src/ocr.rs` 识别引擎、`src/models.rs` 模型落盘与定位、`src/layout/` 版面分析 |
| `src-tauri/resources/models/` | **构建要用的模型**：`build.rs` 把这里的 5 个文件 zstd 压进二进制 |
| `models/` | 原始 Paddle 导出（`inference.onnx` + `inference.yml`）。构建不读，留着换模型/量化时对账 |
| `ppocr-rs-local/` | `ppocr-rs` 的本地 fork（OCR 内核），以 path 依赖接入 |
| `src-tauri/gen/android/` | Android 工程。`MainActivity.kt`、`app/build.gradle.kts` 的 `ndkVersion`、`app/keep-ppocr.pro` 是手改的，重跑 `tauri android init` 会覆盖 |
| `scripts/pack-android.ps1` | Android 包收尾：strip `libc++_shared.so`、zipalign、debug 签名 |
| `.docs/` | 任务文档、overlay、本文件 |

## 门禁

| # | 用途 | 命令 | 期望 | 实测耗时 |
|---|---|---|---|---|
| 1 | 前端单测 | `npm test` | 末行 `Tests  13 passed (13)` | 约 1 s |
| 2 | 类型 | `npx tsc --noEmit` | 无输出，exit 0 | 约 3 s |
| 3 | Rust 单测（全量） | `cargo test --manifest-path src-tauri/Cargo.toml -j 4` | 全 target ok；**别用 `-j 16`**（会撞 `E0786`，见 overlay） | 首次编译较久 |
| 4 | 构建 | `npm run tauri build -- --no-bundle` | 出 `src-tauri/target/release/ocr-tauri.exe` | 全新 target 约 8–12 分钟 |

**`cargo test` 不带 `--test` 时编译不过**：`src-tauri/tests/ocr_models.rs` 仍在调用旧的 `models`/`ocr` API（单参 `ensure_bundled`）。2026-12-11 搬迁前就是这样（该 `target/debug/deps` 为空，说明这套测试很久没跑过），已记进 `.docs/tasks/migrate-repo.md` §2.6，另开任务修。

## 构建

```powershell
npm ci
npm run tauri build -- --no-bundle     # 桌面 exe
```

Android（需要 NDK 28.2.13676358 与 `D:\AndroidSDK`，见 `scripts/pack-android.ps1` 里的绝对路径）：

```powershell
npm run tauri android build -- --target aarch64
.\scripts\pack-android.ps1 -InputApk <未签名 apk> -OutputApk <输出 apk>
```

首次构建要联网：npm 包、crates.io、以及 `ort` 的 ONNX Runtime 预编译库（缓存在 `%LOCALAPPDATA%\ort.pyke.io`）。构建完成后运行期完全离线。

## 二进制与生成物

- **模型与图标不进 git，但必须留在工作区**（`.gitignore` 里有对应条目）：`models/`、`src-tauri/resources/models/`、`src-tauri/icons/`、android `res/mipmap-*/` 与两个 `ic_launcher_*.xml`。
  理由：模型会随版本更换、图标要做自己的，不写进历史。代价：**从零克隆本仓还需要把这两类文件补回原位**，否则 `build.rs` 读不到模型、`tauri-build` 找不到 `icon.ico`。
  换成自己的图标时，记得把 `.gitignore` 里 `src-tauri/icons/` 那几行去掉再提交。
- 进仓库的二进制只有 `src-tauri/gen/android/gradle/wrapper/gradle-wrapper.jar`。
- 不进仓库的生成物：`node_modules/`、`dist/`、`src-tauri/target/`、`src-tauri/gen/schemas/`，以及 android 的 `build/` `.gradle/` `.kotlin/` `.tauri/`；`jniLibs/` 下的 so 按 `app/.gitignore` 也不进。
- Android 的 `jniLibs/*` 在 ocr1 里是软链（指向 `target/<triple>/release/` 与 NDK），本仓不保留这些软链，跑 `tauri android build` 时重新生成。

## 已批设计

无。本轮无外观改动。

## 最近变更

- 2026-12-12 **`migrate-repo` 已合并**（`a83e4ac`，`--no-ff`，`Review: reviewer-1@2026-12-12T00:25+08:00`）。验收 7/7 达成，用户 2026-12-12T08:28「批准7条验收」拍板。合并后门禁：`tsc` 0 / `npm test` 13 passed / `playwright` 6 passed / `cargo test --test merge` 2 passed；Windows exe 与 Android arm64 APK 均实测可出。详见 `.docs/tasks/migrate-repo.md` §5。
- 2026-12-11 `migrate-repo`：应用本体、`ppocr-rs-local`、两处模型从 ocr1 搬入本仓根；改 4 处相对路径（`src-tauri/Cargo.toml` 三个 path 依赖、`src-tauri/src/models.rs` 的仓库内 models 回退根）。
- 2026-12-11 仓库初始化。

## 队列

### 队列现状（2026-12-13T12:3x，状态以此为准）

下面 Q-0x 条目保留用户原话与出处；标题里写的「未开工 / 已合并」是写入当天的状态，以本表为准。

| 项 | 分支 / HEAD | 状态 | 卡在哪 / 下一步 |
|---|---|---|---|
| `fast-build` | **已合并** `1060280` | 5/5 达成；干净构建 1355 → 321 s（`-j 4` + `debug=0`） | 遗留：Windows 分发包总量 77.2 → 88.7 MB（+15%）；模型仍落盘；arm64 真机未验 |
| `mobile-fixes` | **已合并** `e192a5a` | 6/6 达成；空态文案按平台、取景区跟抽屉上沿、段内双框+行命中红框 | 遗留：拖动每帧重渲染（真机几百行可能掉帧） |
| `safe-area` | **已合并** `ef1a985` | 4/4 达成；审核 2 轮「可合并」 | 合并后在主干实测 15/15 组合 PASS（见下方 14:03 记录） |
| `rotation-layout` | **已合并** `c1533d5` | 5/5 达成；第 2 轮「可合并」 | 已与 `safe-area` 交叉验证：转 4 次回竖屏 PASS |
| Q-02 测试 | — | 部分交付 | `mui-rewrite` 已交前端集成测试（33 文件 220 条）；后端覆盖率门槛、「所有可见操作」清单口径**待用户定** |
| Q-03 其它 bug | — | 未开工 | 用户「之后再说」，尚无清单 |
| Q-04 图标 | — | **已合并** `e9ec5db` | 遗留：macOS 未验；方形图被圆蒙版时四角越界 ≈2.4%；16 px「A」内孔消失（用户已接受） |
| Q-06 全路径 e2e | — | 未开工，依赖已解除 | `mui-rewrite` 已合并，可开工；需先定「所有可见操作」清单 |
| Q-07 启动闪退 | — | **已合并** `dbfa773` | 遗留：全量 `cargo test` 未跑完（rustc 自身崩）；上游 `tauri#15671` 修好后回正解、去掉「返回即杀进程」 |
| Q-08 多设备布局 | — | 已并入 `mui-rewrite`，剩的两支均已合并 | 无 |

### Q-01 重做 UI 设计稿（已合并，2026-12-12）

用户原话（2026-12-11T23:41）：
「1.重做所有ui设计稿，包含所有静态组件、动画、界面变换、ui的边界处理」

依赖：`migrate-repo` 合并之后，在现有界面上重做。
开工前需用户定：视觉风格是否重定（配色/字体/圆角），还是保留现观感、只补全规格。

**结果（2026-12-12）**：已合并 `83ee5e2`。交付 `.docs/design/ui-design-spec/`（spec.md 606 行 + mock.html 九帧 + motion.html + edges.html + wire.css + DESIGN.lock）。用户只过目设计图、未通读规格；验收按「用户接受未达成」记（§5）。**范围限定**：本件只是布局、动画、边界处理的参考，不是视觉规格。
**遗留**：`spec.md` §8.4 的 14 条【补齐】用户从未过目；用户尚未见过 MUI 实际观感（曾提议渲染预览，用户选择直接合并）。

### Q-02 单元 / 集成 / 端到端测试（未开工，依赖 Q-01）

用户原话（2026-12-11T23:41）：
「2.在1的基础上，增加前后端的单元测试，前端使用jsdom去固定所有会变化的组件的行为，后端正常测试覆盖。增加集成测试，在接缝处向前后端模拟发起调用，进行行为断言保证接口行为。增加真正的端到端测试，必须覆盖所有可见操作保证符合预期」

依赖：Q-01 定稿并实现之后。
开工前需用户定：覆盖率门槛（后端行覆盖率）、E2E「所有可见操作」的清单口径。

### Q-03 其它 bug（用户：之后再说）

用户原话（2026-12-11T23:41）：
「还有其它bug，但是那之后再说」
## 2026-12-11T23:50 用户决定（新增）

用户原话：
「模型先忽略，说不定后续会有什么变更，然后现在应用是tauri原版图标，没有自己的图标。重做设计稿只保留布局和功能设计，界面直接使用mui做，我受够bug了」

落成三条：

1. **模型不进 git**（后续会变），文件仍放在 `ocr2/` 内、写进 .gitignore；构建照旧。
2. **现有图标不进 git**（那是 tauri 原版图标，要做自己的）。自定义图标另立任务。
3. **Q-01 范围收窄**：设计稿只做**布局 + 功能**（界面结构、组件职责、状态、动画、界面变换、边界处理），不定义配色/字号/圆角等视觉规格——视觉由 **MUI** 承担。实现层从手写 CSS 迁到 MUI，属 Q-01 之后的重写任务。
   待核实风险：目标 Android WebView 为 Chrome 69（Vite build target 也是 chrome69），MUI 大版本与该内核的兼容性未验证。
## 2026-12-11T23:58 二进制处置（用户定）

用户原话：「图标也先忽略，待会做一个就行了」

- 模型：gitignore，本地保留。
- 图标：gitignore，本地保留（tauri 原版占位）。新图标另立 Q-04。
- 只入库 gradle-wrapper.jar。
- 后果：ocr2 目录必须自含这些本地资源才能 build；clone 到新机器需另放模型与图标。README 记录这条。
## 2026-12-12T00:30 MUI 版本（用户定）

用户原话：「最新mui」→ 采用 `@mui/material` 的 `dist-tags.latest` = **9.6.0**（注意 `latest-v7` 是 7.3.11，v9 才是最新主线）。
依据：`.docs/investigations/mui-webview-compat.md` 及其末尾「补测：v9.6.0」——不白屏，代价是 `:where/:has/:not(a,b)` 三类纯视觉规则被丢弃；前提是**不用 CSS 变量主题、不开 nativeColor**。
配套：`@emotion/react`、`@emotion/styled`、`@mui/icons-material`（同版本线）。

### Q-04 自定义图标（未开工）

现在用的是 tauri 原版图标，仓库里没有自己的图标（当前图标本机保留、不入库）。
要产出：一套源图（桌面 `icon.ico` / `icns` / png 多尺寸，安卓 adaptive icon 前景+背景），替换 `src-tauri/icons/` 与 android `res/mipmap-*/`，然后把 `.gitignore` 里对应的忽略行去掉再提交。
排期：界面重写（MUI）之后再做，避免视觉没定就返工。

## 决定记录

### 2026-12-11T23:50 范围与依赖

用户原话：
「模型先忽略，说不定后续会有什么变更，然后现在应用是tauri原版图标，没有自己的图标。重做设计稿只保留布局和功能设计，界面直接使用mui做，我受够bug了」

1. **模型不进 git**（后续会变），文件仍放在 `ocr2/` 内、写进 .gitignore；构建照旧。
2. **现有图标不进 git**（tauri 原版，要做自己的）。见 Q-04。
3. **Q-01 范围收窄**：设计稿只做**布局 + 功能**（界面结构、组件职责、状态、动画、界面变换、边界处理），不定义配色/字号/圆角——视觉由 **MUI** 承担。手写 CSS → MUI 的重写单独成任务，排在 Q-01 之后。

### 2026-12-11T23:58 二进制处置

用户原话：「图标也先忽略，待会做一个就行了」

- 模型：gitignore，本地保留。
- 图标：gitignore，本地保留（tauri 原版占位）。
- 只入库 `gradle-wrapper.jar`（60 KB，`gradlew` 必需）。
- 后果：ocr2 目录必须自含这些本地资源才能 build；换机器克隆后需另放模型与图标。

### 2026-12-12T00:30 MUI 版本

用户原话：「最新mui」→ `@mui/material` 的 `dist-tags.latest` = **9.6.0**（`latest-v7` 是 7.3.11，v9 才是最新主线）。
依据：`.docs/investigations/mui-webview-compat.md` 及其「补测：v9.6.0」——不白屏，代价是 `:where/:has/:not(a,b)` 三类纯视觉规则被 Chrome 69 丢弃；前提是**不用 CSS 变量主题、不开 nativeColor**。

### 2026-12-12T08:28 验收拍板

用户原话：「批准7条验收」——`migrate-repo` §1.7 七条，逐条认可、无修改。

### 2026-12-12T08:40 环境事实

`tauri android build` 需要的环境变量（已写入用户级，2026-12-12 设置）：

| 变量 | 值 |
|---|---|
| `JAVA_HOME` | `C:\Program Files\Eclipse Adoptium\jdk-17.0.14.7-hotspot` |
| `ANDROID_HOME` / `ANDROID_SDK_ROOT` | `D:\AndroidSDK` |
| `ANDROID_NDK_ROOT` / `NDK_HOME` | `D:\AndroidSDK\ndk\28.2.13676358` |

缺 `JAVA_HOME` 时 Gradle 直接失败（`JAVA_HOME is set to an invalid directory`）。
## 2026-12-12T11:54 设计件范围（用户）

用户原话：「合并吧，但是注明只是布局、动画、边界的参考」

设计件（`mock.html` / `spec.md` / `motion.html` / `edges.html`）**不是视觉规格**；视觉以 MUI 9.6.0 原生主题为准。已写进 `spec.md` 抬头与 `ui-design-spec` 任务文档 §5。
## 2026-12-12T12:3x 交互与 e2e 范围（用户）

用户原话：「批准你的3条建议、批准其它项目。e2e这块注意：这组只做前端的集成测试--模拟后端api测前端功能。真正的全路径e2e我们提到独立的任务做」

- 交互表 39 条：30 条按设计件；4 条沿用现状（长按选文本 / Tab 焦点 / 图片点击缩放 / 悬停）；**双击、右键、长按（除选文本）不做**；4 条改变现状（Esc 优先关浮层、Ctrl+V 识别中忽略、相机快门防抖、右栏页签新结构）。
- `mui-rewrite` 的验收 5 收窄为**前端集成测试（模拟后端 API 测前端功能）**；真正的全路径 e2e 另立任务，见 Q-06。

### Q-06 全路径端到端测试（未开工，从 mui-rewrite 拆出）

要真 WebView / 真 Tauri 命令跑通所有可见操作，覆盖「真实后端被调用」这一层。
依赖：`mui-rewrite` 合并之后（需要稳定下来的 UI 与命令签名）。
## 2026-12-12T17:35 闪退拆为独立任务（用户）

用户原话：「别管这个了，列个独立任务。让它感觉继续做ui，现在平板的横竖屏全都不对，手机的横屏缺安全区。这次先把按键导航安全区做上再说」

### Q-07 启动闪退（独立任务，未开工）

现象：约 1/4 概率「点进去就闪退」；平板模拟器更频繁；**迁移前（ocr1）的构建在同事真机上首次使用即崩**，故为既有缺陷。
已抓到的证据（emulator-5554 / Android 8.0 / WebView 69，`pm clear` 后冷启动 3 次崩 1 次）：
```
Fatal signal 11 (SIGSEGV), fault addr 0x4, tid (RenderThread)
Cause: null pointer dereference
#00 RefBase::incStrong  #01 BpGraphicBufferProducer::connect  #02 Surface::connect
#03 Surface::hook_perform  #04 eglCreateWindowSurface  #05 EglManager::createSurface
#06 OpenGLPipeline::setSurface  #07 CanvasContext::setSurface  #08 Bridge_initialize
```
首要嫌疑：`MainActivity` 启动期调 `enableEdgeToEdge()` + JNI `setSystemBars` 改窗口标志，触发 surface 重建与 RenderThread 竞争。
待做：崩溃率基线脚本（20 次冷启动）、四组 A/B（现状 / 去 setSystemBars / 去 edgeToEdge / 两者都去）、真机机型与系统版本。
证据原件：`.dsh-tmp/mui-rewrite/evidence/tombstone-5554-renderthread.txt`（随 worktree 消失，开工前先另存）。

### Q-08 多设备布局与系统栏让位（并入 mui-rewrite）

用户原话（2026-12-12T17:35）：「现在平板的横竖屏全都不对，手机的横屏缺安全区。这次先把按键导航安全区做上再说」
- 平板横屏、平板竖屏布局都不对（用户从没见过平板横屏截图）。
- 手机横屏缺安全区：横屏时三键导航跑到右侧，**必须让位**（这是系统栏，不是之前排除的刘海/左右安全区）。
## 2026-12-12T19:41 mui-rewrite 已合并

用户原话：「合并」。验收 10/10 达成（§2.8），合并提交 `d4a3a91`，`Review: reviewer-mui@2026-12-12T13:06+08:00`。
主干门禁：`tsc` 0 / `npm test` 33 files 220 passed / `npm run build` 0 / `playwright` 2 passed / `cargo test -j 1` 全 target ok。
界面已是 MUI 9.6.0 + 设计件布局；手机竖屏/横屏、平板竖屏/横屏四种组合真机验过。
**已知未修**：Q-07 启动闪退仍在；状态栏配色「平板刷顶栏同色」尚未经用户逐字追认（见任务文档 §5 遗留 3）。

## 2026-12-13T10:53 app-icon 已合并

用户原话：「合并」。分支 `task/app-icon` 合并为 `e9ec5db`，`Review: icon-reviewer@2026-12-13T10:27+08:00`。
交付：源图 `.docs/design/app-icon/icon.svg`（用户提供）、生成器 `scripts/gen-app-icon.ps1`、说明与设计锁。
**图标不进 git**：合并后在主干跑 `.scriptsgen-app-icon.ps1 -Install` 装回原位（已执行）；换机器/新克隆必须重跑，否则还是 Tauri 默认图标。
遗留：macOS 打包未验；方形启动器被圆蒙版时四角约 2.4% 越界（圆蒙版由 `ic_launcher_round.png` 承担）；16 px 下「A」内孔消失（用户已接受）。

## 2026-12-13T12:2x 进行中的三支（快照）

| 任务 | 分支 / HEAD | 状态 |
|---|---|---|
| `safe-area` | `task/safe-area` `f925215` | 代码+文档完成，§2.8 四条全达成，已派审核者 `reviewer-safearea@2026-12-13T12:20+08:00`，等判定 |
| `rotation-layout` | `task/rotation-layout` | 第 1 轮审核需修（P1×2/P2×2/P3×2）修到一半，补跑测试与 360×800 截图后复审 |
| `fast-build` | `task/fast-build` | B 实现完成（`ocr-tauri.exe` 107→52.4 MB），第二次冷构建与 `debug info` 对照在测；安卓真机验证未做 |

### safe-area 已验的结论（设备侧）
emulator-5556 上 {三键,手势}×{竖,横} 四种组合 + 反向，主界面 5/5、设置浮层 5/5、相机取景 5/5 全 PASS；顶栏此前只让上边距，左右没让——这是用户所报横屏主题按钮落进导航栏的根因。

### fast-build 关键更正（lead 判断有误）
「构建期 zstd 压缩模型是干净编译大头」是错的：压缩只占 16.5 s。真正的大头是 ocr-tauri 自己的产物各存 55.8 MB 模型（实测带模型的是 3 个产物，不是 9 个）。用户已定「按 B 做」（模型改应用资源、不再 `include_bytes!`），验收改为双指标：干净构建 ≤ 1000 s + 构建期不再压模型且 exe ≤ 约 53 MB。

## 2026-12-13 事故记录：worktree 依赖链接

- 用 `mklink /J`（junction）把三个 worktree 的 `node_modules` 链到主仓；任何一次 `npm ci` 都会**穿透 junction 清空主仓那份**，当天坏了两次。
- 其中一次是我（lead）为了「修复」直接 `Remove-Item node_modules\* + npm ci`，把部分损坏放大成 11 分钟全量重装，还抹掉了判断真凶的现场，并一度误问 owner 是否跑了 `npm ci`。
- 技能 `references/roles/lead.md:137`、`phases.md:146`、`contracts.md:283`、`failure-modes.md:184` 早就写明「`Remove-Item -Recurse` 会跟随 junction 删到主仓」。
- **已改**：三个 worktree 全部换成 `/D` 目录符号链接（实测：删链接不穿透，目标完好）。overlay 已同步（`8aacbf5`）。
- 仍未查明：10:53 之后、10:57 之前是什么把 `node_modules` 弄坏的——没有证据，按「未查明」记。

## 2026-12-13T12:4x rotation-layout 已合并

用户原话：「合并」。分支 `task/rotation-layout` 合并为 `c1533d5`，`Review: reviewer-1@2026-12-13T10:56:03+08:00`。
验收 5/5 达成（§2.8）；第 1 轮 P1×2/P2×2/P3×2 全修，第 2 轮判「可合并」。
主干门禁：`tsc` 0 / `npm test` 连跑三次 34 files 237 passed / `npm run build` 0 / `playwright` 2 passed / `cargo test -j 1` 全 target ok（322.6 s）。
审核者报的「4 次全量 1 次整片红」在主干连跑三次未复现，记偶发。
**遗留（合并顺序相关）**：`rotation-layout` 与 `safe-area` 都改 `src/App.tsx` 与 `src/integration/layout.test.tsx`。本支设备数字（顶栏 72、内容高 1160、取景 887）量在没有 `safe-area` 的几何上，`safe-area` 合并后要在新几何上重跑一次本支验收。
另：本支文档曾有重复的 `## §0 原始材料`（G0 建档时模板未填、直接在后面追加），已在 §5 提交里删掉占位块。`safe-area`、`fast-build` 两支同样要处理。

## 2026-12-13T14:0x safe-area 已合并（第二次尝试）

用户原话：「合并」。分支 `task/safe-area` 合并为 `ef1a985`（`--no-ff`），`Review: reviewer-safearea@2026-12-13T12:20+08:00`。

**第一次合并被守卫拦下**：13:24 合进来后主干 `npm test` 红在 `src/lib/style-guard.test.ts`（设计稿 §5.9 写死 px 守卫），三处命中全在注释里（`= 18px` / `= 106px` / `= 20px`）。按规程 `git revert -m 1`（`2e81a66`），主干回绿；owner 没改白名单，把让位量折成 `theme.spacing(2.5 + 宽度/MU)` 的等价写法，五个组件的断言值一条未改。

**分支形状**：主干做过 revert，相对 merge base 本支的测试「看起来没改过」，普通 merge 会按「删除优先」吞掉 10 条用例。owner 把内容重放到 `main` 之上（`3225a64` + `7180de3`，原分支留 tag `backup-safearea` = `dbf7ffb`），再按 `--no-ff` 合。

主干门禁：`tsc` 0 / `npm test` 34 文件 **247 条** ×2 / `npm run build` 0 / `playwright` 2 passed / `cargo test -j 1` 全 target ok。

**交叉验证（主干实测）**：`x86_64` debug universal APK 372.3 MB（构建 587 s）装 `emulator-5556`：
- 连转 4 次回竖屏：`PASS entries_in_view=3/3 panel_bottom=867 viewport_bottom=915`；同一个探针在不含 `rotation-layout` 修复的旧包上是 `FAIL panel_bottom=1140`。
- `check-safe-area` 的 main / settings / camera 三面各 `5/5 combos PASS`，共 15/15。

遗留：无阻塞项。旁证一条：`gestural-landscape` 下 `import-hint` 元素盒子边缘伸进手势条带，但截图里文字在安全区之上、且不可点，不入本轮范围。

## 2026-12-13T17:0x fast-build 已合并

用户原话：「合并」。分支 `task/fast-build` 合并为 `1060280`（`--no-ff`），`Review: reviewer-1@2026-12-13T15:18+08:00`。验收 5/5，审查 4 轮。

主干门禁：`tsc` 0 / `npm test` 34 文件 247 条 / `npm run build` 0 / `playwright` 2 passed / `cargo test -j 4` 全 target ok。

**实测体积对照（两侧各一次 release 构建）**：

| 项 | 改动前 | 改动后 |
|---|---|---|
| Windows release exe | 77.2 MB | 23.7 MB |
| Windows 随附 `resources/` | — | 65.0 MB |
| **Windows 分发包总量** | **77.2 MB** | **88.7 MB（+15%）** |
| **Android arm64 APK（已签名）** | **81.5 MB** | **81.4 MB（不变）** |
| Windows release 构建 | 422 s | 332 s |
| Android release 构建 | 402 s | 261 s |

结论要按主平台读：**Android 包体积没变、构建快 35%**；只有 Windows 分发包因为放弃构建期压缩涨了 15%。§1.7 第 3 条量的 debug 产物（107→49 MB）是开发本地产物，不对外分发——用户 16:3x 指出这点后仍决定合并。

**新增队列项**：

### Q-09 模型不落盘（Android 优先，未开工）

模型字节本来就在内存（改动前在 `.so`/`OUT_DIR`，改动后在 APK assets），但 `ensure_bundled` 仍 `fs::write` 落盘再按路径加载。`ort` 2.0-rc.9 提供 `commit_from_memory` 与零拷贝 `commit_from_memory_directly`。收益在主平台：省设备 65 MB 磁盘、首启约 1.8 s。先量「每次启动解压」与「首次落盘」的取舍再定方案。

### Q-10 Windows 分发包体积回补（未开工）

把 `resources/models` 预压成 zstd 再随附，Windows 总量可从 88.7 MB 回到约 78 MB；代价是打包脚本多约 16.5 s，跑一次。

## 2026-12-13T19:4x mobile-fixes 已合并

用户原话：「合并」。分支 `task/mobile-fixes` 合并为 `e192a5a`（`--no-ff`），`Review: reviewer-mobile@2026-12-13T18:17+08:00`；用户 19:3x 裁定后追加的 `spec.md:111` 补句以 `dc75be0` cherry-pick 进主干。

验收 6/6；审查 2 轮（第 1 轮 P2×3/P3×7 → 第 2 轮 P0–P3 全 0）。主干门禁：`tsc` 0 / `npm test` 35 文件 257 条 / `npm run build` 0 / `playwright` 2 passed / `cargo test -j 4` 全 target ok。

用户能看到的四处：手机空态文案「拍照或从相册选择」（桌面不变）；结果抽屉下拖时取景区底边贴住抽屉上沿、导入面板被盖住；「段内」块框与行框同时画、点某行红框落在该行；松手回弹抽屉与取景区同一条 220ms 曲线。

**过程事故（记录在案）**：`0effa38` 一笔提交把 `src/App.tsx` 的 6 行修复一起退掉，回归用例转红后被 owner 发现并 `f43d3a9` 恢复，`git diff` 核实净影响为零。机制：审核者当时**正在 owner 的 worktree 里原地跑变异**（删掉那 6 行），owner 在它还原之前同时执行了 `git add -A` 提交，把那笔删除收了进去。这违反项目规矩「禁止多个 agent 在同一支 worktree 或分支上**同时**工作」——违规点是**同时**，不是「用了同一个 worktree」；规矩要求的是串行：一方动手期间另一方必须停。责任在 lead：派审核者时没有确保 owner 完全停手。

遗留三条：拖动每帧重渲染（真机几百行可能掉帧）；写死 px 守卫的 `SIZE_PROPS` 不含 `border`/`borderWidth`；演示数据 region 包围盒与行框是两套手写坐标。

## 2026-12-13T22:2x stage-geometry 已合并

用户原话：「合并」。分支 `task/stage-geometry` 合并为 `90a5500`（`--no-ff`），`Review: reviewer-stage-geometry@2026-12-13T21:45+08:00`。

验收 6/6（真机 V2157A 实测：内容区 720 / 导入面板 369 / 抽屉 512 / 封顶线 431）：

- 图片区高 = min(内容区 − 导入面板高, 内容区 − 实时抽屉高)，5 个拖动位置逐项复算差 **0.00**；
- 抽屉高 ≥ 导入区高 时取景区底边 == 抽屉上沿；低于时停在封顶线 431、不再随抽屉变大；
- 图片恒 **328×148**，不再被放大到整屏；
- 快拖 8×30px：4 个有缝点命中全是弹性垫层 `base-pad`，**0 次**命中选图区；抽屉高掉到 362（<369）后才命中选图区，属预期边界；
- 横屏 800×360：右栏底 360 == 视口底、导入页签可滚、滚到底提示行 358.83 ≤ 360、无横向滚动；
- 三帧样张对照不退化（差异全是既有问题）。

**用户 20:58 提的「0 高容器」被采纳成弹性垫层 `base-pad`**：选图区顶边在结果态与选择器态恒为同一位置（此前会跳 164.53px，这就是「选图区没固定在底部」的真身）。

主干门禁：`npm test` 35 文件 **261 条** / `tsc` 0 / `playwright` 2 passed / `cargo test --test merge -j 1` 2 passed。

遗留：快拖仍有一帧页面底色的缝（30px 位移时 30px，不含选图区像素；用户 22:0x 说「没感觉到」并接受，要彻底消掉须动 `src/components/Sheet.tsx`）；「导入面板量不到高 ⇒ 封顶失效」无兜底；jsdom 测不到真实 flex 几何，几何真值靠真机探针。

## 2026-12-13T22:3x theme-contrast 已合并

用户原话：「合并」。分支 `task/theme-contrast` 合并为 `0bdf429`（`--no-ff`，`src/App.tsx` 自动合并、无冲突），`Review: review-theme@2026-12-13T21:31+08:00`。

验收 7/7（用户 21:0x 批 A1+P2+乙 与两条建议扩范围；21:4x 定 O2；22:2x 看过 O2 版设备截图后认可）：

| # | 指标 | 实测 |
|---|---|---|
| 1 | 昼间状态点 vs 顶栏 | **1.00 → 4.60:1**（原先与蓝底同色，等于看不见） |
| 2 | 夜间正文/面板 | **18.73 → 8.09:1** |
| 3 | 夜间次要文字/面板 | **5.39:1**（乙修正后 `text.secondary` 才真正生效） |
| 4 | 浅色零回归 | 顶栏 `#1976d2`、「离线」文案 4.60:1、`npm test` 269 passed |
| 5 | 模拟器昼夜截图 + 用户认可 | 用户 22:2x「theme-contrast 这个行」 |
| 6 | 扫光条昼夜 | 4.60 / 8.09，与状态点同值 |
| 7 | 面板/页面 | **1.22:1**（O2：页面 `#1b1b1b`、面板 `#2b2b2b`） |

**用户能看到的**：白天顶栏那颗「离线」点从「和蓝底同色」变成白点；夜里正文从 18.73:1 降到 8.09:1、面板浮起 1.22:1、序号/耗时/「全选」这些次要文字不再和正文一样白。

**顺带查出并修掉的**：MUI 9.6 的 `Typography color` 只认 `textSecondary`，代码里 16 处 `color="text.secondary"` 一直无效（这就是夜里「一片纯白」的第二因）；顶栏「识别中」扫光条同样写死主色、白天也看不见，一并修了。

主干门禁：`npm test` 35 文件 **273 条** / `tsc` 0 / `playwright` 2 passed / `cargo test --test merge -j 1` 2 passed。

遗留：夜里面积最大的是图片里的白纸本身，配色管不到，「不刺眼」靠肉眼（已认可）；`spec.md:391 / :568`「不自造配色、深色对比交 MUI」被本支部分推翻（仅深色 palette），已在 §5 留痕。

设计件：`.docs/design/theme-contrast/`（4 个 HTML 样张 + `DESIGN.lock`，sha256 `f13914eb…`）已进主干。
## 2026-12-13T23:2x zoom-input 已合并

用户原话：「合并」。分支 `task/zoom-input` 合并为 `b77c4d4`（`--no-ff`，`Stage.tsx` 自动合并、无冲突），`Review: lead/reviewer-zoom@2026-12-13T22:05+08:00`。

验收 7/7：双指 1×→2×（另一轮到 4× 上限）、桌面滚轮 1→2.0544、框线比例误差 ≤0.01px、**页面不可缩放**（应用 meta 下 `visualViewport.scale` 1→1，同一台机 permissive meta 1→5 作阳性对照；桌面 Ctrl+=×3 + Ctrl+滚轮×5 均不变）、右键 `contextmenu {fired:2, prevented:2}`（改前 3/0）、交互回归随 280 条单测、鼠标拖动平移 120px（误差 0）且边界夹在 `(1064−768)/2 = 148.098`。

**用户能点到的**：手机上双指捏图片放大、拖动看别处、缩回 1× 复位；桌面滚轮放大、按住左键拖动平移；右键不再冒浏览器菜单、长按/拖选复制照旧；整页捏合不再放大（框线跟着图一起放大，不错位）。

**过程照实记**：owner 原方案要动 `MainActivity.kt` 关 WebView 缩放（热区），用户 21:1x 一句「撤回方案，先尝试 meta」把它撤了——`MainActivity.kt` 最终 diff 为空。

主干门禁：`npm test` 39 文件 **296 条** / `tsc` 0 / `playwright` 2 passed / `cargo test --test merge -j 1` 2 passed。

遗留：真机手指长按选中 OCR 文本未验（两台模拟器注入都复现不出，绕过守卫结果相同 → 非本支引入），待用户真机自验；双指与抽屉下拉共用 document 触摸，误触概率低但无测试覆盖。
## 2026-12-14T00:0x icon-plate 已合并

用户原话：「合并」。分支 `task/icon-plate` 合并为 `329d995`（`--no-ff`），`Review: icon-reviewer@2026-12-13T23:45+08:00`。

验收 10/10：白底不透明占比 **0.9588 vs 设计件 0.9586**（差 0.021 个百分点）、半径反解 **224.2 vs 224.8**、字形越出白底 **0**（改动前 1509）、16 px 墨量 **51.76 ≥ 48.93**、31 个文件重跑**逐字节相同**（含 icns）、设计锁三方一致。

**用户能看到的**：图标从「四角线框 + A 飘在透明底上」变成「圆角白方块 + 蓝字形」。深色任务栏/深色应用底上一眼可见；Windows 浅色任务栏上白底与底色 1.11:1，那里看起来与之前一样——用户选 B 时的知情取舍。

**合并后已执行**：`.scriptsgen-app-icon.ps1 -Install`（桌面 16 个 + 安卓 15 个重装回原位），并验 `src-tauri/icons/icon.png` 512×512、左边中点 `(255,255,255,255)`、角点 alpha 0。**换机器或新克隆后必须重跑这一步**，否则还是旧图标（图标不入 git）。

主干门禁：`npm test` 39 文件 **296 条** / `tsc` 0 / `playwright` 2 passed / `cargo test --test merge -j 1` 2 passed。

遗留：浅色任务栏白底不可辨；16 px 墨量比无底板版低 10.1%；macOS `.icns` 未打包；方形图被安卓圆蒙版裁切约 2.4%（旧遗留）。
## 2026-12-14T08:1x select-copy 已合并

用户原话：「合并」。分支 `task/select-copy` 合并为 `0823ddc`（`--no-ff`），`Review: reviewer-select@2026-12-14T00:57+08:00`。

验收 6/6（浏览器探针，412×915 dpr2.625 + 1280×800 dpr2；用户 00:1x 明确「这个全在前端，浏览器验一下应该足够」）：

| # | 实测 |
|---|---|
| 1 | 段落模式点图片上段落框：蓝 → 红 → **蓝**，第二下真的取消 |
| 2 | 段内 `[true,false]` → 点段落勾选框 → `[true,true]` → 再点 `[false,false]` |
| 3 | 设置第三项「移除末尾换行符」，打开即勾上 |
| 4 | 勾着复制全部：14 行 → **2 段 / 199 字符**（段内相连、段间 1 换行）；关掉 → **14 行 / 211 字符** |
| 5 | 界面 `user-select` 全 `none`，顶栏拖选空选区；行文本与段落正文 `text`，能真选中 |
| 6 | 选中与未选中行框 computed 都是 **1px**；选中靠红边 + 浅底 + 左侧红条辨认 |

**根因**：同一套「整段全选 / 取消」规则被复制了三份，结果头部那份是对的，图片框（只能加不能减）与段落勾选框（逐行取反）各错一种；现收成一个 `src/lib/result.ts` 的 `toggleGroup` 三处共用。

主干门禁：`npm test` 39 文件 **310 条** / `tsc` 0 / `playwright` 2 passed / `cargo test --test merge -j 1` 2 passed。

**待用户决定**：已批设计件 `spec.md:111`（该行 2px 红框）、`:112`（点击区域框 = 勾选该段全部行）、`:185`（两项）仍写着旧口径，被用户更晚的原话推翻但没回写；不改的话下一个照 spec 实现的人会写回旧行为。

遗留：第 5 条只有 Chromium 级证据（用户不做真机复验）；开关不做持久化按用户「不用」执行。
