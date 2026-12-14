# 项目 overlay：ocr2

<!-- 能力名 → 本项目命令。没填的项按技能 references/environment.md 的缺省值执行。
     本文件的命令由 owner 在 §1.3 核实后修正；没有实测过的命令不得写进门禁表。 -->

## 主干与版本控制

```
trunk: main
```

## worktree 工具

```
worktree_list:   git worktree list --porcelain
worktree_remove: git worktree remove <dir>

# 建 worktree 并挂 node_modules（Rust 的 target 不要共享，见下）
worktree_create_ps1: git worktree add -b task/<slug> <dir> <base>; New-Item -ItemType Directory -Force "<dir>\node_modules" | Out-Null; Get-ChildItem "F:\programing\ocr2\node_modules" -Force | ForEach-Object { if ($_.PSIsContainer) { cmd /c mklink /D "<dir>\node_modules\$($_.Name)" "$($_.FullName)" | Out-Null } else { cmd /c mklink "<dir>\node_modules\$($_.Name)" "$($_.FullName)" | Out-Null } }
```

worktree 根固定 `F:\programing\ocr2_wt\<slug>`。删除分支另做 `git branch -d task/<slug>`。

## 门禁命令

| # | 用途 | 命令 | 期望 |
|---|---|---|---|
| 1 | 前端单测 | `npm test`（vitest run） | 末行 `Test Files 39 passed (39)` / `Tests 310 passed (310)`，exit 0（2026-12-14 主干实测；13 / 257 / 296 都是过时值） |
| 2 | 类型 | `npx tsc --noEmit` | 无输出，exit 0 |
| 3 | 层依赖 | 无 | — |
| 4 | Rust 单测 | `cargo test --manifest-path src-tauri/Cargo.toml --test merge` | `test result: ok. 2 passed`，exit 0 |
| 5 | e2e | `npx playwright test`（需系统 Chrome，`channel: "chrome"`，配置自起 `npm run dev`） | `2 passed`，exit 0（2026-12-14 实测；旧值 6 已过时）；产物落 `.dsh-tmp/pw-results` |
| 6 | 构建 | `npm run tauri build -- --no-bundle` | 出 `src-tauri/target/release/ocr-tauri.exe` |

`cargo test`（不带 `--test`）**现在全量可跑**（2026-12-12 复核：`cargo test -j 1` exit 0，五个 target 全绿）。此前的「编译不过」记录已过时——`tests/ocr_models.rs` 在 `75e0a39` 就换成了两参 `ensure_bundled`。**并行**跑才会撞产物竞态，见下方已知陷阱。
2026-12-11 搬迁前就是这样，不是本轮引入；要跑 Rust 测试走第 4 行那条子集，或先修该测试。

时长（2026-12-11 实测）：1 约 1 s、2 约 3 s、5 约 9 s，4 首次编译较久（依赖 `ort` 与 `tauri`）；
6 在全新 target 上约 8–12 分钟（release 开了 fat LTO、`opt-level = "z"`）。1/2/4 可并行，6 要等 2。

## 截图与真机验证

```
screenshot: chrome-devtools-mcp（new_page → resize_page → take_screenshot），桌面与 1080×2400 手机各一档
```

无浏览器可用时走「文字规格 + 未在浏览器验证」。真机/模拟器用 `adb exec-out screencap -p`。

## 状态文档

```
status_doc: .docs/STATUS.md
```

## 热区（不许并行、改动必须申报）

- `src-tauri/gen/android/**` —— 其中的 MainActivity.kt / proguard 规则 / ndkVersion 是手改的，
  只有 `tauri android init` 会重生成，重跑即丢改动。
- `src-tauri/build.rs` 与 `src-tauri/resources/models/**` —— 模型 zstd 打包与产物体积。
- `src-tauri/Cargo.toml` 的 `[profile.release]` —— 改一次全量重编 8–10 分钟。

## 设计基线

- 本轮无外观改动。后续：视口 手机 1080×2400 / 桌面 1280×800，字体加载与 DPR 由当时的任务核实。

## 已知陷阱

- `src-tauri/target`（在 ocr1 里约 46 GB）、`node_modules`、`src-tauri/gen/android/app/build`、
  `ppocr-rs-local/target` 全是生成物，不进仓库。
- 模型不进 runtime 下载：构建期由 `build.rs` 压进二进制。
- 模型与图标**不在 git 里**（`.gitignore` 排除：`models/`、`src-tauri/resources/models/`、`src-tauri/icons/`、android 的 mipmap 与两个 `ic_launcher_*.xml`），
  只存在于工作区。克隆/换机后要先把它们补回原位，否则 `build.rs` 报「读模型 … 失败」、`tauri-build` 找不到 `icon.ico`。
