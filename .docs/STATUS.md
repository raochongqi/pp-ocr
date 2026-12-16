# 状态：ocr2（PP-OCRv6 离线识别）

一句话：PP-OCRv6 的 Tauri 外壳。版面分析 + 文字识别全部在本机完成，不联网；产物是 Windows x64 桌面应用与 Android arm64 包。
本仓 2026-12-11 从 `F:\programing\ocr1\ocr-tauri\` 搬来，现在自己就是完整的应用仓库。

更新：2026-12-16。**历史过程不在这里留**——每件事的验收数字、审查意见、合并提交、遗留都在 `.docs/tasks/<slug>.md` 的 §5，本文件只写「现在是什么样、还差什么」。

## 仓库布局

| 路径 | 是什么 |
|---|---|
| `src/` | 前端（React 19 + MUI 9.6 + Vite）。`App.tsx` 是唯一页面，`lib/` 是纯逻辑与被单测覆盖的部分 |
| `src-tauri/` | Rust 侧（Tauri 2）。`src/lib.rs` 命令层、`src/ocr.rs` 识别引擎、`src/models.rs` 模型落盘与定位、`src/layout/` 版面分析 |
| `src-tauri/resources/models/` | **构建要用的模型**：`build.rs` 把这里的 5 个文件 zstd 压进二进制 |
| `models/` | 原始 Paddle 导出（`inference.onnx` + `inference.yml`）。构建不读，留着换模型/量化时对账 |
| `ppocr-rs-local/` | `ppocr-rs` 的本地 fork（OCR 内核），以 path 依赖接入 |
| `src-tauri/gen/android/` | Android 工程。`MainActivity.kt`、`app/build.gradle.kts` 的 `ndkVersion`、`app/keep-ppocr.pro` 是手改的，重跑 `tauri android init` 会覆盖 |
| `scripts/pack-android.ps1` | Android 包收尾：strip `libc++_shared.so`、zipalign、debug 签名 |
| `scripts/gen-app-icon.ps1` | 图标生成器：`-Install` 装回 `src-tauri/icons` 与安卓 mipmap；图标不入 git，换机必跑 |
| `.docs/design/` | 已批设计件与 `DESIGN.lock`（布局/交互/深色配色/图标） |
| `.docs/tasks/` | 每个任务一份，§5 是收尾 |
| `.docs/subagent-overlay.md` | 能力名 → 本项目命令（门禁、设备、热区、已知陷阱） |

## 门禁（2026-12-16 主干实测）

| # | 用途 | 命令 | 期望 | 耗时 |
|---|---|---|---|---|
| 1 | 前端单测 | `npm test` | `Test Files 39 passed (39)` / `Tests 319 passed (319)` | ~40 s |
| 2 | 类型 | `npx tsc --noEmit` | 无输出，exit 0 | ~5 s |
| 3 | e2e | `npx playwright test`（系统 Chrome，自起 `npm run dev` 在 1420） | `2 passed` | ~15 s |
| 4 | Rust 单测 | `cargo test --manifest-path src-tauri/Cargo.toml --test merge -j 1` | `test result: ok. 2 passed` | 热态秒级 |
| 5 | 构建（桌面） | `npm run tauri build -- --no-bundle` | `src-tauri/target/release/ocr-tauri.exe` | ~5–6 min |
| 6 | 构建（安卓） | `npm run tauri android build -- --target aarch64` + `scripts/pack-android.ps1` | 签名 APK，native-code 仅 `arm64-v8a` | ~5 min + 收尾 |

- `cargo test` **默认用并行**（不要默认写 `-j 1`：626.9 s → 1087 s）。偶发 `E0786` 产物竞态是非确定性的，先重跑；连续复现才降 `-j 1` 并记账。根治见队列「收窄 crate-type」。
- 安卓构建前必须有 `jniLibs/arm64-v8a/libonnxruntime.so`（构建不提供）与 `res/mipmap-*`、`src-tauri/icons/`，三者都不进 git。
- 环境变量（`JAVA_HOME` / `ANDROID_HOME` / `NDK_HOME`）与设备协调见 overlay。

## 二进制与生成物

- **模型与图标不进 git，但必须留在工作区**（`.gitignore` 覆盖）：`models/`、`src-tauri/resources/models/`、`src-tauri/icons/`、安卓 `res/mipmap-*/` 与两个 `ic_launcher_*.xml`。新克隆要先补回，否则 `build.rs` 读不到模型、`tauri-build` 找不到 `icon.ico`；图标可用 `scripts/gen-app-icon.ps1 -Install` 生成。
- 进仓库的二进制只有安卓 `gradle-wrapper.jar`。
- 不进仓库的生成物：`node_modules/`、`dist/`、`src-tauri/target/`、`src-tauri/gen/schemas/`、安卓 `build/` `.gradle/` `.kotlin/` `.tauri/`、`jniLibs/*.so`。

## 已批设计（当前生效）

| 设计件 | 管什么 | 不管什么 |
|---|---|---|
| `.docs/design/ui-design-spec/` | 布局、组件职责、状态、动画、边界；`spec.md` 里还写着**已被推翻的旧口径**（见队列「spec 回写」） | 配色/字号/圆角等视觉（由 MUI 承担） |
| `.docs/design/mobile-fixes/` | 结果抽屉与取景区的跟手口径（其中「取景区底边贴抽屉上沿」已被实时抽屉公式取代） | — |
| `.docs/design/theme-contrast/` | 深色 palette（P2 + O2）、顶栏状态点/扫光条取色 | 图片本身的白纸 |
| `.docs/design/icon-plate/` | 图标源 `mock.svg`（圆角白底，变体 B）与 `DESIGN.lock` | 字形几何（沿用 `.docs/design/app-icon/icon.svg`） |

每个目录里的 `DESIGN.lock`（sha256 + 批准原话）是「用户批过什么」的唯一凭据。

## 队列（未完成）

| 项 | 状态 | 卡在哪 / 下一步 |
|---|---|---|
| **结果抽屉中间档上抬露选图区（drawer-lift-leak）** | 进行中（2026-12-16 建档） | 用户 2026-12-16：中间档把抽屉向上抬会让底部文件选择区从应用底部露出（用户怀疑没有固定 bottom=0 导致容器高度动态变化）；owner 规划中 |
| **设置项「矢量识别框」（vector-boxes）** | 进行中（2026-12-16 建档） | 用户 2026-12-16：能否加设置项「矢量识别框」，密集区域 1px 的框放大后变成数 px 遮挡；owner 规划中 |
| **spec 回写** | 未开工 | `spec.md:111`（该行 2px 红框）、`:112`（点击区域框 = 勾选该段全部行）、`:185`（两项）已被用户更晚的原话推翻；不回写的话照 spec 实现的人会写回旧行为。待用户决定是否开 T1 任务 |
| Q-02 测试 | 部分交付 | 前端集成测试已随 `mui-rewrite` 交付；**后端覆盖率门槛、「所有可见操作」清单口径待用户定** |
| Q-06 全路径 e2e | 未开工 | 依赖已解除；需先定「所有可见操作」清单 |
| Q-09 模型不落盘 | 未开工 | 模型字节已在 APK/二进制内，但 `ensure_bundled` 仍落盘再按路径加载；`ort` 有 `commit_from_memory`，收益在 Android 省 65 MB 磁盘 / 首启约 1.8 s，先量取舍 |
| Q-10 Windows 分发包体积回补 | 未开工 | 把 `resources/models` 预压 zstd 再随附，可从 88.7 MB 回到约 78 MB，代价打包多约 16.5 s |
| Q-03 其它 bug | 未开工 | 用户「之后再说」，无清单 |
| 收窄 `crate-type` | **只是假设，没有实验证据** | `[lib] crate-type = ["staticlib", "cdylib", "rlib"]` 同一个 crate 出三种产物，测试 target 要它的 rlib 元数据时偶发 `E0786`。但**没有任何 A/B 实测**证明收窄后竞态消失；要证明得在干净 target 上对照跑（每次约 20 min）。现状应对：撞了就重跑，连续复现才降 `-j 1` |

## 已知遗留（跨任务汇总）

- **启动闪退（Q-07）**：`dbfa773` 用「返回即杀进程」止血，上游 `tauri#15671` 修好后要回正解。
- **拖动性能**：结果区拖动仍走 React 状态重渲染，真机几百行时可能掉帧（未量）。
- **一帧缝**：快拖时图片区与抽屉之间有一帧页面底色（30px 位移时 30px 宽），不含选图区像素；用户 2026-12-13 说「没感觉到」并接受，彻底消除须让图片区高与抽屉位移同帧写入（动 `Sheet.tsx`）。
- **封顶失效的静默路径**：导入面板量不到高时 `min` 封顶失效、图片又能长到整屏；界面不报错。
- **jsdom 测不到真实 flex 几何**：`layout` 相关测试只钉「喂进去的值与接线」，几何真值靠真机/浏览器探针。
- **真机长按选中 OCR 文本未验**：两台模拟器的注入路径都复现不出（绕过守卫结果相同），待用户真机自验。
- **深色下图片白纸**：夜里面积最大的是图片本身，「不刺眼」靠用户肉眼（已认可）。
- **浅色任务栏上图标白底不可辨**（1.11:1，用户选 B 时知情）；16 px 墨量比无底板版低 10.1%。
- **macOS `.icns` 只验格式**，本机无 macOS 未打包；方形图被安卓圆蒙版裁切约 2.4%。
- **写死 px 守卫**：`style-guard.test.ts` 的 `SIZE_PROPS` 不含 `border` / `borderWidth`。
- **Windows 分发包 88.7 MB**（比改动前 +15%），见 Q-10。

## 决定记录（仍生效）

- 2026-12-11：**模型不进 git**（后续会变）；**现有图标不进 git**（自己做，见 icon 任务）。
- 2026-12-12：**MUI 9.6.0**（`@emotion/react` / `@emotion/styled` / `@mui/icons-material` 同线）；**不用 CSS 变量主题、不开 `nativeColor`**，代价是 Chrome 69 丢弃 `:where/:has/:not(a,b)` 三类纯视觉规则。依据 `.docs/investigations/mui-webview-compat.md`。
- 2026-12-12：**设计件只做布局 + 功能**（界面结构、组件职责、状态、动画、界面变换、边界），不定义配色/字号/圆角——视觉由 MUI 承担。
- 2026-12-12：交互表 39 条——30 条按设计件；4 条沿用现状（长按选文本 / Tab 焦点 / 图片点击缩放 / 悬停）；**双击、右键、长按（除选文本）不做**；4 条改现状。e2e 只做前端集成测试，全路径另立 Q-06。
- 2026-12-13：深色 palette 由 `theme-contrast` 覆盖（P2 + O2：页面 `#1b1b1b`、面板 `#2b2b2b`、正文 8.09:1、次要 5.39:1）；这**部分推翻** `spec.md:391 / :568`「不自造配色、深色对比交 MUI」，推翻范围仅限深色 palette。
- 2026-12-13：安卓不做 adaptive icon（legacy 方形 PNG）；图标源图字形来自用户提供的 `icon.svg`。

## 历史索引

`migrate-repo` `ui-design-spec` `mui-rewrite` `safe-area` `rotation-layout` `mobile-fixes` `fast-build` `q07-startup-crash` `app-icon` `model-switch-slow` `stage-geometry` `theme-contrast` `zoom-input` `select-copy` `icon-plate` `dense-image-crash` `zoom-rerender` `drawer-snap` —— 各自的验收数字、审查往来、合并提交与遗留都在 `.docs/tasks/<slug>.md` §5。