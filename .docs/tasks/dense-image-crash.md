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
| 1 | 用户那张 2560×1440 文件管理器截图识别到结束、不再 SIGABRT | [→ 用户原话 2026-12-14T08:4x] | `$env:PPOCR_SAMPLE=<该图>; $env:PPOCR_EXPECT='内部存储设备'; cargo test --test ocr_models ocr_sample_contains_expected_text -- --ignored` → exit 0 | Windows、`src-tauri/resources/models` 在位、轻量档 | 用户 2026-12-14T09:0x |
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
| `src-tauri/src/ocr.rs:421` | `recognize` 尾部收成单一出口 `lines: lines_from_blocks(...)`：删掉这个调用（或换成空表）会让「识别整条链」那条测试红 |
| `src-tauri/src/ocr.rs:441` | 新增 `fn lines_from_blocks(&[TextBlock], w, h) -> Vec<Line>`：像素框 → 归一化 → 阅读顺序 → 从 1 编号，三步绑在一起，排序不再是一行可被默默删掉的裸语句 |
| `src-tauri/src/ocr.rs:473` | 新增 `fn center_y(&Line)`：纵向中心，扫描与分带共用同一个定义 |
| `src-tauri/src/ocr.rs:493` | 新增 `fn reading_order(&mut [Line])`：按中心纵坐标贪心聚带（逐条与所在带代表行比，门槛 `(h+代表h)/4`）→ 按 `(带号, x)` 排序；所有比较走 `f32::total_cmp`，没有 pair 依赖 |
| `src-tauri/src/ocr.rs:646`-`770` | 新增 7 条单测：整理链 / 整条识别链（模型门控）/ 角点不足 / 混合行高 / 单列 / 两栏 / 零高行 |

行数：相对 main，`git diff --numstat main...HEAD -- src-tauri/src/ocr.rs` → `274 42`（净 **+232**，其中七条单测约 130 行、分带与装配函数的说明注释约 45 行、实现约 55 行）；审核后那一轮修复相对上一提交是 `140 33`（净 +107）。**更正 §1.3 的估计**：那里写「净增约 40 行」，实际 +228。

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `ocr::tests::文字块整理成行且按阅读顺序编号`（`src-tauri/src/ocr.rs:646`） | 整条装配链：像素框 → 归一化 → 阅读顺序 → 从 1 连续编号（`index` 按最终顺序，不是框顺序） | **M5** 去掉 `lines_from_blocks` 里的 `reading_order` → 红：`left: ["上层-左","上层-右","下一带"]` / `right: ["上层-右","上层-左","下一带"]`（`src-tauri/src/ocr.rs:654`） |
| `ocr::tests::识别整条链会把文字块整理成行`（`:685`） | `recognize` 真的把内核文字块整理成行：少调一步就是 0 行。**需要 `src-tauri/resources/models`；没有模型时跳过**（与 `tests/layout.rs` 同一口径） | **M6** 把 `recognize` 里的整理调用换成 `Vec::new()` → 红：`行数太少：0——recognize 里是不是漏了 lines_from_blocks？`（`:704`） |
| `ocr::tests::角点不足的块被丢弃`（`:713`） | 角点少于 4 个的块没法归一化，必须丢弃且不影响其它行 | **M7** 过滤条件 `>= 4` 改 `>= 3` → 红：`left: ["残缺","正常"]` / `right: ["正常"]`（`:717`） |
| `ocr::tests::混合行高的行不会触发全序违例`（`:727`） | 21 行混合行高（真机那张图的版面形状）不再触发「比较函数不是全序」，顺序确定：同带按 x、跨带按纵坐标 | **M1** 把 `reading_order` 换回旧的「门槛用双方行高」→ 红：`panicked at ...core 的 smallsort.rs 第 854 行: user-provided comparison function does not correctly implement a total order`；**M3** 门槛 `/4` 改 `/8` → 红（断言不符） |
| `ocr::tests::单列自上而下`（`:749`） | 等高单列按中心纵坐标从上到下 | **M4** 最终排序只按横坐标（丢掉带号）→ 红：`left: ["三","一","二"]` / `right: ["一","二","三"]` |
| `ocr::tests::同排两栏按横坐标从左到右`（`:757`） | 同一带内按横坐标升序（旧实现既有口径） | **M2** 去掉带内横坐标次序 → 红：`left: ["右","左"]` / `right: ["左","右"]` |
| `ocr::tests::零高行也排得下去`（`:765`） | 退化框（h=0，门槛也是 0）不 panic、两行都在、顺序确定 | **M2** 同上 → 红：`left: ["B","A"]` / `right: ["A","B"]` |