- **两处 models 别搞混**：`src-tauri/resources/models/` 是构建期打包的 5 个文件（`pp_ocrv6_*/` 与 `pp_doclayout_v4/`）；
  仓库根 `models/` 是原始 Paddle 导出（`PP-OCRv6_small_*_onnx/inference.onnx`），构建不读。
  两者都不能被 `.gitignore` 吃掉（`ppocr-rs-local/.gitignore` 里就有一条 `*.onnx`，只作用于它自己的子树）。
- **`cargo test` 并行跑会撞产物竞态**（2026-12-13 实测）：干净 target 上 `cargo test --no-run`（默认 16 线程、`--timings`）在收尾失败——`error[E0786]: found invalid metadata files for crate ocr_tauri_lib`，`test "merge"` 与 `test "layout"` 编不过，exit 101，墙钟 506.8 s；紧接着同一条命令重跑 → exit 0、30.3 s。**非确定性**。
  此前这条写的是「`found staticlib … instead of rlib`（proc-macro 产物的 debug/build 竞态）」，与实测不符：失败的是 app 自己的 crate（`[lib] crate-type = ["staticlib", "cdylib", "rlib"]`），发生在把它的 rlib 元数据交给测试 target 那一步，跟 proc-macro 无关。
  稳妥写法：`cargo test -j 1`。要根治得收窄 `crate-type`（桌面不需要 staticlib/cdylib，只有 Android/iOS 打包需要）。
  **计时口径**：`-j 1` 的墙钟是串行排队时间，不能当「干净构建耗时」报给用户。
- Android `jniLibs/` 里的 so 在 ocr1 是软链（指向 `target/<triple>/release/` 与 NDK）。整目录复制会把链接目标实体化，
  137 MB 白占盘；`app/.gitignore` 本来就把它们排除，`tauri android build` 时重新生成。

## 引用扩展名白名单

```
ref_exts: ts tsx rs css json md ps1 html
```

## 本机环境事实（2026-12-12 实测）

| 变量 | 值 | 缺了会怎样 |
|---|---|---|
| `JAVA_HOME` | `C:\Program Files\Eclipse Adoptium\jdk-17.0.14.7-hotspot` | `tauri android build` 在 Gradle 一步失败：`JAVA_HOME is set to an invalid directory` |
| `ANDROID_HOME` / `ANDROID_SDK_ROOT` | `D:\AndroidSDK` | 找不到 SDK |
| `ANDROID_NDK_ROOT` / `NDK_HOME` | `D:\AndroidSDK\ndk\28.2.13676358` | 找不到 NDK，Rust 交叉编译失败 |

以上已写入用户级环境变量；**已在运行的终端与 IDE 需要重开**才看得到。

## 待补：设计基线

`.docs/design/ui-design-spec/`（spec.md / mock.html / motion.html / edges.html / DESIGN.lock）在 `ui-design-spec` 任务合并后生效；
此前本节写“本轮无外观改动”。
### worktree 的依赖目录（2026-12-13 三次修订，按技能 lead 卡）

**做法只有一个：worktree 里的 `node_modules` 是真实目录，里面每一项是指回主仓的绝对软链。**
不用 junction，也不用「整个 node_modules 一个目录链接」——那是前三次事故的共同原因。

```powershell
# 由 overlay 的 worktree_create_ps1 自动做，正常不需要手敲
New-Item -ItemType Directory -Force "<wt>\node_modules" | Out-Null
Get-ChildItem "F:\programing\ocr2\node_modules" -Force | ForEach-Object {
  if ($_.PSIsContainer) { cmd /c mklink /D "<wt>\node_modules\$($_.Name)" "$($_.FullName)" | Out-Null }
  else                  { cmd /c mklink    "<wt>\node_modules\$($_.Name)" "$($_.FullName)" | Out-Null }
}
# 验落点（--preserve-symlinks 才看得到 worktree 那一侧）
node --preserve-symlinks -e "console.log(require.resolve('vitest'))"   # 必须在 <wt> 内
```

为什么逐项、而不是整目录一个链接：

| 场景 | 整目录链接（junction 或 `/D`） | 真实目录 + 逐项软链 |
|---|---|---|
| worktree 里跑 `npm ci` | 清空主仓那份（npm 先删后装） | 只动本 worktree 的真实目录 |
| `git worktree remove` | junction 会穿透到主仓（2026-12-13 实测：目标被清空） | 删的是链接，主仓不受影响 |
| 换依赖版本 | 牵连主仓 | 只重装本 worktree |

