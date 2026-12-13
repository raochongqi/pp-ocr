# 任务文档：fast-build

状态：进行中
分支：`task/fast-build`
worktree：`F:/programing/ocr2_wt/fast-build`

---

## §0 原始材料

```
用户原话（2026-12-13T09:50）：
「早就该这样做了。。。昨天两个任务都跑了3个小时以上跟编译慢绝对有关」

lead 的实测数字（2026-12-13，主仓，sccache 已配）：
- 干净 target 首次 `cargo test --no-run -j 1`：20.1 min（缓存空）
- 干净 target 第二次：11 min（Rust 编译全部命中 sccache）
- 只动 `src-tauri/build.rs` 的时间戳再编：**7 min 50 s**
- 热态增量 `cargo test -j 1`：2.1 s

已定位：`src-tauri/build.rs` 每次干净编译都要把 64 MB 模型用 zstd 19 级压一遍，产物写进 `OUT_DIR`；
`OUT_DIR` 在 `target` 里，所以清 target 就重压。这是干净编译 11 分钟里的主要部分。

lead 的提议（**未经用户逐条批准，需走 §1.7 拍板**）：
把压缩从构建期移到「预压缩脚本 + 缓存目录」，`build.rs` 只校验存在与新鲜度；`lib.rs` 直接 `include_bytes!` 指向预压产物。
目标：干净编译从 11 min 降到 3–4 min，且清 target 不再重压模型。

完成判据：「早就该这样做了」+「编译慢绝对有关」——把构建期做的那件重活挪走，让干净编译明显变快。
「早就该这样做了」+「编译慢绝对有关」——即：把构建期做的那件重活挪走，让干净编译明显变快。
```

用户原话（2026-12-13T10:3x，对方案与验收口径的裁定）：
「编译加速任务，先按b做，看测量结果，验收指标初步按a」

（据此：**按方案 B 做**（模型不再 `include_bytes!` 进二进制，改打包为应用资源、运行时读取），先拿测量结果；§1.7 第 1 条口径**初步按 (a) 结果口径**（干净 target 总耗时 ≤ 基线 × 0.5）。「初步」意味着拿到实测后若明显达不到，要回来报再定，不许悄悄改成 (b)。）

用户原话（2026-12-13T10:5x，对验收口径「(a) 总耗时 ≤ 基线×0.5 不可达」的裁定）：
「1+2」

（据此：① **采纳方案 1**——验收改成两项可测的量：干净构建 ≤ 1000 s（独占机器、同口径），且构建期不再压模型 + 主产物 `ocr-tauri.exe` 体积由约 107 MB 降到约 53 MB；原来的「≤ 基线 × 0.5 = 678 s」作废，因为依赖 490 s 动不了、可动上限 464.6 s、理论下界 890 s。② **并采纳方案 2**——同时实测 dev profile 关掉 debug info（`debug = 0` 或等价）能省多少；实测有效则一并落地，无效则只留记录，不许为凑指标硬上。）

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 改的是构建流水线本身（`src-tauri/build.rs` 在 `.docs/subagent-overlay.md` 的「热区」里点名），以及模型进入二进制的形态；不是单文件小改，也不是纯文档。不到 T3：预计 ≤6 个文件、不新建抽象、不改运行时接口。

目标：新建 worktree 或清掉 `src-tauri/target` 之后从零构建，用户要等的分钟数明显下降；同一份代码的日常增量编译不受影响。

### 1.1 需求（每条带来源）

- 干净 target（或新建 worktree）上从零构建的耗时，必须比现状明显更短 [→ 用户原话 2026-12-13T09:50]
- 应用行为不许回退：模型仍随二进制分发、离线可用，轻量 / 标准两档都能识别 [→ 用户原话 2026-12-13T09:50]

「明显」是一个数，不是形容词：具体阈值写在 §1.7 第 1 条，由用户拍板。没有拍板的数字，这一条不算达成。

用户只说了「慢」和「跟编译绝对有关」，没有说改哪个环节。哪件重活值得挪、挪到哪，属于**方案**、不属于需求——§0 里 lead 的提议未经用户批准，所以它在下面的建议区，不在执行范围；用户选中哪条，就把那条搬上来补来源、写进 §1.4 / §1.5。

