# 任务文档：dense-image-crash

状态：进行中
分支：`task/dense-image-crash`
worktree：`F:/programing/ocr2_wt/dense-image-crash`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：dense-image-crash」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-12-14T08:3x）：
「发现一个很严重的bug:只要用来识别的图片，内容稍微多一些（例如一张全是字的桌面截图，我刚刚使用了一张全是文件的文件管理器的截图）应用就会直接闪退，排查问题。」

作品件：无（用户口头描述；触发图是「全是文件的文件管理器截图」与「全是字的桌面截图」，用户手上才有原图）

完成判据：「排查问题」——先给出可复现的根因（是 OOM / 栈溢出 / 原生崩溃 / 渲染撑爆，还是别的原因），再据此决定修法；修好后用同类内容密集的图不再闪退。若根因决定不该在本支修，写清理由与影响面。

环境事实（lead 2026-12-14T08:3x 实测，不是需求）：

- `adb devices -l` 现在只有两台模拟器（`emulator-5554` API 26 / WebView 69、`emulator-5556` API 35）；**用户那台真机 `3460316519002W0`（vivo V2157A）已经掉线**——也就是他刚闪退那一次设备的 `logcat -b crash` 现在采不到。需要真机证据就得请他把手机重新连上（找用户，不要自己等）。
- 触发条件只来自用户描述：图片内容多（大量文字/大量文件图标）→ 应用直接闪退。哪一端（手机 / 桌面）用户没说，默认按 Android 复现，桌面端也验一次。
- 历史上同类问题：`.docs/tasks/q07-startup-crash.md`（启动期 `SIGSEGV` in RenderThread，与本次「识别内容多时崩」不是同一现象）；`.docs/tasks/model-switch-slow.md`（模型切换慢，非崩溃）。
- 当前主仓 `0e4f67e`；APK 在 `src-tauri/gen/android/app/build/outputs/apk/universal/release/ocr2-0.1.0-aarch64-release-signed.apk`（含全部已合并改动，可直接装模拟器）。