七条测试各做过一次变异，全部红过；复原后全绿（2.3）。

### 2.3 门禁输出

```
$ cd src-tauri && cargo clean -p ocr-tauri && cargo test -j 1
unittests src\lib.rs              12 passed
unittests src\main.rs             0 passed
tests\layout.rs                    1 passed
tests\merge.rs                     2 passed
tests\ocr_models.rs                9 passed; 1 ignored
tests\seam.rs                      9 passed
tests\wiring.rs                    1 passed
exit 0
```

`cargo clean -p ocr-tauri` 不是仪式：这个 crate 是 `staticlib + cdylib + rlib`，测试二进制落在 build 脚本输出目录里，做过变异之后直接跑会用到上一版（我复查时就撞了一次假红，见 2.6）。

验收 1 用的那条（模型 + 真图，跑的是 `OcrState::recognize` 全路径）：

```
$ $env:PPOCR_SAMPLE='<worktree>\.dsh-tmp\dense-image-crash\evidence\user-trigger-2560x1440.png'
$ $env:PPOCR_EXPECT='内部存储设备'
$ $env:PPOCR_DUMP='1'
$ cd src-tauri && cargo test --test ocr_models ocr_sample_contains_expected_text -- --ignored --nocapture
耗时：4240 ms
test ocr_sample_contains_expected_text ... ok
test result: ok. 1 passed; 0 failed; 0 ignored
```

不带 `PPOCR_EXPECT` 时该测试默认期望「通知」，这张图里没有 → `panicked at src-tauri/tests/ocr_models.rs:123:5`、FAILED（审核者 F2 就是这么撞上的）。修复后的命令按上面三行照抄即可复现。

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

1. **变异**：七条测试各改坏一次，红的位置与断言见 2.2 的 M1–M7；复原并 `cargo clean -p ocr-tauri` 后 12 passed。
2. **接线**：两处都兜住了 ——（a）`src-tauri/src/ocr.rs:421` 的 `lines_from_blocks(...)` 被换成空表由 `识别整条链会把文字块整理成行` 抓住（M6 原文：`行数太少：0`）；（b）排序本身在 `lines_from_blocks`（`:493` 调用）里，去掉它由 `文字块整理成行且按阅读顺序编号` 抓住（M5）。
3. **用例名 vs 断言**：七个用例名里的动作都有断言对应（见 2.2 第三列；名字说「不触发全序违例」，断言是排序跑完且顺序等于逐条期望——旧实现在同数据上直接 panic）。
4. **测试的价值**：「X 坏了用户会看到 Y」：混合行高坏了 → 内容密集的图让应用消失（真机已复现）；整理链坏了 → 行序或编号错；接线断了 → 整张图 0 行；角点过滤坏了 → 退化框把半张图的行吞掉。夹具是 2–21 行构造数据，删任一条断言都会掉一个具体顺序或行数。
5. **注释 vs 事实**：`src-tauri/src/ocr.rs:480` 的裁定时间对应用户原话 2026-12-14T09:0x；`:484-489`「旧实现为什么不满足全序 + abort 原文」对过 `evidence/pre-fix-panic.txt`；`:511` 的门槛公式与 M3 结果一致；「18 行不崩、21 行必崩」来自 `.dsh-tmp/dense-image-crash/repro` 的 `order` 诊断程序实测。
6. **静默路径**：本修复没有新增失败/拒绝分支；消掉的恰是一条**完全静默**的死亡路径（原来无提示直接 abort）。`识别整条链` 那条在缺模型时打印跳过原因，不假装通过。
7. **最薄弱的一处**：`识别整条链会把文字块整理成行` 依赖 `src-tauri/resources/models`（不进 git）。模型不在的机器上它跳过，接线兜底就跟着失效——要让它在任何机器上都跑，得把模型放进测试夹具（二进制不许进仓库）或把 `OcrLite` 抽成可注入的 trait（超出本任务，记进 2.6）。
8. **边界**：只读 `Line` / `TextBlock` 的公开字段，没有把内核内部当自己的用；实现部分单函数 55 行、单文件，未触发重构条件；接口、命令签名、落盘格式、前端接线都没动。净 +232 行**超过** T1 的 150 行阈值——本支按 T2 走，该阈值不适用；超出部分主要是七条单测与说明注释（见 2.1 的拆解），已按实际值更正 §1.3 的估计。

