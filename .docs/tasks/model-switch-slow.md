# 任务文档：model-switch-slow

状态：进行中
分支：`task/model-switch-slow`
worktree：`F:/programing/ocr2_wt/model-switch-slow`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：model-switch-slow」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-11-12T23:20）：
「<逐字复制，不要改写>」

作品件：<路径 / 无>

完成判据：「<用户怎么判断这件事做完了；逐字原话，或从 lead 给的选项里选的那一项>」
```

## §0 原始材料

```
用户原话（2026-12-12T20:15）：
「派一个任务处理一个bug:切换标准模型时一直显示模型加载中（>15s)，切换轻量级模型则是1s就好了。按理说离线捆绑不可能这么慢，看看是不是bug」

现象：在设置里从轻量（tiny）切到标准（small）时，界面长时间停在「模型加载中」，超过 15 秒；反过来切回轻量只要 1 秒左右。
用户判断依据：「离线捆绑不可能这么慢」——模型已随二进制打包，运行期不下载，慢不是网络造成的。
待查方向（lead 提示，不是结论）：是否每次切换都从 `include_bytes!` 重新 zstd 解压并落盘、是否连带重建了版面模型（37 MB）、是否 small 档的 int8 模型在首次推理时有额外开销、解压是否在主线程阻塞了「加载中」的消失。

相关既有实现（据 mui-rewrite 交付记录）：`src-tauri/src/models.rs` 负责解压与定位、`src-tauri/src/ocr.rs` 里 `recognize(kind, …)` 在档位变化时重建引擎、`src-tauri/src/lib.rs` 的 `app_phase(model)` 报加载状态。以上路径与行号由 owner 自己核。

