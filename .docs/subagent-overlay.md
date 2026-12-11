# 项目 overlay：ocr2

<!-- 能力名 → 本项目命令。没填的项按技能 references/environment.md 的缺省值执行。
     本文件的命令由 owner 在 §1.3 核实后修正；标「待核实」的不得当作已跑过。 -->

## 主干与版本控制

```
trunk: main
```

## worktree 工具

```
worktree_create: git worktree add -b task/<slug> <dir> <base>
worktree_list:   git worktree list --porcelain
worktree_remove: git worktree remove <dir>
```

worktree 根固定 `F:\programing\ocr2_wt\<slug>`。删除分支另做 `git branch -d task/<slug>`。

## 门禁命令

| # | 用途 | 命令 | 期望 |
|---|---|---|---|
| 1 | 单测 | `npm test`（vitest run） | 末行 `Tests  N passed`，exit 0 |
| 2 | 类型 | `npx tsc --noEmit` | 无输出，exit 0 |
| 3 | 层依赖 | 无 | — |
| 4 | 其它 | `cargo test --manifest-path src-tauri/Cargo.toml`（模型/字典回归） | 全 passed |
| 5 | 其它 | `npx playwright test`（e2e，需系统 Chrome，`channel: "chrome"`） | 全 passed |

时长：1/2 数十秒；4 首次编译较久（release 已开 fat LTO，约 8–10 分钟）；5 需要前端已 build。
1/2/4 可并行，5 要等 2 之后。**待核实**：本轮由 owner 跑一次确认命令与期望末行。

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

- `src-tauri/target`（约 47 GB）、`node_modules`、`src-tauri/gen/android/app/build`、
  `ppocr-rs-local/target`（约 274 MB）全是生成物，不进仓库。
- 模型不进 runtime 下载：构建期由 `build.rs` 压进二进制。

## 引用扩展名白名单

```
ref_exts: ts tsx rs css json md ps1 html
```