### 2.6 顺带发现（不在本支修）

- **变异实验后不清产物 = 假红**：这个 crate 的测试二进制落在 build 脚本输出目录，做过变异后直接 `cargo test` 会用到上一版（复查时出现过一次「12 passed 变 11 passed 1 failed」）。处置：变异后一律 `cargo clean -p ocr-tauri`。overlay 里记过 cargo **并行**撞产物，这里是「顺序执行但产物过期」，同一个根因家族。
- `ppocr-rs-local/src/ocr_utils.rs:124` 的 `Projection::from_control_points(...).expect(...)`：另一处「退化框一出现就 abort」的点（同一张图上没触发，本次不动，记录备查）。
- 若把 `OcrLite` 抽成可注入的 trait，接线测试就能完全离线（不依赖 `resources/models`），是这条兜底的彻底解法；本任务没做。

### 2.7 收尾证据

```powershell
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'cargo|ocr_tauri_lib|dense-repro|playwright|vite' }
（无输出——没有遗留的构建/测试/浏览器进程）
$ git status --porcelain
 M .docs/tasks/dense-image-crash.md
 M src-tauri/src/ocr.rs
```

临时文件全在 `.dsh-tmp/dense-image-crash/`（诊断程序、证据图、crash 缓冲副本、修复版 APK），不进 git。安卓构建每次都动 `src-tauri/gen/android/gradlew` 的执行位，已 `git checkout` 还原。

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 用户那张 2560×1440 文件管理器截图识别到结束、不再 SIGABRT | `$env:PPOCR_SAMPLE=<该图>; $env:PPOCR_EXPECT='内部存储设备'; cargo test --test ocr_models ocr_sample_contains_expected_text -- --ignored` → `test result: ok. 1 passed`、`耗时：4240 ms`、exit 0；修复前同命令 `FAILED`（`evidence/pre-fix-panic.txt`） | 达成 |
| 2 | 同一张图在真机 arm64 包上连续识别 3 次都出「n 行」，且 `adb logcat -b crash -d` 无 SIGABRT | 真机装修复版（`lastUpdateTime=2026-12-14 10:08:14`；装机 APK 的 `libocr_tauri_lib.so` 与本机最新构建 sha256 均为 `668f16ed…`）跑 3 次：`11 段 · 185 行`，从点图到出结果 6.8 s / 7.2 s / 7.1 s；三次 `logcat -b crash -d` 均 0 行（`evidence/device-fix-crash-{1,2,3}.txt` 全 0 字节、`device-fix-summary.txt`、`device-fix-run-{1,2,3}.png`） | 达成 |
| 3 | 识别结果不退化：同机同档位下修复前后文字行数与内容一致，只有行序可按新口径不同 | 修复前 185 行 / 修复后 185 行；内容多重集合 `Compare-Object` 差异 0 条；同位置不同 124 条（行序变了，内容一字未丢）。两侧全文：`evidence/pre-fix-lines.txt`、`evidence/post-fix-lines.txt` | 达成 |

取「修复前」那一侧的办法写清：修复前整条 `recognize` 会在排序处 abort，拿不到输出，所以临时注释掉 `lines_from_blocks` 里的 `reading_order`（其余不动）跑同一条模型测试，得到「框顺序 + 全部行内容」（`evidence/pre-fix-content.txt`），之后立刻还原（文件 sha256 与修复版一致）。

---


## §3 审查意见（审核者 reviewer-dense@2026-12-14T09:45+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮

审核者：reviewer-dense（本会话 `DSH_SESSION_ID` = `cc6de15b-4dc9-4655-b1f5-582f68d45f`；`Review:` 若记会话 id 用这个，否则沿用标题里的 `reviewer-dense@2026-12-14T09:45+08:00`）
审核时间：2026-12-14T09:52+08:00　区间：`0e4f67e30ae491e2d7f386ebd0b4de700ccbc125..HEAD`（HEAD = `01d069c`）