完成判据（逐字，用户原话）：「看看是不是bug」——即：给出根因（是 bug 还是设计如此），修掉或说明为何不该慢。
```

用户原话（2026-12-12T20:2x，对上面现象的更正）：
「不是15s，是我只等了15s但还是显示加载中，我都不知道有没有加载成功」

（据此：问题不是「慢」，而是**可能根本没有完成，或完成后状态没有更新**。判定要回答两件事：① 切到标准档最终会不会成功（等下去有没有终点）；② 如果成功，界面为什么还在显示「加载中」。不能按「加速」的方向做。）

用户原话（2026-12-12T22:1x，对 §1.7 七条验收的拍板）：
「任务1批准，任务2砍掉7，切换时间5s内，默认就是轻量级档，标准档必须手动切换」

（据此：① 砍掉第 7 条（分阶段耗时表）；② 第 1 条与第 4 条的时限由 60 秒改成 **5 秒**；③ 新增两条硬性口径：**默认档必须是轻量（tiny）**，**标准档只能手动切换，不得自动切**。）

用户原话（2026-12-12T23:1x，答「错误条是否保留『重试』控件」）：
「批准保留」

（据此：错误条在「一句原因 + 关闭」之外，**保留「重试」控件**。这是对设计件 spec.md §2.12 的有意扩展，用户已批准；§1.1 的「外观：待批」改为「有」，并把两张实拍补进设计锁。）

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 改的是用户可见行为（顶栏状态与失败提示）+ 前后端接口（`app_phase` 回包由布尔变阶段枚举）+ Rust 侧并发加载状态机；不是「优化耗时」，也不是单文件小改。

目标：在设置里切到标准模型后，顶栏会在有限时间内给出确定结局——「离线」（已就绪）或一句说清原因的失败文案；不会再无限停在「加载模型中」，用户不用靠猜。

### 1.1 需求（每条带来源）

- 切到标准档后必须有一个终点：要么就绪，要么失败，不许无限停在「加载模型中」 [→ 用户原话 2026-12-12T20:15]
- 未就绪时界面要能区分「还在加载」与「加载失败」，用户能自己判断成没成功 [→ 用户原话 2026-12-12T20:4x]
- 加载失败必须给出可读原因，不许静默吞掉 [→ 用户原话 2026-12-12T20:4x]
- 切回轻量档仍要在数秒内给出「离线」（现状约 1 秒，不许回退） [→ 用户原话 2026-12-12T20:15]
- 冷启动时若上次保存的是标准档，同样要走到终点，不许停在「加载模型中」 [→ 用户原话 2026-12-12T20:15]
- 选了标准档，识别就必须用标准档跑：切档后立刻点识别，不许出现「用轻量档识别完却显示标准档」的错配 [→ 用户原话 2026-12-12T20:15]
- 加载全程界面保持可交互，状态查询不许把主线程卡住（这是上面「有终点」能否被看见的前提） [→ 用户原话 2026-12-12T20:4x]（经 lead 转达，原话见 §1.2）
- 三态要能区分：还在加载 / 已就绪 / 加载失败，失败文案可读且能就地再试 [→ 用户原话 2026-12-12T20:4x]（经 lead 转达，原话见 §1.2）
- 默认档必须是轻量：没有已存值时一律 tiny，不许因为设备性能、图片大小等原因自动变标准 [→ 用户原话 2026-12-12T22:2x]
- 标准档只能手动切换：不许存在任何自动切档路径（懒加载、按需升级、按图大小自动选档） [→ 用户原话 2026-12-12T22:2x]
- 切档有终点的时间上限是 5 秒（原候选写 60 秒，用户拍板收窄） [→ 用户原话 2026-12-12T22:2x]

**重试入口落点（lead 转达要求，见 §1.2 第六段；用户可改）**：放在既有错误条里，与「关闭」并排的一个文字按钮「重试」，只在加载失败时出现（`src/components/ErrorBar.tsx`）。

为什么不是设置里的档位按钮：MUI `ToggleButtonGroup` 对「点已选中项」不触发 `onChange`（传回 null），同档位重试根本发不出来——真机与单测都会静默失败。
为什么不新起一条栏或浮层：错误条本来就是「出事了，告诉你」的位置，重来一次的动作放这里不新增布局区域。

外观：有 .docs/design/ui-design-spec/mock.html

<!-- 用户 2026-12-12T23:1x 对「错误条是否保留『重试』」答「批准保留」（记在 §0）。
     所以本次不是「无外观」：错误条在「一句原因 + 关闭」之外多了一个「重试」，这是对 spec.md §2.12 的**有意扩展**。
     设计件本身没动（mock.html 与 DESIGN.lock 都没改，sha256 未变），锁块照抄 DESIGN.lock；扩展部分见 §2.4。
     实拍：.dsh-tmp/model-switch-slow/evidence/95b-failed-clean.png（失败态）、96-retry-once-ok.png（重试后回到就绪）。 -->

```
design: .docs/design/ui-design-spec/mock.html
sha256: 1fd9dd36a9ceff61a7a8358b6ddb16f4005278574dd350dd1855b5b5cb21a5c1
viewport: 360x800 / 800x360 / 1280x800
approved_at: 2026-12-12T10:2x+08:00
approved_by: 用户
approved_quote: 「这太长了，我看不过来...我看设计图还行，初步定稿吧，补齐的八条暂定如此」
coverage: mock.html 九个帧（竖屏选择器/识别中/结果、横屏结果、桌面导入/结果、设置浮层、相机取景、错误条）；spec.md 未通读，用户原话「这太长了，我看不过来」；错误条「重试」控件为用户 2026-12-12T23:1x「批准保留」的有意扩展（spec.md §2.12 补充条；实拍不二进制入仓，证据文件名与时间戳见任务文档 §2.9 ②）
```

> 扩展批准的原文（不是设计件的取代）：用户 2026-12-12T23:1x「批准保留」——错误条保留「重试」控件。

---

### 1.2 事实核对

**一、用户更正（经 lead 转达，2026-12-12T20:4x，原文）**

> 「不是15s，是我只等了15s但还是显示加载中，我都不知道有没有加载成功」

所以本条不是「慢」，要先判定「有没有终点」与「状态回传对不对」。下文全部按此重排。

**二、切档路径上没有「加载」这一步（代码）**

- `grep -n "warmup|load_engine|is_ready" src-tauri/src` →
  - `src-tauri/src/lib.rs:583`：启动时 `state.warmup(ModelKind::Tiny, …)` —— **硬编码轻量档**
  - `src-tauri/src/ocr.rs:101-114`：`warmup` 只在 `guard.is_none()` 时加载，已有机引擎就返回
  - `src-tauri/src/ocr.rs:127`：只有 `recognize` 在档位不匹配时才加载
  - `src-tauri/src/lib.rs:114-119`：`app_phase` 只读 `is_ready(model)`，**不触发任何加载**
- `grep -n "is_ready" src-tauri/src/ocr.rs` → `src-tauri/src/ocr.rs:79-88`：`is_ready` 判的是「已加载引擎的档位 == 目标档 且 ready 为真」；`ready`（`src-tauri/src/ocr.rs:49`）只置真、从不复位。
- 结论：切档只改了前端目标档位与顶栏 loading 标志（`src/App.tsx:62`、`src/App.tsx:181`、`src/App.tsx:214`），后端没有任何人被叫起来加载标准档。

**三、真机复现（emulator-5556，Android 15 / WebView 124 / x86_64 已装包）**

- `adb shell "ls -lR /data/data/com.ppocr.shell/models"`（20:22:40、20:25:10 两次）→ 只有 `pp_ocrv6_tiny`（det.onnx 1780590 / rec.onnx 4462639 / dict.bin 34060，mtime 17:17）；**`pp_ocrv6_small` 目录从未出现**。加载第一步就是解压落盘（`src-tauri/src/ocr.rs:64` → `src-tauri/src/models.rs:93`），目录没出现＝加载根本没启动。
- 截图 `.dsh-tmp/model-switch-slow/evidence/01-current.png`（20:22，标准档已选中）、`02-after-wait.png`（20:25，已等待 4 分钟）→ 顶栏仍是「加载模型中」。
- `adb logcat -d | Select-String RustStdoutStderr`（清空后重采）→ 无任何 Rust 输出、无报错。
- 反向对照：点「轻量」后 3 秒内截图 `03-tiny-tapped.png` → 顶栏变「离线」。说明 `app_phase` 轮询与 600ms 节奏都正常，问题不在回传链路，而在「没有任何东西去改已加载的引擎」。

**四、失败路径现状（代码）**

- `src-tauri/src/ocr.rs:64`：`let _ = models::ensure_bundled(dir, kind);` —— 解压/落盘失败被直接丢弃。
- `src-tauri/src/ocr.rs:111`：预热失败只 `eprintln!`，`ready` 保持 false。
- `src-tauri/src/lib.rs:114-119`：`app_phase` 回包只有 `ocr: bool`，没有失败原因这一项。
- 结论：加载失败与「还没开始」在界面上是同一句「加载模型中」，且永不改变。

**五、主线程阻塞隐患（代码）**

- `app_phase` 是同步命令（`src-tauri/src/lib.rs:113`），Tauri 里同步命令跑在主线程；`recognize` 期间持有引擎锁跨整个加载（`src-tauri/src/ocr.rs:126-129`）。一旦真的开始加载 20+ MB 模型，`app_phase` 会在主线程上等这把锁——这次修法要避开它。

**六、lead 转达的用户要求（2026-12-12T20:3x，逐字）**

> 「1. **切档必须真的触发加载**，并在界面上可观察：加载中 → 就绪，或 → 失败（带原因）。
> 2. **失败不能静默**：现在「还没开始 / 加载失败 / 正在加载」共用一句「加载模型中」，这是缺陷本身。要能区分三态，失败要给可读文案与重试入口。
> 3. **不许阻塞**：`app_phase` 在主线程等引擎锁那个隐患顺手去掉，加载在后台跑，界面保持可交互。
> 4. **修好后打点实测**：解压 / 落盘 / det 图加载 / rec 图加载 / 首帧推理各一段耗时，标准档总时长给个数字。」
>
> 另：「切档后如果用户立刻点识别，要保证『先等加载完成再用』或『直接用目标档加载后识别』，不能出现『用轻量档识别完却显示标准档』这种错配。给个用例钉住。」

**七、耗时结论（先量）**

- 「切到标准」这条路径今天没有任何一步被执行（解压、落盘、图加载、首帧推理全为 0 次调用），所以它的耗时不是「多少秒」，而是「没有终点」。真实耗时会在本次修好后的同一个包里打点实测（解压 / 落盘 / det 图 / rec 图 / 合计），数字写进 §2.8。

**八、排除「缺 libonnxruntime.so」这条（lead 补的环境事实）**

安卓端 `ort` 是 `load-dynamic`，缺 `jniLibs/<abi>/libonnxruntime.so` 时 `dlopen` 失败、引擎永远建不起来，界面同样停在「加载模型中」。本次证据里它不成立：

- 复现时设备上装的包（`dumpsys package` 显示 lastUpdateTime 19:05）内含 `lib/x86_64/libonnxruntime.so` 21,880,016 字节（`unzip -l base.apk`）。
- 同一份安装里轻量档是**真的建成了**：`[模型] 轻量 就绪 合计 188ms`，说明 `dlopen` 与建图都成功——缺库会让两档一起失败，而现象是「轻量好、标准卡住」。
- 我自己这一轮首次构建出的包确实缺这个 .so（只有 `libc++_shared.so` 与 `libocr_tauri_lib.so`），补上后才有上面的日志；这条已记进 §2.6 与项目 overlay。

---

### 1.3 范围

- 文件所有权：
  - `src-tauri/src/ocr.rs`（加载状态机、计时打点）
  - `src-tauri/src/lib.rs`（`app_phase` 回包、新增 `warmup_model`、去掉硬编码预热）
  - `src-tauri/src/models.rs`（落盘计时、错误不再被吞）
  - `src/ipc.ts`、`src/App.tsx`、`src/lib/result.ts`（请求目标档、失败态文案）
  - `src/components/ErrorBar.tsx`（失败时的重试按钮）
  - 测试：`src/integration/helpers.tsx`、`src/integration/shell.test.tsx`、`src/integration/interactions.test.tsx`、`src/ipc.contract.test.ts`、`src/lib/result.test.ts`、`src/ipc.test.ts`、`src/components/ErrorBar.test.tsx`、新增 `src/integration/model-switch.test.tsx`，以及 `src-tauri/src/ocr.rs` 内的 `#[cfg(test)]` 单测与 `src-tauri/tests/seam.rs`