设备：两台模拟器可用；真机掉线。
```

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 崩溃修复改了用户可见行为（识别不再中途 abort，行序改成确定口径），且分带口径要用户裁定；单文件但需要审核者复核，不是纯机械改动。

目标：用户拿「全是字的桌面截图 / 全是文件的文件管理器截图」这类内容密集的图去识别，能出完整结果，不会在一两秒后整个应用消失。

### 1.1 需求（每条带来源）

- 内容密集的图（例如全是文件的文件管理器截图）识别不再闪退 [→ 用户原话 2026-12-14T08:3x]
- 给出可复现的根因：崩在哪一处、为什么只有内容多的图才触发 [→ 用户原话 2026-12-14T08:3x]
- 修好后用同类内容密集的图再识别一次，能正常得到识别结果 [→ 用户原话 2026-12-14T08:3x]
- 识别结果不退化：同一张图、同一档位下，文字行数与内容与修复前一致（只允许行序按新口径排列） [→ 用户原话 2026-12-14T08:3x]

外观：无

### 1.2 事实核对

崩的形态（lead 在你起来前存的原件 `F:\programing\ocr2\.dsh-tmp\crash-evidence\crash-buffer.txt` 第 4 / 14 / 17 行）：

```
12-14 08:49:29.077 26668  3737 F libc    : Fatal signal 6 (SIGABRT), code -1 (SI_QUEUE) in tid 3737 (tokio-rt-worker), pid 26668 (com.ppocr.shell)
12-14 08:49:29.462  5827  5827 F DEBUG   : pid: 26668, tid: 3737, name: tokio-rt-worker  >>> com.ppocr.shell <<<
12-14 08:49:29.462  5827  5827 F DEBUG   : Abort message: 'user-provided comparison function does not correctly implement a total order'
```

崩因定位（全部是本地实测，命令 + 输出）：

- `Select-String -Path src-tauri/src/ocr.rs -Pattern 'sort_by'` → 只有一处 `src-tauri/src/ocr.rs:445`；它是全仓唯一「比较键同时依赖两条线」的比较器（`band` 由 `a.h`、`b.h` 两个行高算出，见 `src-tauri/src/ocr.rs:448`）。其余比较器都按单字段排（`src-tauri/src/layout/post.rs:116`、`:233` 按分数；`ppocr-rs-local/src/db_net.rs:215` 按 x），结构上是全序。
- 用**用户给的那张真图**跑项目自己的识别路径：`$env:PPOCR_SAMPLE='...\user-trigger-2560x1440.png'; cargo test --test ocr_models ocr_sample_contains_expected_text -- --ignored --nocapture` → 原文 `panicked at ...core 的 slice/sort/shared/smallsort.rs 第 854 行: user-provided comparison function does not correctly implement a total order`，栈帧 12/13 为 `<[ocr::Line]>::sort_by::<ocr::OcrState::recognize::{closure#4}>` → `<ocr::OcrState>::recognize`，exit 1。
- 用户那张图：2560×1440、293,332 字节（`Get-Item` 实测）；本机 release 诊断程序跑同一张图得到 185 个文本框、185 行识别结果，版面模型给 14 个区域。
- 诊断程序（`.dsh-tmp/dense-image-crash/repro/`）在这 185 行上跑**逐字相同**的比较器 → panic；并找到一个具体违例三元组：44 与 45 同带（按 x 比）、45 与 49 同带（按 x 比），而 44 与 49 因行高不同（0.0389 vs 0.0319）落到按 y 比 → 结论与前两步相反。
- 同一批 185 行改用 `(中心纵坐标, 横坐标)` 全序键 → 不崩。
- 最小触发规模：把「中心 y = 0/9/18、行高 20、x = 100/50/0」这一组几何重复 N 份 → 18 行不崩、**21 行必崩**。这就是「内容稍微多一些才闪退」的形状：行少时排序走不到检测分支。
- 反证（不是所有图都崩）：同一条测试跑普通文档图 `baseline-sample.png`（98,127 字节）→ `test result: ok. 1 passed`。
- `Select-String -Path src-tauri/Cargo.toml -Pattern 'panic'` → `[profile.release] panic = "abort"`：panic 不 unwinding，直接 abort → 原生 SIGABRT，所以用户看到的是「应用直接消失」，没有错误提示。
- 线程对得上：panic 发生在 `recognize` 里，而 `recognize_data_url` 是 async 命令（`src-tauri/src/lib.rs:208`），跑在 tokio worker 上 —— 正是 crash buffer 里的 `tokio-rt-worker`。
- 设备与包：真机 `3460316519002W0`（vivo PD2157 / Android 14 / arm64），包 `src-tauri/gen/android/app/build/outputs/apk/universal/release/ocr2-0.1.0-aarch64-release-signed.apk`；用户 2026-12-14T08:4x 原话「已连接，识别1~2s后会删退」（闪退），1~2 s 与「识别完成后立刻排序」的时序吻合。

### 1.3 范围

- 文件所有权：`src-tauri/src/ocr.rs`（比较器 + 其文件内 `#[cfg(test)]` 单测）。诊断程序与证据只在 `.dsh-tmp/dense-image-crash/`（不进 git）。
- 禁止触碰：`ppocr-rs-local/**`（内核 fork，本次不改）、`src/**`（前端）、`src-tauri/src/layout/**`、`src-tauri/Cargo.toml` 的 `[profile.release]`、`.docs/design/**`、`src-tauri/gen/android/**`。
- 预计时长：4 小时。
- 影响面：只改 `OcrState::recognize` 内部的行序；`OcrResult` / `Line` 的字段与命令签名不变，前端按 `index` 使用的接线不动。`src-tauri/src/ocr.rs` 净增约 40 行（修复 + 单测），未越 150 行阈值；级别仍 T2，因为改的是用户可见行为。
- 历史已批：`Select-String -Path .docs/tasks/*.md -Pattern 'ocr\.rs'` → 提及它的 fast-build / model-switch-slow 只涉及「模型来源接线」与「切档慢」，没有任何已批设计管过阅读顺序 → 沿用现状，无需推翻。

### 1.4 结构动作（宏观）

选中：**已有接口吸收**，因为毛病就是一处比较器写错、调用方不需要知道；不做更彻底那档（把阅读顺序抽成可配置策略/独立模块）的代价是：下次同类改动仍落在这一个函数里，但那时再抽不迟。

**三件必答**：

1. **缝在哪**：`src-tauri/src/ocr.rs` 新增私有 `fn reading_order(lines: &mut [Line])`，`recognize` 里原来 10 行内联排序改为调用它；下次改阅读顺序只碰这个函数。
2. **公开符号怎么变**：不变。`recognize` 签名、`Line`、`OcrResult`、Tauri 命令列表都不动。
3. **选「不建」的**：本档没选「不建」，选的是已有接口吸收，因此不适用复发代价条款。

**待用户裁定（分带口径，A/B 二选一，两者都不崩）**：

- **A（推荐）**：先按中心纵坐标把行贪心聚成「带」（逐条与所在带的代表行比：`|Δ中心y| ≤ (h + h代表)/4` 即同带），带内按 x 升序、带间按中心纵坐标升序。最贴代码里写的「先按纵向中心分带，再按横坐标」，也最接近旧行为。
- **B**：直接按 `(中心纵坐标, 横坐标)` 全序排。最简单，但同一排里的多列会逐行交错（旧实现大多数情况也是这样，只在行高差异大时才不同）。

**用户裁定（2026-12-14T09:0x，原话「A，批准，现在可复现」）**：口径取 A。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 新增私有 `fn reading_order(lines: &mut [Line])` 与取带号的小函数（A 或 B 口径） | `src-tauri/src/ocr.rs:444` | — |
| 2 | `recognize` 里的内联 `sort_by` 换成调用它；末尾的重编号循环保持原样（顺序定完再编号） | `src-tauri/src/ocr.rs:445` | 1 |
| 3 | 加 `#[cfg(test)]` 单测三条：① 21 行混合行高不 panic 且行序确定；② 等高单列 = 自上而下、自左向右；③ 同排两栏 = 按 x 交错（钉住现状口径） | `src-tauri/src/ocr.rs` 文件内 tests | 2 |

### 1.6 容易错忘漏的地方

- 别用 `sort_unstable_by` 或把 `unwrap_or(Equal)` 换成 `unwrap()` 蒙混：前者同样要求全序（同样的 abort），后者遇 NaN 直接 panic，症状一模一样是 SIGABRT。
- `h` 可能为 0（退化框 / 单像素高）：`band` 里 `(h_a + h_b)/4` 会变 0，任何 `|Δy| > 0` 都跨带。新口径必须让 0 高行也能落到确定的带里，不许再引入 pair 依赖。
- 不许用降采样 / 缩小输入 / 关掉版面分析来换「不崩」：用户要的是这张图能识别出字；改输入规模是另一件事，要做先报 lead。
- 行序是用户可见的：`line.index = i + 1` 的重编号必须仍在最终顺序之后跑一次，别在两次排序之间编号。
- 单测不许依赖模型：`src-tauri/resources/models` 是 gitignore 的，`cargo test` 在没有模型文件的机器上也要绿。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 用户那张 2560×1440 文件管理器截图识别到结束、不再 SIGABRT | [→ 用户原话 2026-12-14T08:4x] | `PPOCR_SAMPLE=<该图> cargo test --test ocr_models ocr_sample_contains_expected_text -- --ignored` → exit 0 | Windows、`src-tauri/resources/models` 在位、轻量档 | 用户 2026-12-14T09:0x |
| 2 | 同一张图在真机 arm64 包上连续识别 3 次都出「n 行」，且 `adb logcat -b crash -d` 无 SIGABRT | [→ 用户原话 2026-12-14T08:4x] | `adb -s 3460316519002W0 logcat -b crash -d` 输出为空 + 结果页截图 | 真机在线、装 `ocr2-0.1.0-aarch64-release-signed.apk` 的修复版 | 用户 2026-12-14T09:0x |
| 3 | 识别结果不退化：同机同档位下修复前后文字行数与内容一致，只有行序可按新口径不同 | [→ 用户原话 2026-12-14T08:3x] | 修复前后各 dump 一次行数与全文并 `diff`；行数须相同 | 同上 | 用户 2026-12-14T09:0x |

准入说明：三条都能对应一条命令或一张截图；第 2 条的前提（真机 + 修复版包）是本任务唯一的外部依赖。

### 1.8 参考与交付

- 参考：`src-tauri/src/ocr.rs:421`（行映射）与 `src-tauri/src/ocr.rs:445`（坏掉的比较器）；`src-tauri/Cargo.toml` 的 `[profile.release] panic = "abort"`（解释为什么是闪退而不是报错）。
- 过程证据：`.dsh-tmp/dense-image-crash/evidence/`（用户原图副本、构造图、截图）、`.dsh-tmp/dense-image-crash/repro/`（诊断程序：逐阶段计时、框数、长宽比、排序复现）。
- 交付物：`src-tauri/src/ocr.rs` 的修复 + 单测；§2.8 三条验收的实测输出；真机复测截图与空的 crash 缓冲。

---


## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| `src-tauri/src/ocr.rs:444` | `recognize` 里原来 10 行内联 `sort_by` 换成一句 `reading_order(&mut lines)`：排序口径只有这一个出口 |
| `src-tauri/src/ocr.rs:459` | 新增 `fn center_y(&Line)`：一行的纵向中心，扫描与分带共用同一个定义 |
| `src-tauri/src/ocr.rs:464` | 新增 `fn reading_order(&mut [Line])`：按中心纵坐标贪心聚带（逐条与所在带代表行比，门槛 `(h+代表h)/4`）→ 按 `(带号, x)` 排序；所有比较走 `f32::total_cmp`，没有 pair 依赖 |
| `src-tauri/src/ocr.rs:590-658` | 新增 4 条单测（混合行高 / 单列 / 同排两栏 / 零高行），不依赖模型文件 |

行数：`git diff --numstat` → `133 12 src-tauri/src/ocr.rs`（净 +121）。**更正 §1.3 的估计**：那里写「净增约 40 行」，实际 121 行——多出来的是分带注释（说明旧实现为什么不满足全序）与四条单测；仍低于 150 行阈值。

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `ocr::tests::混合行高的行不会触发全序违例` | 21 行混合行高（真机那张图的版面形状）不再触发「比较函数不是全序」，且顺序确定：同带按 x、跨带按纵坐标 | **M1** 把 `reading_order` 换回旧的「门槛用双方行高」→ `cargo test --lib -j 1 混合行高` 红：`panicked at ...core 的 smallsort.rs 第 854 行: user-provided comparison function does not correctly implement a total order`；**M3** 门槛 `/4` 改 `/8` → 红（`src-tauri/src/ocr.rs:633` 断言不符） |
| `ocr::tests::单列自上而下` | 等高单列按中心纵坐标从上到下 | **M4** 最终排序只按横坐标（丢掉带号）→ 红：`left: ["三","一","二"] right: ["一","二","三"]`（`src-tauri/src/ocr.rs:641`） |
| `ocr::tests::同排两栏按横坐标从左到右` | 同一带内按横坐标升序（旧实现既有口径） | **M2** 去掉带内横坐标次序 → 红：`left: ["右","左"] right: ["左","右"]`（`src-tauri/src/ocr.rs:649`） |
| `ocr::tests::零高行也排得下去` | 退化框（h=0，门槛也是 0）不 panic、两行都在、顺序确定 | **M2** 同上 → 红：`left: ["B","A"] right: ["A","B"]`（`src-tauri/src/ocr.rs:657`） |

四条测试的变异都做过一遍、都红过；复原后全绿（见 2.3）。

### 2.3 门禁输出

```
$ cd src-tauri && cargo test -j 1
unittests src\lib.rs              9 passed
unittests src\main.rs             0 passed
tests\layout.rs                    1 passed
tests\merge.rs                     2 passed
tests\ocr_models.rs                9 passed; 1 ignored
tests\seam.rs                      9 passed
tests\wiring.rs                    1 passed
exit 0
```

验收 1 用的那条（模型 + 真图，跑的是 `OcrState::recognize` 全路径）：

```
$ $env:PPOCR_SAMPLE='<worktree>\.dsh-tmp\dense-image-crash\evidence\user-trigger-2560x1440.png'
$ cd src-tauri && cargo test --test ocr_models ocr_sample_contains_expected_text -- --ignored --nocapture
[模型] 轻量 首帧推理 4.3s
185 行逐行 dump（略，全文见 evidence/post-fix-model-test.txt）
耗时：4346 ms
test ocr_sample_contains_expected_text ... ok
test result: ok. 1 passed; 0 failed; 0 ignored
exit=0
```

修复前同一条命令的原文（`evidence/pre-fix-panic.txt`）：

```
thread 'ocr_sample_contains_expected_text' panicked at .../core 的 slice/sort/shared/smallsort.rs 第 854 行:
user-provided comparison function does not correctly implement a total order
  12: <[ocr_tauri_lib::ocr::Line]>::sort_by::<<ocr_tauri_lib::ocr::OcrState>::recognize::{closure#4}>
  13: <ocr_tauri_lib::ocr::OcrState>::recognize
test result: FAILED. 0 passed; 1 failed
```

### 2.4 设计一致性（有设计稿时）

不适用：`外观：无`，本次只改行序，像素、控件、交互都没动。

### 2.5 自审（T2 八条）

> 级别：T2　跳过：无（外观不涉及，故无 D1）

1. **变异**：四条新测试各改坏一次，红的位置与断言见 2.2；复原后 `cargo test --lib -j 1` 9 passed。
2. **接线**：接线行是 `src-tauri/src/ocr.rs:445` 的 `reading_order(&mut lines);`。删掉它，四条单测**不会**红（它们直接调 `reading_order`），只有需要模型文件的 `ocr_sample_contains_expected_text`（`--ignored`）与真机验收能覆盖整条 `recognize`——这是本任务最大的测试缺口，写进第 7 条。
3. **用例名 vs 断言**：`混合行高的行不会触发全序违例` → 排序跑完（旧实现同数据 panic）且顺序等于逐条期望；`单列自上而下` → 断言 `["一","二","三"]`；`同排两栏按横坐标从左到右` → 断言 `["左","右"]`；`零高行也排得下去` → 断言两行都在且顺序确定。四个名字里的动作都有对应断言。
4. **测试的价值**：删掉「混合行高」= 用户再拿内容密集的图就整个应用消失（真机已复现）；删掉「单列」= 普通文档行序从上到下变成框顺序；删掉「两栏」= 同一排左右颠倒；删掉「零高行」= 退化框（识别出极窄框时）又把排序拖回 abort。夹具是 2–21 行构造数据，删任一条断言都会掉一个具体顺序，不存在「删了还绿」的冗余。
5. **注释 vs 事实**：`src-tauri/src/ocr.rs:467` 的裁定时间与用户原话对应 2026-12-14T09:0x；`:471-476`「旧实现为什么不满足全序 + abort 原文」逐条核过（对照 `pre-fix-panic.txt`）；`:498` 的门槛公式与 M3 的变异结果一致；`:476` 声称 `total_cmp` 是全序，是 std 文档口径。文中「18 行不崩、21 行必崩」来自 `.dsh-tmp/dense-image-crash/repro` 的 `order` 诊断程序实测输出。
6. **静默路径**：本修复没有新增失败/拒绝分支；消掉的恰是一条**完全静默**的死亡路径（原来无提示直接 abort）。仍存的静默面：识别出错会经 `recognize` 的错误串回到界面错误条，但 `panic`/`abort` 那条现在没有了。
7. **最薄弱的一处**：接线（第 2 条）。`cargo test -j 1` 不能证明 `recognize` 真的调用了 `reading_order`；覆盖它的是需要模型文件的 `--ignored` 测试和真机三次验收（本次都跑了：`evidence/device-fix-summary.txt`），但换台没有模型的机器，这条就没兜底。要钉死得把「框 → `Line`」的映射抽成纯函数再做接线测试，那是一次独立重构，不在本任务范围。
8. **边界**：只读 `Line` 自己的字段，没有把别的模块内部当自己的用；单函数 55 行、单文件，未触发重构条件；接口、命令签名、落盘格式、前端接线都没动；净 +121 行未越 150 行阈值（已按实际值更正 §1.3 的估计）。

### 2.6 顺带发现（不在本支修）

- **我自己撞了一次产物竞态**：在同一个 worktree 里一边跑变异构建一边跑全量门禁，`cargo test -j 1` 一度出现 7 passed / 2 failed（假红）；`cargo clean -p ocr-tauri` 后复跑全绿。overlay 里已记过「cargo 并行撞产物」，这次是**并发调用**触发，不是代码问题。
- `ppocr-rs-local/src/ocr_utils.rs:124` 的 `Projection::from_control_points(...).expect(...)` 是另一处「退化框一出现就 abort」的点（同一张图上没触发，本次不动，记录备查）。
- 版面模型在这张图上给 14 个区域，与崩溃无关：崩在排序，版面分析在识别之后。

### 2.7 收尾证据

```powershell
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'cargo|ocr_tauri_lib|dense-repro|playwright|vite' }
（无输出——没有遗留的构建/测试/浏览器进程）
$ git status --porcelain
 M .docs/tasks/dense-image-crash.md
 M src-tauri/src/ocr.rs
```

临时文件全在 `.dsh-tmp/dense-image-crash/`（诊断程序、证据图、crash 缓冲副本），不进 git。安卓构建动过 `src-tauri/gen/android/gradlew` 的执行位，已 `git checkout` 还原。

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 用户那张 2560×1440 文件管理器截图识别到结束、不再 SIGABRT | `PPOCR_SAMPLE=<该图> cargo test --test ocr_models ocr_sample_contains_expected_text -- --ignored` → `test result: ok. 1 passed`、`耗时：4346 ms`、exit 0；修复前同命令 `test result: FAILED`（`evidence/pre-fix-panic.txt`） | 达成 |
| 2 | 同一张图在真机 arm64 包上连续识别 3 次都出「n 行」，且 `adb logcat -b crash -d` 无 SIGABRT | 真机装修复版（`lastUpdateTime=2026-12-14 09:30:23`）跑 3 次：`11 段 · 185 行` 7.2s / 6.8s / 7.0s，三次 `logcat -b crash -d` 均为 0 行（`evidence/device-fix-crash-{1,2,3}.txt` 全 0 字节，`device-fix-summary.txt`、`device-fix-run-{1,2,3}.png`） | 达成 |
| 3 | 识别结果不退化：同机同档位下修复前后文字行数与内容一致，只有行序可按新口径不同 | 修复前 185 行 / 修复后 185 行；内容多重集合 `Compare-Object` 差异 0 条；同位置不同 124 条（行序变了，内容一字未丢）。两侧全文：`evidence/pre-fix-lines.txt`、`evidence/post-fix-lines.txt` | 达成 |

取「修复前」那一侧的办法写清：修复前整条 `recognize` 会在排序处 abort，拿不到输出，所以临时把 `reading_order(&mut lines);` 这一行注释掉、其余不动跑同一条模型测试，得到「框顺序 + 全部行内容」（`evidence/pre-fix-content.txt`），之后立刻还原（文件 sha256 与修复版一致）。

---


## §3 审查意见（审核者 reviewer-dense@2026-12-14T09:45+08:00）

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
文档：.docs/tasks/dense-image-crash.md §0–§5
```