```
F1(P1) src-tauri/src/ocr.rs:445 | repro: 把 `reading_order(&mut lines);` 删掉 → `cargo test -j 1` 全绿（lib 9 / main 0 / layout 1 / merge 2 / ocr_models 9+1 ignored / seam 9 / wiring 1，exit 0）；再跑 `$env:PPOCR_SAMPLE=<worktree>\.dsh-tmp\dense-image-crash\evidence\user-trigger-2560x1440.png; $env:PPOCR_EXPECT='内部存储设备'; cargo test --test ocr_models ocr_sample_contains_expected_text -- --ignored` → `test result: ok. 1 passed`（exit 0）| 期望: 删掉接线行后至少有一条测试红 | 实际: 默认门禁与真图验收都还是绿的，没有任何测试能区分「有没有调用 reading_order」 | 影响: 这一行是用户看到的行序的唯一来源；将来谁把它弄丢（重构、合并冲突），门禁全绿、真图验收照样绿，用户拿到的是框顺序的乱行——识别不再崩，但阅读顺序悄悄退化，没人会发现
F2(P1) .docs/tasks/dense-image-crash.md §1.7 第 1 条 / §2.3 / §2.8 第 1 行 | repro: `$env:PPOCR_SAMPLE='<worktree>\.dsh-tmp\dense-image-crash\evidence\user-trigger-2560x1440.png'; cd src-tauri; cargo test --test ocr_models ocr_sample_contains_expected_text -- --ignored --nocapture` → `panicked at src-tauri/tests/ocr_models.rs:123:5`、`test result: FAILED. 0 passed; 1 failed`、exit 101（修复前后都是这个结果）；补上 `$env:PPOCR_EXPECT='内部存储设备'` 才 `test result: ok. 1 passed`、exit 0 | 期望: 照抄 §1.7 第 1 条写的判定命令即 exit 0，§2.3 / §2.8 记录的就是这条命令 | 实际: 文档里的命令缺 `PPOCR_EXPECT`；该测试默认期望是「通知」（src-tauri/tests/ocr_models.rs:110），而 `evidence/post-fix-model-test.txt` 的 185 行里连一个「通」字都没有，所以这条命令在这张图上永远判红，§2.3 却写着同一条命令 `test result: ok`——能产出那份日志的只能是设了 `PPOCR_EXPECT` 的另一种调用 | 影响: 验收 1 的判定方式不可复现（换台机器照抄就是「未达成」），§2.8 的「达成」与命令对不上；并且这条测试本是 F1 唯一可能的兜底，它连「有没有排序」都分不出来（删接线行 + 正确的 `PPOCR_EXPECT` → 仍然 ok）
```

已实测（证据都在本轮）：

- **门禁复跑**：`cargo test -j 1` → lib 9 / main 0 / layout 1 / merge 2 / ocr_models 9+1 ignored / seam 9 / wiring 1，exit 0，与 §2.3 完全一致。
- **变异（C2，三条）**：① 门槛 `/4.0`→`/8.0` → `混合行高的行不会触发全序违例` 红（src-tauri/src/ocr.rs:633）；② 最终排序丢掉带号 → `单列自上而下`(641) + `混合行高`(633) 红；③ 最终排序丢掉横坐标次序 → `同排两栏`(649) + `零高行`(657) + `混合行高`(633) 红。三次复原后 `git status --porcelain -- src-tauri/src/ocr.rs` 均为空。§2.2 写的四条变异我抽到三条，红的断言位置与它写的一致。
- **C1 验收对账**：§0 有完成判据；§1.7 三条都有来源 / 判定方式 / 前提 / 拍板（用户 2026-12-14T09:0x）；四条新测试都能对上 §1.5 第 3 步与 §1.6 的计划，没发现任务书之外的功能（无静默扩范围）。问题只在 F2 那条判定命令。
- **C4 静默路径**：本 diff 没有新增失败 / 拒绝分支；被消掉的恰是原先完全静默的 abort 路径。
- **C5 话术核对**：§2.1 净 +121（`git diff --numstat` 133 / 12 ✓）；「四条单测」✓；§2.5 第 5 条引用的行号（467 / 471-476 / 476 / 498）逐条对得上 ✓；§2.6 的 `ppocr-rs-local/src/ocr_utils.rs:124` 确实存在 ✓；`evidence/ocr.rs.fixed` 与 HEAD 的 `src-tauri/src/ocr.rs` sha256 同为 `5D5E17A0E377D31A…`，真机装的那个包有据 ✓。核不到的只有 F2。
- **C7 真机**：`evidence/device-fix-run-{1,2,3}.png` 三张分别打开——都是 1080×2400 真机结果页、`11 段 · 185 行`（2.53 s / 2.45 s / 2.5 s），应用存活；三张 sha256 各异（不是同一张复用）。`device-fix-crash-{1,2,3}.txt` 三者均 0 字节，`device-fix-summary.txt` 三轮 `crash行数=0`。
- **C8 模块边界**：新增符号只有私有 `center_y` 与 `reading_order`，无新导出、无跨模块 import，`recognize` 签名与 `Line` / `OcrResult` 未变，与 §1.4「已有接口吸收」一致；缝就在 §1.4 指的 `reading_order`，找得到。
- **D1 设计一致**：§1.1 写 `外观：无`，N/A。