### 1.1.1 用户裁定（2026-12-13T10:3x）——这一段生效，下面的 1.1.2 方案表作废

- 模型不再 `include_bytes!` 进二进制，改打包为应用资源，运行时定位、读、落盘 [→ 用户原话 2026-12-13T10:3x]
- 干净 target 上 `cargo test --no-run -j 1` 总耗时 ≤ **678 s**（基线 1355 s × 0.5） [→ 用户原话 2026-12-13T10:3x]
- 达不到就回来报数，不许自行把口径改成 (b) [→ 用户原话 2026-12-13T10:3x]
- 离线仍成立：模型随应用包分发，运行时不联网，轻量 / 标准两档都可用 [→ 用户原话 2026-12-13T10:3x]
- 安卓打包后要真机/模拟器验证：装包、冷启动、识别成功，不许只在桌面验 [→ 用户原话 2026-12-13T10:3x]（经 lead 转达）

### 1.1.2 建议·待批（已被用户裁定取代，留档不再执行）

| # | 改什么 | 省多少秒 | 代价与风险 |
|---|---|---|---|
| A | 把压缩从构建期挪到预压脚本 + 仓库内缓存目录：`build.rs` 不再压缩，`include_bytes!` 指向预压产物 | **约 20 s**（其中 16.5 s 是实测的压缩耗时，其余是要读 65 MB / 写 53 MB 的磁盘时间） | 53 MB 二进制产物落在工作区（要 gitignore）；新克隆 / 换机要先跑一次脚本，否则直接编译失败 |
| B | 把模型从二进制里拿出去，改打包为应用资源 | **上界 464.6 s**——只有 3 个产物真的带模型（lib 407.6 s + ocr_models 32.5 s + bin 24.5 s，见 §1.2 第 11、12 条）；其余 6 个产物链接器早就把模型剔掉了，改不动它们。理论下界 890 s，够不到 678 s | 改 `crate-type` 会影响安卓产物（安卓要 staticlib）；合并测试 target 是另一件事、超出本任务 |
| C | 缩短 release 的 `lto = "fat"` / `codegen-units = 1` | **对 `cargo test`：0 s**（本次 1355 s 全在 dev profile）。对 release 与安卓包能省数分钟，未实测 | `[profile.release]` 是 overlay 热区，改一次全量重编 8–10 分钟；体积会变大 |
| D | 换链接器（lld）或放宽 `-j 1` | **未实测**，不给数字 | `-j 1` 是规避「found staticlib … instead of rlib」竞态的现状；lld 要先装 |
| E | 不改代码：别清 target / 用 sccache 预热 / 复用一份 target | **0 s**（不省时间） | 与 overlay「`src-tauri/target` 一律各自独立」冲突；治不了新 worktree 的冷启动 |

表中只有 A 的 16.5 s、B 的 859.5 s 和「1355 s 总时长」是实测；B 的最终收益、C 对 release 的收益、D 的收益都还没有数字，不许当成已知。

方案 A 与用户的完成判据**不完全相容**：用户要的是「干净编译明显变快」，A 实测只能给约 20 s。选 A 就必须同时把 §1.7 第 1 条的口径改成 (b)（见 1.7 表下的说明），否则这条验收会红。这个取舍只能用户定，实现方不替他决定。

外观：无

### 1.2 事实核对

1. **build.rs 唯一的重活是模型压缩**。`src-tauri/build.rs:14-33` 的 `pack_models()` 只做四件事：读 5 个模型、`zstd::encode_all(data, 19)`、写 `OUT_DIR/*.zst`、写 `OUT_DIR/models.txt`。用与构建脚本同一个 crate 版本的 `zstd::encode_all(_, 19)` 在同一批模型上实测（bench 源码见 `.dsh-tmp/fast-build/zstd-bench`）：

   ```
   resources/models/pp_doclayout_v4/model_int8.onnx in=38884625 out=31996073 9856ms
   resources/models/pp_ocrv6_small/det.onnx           in=9880512  out=7486399  2626ms
   resources/models/pp_ocrv6_small/rec.onnx           in=13022880 out=10661510 3097ms
   resources/models/pp_ocrv6_tiny/det.onnx            in=1780590  out=1569481  267ms
   resources/models/pp_ocrv6_tiny/rec.onnx            in=4462639  out=4106029  658ms
   TOTAL in=68031246 out=55819492 compress=16504ms
   ```

   即 **16.5 s**，压缩率 82%。§0 里「这是干净编译 11 分钟里的主要部分」与实测不符（16.5 s ≈ 660 s 的 2.5%）。