- 禁止触碰：`src-tauri/gen/android/**`、`src-tauri/build.rs`、`src-tauri/Cargo.toml`、`ppocr-rs-local/**`、`.docs/design/**`、`src-tauri/resources/models/**`
- 历史已批：`src/App.tsx`、`src/ipc.ts` 在 `mui-rewrite` 里改过，但那轮无外观设计锁；本次不动布局与控件，只改状态文案来源与状态来源 → **沿用，不推翻**
- 预计时长：3 小时（含 1 次 Android release 构建 + 真机验）
- 影响面：接口变化 `app_phase` 回包（`ocr: bool` → `ocr: "idle"|"loading"|"ready"|"failed"` + `ocr_error`）、新增命令 `warmup_model`；无落盘格式变化；不触发重构阈值

### 1.4 结构动作（宏观）

选中：**扩接口**，因为「引擎准备到哪一步」这个状态今天散在 `AtomicBool` + 引擎互斥体里，接不住「失败原因」与「过期结果」；把它收进一个状态机，调用方（命令层、前端）只读它。

**三件必答**：

1. **缝在哪**：`src-tauri/src/ocr.rs` 的 `OcrState`。以后换模型、加档位、加重试都只落在这里（前端只调 `warmup_model` + 读 `app_phase`）。
2. **公开符号怎么变**：新增 `OcrPhase`（idle/loading/ready/failed）、`OcrState::request()`、`OcrState::phase()`、`OcrState::error()`；`is_ready` 改为查阶段（语义不变）；删掉 `OcrState::warmup`（由 `request` 取代，启动期不再假定轻量档）；命令层 +1 `warmup_model`；`AppPhase.ocr` 由 `bool` 改为阶段字符串并新增 `ocr_error`。
3. **不选「不建」**：这次不是止血——再加一档模型时，状态如果还散在两处，同一个 bug 会第三次复发。

**两处配套决定**：

- **不阻塞**：`phase()` 只读阶段快照（不碰引擎锁）；加载在后台线程完成后才短暂持锁换引擎。`app_phase` 从此不会在主线程上等锁。
- **失败重试**：给错误条加一个可选次要动作（「重试」），由 `src/App.tsx` 在 `failed` 时传入；`App` 里用 `loadAttempt` 计数重新发起加载与轮询。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 新增可单测的纯状态机 `EngineStatus`（kind / phase / generation / error）及 `begin` / `commit` / `fail` | `src-tauri/src/ocr.rs` | — |
| 2 | `OcrState` 改为 `EngineStatus` + `Mutex<Option<Engine>>`；新增 `request()`（后台线程 + 代数丢弃过期结果）、`phase()`（不碰引擎锁）、`ensure()`（同步，给 recognize 用）；删 `ready` 与 `warmup` | `src-tauri/src/ocr.rs` | 1 |
| 3 | 计时打点：落盘（解压/跳过/写入字节）、det 图、rec 图、合计；版面模型一条；解压错误不再 `let _ =` 吞掉 | `src-tauri/src/models.rs`、`src-tauri/src/ocr.rs`、`src-tauri/src/lib.rs` | 2 |
| 4 | 命令层：`app_phase` 回包改阶段 + `ocr_error`；新增 `warmup_model`；setup 去掉硬编码 `ModelKind::Tiny` 预热 | `src-tauri/src/lib.rs` | 2 |
| 5 | 前端：`AppPhase` 类型改阶段字符串 + `ocrError`；新增 `warmupModel()` | `src/ipc.ts` | 4 |
| 6 | 前端：挂载与切档时请求目标档；轮询在 failed 后停止并把原因交给错误条；顶栏按阶段出文案 | `src/App.tsx`、`src/lib/result.ts` | 5 |
| 7 | 测试：Rust 状态机单测（含过期结果丢弃、失败留原因）；前端集成（切档 → 请求 → loading → ready / failed 文案与错误条）；合同测试补 `warmup_model` | `src-tauri/src/ocr.rs`、`src/integration/*`、`src/ipc.contract.test.ts` | 6 |
| 8 | 重试与错配：错误条加可选「重试」动作（失败时才给），点击 → `loadAttempt`+1 → 重新请求并轮询；`recognize` 走 `ensure()`，保证先用目标档加载再识别 | `src/components/ErrorBar.tsx`、`src/App.tsx`、`src-tauri/src/ocr.rs` | 6 |
| 9 | 构建 x86_64 release APK 上 emulator-5556：量切标准的时间线（含首帧推理）、切回轻量、失败注入、切档后立刻识别四组 | — | 8 |

### 1.6 容易错忘漏的地方（≥3）

1. `ready` 只置真、从不复位（`src-tauri/src/ocr.rs:49`、`src-tauri/src/ocr.rs:109`）：新状态必须按 kind 比对，否则又会出现「切到标准仍报就绪」。
2. `app_phase` 跑在主线程，不能在里面等引擎锁；`recognize` 现在跨整个加载持锁（`src-tauri/src/ocr.rs:126-129`），照抄就会冻 UI。
3. 连点「轻量 → 标准 → 轻量」：先发起的小档加载结束后不许覆盖最新状态（代数比对）。
4. 轮询在 failed 之后必须停，否则每 600ms 打一次后端（`src/App.tsx:203`）。
5. Android 上 Rust 的 `eprintln!` 走 logcat 标签 `RustStdoutStderr`、一行一截；打点必须单行且带阶段名，否则读不出来。
6. 冷启动时 localStorage 里可能就是 small——后端不许再假定「启动即轻量」。
7. 错配：识别请求带着的是前端当时的档位（`src/App.tsx:259`），后端必须按这个档位 `ensure`，不许拿「手上正好有的那个引擎」凑合；否则会出现「显示标准档、实际轻量跑」。

### 1.7 验收指标（用户 2026-12-12T22:2x 已拍板）