P3（仅记录，不作为打回理由）：

- `evidence/user-run1.png` 与 `device-fix-run-1.png` 的 sha256 完全相同（`B796FE59…`），`user-run1-crash.txt` 与 `device-fix-crash-1.txt` 都是 0 字节且同一秒创建——这两个文件是同一轮的副本，不是「用户自己那次」的独立证据，收尾时别当成第四次验证。
- §2.1 的行号有两处偏移：接线实际在 `:445`（444 是它上面的注释行）；新单测实际起于 `:591`（文档写 590-658，实际 591-659）。
- `reading_order` 的文档注释用了 `/** … @param … */` 的 JSDoc 形式，rustdoc 不解析 `@param`；仓库其它位置用 `///`。

判定：**需修**（P0 0 条 / P1 2 条 / P2 0 条）

修完要回看：F1 怎么让门禁红（真做，或者写清本支为什么钉不住并交 lead / 用户裁定，不要只在 §4 里再申明一次）；F2 更正 §1.7 的判定命令并重跑 §2.3 / §2.8 的对应记录；改完重跑 `cargo test -j 1`，并再跑一次 F1 那条变异（删接线行，这次必须红）。

### 3.2 第 2 轮（复审）

审核者：reviewer-dense　审核时间：2026-12-14T10:29+08:00　增量区间：`01d069c..HEAD`（`a923e3f` + `7ae2009`），全量对照仍以 `0e4f67e..HEAD` 为准

**先说闸门（owner 交代的第②点）**：§3.1 里我自己写的裸文件名已改成全路径（`src-tauri/src/ocr.rs:633`、`src-tauri/tests/ocr_models.rs:123`、`src-tauri/tests/ocr_models.rs:110`，同一规则补了 `src-tauri/src/ocr.rs:641`）。**但闸门现在仍不过**：`check-alignment --verify-refs` 剩下的三处全部来自 §4「附注（门禁）」那一行自己引用的裸文件名——它把 `ocr.rs`（第 633、641 行）与 `tests\ocr_models.rs`（第 123 行）写成了不带目录的形式。我做了对照实验：只把那一行改写成全路径，同一条命令就 exit 0（`✓ 引用完整` + `✓ 引用目标都存在`）。那一行是 owner 的内容，按「只追加」我没动，请 owner 改。

**上一轮 findings 的验证**（都是本轮重跑的，不引上轮结论）：

- **F1 已修**：M6 = 把 `recognize` 的 `lines_from_blocks(...)` 换成 `Vec::new()`（`cargo clean -p ocr-tauri` 后跑）→ `识别整条链会把文字块整理成行` 红，`行数太少：0——recognize 里是不是漏了 lines_from_blocks？`（src-tauri/src/ocr.rs:698）；M5 = 去掉 `lines_from_blocks` 里的 `reading_order` → `文字块整理成行且按阅读顺序编号` 红：left `["上层-左","上层-右","下一带"]` / right `["上层-右","上层-左","下一带"]`（实际断在 src-tauri/src/ocr.rs:653，§2.2 写的是 651）。两次复原后 `git status --porcelain` 为空。接线和排序这两个缺口都被真正钉住了。
- **F2 已修**：§1.7 / §2.3 那三行环境变量照抄 → `test result: ok. 1 passed`、`耗时：4255 ms`、exit 0；不带 `PPOCR_EXPECT` 仍是 exit 101。
- **门禁**：`cargo test -j 1` → lib 12 / main 0 / layout 1 / merge 2 / ocr_models 9+1 ignored / seam 9 / wiring 1，exit 0；lib 那条模型门控测试本轮是真跑的（日志里没有「跳过」行）。

**新 finding**：