2. **模型字节被 5 处 `include_bytes!` 直接吃进库里**：`src-tauri/src/models.rs:44,45,48,49`（两档 det/rec）与 `src-tauri/src/lib.rs:259`（版面模型），清单在 `src-tauri/src/models.rs:64`。它们都指向 `OUT_DIR`，所以 `cargo clean` 之后必然重压一次。

3. **清单格式与消费方**：`src-tauri/build.rs:28` 写 `「<目录名>_<文件名> <解压后字节数>」`，`src-tauri/src/models.rs:74-83` 的 `expected_size` 按这个名字查；`ensure_bundled`（`src-tauri/src/models.rs:121`）拿它决定「已存在且大小正确就跳过落盘」。名字格式一改，用户在盘上已有的模型会被重新解压落盘。

4. **`dict.bin` 不经过压缩**：`src-tauri/src/models.rs:57-58` 直接 `include_bytes!` 仓库里的 `resources/models/*/dict.bin`。所以 `resources/models/` 不能整体搬走或忽略。

5. **跨工具 zstd 帧兼容**（若预压脚本用 node 写）：node 的 `zstdCompressSync(level 19)` 产出的 4,106,032 B 由 Rust `zstd::decode_all` 解出 4,462,639 B，与原文一致 ⇒ `DECODE_OK bytes=4462639`。

6. **链接单元构成**：`src-tauri/Cargo.toml:10` 是 `crate-type = ["staticlib", "cdylib", "rlib"]`，加上 4 个集成测试（`src-tauri/tests/{layout,merge,ocr_models,seam}.rs`）、1 个 bin（`src-tauri/src/main.rs`）与 examples 里的 bench。一次 `cargo test --no-run` 共 9 个 ocr-tauri 单元，每个都内嵌同一份 55,819,492 B 模型数据；产物体积印证了这条：`ocr_tauri_lib.lib` **1540 MB**、`libocr_tauri_lib.rlib` **546 MB**、测试可执行文件各 **53 MB**、bin **107 MB**。

7. **本 worktree 的干净构建实测**（`cargo test --no-run -j 1 --timings`，target 为空，2026-12-13T10:12 结束；报告 `src-tauri/target/cargo-timings/cargo-timing.html`）。**缓存状态：冷**——`RUSTC_WRAPPER` 已指向 sccache，但本 worktree 首次构建、缓存里没有这批 crate，所以 1355 s 与 §0 的「首次 20.1 min（缓存空）」同档，**不能与 §0 的 11 min 热缓存基线直接比**。下面比的是同一个 1355 s 内部的构成，不受缓存冷热影响：

   ```
   WALL_SECONDS=1355            # 22.6 min
   单元耗时合计 1349.8 s
   ├─ ocr-tauri 自己的 9 个单元  859.5 s  (63%)
   │    407.6 s  lib（staticlib+cdylib+rlib，一次 rustc）   ← 最大单笔
   │    126.6 s  seam 测试      110.5 s  merge 测试
   │     32.5 s  ocr_models 测试  25.0 s  lib(test)  14.3 s  layout 测试
   │     31.7 s  bin(test)       24.5 s  bin        28.8 s  bench example
   │     17.1 s  build-script 编译   40.9 s  build-script 运行
   └─ 依赖 ~490 s  (37%)
   ```

   结论：**压缩不在主路径上**。build-script 一共 58 s（编译 17.1 + 运行 40.9），其中压缩占 16.5 s——OUT_DIR 里 5 个 `.zst` 的 mtime 从 `09:59:34` 到 `09:59:50`，跨度 16 s，与第 1 条的 bench 逐秒对上。真正的时间花在「ocr-tauri 自己的 9 个单元」上（859.5 s，63%），其中每个单元都重复内嵌了同一份 55.8 MB 模型数据。