- `src-tauri/target` 绝不能共享：cargo 指纹按源码内容算，两条分支代码不同，共享会让彼此产物反复失效（每次 8–10 分钟），外加两进程抢锁。独立 target 各占十几 GB，磁盘够用。
- 想省重复编译用 `sccache`（跨 target 复用），不要共享 target 目录。
- `package.json`/`package-lock.json` 改了的任务**必须自己装一份**：先删掉 `node_modules` 这个真实目录（里面全是链接，删链接不动主仓），再 `npm ci`。
- 删 worktree 前逐个查重解析点：`Get-ChildItem <wt> -Recurse -Force -Directory | Where-Object { $_.LinkType }`。**出现 `Junction` 或指向 `node_modules` 本身的目录链接，先摘链再删**——`git worktree remove` 遇到 junction 会穿过它。
- 安全删单个链接：`[System.IO.Directory]::Delete($p, $false)`（只删重解析点）；`cmd /c rmdir $p` 亦可。**不要**对它用 `Remove-Item -Recurse`。

### libonnxruntime.so 必须手工放（两个任务都踩过）

`jniLibs` 下有三个 so，来源完全不同：

| 文件 | 从哪来 | 进 git 吗 |
|---|---|---|
| `libocr_tauri_lib.so` | 本项目 Rust 编译（`tauri android build` 自己软链进来） | 不进（产物） |
| `libc++_shared.so` | NDK（同上，自动软链） | 不进（SDK 提供） |
| **`libonnxruntime.so`** | **只能手工放**，arm64 约 16.8 MB、x86_64 约 19.4 MB | 不进（见下） |

- 安卓端 `ort` 用 `load-dynamic`，**构建不会提供这个库**；`%LOCALAPPDATA%\ort.pyke.io` 缓存里只有 `x86_64-pc-windows-msvc`，**没有 aarch64-linux-android**。
- 位置：`src-tauri/gen/android/app/src/main/jniLibs/<abi>/libonnxruntime.so`，被 `gen/android/app/.gitignore` 的 `/src/main/jniLibs/**/*.so` 忽略。
- 新 worktree 的 `jniLibs` 默认**只有 x86_64**（模拟器用），**没有 arm64-v8a**。要出真机包先把 arm64 那份放进去。
- 可用来源：`F:\programing\ocr1\ocr-tauri\src-tauri\gen\android\app\src\main\jniLibs\arm64-v8a\libonnxruntime.so`（或在真机包验证过的副本里取）。
- **症状**：APK 能编出来、能安装，但一加载引擎就失败，界面停在「加载模型中」不返回；logcat 里是 `dlopen` 失败，不是 Rust panic。**构建通过不代表能跑**，安卓端验证必须真的在设备上跑一次识别。

复制到新 worktree 的一行：

```powershell
$src='F:\programing\ocr1\ocr-tauri\src-tauri\gen\android\app\src\main\jniLibs'
$dst="$wt\src-tauri\gen\android\app\src\main\jniLibs"
New-Item -ItemType Directory -Force "$dst\arm64-v8a","$dst\x86_64" | Out-Null
Copy-Item "$src\arm64-v8a\libonnxruntime.so" "$dst\arm64-v8a\" -Force
Copy-Item "$src\x86_64\libonnxruntime.so" "$dst\x86_64\" -Force
```

### Android 资源与库：不止 .so，`res/mipmap-*` 也必须先补

`tauri android build` 只会自动放进 `libc++_shared.so` 与本项目 `libocr_tauri_lib.so`，**ORT 的 dylib 与启动器图标都不会自动生成**：

| 缺什么 | 症状 |
|---|---|
| `jniLibs/<abi>/libonnxruntime.so` | 能编能装，加载引擎 `dlopen` 失败，界面停在「加载模型中」或直接 panic |
| `src-tauri/gen/android/app/src/main/res/mipmap-*/`（及两个 `ic_launcher_*.xml`） | **编译期直接失败**：AAPT `resource mipmap/ic_launcher not found` |