```
F3(P2) src-tauri/src/ocr.rs:432-433 | repro: 把 recognize 里的 lines_from_blocks(...) 换成 Vec::new()（即 §4 的 M6）→ 编译通过，只有测试红；在缺 src-tauri/resources/models 的机器上该测试直接 return，于是什么都不会红 | 期望: 注释只写代码真的保证了的事 | 实际: 注释写「recognize 只能从这里拿 lines，少调一次是编译不过」，编译期并不存在这个保证（M6 就是把它换掉后编过的）；兜底全部落在 `识别整条链` 那条测试上，而它在缺模型时会跳过（§2.5 第 7 条自己也写了） | 影响: 读注释的人会以为编译器兜着，重构时放心把这一行换掉；缺模型的机器上门禁依旧全绿，行序静默退化——正是上一轮 F1 那个洞换了个入口
```

归 P2 而不是 P1：它不改本次行为，错的只是「保证」的表述；但它讲的正是刚修好那个洞的保证，所以不能留到下一轮。改法：把「少调一次是编译不过」换成与实现一致的表述（门禁靠 `识别整条链` 兜底，缺模型的机器上它会跳过）。

**P3（仅记录，不作为打回理由）**：

- §4 F1 行「新增两条不依赖模型的测试」与同句后半「（模型在则跑，缺模型跳过）」自相矛盾——`识别整条链` 是依赖模型的。
- 行号漂移：§2.1 写单测 `:645`-`769`，文件实际 766 行；§2.2 的 M5 断言行写 651，实际 653；§2.5 第 5 条三处（`:483` / `:490-497` / `:515`）实际是 479 / 483-486 / 510；同条把 `reading_order` 的**定义行**当成调用行。
- `识别整条链` 只探测 `det.onnx` 是否存在；`resources/models` 部分缺件（有 det、缺 rec/dict）时它不是跳过而是 `.expect("识别")` panic，与 tests/layout.rs 的「缺件即跳过」口径不完全一致。

**其它核对**：

- 行数：`main...HEAD` → `270 42`（净 +228）、`01d069c..HEAD` → `140 33`，与 §2.1 一致。150 净行是技能 `references/tiers.md` 里 T1 的门槛，本支 T2，§2.5 第 8 条的说法成立。
- 模块边界：新符号只有私有的 `lines_from_blocks` / `center_y` / `reading_order`，无新导出；`recognize` / `Line` / `OcrResult` 签名未变；`TextBlock` 用的是依赖的公开类型，不算 reach-in。
- 话术：§2.8 真机那行（`lastUpdateTime=2026-12-14 10:08:14`、10:12–10:13 的新截图、三个 0 字节 crash 文件、三轮 `11 段 · 185 行` 6.8 / 7.2 / 7.1 s）与 evidence 目录逐项对得上；`user-run1.png` 与新的 `device-fix-run-*` 已不是同一批（哈希全不同），上轮 P3 的处置属实。
- 真机：新截图为 1080×2400 结果页、`11 段 · 185 行`、应用存活。
- 设计一致：§1.1 写 `外观：无`，N/A。

判定：**需修**（P0 0 条 / P1 0 条 / P2 1 条）

修完要回看：只两句——F3 那句注释改成与实现一致；§4 附注那一行改成全路径后 `check-alignment --verify-refs` 必须 exit 0（改法我已用对照文件验证过）。改完重跑 `cargo test -j 1` 即可，不必再跑变异。

**给 owner 的即贴文本**（把 §4 附注那一行整行换掉；我已用对照文件验证过：换完 `check-alignment --verify-refs` 就是 exit 0）：

> 附注（门禁）：`check-alignment --verify-refs` 报的三处裸文件名已全部换成全路径——`src-tauri/src/ocr.rs:633`、`src-tauri/src/ocr.rs:641`、`src-tauri/tests/ocr_models.rs:123`（均已核实存在）；§3.1 里的对应原文也已在第 2 轮改成同样的全路径。

### 3.3 第 3 轮（复审）

审核者：reviewer-dense　审核时间：2026-12-14T10:40+08:00　增量区间：`7ae2009..HEAD`（`5547197`）

**F3 与上轮 P3 的验证（本轮重跑）**：