8. **基线（lead 在主仓实测，§0 原文）**：干净 target 首次 20.1 min（缓存空）；第二次 11 min（sccache 全命中）；只动 `build.rs` 时间戳再编 7 min 50 s；热态增量 2.1 s。

9. **没有可复用的单元测试层，但有一条现成的集成测试**：`src-tauri/src/*.rs` 与 `src-tauri/src/layout/*.rs` 里 `#[cfg(test)]` 只在 `src-tauri/src/ocr.rs:433` 一处；模型落盘的现成测试是集成测试 `src-tauri/tests/ocr_models.rs`（`ensure_bundled` / `locate` 两条），它可以当「运行时行为不回退」的判定手段。

10. **历史已批设计**：`Select-String -Path .docs/tasks/*.md,.docs/design/*/DESIGN.lock -Pattern 'build\.rs|resources/models|models\.rs'` 只命中本任务与 `migrate-repo.md`（搬迁记录，未对 `build.rs` 的形态做过设计决策）⇒ 本任务不推翻任何已批设计。

11. **模型只进了 3 个产物，不是 9 个**（2026-12-13 实测）。把 5 处 `include_bytes!` 临时换成 8 字节占位再编一次，对比产物体积：

    | 产物 | 带模型 | 去掉模型 | 差 |
    |---|---|---|---|
    | lib 单元（staticlib） | 1540 MB | 1486 MB | −54 MB（−3.5%） |
    | `ocr-tauri.exe` | 107 MB | 53 MB | −54 MB |
    | `ocr_models` 测试 | 53 MB | 30 MB | −23 MB |
    | `seam` / `merge` / `bench` / `layout` 测试 | 22–29 MB | 22–29 MB | 0 |

    也就是说 `merge` / `seam` / `layout` / `bench` / bin(test) / lib(test) 这 6 个单元**根本没有把模型链进产物**——链接器把没人引用的静态数据剔掉了。真正带模型的只有 lib 单元（407.6 s）、`ocr_models` 测试（32.5 s）、bin（24.5 s），合计 **464.6 s**。

12. **方案 B 的天花板（算术，不依赖计时）**：1355 s = ocr-tauri 自己的 859.5 s + 依赖 490 s；B 动不了依赖，最多只能拿走带模型那 464.6 s ⇒ 理论下界 **890 s**，仍高于用户给的 678 s。按体积比例（lib 只缩 3.5%）估计实际收益只有几十秒。

13. **这次探测的「耗时」数字不可用**，原因是机器被抢：另一支 worktree `safe-area` 在 10:39–10:45 跑 `cargo build --target x86_64-linux-android`（同机 java/gradle/link 同时占用），单元耗时被打乱——`layout` 从 14.3 s 变成 119.0 s，而它的代码一行没动。**任何计时结论都必须在独占机器的窗口里取**；§1.2 第 7 条那次基线（09:48–10:12）没有撞上这个构建，但它是否撞上别的东西未核实。

14. **B 的技术形态可行（已查证，不是估计）**：Tauri v2 文档「Embedding Additional Files」写明安卓上 resources 存在 APK assets 里，`resolve(…, BaseDirectory::Resource)` 返回带 `asset://localhost/` 前缀的路径，要用 `app.fs().read()` 读；桌面同一个 `Fs::read` 会落到 `std::fs`。本仓 `tauri-plugin-fs` 2.8.0 的 `android.rs:37-59` 正是这么实现的（`File`/`Path` 两种入参、带前缀走安卓插件 `getFileDescriptor`）。所以两端可以共用一条读取路径。

### 1.3 范围

- 文件所有权（方案 A 选中时）：
  - `src-tauri/build.rs`
  - `src-tauri/src/models.rs`
  - `src-tauri/src/lib.rs`（只动 `LAYOUT_BUNDLED` 那一行的 include 路径）
  - `scripts/prepack-models.mjs`（新增）
  - `.gitignore`（加一条忽略规则）