两者都在 `.gitignore` 里，新 worktree 默认都没有。从 `F:\programing\ocr1\ocr-tauri\src-tauri\gen\android\app\src\main\res\` 与 `...\jniLibs\` 拷，或用主仓 `F:\programing\ocr2\` 里现成的。

**设备协调**：只有两台 AVD。两个任务并行时，一台归一个任务（当前：崩溃任务用 `emulator-5554`，模型任务用 `emulator-5556`），否则日志里会出现「不是我点的」事件，证据作废。

### 转屏前必须关自动旋转

`settings put system user_rotation 1` 在 `accelerometer_rotation=1` 时**不生效**：`dumpsys window displays` 仍是 `ROTATION_0`，前台视口不变，而这不会报错。任何转屏脚本先做两步、收尾恢复：

```powershell
adb -s emulator-5556 shell settings put system accelerometer_rotation 0
adb -s emulator-5556 shell settings put system user_rotation 1
# 收尾
adb -s emulator-5556 shell settings put system accelerometer_rotation 1
```

探针要按方向断言（竖 412×915 / 横 915×412 @dpr 2.625，视口差 2px 内），否则「方向没落地也打 PASS」——`safe-area` 第 1 轮审核就是这么查出五份「横屏」证据其实全是竖屏的。

### 模拟器会被会话重启清掉

最近三次会话/进程重启里，`emulator-5554` 与 `emulator-5556` 都被清空过：`adb devices` 变空、已装的应用与推到 `/sdcard` 的样张一起消失，正在跑的探针会中途断掉。

- 每次动设备前先 `adb wait-for-device`，并确认 `dumpsys package com.ppocr.shell` 里 app 还在、版本是你期望的那个。
- 探针脚本要能容忍中途掉线（记录到第几轮、为什么停），不要把「被清掉」写成「测试通过」。
- 需要多轮证据时，宁可分两段跑并各自留档，也别指望一次跑满。

### 共享 node_modules 的 worktree 绝对不许跑 `npm ci` / `npm install`

2026-12-13 事故：主仓 `node_modules` 变成空目录（0 条目），根因是某个 worktree 的 `node_modules` 是 junction 指向主仓，而它跑了 `npm ci`——npm 会先清空 `node_modules` 再装，通过 junction 等于把主仓那份清掉了。

规矩：
- **不要用 junction（`mklink /J`），用目录符号链接（`mklink /D`）**：junction 会被递归删除穿透（`Remove-Item -Recurse` / `fs.rmSync(recursive)` 会删进主仓），符号链接只删链接本身（2026-12-13 实测：删链接后目标里的文件仍在）。技能 `references/roles/lead.md:137`、`phases.md:146`、`contracts.md:283`、`failure-modes.md:184` 都明确写了这个坑。
- 主仓 `node_modules` 是空目录时，症状是 `'vitest' is not recognized` 或 `Cannot find module '@mui/material'`；修复就是主仓重跑一次 `npm ci`（约 8 分钟）。
- 判断是否被误清：`(Get-ChildItem node_modules -Force).Count` 为 0 即命中。

### 编译加速现状（2026-12-13 实测）

- **sccache 已装并设为用户级 `RUSTC_WRAPPER`**（`C:\Users\1\.cargo\bin\sccache.exe`）。代价：新开终端才生效。
- 干净 target 的 `cargo test --no-run -j 1`：**首次 20.1 min（缓存空）→ 第二次 11 min（Rust 编译全部命中）**。命中率 50% 是累计值，第二次那轮实际是全命中。
- **热态增量**（不动代码）`cargo test -j 1`：**2.1 s**。
- 结论：sccache 省的是「新 worktree / 清 target 后重编」，对同一 target 的日常跑测没帮助；真正省时间的是别乱删 `target`。
- 干净编译的下限由 `build.rs` 的模型 zstd 压缩 + Windows 链接组成，这两步不进 sccache，约 6–8 分钟省不掉。

### 2026-12-13 事故复核：junction vs 符号链接

- 用 `mklink /J` 把三个 worktree 的 `node_modules` 链到主仓，结果任何一次 `npm ci` 都会**穿透 junction 清空主仓那份**；当天坏了两次，其中一次是我自己为了「修复」而执行的 `Remove-Item + npm ci`，把部分损坏放大成 11 分钟全量重装。
- 实测对比（同一台机器）：

  | 操作 | `/J` junction | `/D` 符号链接 |
  |---|---|---|
  | `Remove-Item -Recurse <链接>` | 穿透，删到目标内容 | 只删链接，目标完好 |
  | `node fs.rmSync(<链接>, {recursive:true})` | 穿透 | 只删链接，目标完好 |

- **结论**：要共享依赖就用 `/D`；不要用 `/J`。技能里早就写了「`Remove-Item -Recurse` 会跟随 junction 删到主仓」，是执行时没照做，不是文档没写。
- **2026-12-13T12:48 再次发生，机制不同**：我此前写「三个 worktree 全部换成 `/D`」是错的——只重建了 `fast-build`，`rotation-layout` 与 `safe-area` 一直是 `/J`。删 `rotation-layout` worktree 时 `git worktree remove` 穿透 junction 清空了主仓 `node_modules`（目录 mtime 12:48:20，与删除同一时刻），代价是第三次 11 分钟重装。
- 复现实验（`.dsh-tmp/wttest2`）：junction + `git worktree remove --force` → 目标目录存在、条目 2→0；`/D` 符号链接 + 同命令 → 目标与内容完好。
- **教训**：把「我改过了」当成已核实。判断共享目录是否安全，只能看当场 `LinkType` 的输出。