- **F3 已修**：`src-tauri/src/ocr.rs:429-438` 的注释现在如实写「兜底是测试而不是编译器——把 `recognize` 的调用换成空表照样能编译，只有 `识别整条链会把文字块整理成行` 会红（它需要 `resources/models`，缺件时跳过）」。逐句核过，连「只有那条会红」这个限定也成立：M6 换空表后是 11 passed / 1 failed，红的正是那条。
- **跳过条件已修**：`src-tauri/src/ocr.rs:688-696` 改成 det.onnx / rec.onnx / dict.bin 三件齐才跑（目录实测三件都在：1.78 MB / 4.46 MB / 34 KB），本机不跳过——`cargo test --lib -j 1` → 12 passed，日志里没有「跳过」行。部分缺件那条从 panic 变成跳过，与 `tests/layout.rs` 的口径一致了。
- **行号已对**：§2.1 的 441 / 473 / 493 与 `:646`-`770`、§2.2 的 646 / 685 / 704 / 713 / 717 / 727 / 749 / 757 / 765、§2.5 第 5 条的 480 / 484-489 / 511，逐个对得上（文件 770 行）。
- **闸门**：`check-alignment --verify-refs` → `✓ 引用完整：4 条要求全部可追溯` + `✓ 引用目标都存在`，exit 0。
- **本轮新变异 M8**：删掉 `lines_from_blocks` 里的重编号循环（`src-tauri/src/ocr.rs:466`-`468`）→ `文字块整理成行且按阅读顺序编号` 红（`left: [0,0,0]` / `right: [1,2,3]`，复原后断言行在 `src-tauri/src/ocr.rs:655`）+ `识别整条链会把文字块整理成行` 红（`index 必须按最终顺序从 1 连续`，`src-tauri/src/ocr.rs:708`）；`cargo clean -p ocr-tauri` 后跑，10 passed / 2 failed。复原后 `git status --porcelain` 为空。
- **门禁复跑**：`cargo test -j 1` → lib 12 / main 0 / layout 1 / merge 2 / ocr_models 9+1 ignored / seam 9 / wiring 1，exit 0。
- **范围**：`0e4f67e..HEAD` 只有 `src-tauri/src/ocr.rs` 与 `.docs/tasks/dense-image-crash.md`，6 个提交、无 merge 提交，工作区干净。本轮改动只在注释与 `#[cfg(test)]` 里，运行时代码未动，§2.8 第 2 条的真机证据仍然对应同一份运行代码。

判定：**可合并**（P0 0 条 / P1 0 条 / P2 0 条）

P3 遗留（不影响合并，交 §5 记录）：

- §4 附注写「exit 3 来自 §3.1 里审核者原先写的裸文件名」——第 2 轮我改完 §3.1 之后，真正剩下的三处是那行自己引的裸文件名，改完它闸门才 exit 0。历史表述有偏差，不影响现在任何闸门。
- §4 F1 行的 `识别整条链…`（`:684`）指的是 `#[test]` 那一行，函数体在 685（§2.2 已写 685）。

---

## §4 修复记录

<!-- owner 写。对每条 finding 的回应。 -->

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F1（接线没有兜底） | 把「归一化 → 排序 → 编号」抽成 `lines_from_blocks`（`src-tauri/src/ocr.rs:441`），`recognize` 只从它拿 `lines`（`:421`）；新增两条测试：整理链本身（不依赖模型）、以及跑真 `recognize` 的整条链（需 `resources/models`，三件模型缺件则跳过） | `ocr::tests::文字块整理成行且按阅读顺序编号`（`:646`）、`ocr::tests::识别整条链会把文字块整理成行`（`:685`） | 把 `recognize` 的整理调用换成 `Vec::new()` → 红：`行数太少：0——recognize 里是不是漏了 lines_from_blocks？`（`:704`）；去掉 `lines_from_blocks` 里的 `reading_order` → 红：`left: ["上层-左","上层-右","下一带"]` |（`:646` 是 `#[test]` 上一行的注释、`:685` 才是函数体；审核者第 2 轮提的 684 已按实际改）
| F2（验收 1 的判定命令不可复现） | §1.7 第 1 条、§2.3、§2.8 的判定命令补 `$env:PPOCR_EXPECT='内部存储设备'`，并按该命令重跑了一遍（`耗时：4240 ms`、`1 passed`、exit 0） | 命令本身 | 不带 `PPOCR_EXPECT` → `panicked at src-tauri/tests/ocr_models.rs:123:5`（复现审核者原文）；带上 → ok/exit 0 |
| P3（`user-run1.png` 与 `device-fix-run-1.png` 同哈希） | 确认是同一张的副本；§2.8 只把 `device-fix-run-{1,2,3}.png` 当三次独立证据（第二次真机复测后两者已不是同一批截图） | — | — |