- 禁止触碰：`src-tauri/Cargo.toml` 的 `[profile.release]`（overlay 热区）、`src-tauri/gen/android/**`（热区，含手改的 MainActivity.kt / proguard / ndkVersion）、`src/`（前端）、`ppocr-rs-local/`、`src-tauri/resources/models/` 里的任何文件（只读）
- 预计时长：4 小时（含两次干净构建实测，单次约 11–20 min）
- 影响面：新增文件 1 个；改的接口 无（`ensure_bundled` / `locate` 签名与语义不变）；会变长的文件 无；触发重构条件 否；越过阈值 无

### 1.4 结构动作（宏观）

选中：**迁接口** —— 「模型压缩字节由谁产出、产出到哪」这件事，从构建期（`build.rs` 写 `OUT_DIR`）迁到构建前（预压脚本写仓库内目录），`include_bytes!` 的指向随之迁移。

为什么不是「已有接口吸收」：`include_bytes!(concat!(env!("OUT_DIR"), …))` 里 `OUT_DIR` 是构建系统给的地址，不是我们的抽象；要改的正是「谁产出」。
为什么不是「建接口」：运行时那层（`ensure_bundled` / `locate` / 清单校验）完全不动，不需要新抽象。
为什么不是「不建」：属一次性脚本 + 一处目录约定，不属于「即将删」也不属于「止血且已排期替换」；这属于迁接口，不是不建。

**三件必答**：

1. **缝在哪**：`scripts/prepack-models.mjs` 顶部那份模型清单 + `src-tauri/resources/models-packed/`。下次换模型只改这一处清单并重跑脚本，`build.rs` 不再参与。
2. **公开符号怎么变**：无新增导出、无签名变更；`src-tauri/src/models.rs:64` 的 `MANIFEST` 与 4 处 `include_bytes!` 换指向，`src-tauri/src/lib.rs:259` 换指向。调用方（`ocr.rs`、命令层）不动。
3. **选「不建」的**：不适用（本方案没有选「不建」）。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 新增预压脚本：读 5 个模型 → 写 `models-packed/*.zst` + `models.txt`；内容未变则不重写（幂等，保住 mtime） | `scripts/prepack-models.mjs`（新） | — |
| 2 | 删掉 `pack_models()`，`main()` 只留 `tauri_build::build()` + 一条「预压产物缺失就 panic 并打印要跑的命令」的检查（不压缩） | `src-tauri/build.rs:14-38` | 1 |
| 3 | 4 处 `include_bytes!` 与 `MANIFEST` 改指 `../resources/models-packed/…` | `src-tauri/src/models.rs:44-49,64` | 1 |
| 4 | 版面模型的 include 改指同一个预压目录 | `src-tauri/src/lib.rs:259` | 1 |
| 5 | 忽略 `src-tauri/resources/models-packed/`（53 MB 二进制不进 git） | `.gitignore` | 1 |
| 6 | 新增一条测试：内嵌字节能解压、且解压长度等于清单里写的数（守住「预压产物与清单一致」） | `src-tauri/src/models.rs` 新增 `#[cfg(test)]` | 3 |

### 1.6 容易错忘漏的地方（≥3）