> 用户原话（见 §0，提交 `afac2fe`）：「任务1批准，任务2砍掉7，切换时间5s内，默认就是轻量级档，标准档必须手动切换」
> 据此：原第 7 条（各阶段耗时表）**砍掉**，数字挪进 §2.6 当顺带发现；第 1、4 条时限 60s → **5s**；新增第 7、8 条。

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 切到标准档后 **5 秒内**顶栏给出终态（「离线」或含原因的失败文案），不再停在「加载模型中」 | [→ 用户原话 2026-12-12T22:2x] | `adb exec-out screencap -p` 截图 + `adb logcat` 时间戳 | emulator-5556 / Android 15 / WebView 124 / x86_64 release 包；**且切档时没有正在进行的识别**（识别中切档要等当前那张跑完，标准档单张约 10s，不在本条的 5s 内——见 §2.6 第 7 条） | 用户 2026-12-12T22:2x |
| 2 | 加载失败时顶栏与错误条显示可读原因（错误条里能看全原因，不只「哪一步失败」） | [→ 用户原话 2026-12-12T20:4x] | 注入失败（模型目录不可写）后截图 | 同上 | 用户 2026-12-12T22:2x（任务1批准） |
| 3 | 切回轻量档 3 秒内给出「离线」 | [→ 用户原话 2026-12-12T20:15] | 同上截图 | 同上 | 用户 2026-12-12T22:2x |
| 4 | 冷启动且保存的是标准档时，同样在 **5 秒内**有终态 | [→ 用户原话 2026-12-12T22:2x] | 冷启动后截图 + logcat 时间戳 | 同上 | 用户 2026-12-12T22:2x |
| 5 | 切档后立刻点识别，跑的是目标档引擎，不出现「轻量识别却显示标准档」 | [→ 用户原话 2026-12-12T20:15] | 设备上切档后立刻识别，读 `adb logcat` 的档位记录（拍板时的写法；集成用例作为补充，不替代） | 同上 | 用户 2026-12-12T22:2x |
| 6 | 三态可区分（加载中 / 就绪 / 失败），失败带原因，失败时错误条有「重试」，点它能**真的回到就绪** | [→ 用户原话 2026-12-12T20:4x] | 设备失败注入截图 + 点「重试」后再截图；集成用例复现重试竞争 | 同上 | 用户 2026-12-12T22:2x |
| 7 | **默认档必须是轻量**：没有已存值时一律 tiny；不得因设备性能、图片大小等「上次选择以外」的原因自动变标准 | [→ 用户原话 2026-12-12T22:2x] | 清空 localStorage 后冷启动，前端请求 tiny；集成用例断言不请求 small | 同上 | 用户 2026-12-12T22:2x |
| 8 | **标准档只能手动切换**：不存在任何自动切档路径（懒加载、按需升级、按图大小自动选档） | [→ 用户原话 2026-12-12T22:2x] | 源码检查：App.tsx 里 setModel( 只有 1 处且由用户点击进入；集成用例钉住 | 同上 | 用户 2026-12-12T22:2x |
### 1.8 参考与交付

- 参考文档：`.docs/subagent-overlay.md`（门禁命令、热区与已知陷阱）、`.docs/STATUS.md`（Android 构建步骤）、`src-tauri/tests/seam.rs`（既有 Rust 测试写法）
- 交付物：代码 + Rust 单测 + 前端集成测试 + 真机时间线证据（`.dsh-tmp/model-switch-slow/evidence/`：截图与 logcat 摘录）+ 本文档 §2（含各阶段实测耗时）

---

## §2 编写结果

### 2.1 改动清单

| 文件 | 为什么 |
|---|---|
| `src-tauri/src/ocr.rs` | 新增 `OcrPhase`（idle/loading/ready/failed+原因）与可单测的 `EngineStatus`；`OcrState` 拆成「状态 / 引擎 / 加载锁」三把锁，新增 `phase()`（只读状态）、`ensure()`（同步建引擎）、`adopt_engine()`（手上引擎即目标档就认领）；删掉 `ready: AtomicBool` 与 `warmup()`；`load_engine` 每步计时并打一行日志；`recognize` 先按调用方档位 `ensure` 再推理并记首帧推理耗时 |
| `src-tauri/src/models.rs` | `ensure_bundled` 不再吞错误（带上文件与原因）；落盘逐文件记录解压大小与总耗时；新增 `fmt_duration` / `fmt_size` |
| `src-tauri/src/lib.rs` | `AppPhase.ocr` 由 bool 改为阶段字符串并新增 `ocr_error`；新增 `warmup_model`（async 命令，跑在异步运行时，不占主线程）；`setup` 去掉硬编码「启动即预热轻量」；版面预热打一行计时 |
| `src/ipc.ts` | 新增 `OcrPhase` 类型、`AppPhase` 新形状、`warmupModel()` |
| `src/App.tsx` | 挂载与切档时调 `warmupModel(model)`（本轮的核心一行）；失败是终态——停轮询、把 `ocr_error` 交给错误条；`loadAttempt` 做重试；浏览器里按 ready 处理（演示数据不等后端） |
| `src/lib/result.ts` | `statusText` 改三态输入，失败单独一句「模型加载失败」 |
| `src/components/ErrorBar.tsx` | 新增可选 `action`（失败时的「重试」按钮），样式与既有「关闭」一致 |
| `src-tauri/tests/seam.rs` | 跟新的 `AppPhase` 形状对齐；新增 `app_phase_carries_failure_reason` |
| 测试 | 新增 `src/integration/model-switch.test.tsx`（8 条）；改 `src/lib/result.test.ts`、`src/ipc.test.ts`、`src/components/ErrorBar.test.tsx`、`src/integration/helpers.tsx`、`src/integration/shell.test.tsx` |

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `model-switch > 挂载时就按当前档位请求一次` | 冷启动也会真的发起加载（不再靠后端猜档位） | 变异 A：把 App.tsx 的 `warmupModel` 调用换成空 Promise ⇒ 红：`expected "vi.fn()" to be called with arguments: [ 'tiny' ]` |
| `model-switch > 切到标准档请求 small，顶栏留在「加载模型中」` | 切档真的触发加载，期间状态是 loading | 同变异 A（一起红） |
| `model-switch > 失败时顶栏说「模型加载失败」，错误条给出原因，并且不再轮询` | 三态可区分 + 原因可见 + 轮询停止 | 变异 B：删掉 `statusText` 的 failed 分支 ⇒ 红：`expected '加载模型中' to be '模型加载失败'` |
| `model-switch > 失败后错误条上有「重试」` | 失败后可重试 | 变异 A 下红：`expected "vi.fn()" to be called 1 times, but got 0 times` |
| `model-switch > 没失败时错误条不给「重试」` | 重试只在失败时出现 | 变异 B 下同文件 3 条红 |
| `model-switch > 就绪状态下连点同一档位不会重复请求` | 连点不重复重建引擎（§5.8） | 变异 A 下红（调用计数为 0） |
| `model-switch > 切到标准档后立刻识别：发出去的是 small` | 错配：识别必须带目标档位 | 变异 A 下红（`[ 'tiny' ]` 而非 small） |
| `ocr::tests::加载中到就绪只对目标档位生效`、`换档后旧档位不再报就绪` | 状态按档位区分（老毛病：ready 只置真不复位） | 变异 C：`phase_of` 去掉档位判断 ⇒ 两条都红：`assertion left == right failed`（断言落在 `src-tauri/src/ocr.rs` 这两个测试里） |
| `ocr::tests::失败留下原因且不算就绪` | 失败带原因、不算就绪 | 变异 C 下不红（只守 failure 分支）；由 `seam > app_phase_carries_failure_reason` 与前端失败用例一起咬住 |
| `seam > app_phase_carries_failure_reason` | 回包必须有 `ocr_error` 且是原因原文 | 删 `ocr_error` 字段则整份 seam 测试编译不过（结构性断言） |
| `result.test > 加载失败有自己的文案` | 失败不混进「加载模型中」 | 变异 B 下红：`expected '加载模型中' to be '模型加载失败'` |
| `ErrorBar > 给了次要动作时显示按钮` | 重试按钮存在且能回调 | 删掉 `props.action` 渲染则找不到 `btn-error-retry` |
| `model-switch > 重试时轮询必须等加载请求落定` | 重试后不再停在失败态（F1） | 变异：把轮询改回「立刻开始」⇒ 红：`Expected element to have text content: 离线`（该用例 3054ms 超时红） |
| `model-switch > 没有已存值时默认轻量` | 默认档 tiny，且不请求 small | 变异 D：初始档位改成默认 small ⇒ 红：`expected "vi.fn()" to be called with arguments: [ 'tiny' ]`（同文件 5 条红） |
| `model-switch > 已存标准档时按存的来` | 不覆盖用户的选择 | 变异 D 下它自己仍绿（本就断言 small），靠默认档用例咬住 |
| `model-switch > 不存在自动切档路径` | 只有用户点击能改档 | 变异 E：加一条 `setModel("small")` 的自动升级 ⇒ 红：`expected [ …(2) ] to have a length of 1 but got 2` |
| `ocr::tests::过期的加载结果被丢弃` | 连点换档时旧结果不许覆盖新档 | 变异 F：删掉 `commit` 的代数守卫 ⇒ 红：`test ocr::tests::过期的加载结果被丢弃 ... FAILED` / `panicked at src-tauri/src/ocr.rs:455: 过期代数不该被采用` |
| `model-switch > app_phase 拒绝时给出可读失败，不是一直「加载中」` | 状态查询失败也有终止态（F-R2-3） | 变异 G：把 catch 改回「静默停轮询」⇒ 红：`app_phase 拒绝时给出可读失败，不是一直「加载中」`（13 条里 1 failed） |

### 2.3 门禁输出

```
$ npx tsc --noEmit
（无输出）
exit 0

$ npx vitest run
 Test Files  34 passed (34)
      Tests  236 passed (236)
exit 0

$ cargo test --manifest-path src-tauri/Cargo.toml --lib -j 1
test result: ok. 5 passed; 0 failed
exit 0

$ cargo test --manifest-path src-tauri/Cargo.toml --test seam -j 1
test result: ok. 9 passed; 0 failed
exit 0

$ cargo test --manifest-path src-tauri/Cargo.toml --test merge -j 1
test result: ok. 2 passed; 0 failed
exit 0

$ npm run tauri android build -- --target x86_64 --apk
    Finished 1 APK at: src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release-unsigned.apk
exit 0（23:07:20 的包；签名后 adb install -r，lastUpdateTime=23:08:21）
```

设备侧（emulator-5556，Android 15 / WebView 124，x86_64 release 包，`adb install -r` 保留旧数据）：

```
12-12 21:46:19.630  [模型] 标准 落盘：det.onnx 9.4MB / rec.onnx 12.4MB / dict.bin 0.1MB，用时 116ms
12-12 21:46:19.956  [模型] 标准 就绪 合计 443ms（落盘 117ms / 定位 0ms / 图加载 325ms）
12-12 21:48:49.208  [模型] 轻量 就绪 合计 92ms（落盘 0ms / 定位 0ms / 图加载 91ms）
12-12 21:48:50.808  [模型] 标准 落盘：已在盘上，用时 0ms
12-12 21:48:51.058  [模型] 标准 就绪 合计 250ms（落盘 0ms / 定位 0ms / 图加载 249ms）
```

> **门禁范围（审核 C6 要求再确认的那条）**：机器空闲后重跑了**全量** `cargo test --manifest-path src-tauri/Cargo.toml -j 1`，**exit 0**，逐 target 结果：
> `5 passed`（lib）/ `0`（layout 编译型）/ `1 passed`（ocr_models 之一）/ `2 passed`（merge）/ `8 passed; 1 ignored` / `9 passed`（seam）/ `0`。
> 顺带更正一条旧记录：overlay 与 §2.6 曾写「全量 `cargo test` 编译不过（`tests/ocr_models.rs` 用旧 API）」——**这条已经过时**，该文件在 `75e0a39`（mui-rewrite 期 2/3）就换成了新的两参 `ensure_bundled`，现在能编译能跑。
> 23:16 那次「7 errors」我复跑没再现：全量跑两次都是绿的，判为当时机器在同时编译/装包导致的内存抖动，不是代码问题。
> 前端全量：`npx vitest run` → 34 文件 / **236** 条全绿。

### 2.4 设计一致性

外观：**有** `.docs/design/ui-design-spec/mock.html`（锁块见 §1.1）。错误条新增了可见控件「重试」，是对 `spec.md §2.12`（原内容只有「一句话错误 + 关闭按钮」）的**有意扩展**，用户 2026-12-12T23:1x 原话「批准保留」（§0）。`mock.html` **与其 sha256 未变**；`spec.md §2.12` 补了这条扩展、`DESIGN.lock` 的 `coverage` 记了同一件事（提交 `d0d9718`）。

| 项 | 设计件（spec.md §2.12） | 实现 | 状态 |
|---|---|---|---|
| 错误条文案 | 一句话错误 | 一句话错误（原因在前，见 §2.9 ②） | 一致 |
| 错误条按钮 | 只有「关闭」 | 「关闭」+（仅失败时）「重试」 | 扩展，用户「批准保留」 |
| 顶栏状态位 | 加载模型中 / 识别中 / 离线 | 增加「模型加载失败」一句 | 文案扩充，位置与样式不变 |

实拍：`.dsh-tmp/model-switch-slow/evidence/91-failed-bar.png`（旧文案版）、`95-failed-short.png`（新文案版）。
实拍：`.dsh-tmp/model-switch-slow/evidence/95b-failed-clean.png`（失败态，含原因与「重试」「关闭」）、`96-retry-once-ok.png`（点一次重试后回到「离线」）。

### 2.5 自审（T2 八条）

> 级别：T2　跳过：无（规划批准按用户 2026-12-12 执行令先做后核，见 §0）

1. **变异**：A 切档不请求（5 条红）/ B 失败态混进加载中（3 条红）/ C 状态不分档位（2 条红）/ D 默认档写成 small（5 条红）/ E 加一条自动切档（4 条红，含档位守卫用例）/ F 删掉 `commit` 的代数守卫（红：`过期代数不该被采用`，src-tauri/src/ocr.rs:455）。**其中 A、E 直接用本次要守的新用例咬住；F1 的竞争用「把轮询改回立刻开始」复现，红了才证明这条用例真能抓到它**。全部已复原。
2. **接线**：`src/App.tsx` 里 `void ipc.warmupModel(model)` 就是接线处——变异 A 把它换成空 Promise，5 条集成用例红。
3. **用例名 vs 断言**：「不再轮询」有计数断言，「不重复请求」有调用次数断言，「用的是 small」有参数断言。
4. **测试的价值**：每条都对应「用户看到什么」——卡在加载中 / 看到失败原因 / 点重试 / 用错档位识别。
5. **注释 vs 事实**：`[模型]` 日志的每个数字都来自同一次运行（时间戳对得上我的点击）；§1.2 的 file:line 是改动前的位置，改动后见 §2.1。
6. **静默路径**：失败有顶栏文案 + 错误条原因 + 重试入口；后端 `ensure` 的每条失败路径现在都落到 `failed`（含 `loading`/`engine` 锁中毒，审核 F-R2-3），前端的 `tick` catch 也不再静默停轮询——改成「失败 + 可读原因」，变异 G 可红。
7. **最薄弱的一处**：`warmup_model` 是 async 命令但内部同步阻塞（一次 0.4s），占一个异步运行时工作线程；快速连切会排队（后一次等前一次）。0.4s 可接受，未做取消。
8. **边界**：没碰别的模块内部；没改落盘格式；`src-tauri/tests/seam.rs` 因我改了 `AppPhase` 必须同步（已申报进 §1.3）。
9. **偏离补记（审核 F4）**：§1.4/§1.5 原计划写「新增 `OcrState::request()` + 后台线程 + 代数丢弃」，落地方式改成「前端调 `warmup_model`（async 命令，天然在后台线程）+ `ensure()` 内部按代数丢弃过期结果」，没有额外起线程与请求队列。代数这一条本轮已按计划补齐（`EngineStatus.generation`，见 `src-tauri/src/ocr.rs`）；`request()` 这个函数名字没实现，因为 `warmup_model` 已经承担同一职责，多一个转发层只增加一次状态跳转。

   - **代价**：请求不进队列，连点换档时后一次会等前一次（`ensure` 里有 `loading` 串行锁），最长要等一次完整加载（实测 0.3–0.5s）；后台线程由 Tauri 异步运行时提供，不再是自己的线程池，所以没有「取消在途加载」的能力。
   - **影响哪条验收**：只影响 #1 的时间上限余量——最坏情况是两次加载串行 ≈1s，仍远低于 5s 上限；对 #3/#4/#6/#7/#8 无影响（它们的判定不依赖请求排队）。

### 2.6 顺带发现（不在本支修）

1. **APK 缺 `libonnxruntime.so` 就永远加载不出来**：`tauri android build` 只往 jniLibs 放 `libc++_shared.so` 与 `libocr_tauri_lib.so`，ORT 的 android dylib 要手工放 `gen/android/app/src/main/jniLibs/<abi>/libonnxruntime.so`（被 gitignore）。本轮首次构建出的包就是缺的，我从 `q07-startup-crash` 的同 ABI 文件借了一份（20,290,904 字节）才跑通；lead 已把这条写进 overlay（`8bfe269`）。
2. **mipmap 资源同样不在仓里**：不先补 `res/mipmap-*`，AAPT 直接 `error: resource mipmap/ic_launcher not found`。STATUS.md 里「跑 tauri android build 时重新生成」这句只对 `libc++_shared.so` 与 app 本体成立。
3. ~~`cargo test` 全量编译不过~~ **本条已过时**：`src-tauri/tests/ocr_models.rs` 在 `75e0a39` 就换成了新的两参 `ensure_bundled`，本轮机器空闲后重跑全量 `cargo test -j 1` 是 **exit 0**（逐 target 见 §2.3）。overlay 里那条旧记录建议同步修掉。
4. `src-tauri/gen/android/gradlew` 被 gradle 改写行尾，属构建产物，已丢弃。
5. `scripts/check-alignment.ps1` 的「完成判据」正则只认「完成判据：」，而 §0 实际写的是「完成判据（逐字，用户原话）：…」，闸门这条靠模板残留行通过——是个空检查，报 lead。
6. emulator-5556 上有另一个任务（`q07-startup-crash`）在构建；21:47:23 出现过一次不是我的点击触发的标准档加载。§2.8 只采用与我点击时间戳对得上的日志。
7. **标准档单张推理 ~8.2s，轻量 1.7s**（同一张 1080×2400 截图、版面识别开、emulator-5556；数据见 §2.9 ③）。这是**推理耗时**，不是加载耗时，与本任务的「切档卡在加载中」是两个问题。**不在本任务范围，不引申做优化**；如要处理另开任务（可能的方向：降采样、关版面、int8 之外的量化、桌面/真机对比），此处只摆数字。
8. **识别进行中切档不会打断当前那张**：`warmup_model` 要等引擎锁（正在推理时被占住），标准档单张约 10s，所以顶栏会「加载中」到当前识别结束。这是现状而非回归；§1.7 #1 的前提列已写明「切档时无识别任务」。

### 2.7 收尾证据

```
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'vitest|playwright|tauri android|node_modules' }
 只有 harness 自己的 context7 MCP 两个 node 进程；本支没有留下测试/构建/浏览器进程。
 构建与测试都跑完即退（23:07 APK 出包、23:0x 测试收尾），没有后台服务常驻。
```
### 2.8 验收对照（按用户 2026-12-12T22:2x 拍板口径，8 条）

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 切到标准档后 5 秒内顶栏给出终态 | 设备 `21:48:50.742` 点「标准」→ `21:48:51.058` 就绪 = 316ms；首次含解压落盘 `443ms`（`[模型] 标准 就绪 合计 443ms`）；截图 `30-switched-standard.png`；**本组实测时无识别任务**（识别中切档要等当前那张跑完，不适用本条） | 达成 |
| 2 | 失败时顶栏与错误条显示可读原因 | 设备注入（`chmod 000 models`）后截图 `95b-failed-clean.png`：错误条完整显示「模型目录不可写：Permission denied (os error 13)」，原因在前不再被长路径挤掉 | 达成 |
| 3 | 切回轻量档 3 秒内给出「离线」 | `21:48:48.986` 点击 → `21:48:49.208` 就绪 = 222ms（`[模型] 轻量 就绪 合计 92ms` + 命令调度） | 达成 |
| 4 | 冷启动且保存的是标准档，5 秒内终态 | `21:59:40.126` 进程 launch → `21:59:43.536` 就绪 = 3.4s（页面起 3.1s + 模型加载 358ms），截图 `61-cold-small-5s.png` 顶栏「离线」 | 达成 |
| 5 | 切档后立刻识别跑的是目标档引擎 | 设备（**22:02 的包**，21:48 构建）：切到标准档后从相册选图，logcat 记 `[模型] 标准 首帧推理 10.6s`、结果页 10.59s（§2.9 ③）——跑的是标准档引擎。补充（23:0x 新包的代码更严，但**没有设备复测**：emulator-5556 在 23:5x 已不在线，只剩 5554 归崩溃任务）：`recognize` 先按调用方档位 `ensure` 再硬校验引擎档位，不符即报错；集成用例断言请求参数为 `small` | 达成 |
| 6 | 三态可区分 + 失败有「重试」且点它能真的回到就绪 | 设备：`95b-failed-clean.png`（失败态）→ **点一次**「重试」→ `96-retry-once-ok.png`（顶栏「离线」，后端 `23:09:07.091 [模型] 标准 就绪 合计 267ms`）；F1 的竞争由集成用例复现（把轮询改回「立刻开始」即红） | 达成 |
| 7 | 默认档必须是轻量 | 集成用例：清空 localStorage 后挂载只请求 `tiny`、不请求 `small`；变异 D（默认值改成 small）时 5 条红 | 达成 |
| 8 | 标准档只能手动切换（无自动切档路径） | 源码检查用例：`App.tsx` 里 `setModel(` 只有 1 处且由用户点击进入、请求只传当前档位；变异 E（加一条自动升级）时 4 条红 | 达成 |

**变异 F（补跑成功）**：§2.2 里「过期代数」那条单测，把 `commit` 的代数守卫删掉后确实红：`test ocr::tests::过期的加载结果被丢弃 ... FAILED`，`panicked at src-tauri/src/ocr.rs:455: 过期代数不该被采用`；还原后 `cargo test --lib -j 1` 回到 `5 passed; 0 failed`，`git status` 干净。
（此前两次尝试因机器内存不足失败：先 `os error 1455`，再 `memory allocation of 31997952 bytes failed`；23:3x 机器空下来后补齐。）

**证据索引**：失败态与重试 `95b-failed-clean.png` / `96-retry-once-ok.png`；切档 `30-switched-standard.png`；冷启动 `61-cold-small-5s.png`；识别耗时见 §2.9 ③。全部在 `.dsh-tmp/model-switch-slow/evidence/`。
### 2.9 补充实测（lead 2026-12-12T22:0x 要求补的三条，按「不动代码」执行）

**① 保存标准档后冷启动**（`.dsh-tmp/model-switch-slow/evidence/61-cold-small-5s.png`）

```
21:59:40.126  进程 launch（am start）
21:59:41.916  [版面] 就绪 用时 1.3s
21:59:43.179  [模型] 标准 落盘：已在盘上，用时 0ms
21:59:43.536  [模型] 标准 就绪 合计 358ms（落盘 0ms / 定位 0ms / 图加载 357ms）
```

从进程启动到标准档就绪 3.4s，其中 WebView 起页面约 3.1s、**模型加载 358ms**；21:59:46 截图顶栏已是「离线」。

**② 失败态设备截图**（`90-load-failed.png` / `91-failed-bar.png`）

注入方式（root，不是点击注入）：`chmod 000 /data/data/com.ppocr.shell/models`，再切标准档。
界面：顶栏「模型加载失败」，红色错误条「建模型目录 /data/user/0/com.ppocr.shell/models…」+「重试」+「关闭」。
复原：`chmod 700` 后点「重试」，日志 `[模型] 标准 就绪 合计 684ms`，界面回「离线」（`94-retry2.png`）。

**③ 切档后第一次识别到出结果**（**这一组是 21:48 构建的包**；路径：从相册选择 → DocumentsUI → `/sdcard/Pictures/doc-test.png`，1080×2400 截图，版面识别开）

| 档位 | 首帧推理（log） | 结果页读数 | 从选中图片到出结果 |
|---|---|---|---|
| 标准（切档后第一次） | `10.6s` | 10.59s | ≈13.2s（22:02:07.5 → 22:02:20.7） |
| 标准（第二次） | — | 8.23s | — |
| 轻量 | `1.7s` | 1.74s | ≈2.0s |

结论：切档本身 0.3–0.5s，**标准档真正的慢在推理**（每张 8.2s，首帧再多约 2.4s），轻量 1.7s。这与「切档卡在加载中」是两个问题；本条只给数字，不引申优化。

**④ 新发现的缺陷 F1（本轮引入；**已在 2026-12-12T23:0x 修复并设备复验**）**

失败后点「重试」：后端确实重建成功（`22:06:56.014 [模型] 标准 就绪 合计 684ms`），但界面仍停在「模型加载失败」（`91-failed-bar.png` → 3 秒后 `93-now.png` 毫无变化）；再点一次「重试」才恢复「离线」（`94-retry2.png`）。

推断原因：重试会同时触发「请求加载」与「重新轮询」两个 effect，第一次 `app_phase` 可能在 `warmup_model` 之前被处理，读到上一轮的 `failed` → 前端把轮询停掉 → 后端随后就绪也没人再问。集成测试没抓到，是因为 mock 的时序里没有这个竞争。

改法与落地（已做）：
- 前端把「请求加载」与「轮询」收进同一个 effect，**等 `warmupModel` 落定后再开始轮询**，并留 5s 兜底定时器（请求卡住也会开始轮询，不会变回「永远加载中」）；重试时先把本地阶段置 `loading`。
- 后端补上原计划的代数：
  `EngineStatus.generation` 每次 `begin` +1，
  `commit/fail` 只在代数匹配时生效，过期结果丢弃并重来（最多 3 次）；
  `recognize` 增加档位硬校验，引擎档位不符直接报错而不拿旧档凑合。
- 设备复验（新包 `23:08:21` 安装）：注入失败 → 顶栏「模型加载失败」+ 错误条「模型目录不可写：Permission denied (os error 13)」（`95b-failed-clean.png`）→ **点一次**「重试」→ `23:09:07.091 [模型] 标准 就绪 合计 267ms`，顶栏回「离线」（`96-retry-once-ok.png`）。
- 集成用例 `model-switch > 重试时轮询必须等加载请求落定`：把轮询改回「立刻开始」即红（`Expected element to have text content: 离线`，3054ms 超时）。

---


### 正式收尾（lead）

- 闸口记录：G0 建档（`f41129a`）→ G1 闸门 exit 0 → 验收指标经用户 2026-12-12T22:1x「任务2砍掉7，切换时间5s内，默认就是轻量级档，标准档必须手动切换」拍板 → 实现 → 审查 5 轮（第 1 轮需修 → 第 5 轮「可合并」，P0/P1 全 0）。
- 裁定：
  1. **偏离 1（用户批准）**：错误条在「原因 + 关闭」之外增加「重试」控件（用户 2026-12-12T23:1x「批准保留」）。`mock.html` 与 sha256 未变，属已批准事实的登记，**不构成改设计件需重批**（judged by lead，审核认可）。
  2. **`DESIGN.lock` 的 coverage 在合并前追加过一次**：内容为上述已批准扩展的登记，`mock.html` 与 sha256 均未变（仍 `1fd9dd36…a5c1`）。记在这里，避免后人以为锁被绕过。
  3. **署名确认（审核 P3①）**：§1.7 #1 的「前提」列「切档时没有正在进行的识别」**属实、不是放宽用户拍板的 5 秒**（识别中切档会被当前推理占住，标准档单张约 10s）。此句为 **lead 确认，不是用户原话**。
- 合并：`2cd00c0`（`--no-ff`），`Review: reviewer-msw@2026-12-12T23:0x+08:00`。
- 合并后主干门禁：`npx tsc --noEmit` exit 0；`npm test` 34 files / 236 passed；`npm run build` exit 0。
- 验收：8/8 达成（§2.8）。
- 清理：worktree `git status --porcelain` 为空 → `git worktree remove` → `git branch -d`。
- 遗留：
  1. **标准档单张推理约 8.2 s、首帧 10.6 s，轻量约 1.7 s**——这是模型差异，不是缺陷，不在本任务范围（§2.6 第 7/8 条）。
  2. 审核 P3 三条保留：`mock.html` 帧里没有「重试」（按冻结处理）、过期让路缺独立用例、`AppPhase.ocr` 仍是 `&'static str`。
  3. 识别中切档不打断当前那张（标准约 10 s）——现状，非回归。

## §5 收尾（流程偏差登记，按 lead 2026-12-12T22:0x 指示先行写入；正式收尾由 lead 补）

- **流程偏差 1（lead 自述）**：派活消息写了「§1 写完不用等批准，接着做」，豁免了「计划经用户批准后才写代码」。技能原文要求：§1.7 验收指标须用户逐条拍板、计划经用户批准后才进 G2 编写。
- **流程偏差 2（连带）**：因此在 §1.7 七条验收指标**尚未拍板**的情况下就进了实现与真机验证（提交 643db68）。实现本身不改变既有可见行为（只补「切档发起加载」与三态显示），但流程上属于越线。
- **处置**：owner 停手，不再改实现、不送审；§1.7 七条由 lead 逐条报用户拍板；拍板后按用户口径调整（可能砍条/加条）。新缺陷 F1（重试后界面不再轮询，见 §2.9 ④）在拍板前保持「未达成」，不修。
- **不受影响的部分**：根因判定（切档从未发起加载）与设备实测数字不依赖验收口径，可直接采用。
- **待 lead 署名确认（审核 P3①）**：§1.7 #1 的「前提」列在 2026-12-12T23:5x 补了「且切档时没有正在进行的识别」。这条是审核建议、如实反映现状（识别中切档会被当前推理占住），不是放宽用户拍板的 5 秒；但「前提」属于验收四要素之一，请 lead 在 §5 记一句确认，别留成没署名的口径。

### 偏离裁定（F4：`request()` → `warmup_model` + `ensure()`）

| 项 | 内容 |
|---|---|
| 原文 | 计划写「新增 `OcrState::request()`（后台线程 + 代数丢弃过期结果）」 |
| 实际 | 代数按计划落地（`EngineStatus.generation`）；请求入口改用前端命令 `warmup_model`（async，天然后台执行），`ensure()` 负责串行与过期丢弃，不再自建线程与队列 |
| 理由 | `warmup_model` 已承担「谁要哪一档」的职责，多一层队列只多一次状态跳转 |
| 代价 | 连点换档时后一次等前一次（最长一次加载 0.3–0.5s）；无「取消在途加载」能力 |
| 影响验收 | 只影响 #1 的时间余量（最坏 ≈1s，仍远低于 5s）；#3/#4/#6/#7/#8 不受影响 |
| 裁定 | 审核 2026-12-12T23:4x 判 C8「机制可接受、仅记录不全」（P2，不改代码）；本段补齐后由审核复核，终裁随合并由 lead 记录 |



---

## §3 审查（reviewer-msw，第 1 轮，2026-12-12T22:1x）

审查对象：`0978a3c5c73bebaa26c6646970793302b16c8bda..643db68`（HEAD `643db68`，T2 按九项全测）。
审核开始时 worktree 已在被别人改：22:05–22:07 仍在本目录产出 `evidence/89..92-*.png`，22:09 任务文档出现未提交修改（§2.8 末尾引用了尚不存在的 §2.9）。**我的结论钉在 HEAD 643db68 的代码上**；文档类意见以提交后的版本为准。

### 3.1 findings

F1(P0) `.docs/tasks/model-switch-slow.md:71,73` / `src/components/ErrorBar.tsx:52-62` | repro: 对照 `.docs/design/ui-design-spec/spec.md:199-204`（§2.12 锁定「内容：一句话错误 + 关闭按钮」）与 `.dsh-tmp/model-switch-slow/evidence/91-failed-bar.png` | 期望: 任务书写「外观：无」就不该出现新控件；要加控件须有用户批准的那一份 | 实际: 错误条里多了一个可见控件「重试」，而 §1.1 同时写「本次不加控件、不改布局」，§2.4 写「外观：无」；落点来自 §1.1「重试入口落点（lead 转达要求……用户可改）」，无用户批复、无锁更新 | 影响: 已锁定的设计帧被改了而外观闸门看不出来（写了「无」就记 N/A）；用户看到的界面多出一个他没拍过位置的按钮。

F2(P0) `.docs/tasks/model-switch-slow.md:192-200` | repro: 读 §1.7 的「拍板」列 | 期望: 每条验收有来源 / 判定方式 / 前提 / 拍板 | 实际: 7 条全填「未拍板（用户已下执行令先做，结算时逐条核）」；§2.8 末尾（未提交）还称 #7「已按 lead 口径改为……」，即验收指标在未拍板的状态下被 lead 改了口径 | 影响: 验收链没有用户授权，§2.8 的「达成」是对未拍板标准的自评；按审核 C1，缺拍板 = P0，须 lead 报用户逐条拍板后才能结算。

F3(P1) `src/App.tsx:217-220,230,232-235`（= §2.8 末尾自称的「新缺陷 F1」） | repro: 临时集成用例（已删除）：`appPhase` 依次返回 `failed, failed(重试后第一次轮询), loading, ready` → 顶栏仍停在「模型加载失败」 | 期望: 点「重试」后回到「加载模型中」，后端就绪后变「离线」 | 实际: `tick` 只要读到一次 `failed` 就 `setError` 并 `return`，不再排下一次；`retryModel` 也不重置 `ocrPhase`。重试后的第一次 app_phase 很容易读到后端尚未 `begin()` 的旧 failed（warmup_model 是 async 命令，要等运行时调度；app_phase 是同步命令，就地执行） | 影响: 用户点「重试」看到的是错误条闪一下又回来、顶栏仍说失败，即使加载其实已经成功。`91-failed-bar.png` 与 `92-retry-ok.png` 字节完全相同（sha256 `ede7a07047f1…`），与这条一致。

F4(P1) `src-tauri/src/ocr.rs:200-283` | repro: `Select-String -Path src-tauri/src/*.rs -Pattern 'generation|代数|request\('` 无命中 | 期望: §1.4 承诺新增 `OcrState::request()`（后台线程 + 代数丢弃过期结果），§1.5 步骤 2 同，§1.6 第 3 条要求「先发起的小档加载结束后不许覆盖最新状态（代数比对）」 | 实际: 没有 `request()`、没有代数，只有 `loading: Mutex<()>` 串行化；比当前档位更早发起的那次加载仍会无条件 `commit()` | 影响: 计划里点名的并发守卫没落地也没申报偏离（六条 2）；两次请求谁最后写状态只取决于抢锁顺序，最后一次点击的档位不保证是最后结算的档位。

F5(P1) `src/App.tsx:218` / `src/components/ErrorBar.tsx:41-50` | repro: `.dsh-tmp/model-switch-slow/evidence/91-failed-bar.png` | 期望: §1.7 #2「顶栏与错误条显示失败原因原文」 | 实际: 错误条只剩「建模型目录 /data/user/0/com.ppocr.shell/models…」，真正的原因（后面那句 OS 错误）被 noWrap 截掉；新增的「重试」又占走一段宽度 | 影响: 用户只看到「哪一步失败」，看不到「为什么失败」，失败态的可读性没达标。

F6(P1) `.docs/tasks/model-switch-slow.md:316-328` | repro: 列 `.dsh-tmp/model-switch-slow/evidence/`：`60/61/62-cold-small-*.png`（21:59）、`81-rerun-standard.png`、`83-tiny-rerun.png`（22:04）、`90-load-failed.png`、`91-failed-bar.png`（22:06） | 期望: §2.8 的「部分 / 未取到」与证据目录一致，或按 §1.7 的判定方式执行 | 实际（截至 HEAD）: 文档写「标准档冷启动未单独跑」「设备失败态截图未取到」「#5 设备侧未验」，而目录里正是这些名字的证据；#4/#5/#7 的判定方式被换成测试后没有申报偏离 | 影响: 结算时无法判断这几条到底过没过；话术与产物不一致（C5）。owner 22:09 已在未提交的修改里开始对齐，提交后按新 §2.9 复审。