附注（门禁）：`check-alignment --verify-refs` 曾经 exit 3，原因有两处——审核者在 §3.1 里写的裸文件名（第 2 轮已由它改成全路径），以及本行原先引用了同样的裸写法（第 3 轮改掉）。两处都改完后 exit 0（`✓ 引用完整` + `✓ 引用目标都存在`）。被引用的三个位置都是真实存在的：`src-tauri/src/ocr.rs` 第 633 / 641 行、`src-tauri/tests/ocr_models.rs` 第 123 行。

第 3 轮只动了两处：`lines_from_blocks` 的说明注释（改成与实现一致——兜底靠测试不是编译器）与 `识别整条链` 的跳过条件（三件模型缺任一即跳过）。两者都不改变运行时行为，所以 §2.8 第 2 条的真机证据（装机 APK 的 `libocr_tauri_lib.so` = `668f16ed…`，10:08:14 装）仍然对应同一份运行代码。

复审时值得看的两个地方：① `识别整条链会把文字块整理成行` 的跳过条件（只看 `resources/models/pp_ocrv6_tiny/det.onnx` 是否存在）会不会在某些机器上永远跳过；② `lines_from_blocks` 抽出后 `recognize` 的返回是否仍与旧实现逐字段一致（`elapsed_ms` / `width` / `height` 未动）。

---

## §5 收尾

- 闸口记录：G0 建档 `9373689`（§0 用户原话 + lead 保全的真机 crash buffer）→ 根因定位到 `src-tauri/src/ocr.rs:445` 比较器非全序 → §1 与三条验收 → 用户 2026-12-14T09:0x「A，批准，现在可复现」→ 修复 `5574fd5` → 审核 3 轮（需修 → 需修 → **可合并**）。
- 裁定：① 修法口径由用户选定 **A**（贪心分带：逐条与所在带代表行比 `|Δ中心y| ≤ (行高+代表行高)/4` 即同带，带内按 x、带间按纵坐标，全部走 `f32::total_cmp`）；② 三条验收全部拍板（`用户 2026-12-14T09:0x`）；③ 用户 09:0x 同意当场做受控复现（杀真机应用实例、保存 `logcat -b crash`）；④ 无其它偏离、无越界。
- 合并：`82e0a52`（`--no-ff`），`Review: cc6de15b-4dc9-4655-b1f5-582f68d45f`
- 合并后门禁（主干实测）：`npm test` 39 files / **310 tests passed**、`npx tsc --noEmit` exit 0、`npx playwright test` **2 passed**、`cargo test --manifest-path src-tauri/Cargo.toml`（全 target，默认并行）**exit 0**（lib 12 / layout 1 / merge 2 / ocr_models 9+1 ignored / seam 9 / wiring 1 / doc-tests 0）。全绿。
- 验收：**3/3 达成**（§2.8 三行逐行「达成」：真图桌面测试 `1 passed` 4240 ms、真机连续 3 次 `11 段 · 185 行` 且 crash 缓冲 0 行、修复前后 185/185 行且内容多重集合差异 0）。
- 清理：worktree `git status --porcelain` 为空、无 junction → `git worktree remove F:\programing\ocr2_wt\dense-image-crash`（目录体量大，删除在超时后完成，随后 `git worktree prune` 清元数据）→ `git branch -d task/dense-image-crash`（was `5574fd5`）。`git worktree list`：

```
F:/programing/ocr2  82e0a52 [main]
```

- 遗留（两条 P3，均已在 §4 更正，不影响合并）：① §4 附注原先把「闸门为什么红」归因写错一位（审核者改 §3.1、owner 改 §4 附注，两处都改成全路径后 exit 0）；② §4 F1 行曾把 `:684`（`#[test]` 行）当函数行号，已改 `:685`。
- 遗留（工程）：整链测试「识别整条链」依赖 `src-tauri/resources/models`（不进 git），缺模型的机器上会跳过，接线兜底随之失效；彻底解法是把 `OcrLite` 抽成可注入 trait（见 §2.6）。
- 现场交接：用户手机当前装的是本支修复版（debug 签名、数据未清），回正式包直接装 release APK 即可、无需卸载；触发图留在 `/sdcard/Download/dense-trigger.png` 供复测。

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：<G2 第 3 步 / G3 待复审>
已批：<设计锁 hash 与批准时间>
未做：<下一步动作，一条命令>
勿动：<本任务禁区>
文档：.docs/tasks/dense-image-crash.md §0–§5
```