- **预压产物被 gitignore ⇒ 新克隆 / 新 worktree 直接编译失败**，而 rustc 报的是 `couldn't read …/models-packed/xxx.zst`，看不出「先跑一次脚本」。步骤 2 的存在性检查就是为这句准备的，报错里必须带可复制的命令。
- **`models.txt` 的名字格式**是 `<目录名>_<文件名>`（`src-tauri/build.rs:22-23`），`expected_size` 按这个名字查（`src-tauri/src/models.rs:75-82`）。改成别的写法不会编译失败，只会让 `ensure_bundled` 查不到大小 ⇒ 每次启动都重新解压 53 MB 落盘，表现为「启动慢了几秒」而没人联想到构建脚本。
- **删掉 `cargo:rerun-if-changed=resources/models` 之后，换模型不会被 cargo 发现**：必须靠脚本的幂等 + 步骤 2 的存在性检查兜住，否则会用上旧的预压产物，而现象是「模型换了但识别结果没变」。
- **`dict.bin` 走的是直接 include（`src-tauri/src/models.rs:57-58`）**，不是 `OUT_DIR`；别顺手把 `resources/models/` 一起忽略或搬走。
- **安卓目标走同一套 include**（`Cargo.toml:34-38` 只按 `target_os` 换 `ort` 的 feature，不换模型来源），所以任何 `tauri android build` 之前预压产物必须已存在。
- **别在 `build.rs` 里顺手做重活**（比如再算一次 sha256 校验 53 MB）：那正是这次要挪走的东西，挪出去又被加回来就等于没改。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 干净 target 上 `cargo test --no-run -j 1` 的墙钟耗时 ≤ 基线 × 0.5 | [→ 用户原话 2026-12-13T09:50] | `$sw=[Diagnostics.Stopwatch]::StartNew(); cargo test --manifest-path src-tauri/Cargo.toml --no-run -j 1; $sw.Stop(); "WALL_SECONDS=" + [int]$sw.Elapsed.TotalSeconds`，贴 `WALL_SECONDS` 与基线并排 | Windows x64；sccache 已配置且缓存热（与基线同条件）；模型与图标已就位；无其他 cargo 进程；`-j 1` | 未拍板 |
| 2 | 构建期不再压缩模型：`src-tauri/build.rs` 里没有 `encode_all` | [→ 用户原话 2026-12-13T09:50] | `Select-String -Path src-tauri/build.rs -Pattern 'encode_all'` 无输出 | 无 | 未拍板 |
| 3 | `cargo clean` 之后构建不再重压模型：预压产物的 `LastWriteTime` 在构建前后不变 | [→ 用户原话 2026-12-13T09:50] | 构建前后各跑一次 `(Get-Item src-tauri/resources/models-packed/*.zst).LastWriteTime`，两次输出相同 | 预压产物已生成 | 未拍板 |
| 4 | 运行时行为不回退：内嵌模型仍能落盘并被定位（两档都跑） | [→ 用户原话 2026-12-13T09:50] | `cargo test --manifest-path src-tauri/Cargo.toml --test ocr_models -j 1` → `test result: ok`，exit 0 | 模型已就位 | 未拍板 |
| 5 | 内嵌字节与清单一致：每条预压产物的解压长度等于 `models.txt` 里写的数 | [→ 用户原话 2026-12-13T09:50] | `cargo test --manifest-path src-tauri/Cargo.toml --lib -j 1` → `test result: ok`，exit 0 | 模型已就位 | 未拍板 |

第 1 条有两种口径，请用户选一个：

- **(a) 结果口径**：干净 target 上总耗时 ≤ 基线 × 0.5。按实测，只有方案 B 那一档（动 63% 那部分）够得着；方案 A 一定会红。
- **(b) 去重口径**：干净构建不再重压模型（第 2、3 条守这条），总耗时下降不作阈值，只记录数字。

选 (a) 就要换方案；选 (b) 则方案 A 就够。两种都不能由实现方自己挑，也不能事后按实测结果倒推一个宽松阈值。

这一整张表都要用户逐条拍板，未拍板的不算验收。

### 1.8 参考与交付

- 参考文档：
  - `.docs/subagent-overlay.md` 的「热区」「已知陷阱」「编译加速现状」三节 —— 决定哪些文件禁止触碰、基线数字从哪来；
  - `src-tauri/build.rs`、`src-tauri/src/models.rs`、`src-tauri/src/lib.rs:240-270` —— 三处要改的点；
  - `.docs/tasks/model-switch-slow.md` —— 同一片代码（`models.rs` 的落盘与清单）上一轮的处理方式，避免重复踩坑。
- 交付物：`src-tauri/build.rs`、`src-tauri/src/models.rs`、`src-tauri/src/lib.rs`、`scripts/prepack-models.mjs`、`.gitignore`、一条新测试；以及 §2.8 的验收实测输出（计时脚本输出 + 两次构建的对比）。无外观改动，无截图。

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
