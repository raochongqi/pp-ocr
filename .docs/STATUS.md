# 状态：ocr2（PP-OCRv6 离线识别）

一句话：PP-OCRv6 的 Tauri 外壳。版面分析 + 文字识别全部在本机完成，不联网；产物是 Windows x64 桌面应用与 Android arm64 包。
本仓 2026-12-11 从 `F:\programing\ocr1\ocr-tauri\` 搬来，现在自己就是完整的应用仓库。

更新：2026-12-11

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
| 3 | Rust 单测（当前可跑的子集） | `cargo test --manifest-path src-tauri/Cargo.toml --test merge` | `test result: ok. 2 passed` | 首次编译较久 |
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

- 2026-12-11 `migrate-repo`：应用本体、`ppocr-rs-local`、两处模型从 ocr1 搬入本仓根；改 4 处相对路径（`src-tauri/Cargo.toml` 三个 path 依赖、`src-tauri/src/models.rs` 的仓库内 models 回退根）。详见 `.docs/tasks/migrate-repo.md`。
- 2026-12-11 仓库初始化。
