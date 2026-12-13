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

用户原话（2026-12-13T14:5x，对计时口径与 debug info 的最终裁定）：
「就j=4+debug=0吧。还差什么？」

（据此：① 计时口径由 `-j 1` 改为 **`-j 4`**——同一棵树（`dfecffe`）实测：`-j 1` 1087 s、`-j 4` 626.9 s、`-j 16` 撞 `E0786 invalid metadata` 失败（exit 101，重跑即过，非确定性）。`-j 1` 的墙钟含大量排队，不能当「干净构建耗时」。平均 CPU 只有 27–30%，瓶颈是链接与磁盘 I/O，不是并行度。
 ② `debug = 0` **一并落地**。③ 两者叠加实测：**333.3 s**（干净 target、exit 0、平均 CPU 30.2%、target 3.4 GB、debug 期 `ocr-tauri.exe` 49.0 MB）。）

用户原话（2026-12-13T16:2x，对 §1.7 第 4、5 条的拍板）：

「批准那两条」

（据此：§1.7 第 4 条「两档模型都能落盘并被定位」与第 5 条「安卓装包后冷启动能识别成功」正式拍板，来源与拍板列记为用户拍板；§2.8 两条计入达成。此前审核者 F1(P0) 指出这两条只有 lead 转述、没有用户原话，至此闭合。）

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

14. **B 的技术形态可行（已查证，不是估计）**：Tauri v2 文档「Embedding Additional Files」写明安卓上 resources 存在 APK assets 里，`resolve(…, BaseDirectory::Resource)` 返回带 `asset://localhost/` 前缀的路径，要用 `app.fs().read()` 读；桌面同一个 `Fs::read` 会落到 `std::fs`。本仓 `tauri-plugin-fs` 2.8.0 的 源码 `android.rs` 的第 37–59 行 正是这么实现的（`File`/`Path` 两种入参、带前缀走安卓插件 `getFileDescriptor`）。所以两端可以共用一条读取路径。

### 1.3 范围

<!-- 2026-12-13T11:0x 按用户裁定「按 B 做」重写；旧版（方案 A 的文件清单）见 git 3e0db72。 -->

- 文件所有权（方案 B）：
  - `src-tauri/build.rs` —— 只写模型大小清单，不再压缩
  - `src-tauri/src/models.rs` —— 新增 `ModelSource`，`ensure_bundled` 改成从来源读
  - `src-tauri/src/ocr.rs` —— `OcrState` 持有模型来源
  - `src-tauri/src/lib.rs` —— 版面模型改从资源读；启动时把资源来源注入 `OcrState`
  - `src-tauri/tests/ocr_models.rs` —— 传目录来源
  - `src-tauri/tauri.conf.json` —— `bundle.resources` 加 `resources/models/`
  - `src-tauri/Cargo.toml` —— 去掉 `zstd`（构建期与运行期都不再需要）
- 禁止触碰：`src-tauri/Cargo.toml` 的 `[profile.release]`（overlay 热区）、`src-tauri/gen/android/**`（热区）、`src/`（前端）、`ppocr-rs-local/`、`src-tauri/resources/models/` 里的任何文件（只读）
- 预计时长：4 小时
- 影响面：**改接口**——`models::ensure_bundled` 多一个 `&ModelSource` 参数；`ocr::OcrState` 新增 `with_source` 与 `has_source`；`lib.rs` 新增 `pub fn setup<R: Runtime>`；新增公开符号 `ModelSource`（`Dir` / `Reader`，配 `from_app`）/ `RESOURCE_ROOT` / `LAYOUT_MODEL`。`OcrState::recognize` 的签名不变（来源存在状态里，命令层与测试的调用点不动）。触发重构条件 否；越过阈值 无。

### 1.4 结构动作（宏观）

选中：**迁接口** —— 「模型字节从哪来」从编译期（`include_bytes!` 打进二进制）迁到打包期（进应用资源）＋运行期（按资源路径读）。运行时那层（落盘、清单校验、定位）原样保留。

为什么不是「已有接口吸收」：`include_bytes!` 是编译期求值，没有可替换的实现点，必须换接口。
为什么不是「建接口」：不需要新抽象——多加一个「来源」参数即可，落盘与定位逻辑一行不改。
为什么不是「不建」：见上；这属于迁接口。

**三件必答**：

1. **缝在哪**：`models::ModelSource` 与 `RESOURCE_ROOT`（资源根的唯一定义处），配套 `tauri.conf.json` 的 `bundle.resources`。下次换模型只改 `build.rs` 的 `MODELS` 清单，读路径不用动。
2. **公开符号怎么变**：新增 `ModelSource`（`Dir(PathBuf)` / `Reader(Arc<dyn Fn>)`，后者由 `ModelSource::from_app` 构造，运行期无关因而可用 mock 运行时测）、`RESOURCE_ROOT`、`LAYOUT_MODEL`；`ensure_bundled` 签名从 `(app_data, kind)` 变 `(app_data, kind, source)`；`OcrState` 新增 `with_source` / `has_source`；`lib.rs` 新增 `setup`。`recognize` / `locate` 不变。
3. **选「不建」的**：不适用。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 状态 |
|---|---|---|---|
| 1 | `build.rs` 只写大小清单（`fs::metadata`），删掉 zstd 压缩 | `src-tauri/build.rs` | 完成 |
| 2 | 新增 `ModelSource`（`Dir` / `Reader`，配 `from_app`）+ `RESOURCE_ROOT` / `LAYOUT_MODEL` | `src-tauri/src/models.rs` | 完成 |
| 3 | `ensure_bundled` 改成从来源读，落盘与跳过逻辑保留 | `src-tauri/src/models.rs` | 完成 |
| 4 | `OcrState` 持有来源，`load_engine` 透传 | `src-tauri/src/ocr.rs` | 完成 |
| 5 | 版面模型改从资源读；启动时注入来源 | `src-tauri/src/lib.rs` | 完成 |
| 6 | `bundle.resources` 加 `resources/models/` | `src-tauri/tauri.conf.json` | 完成 |
| 7 | 去掉 `zstd` 依赖（构建期 + 运行期） | `src-tauri/Cargo.toml` | 完成 |
| 8 | 测试改传目录来源 | `src-tauri/tests/ocr_models.rs` | 完成 |

### 1.6 容易错忘漏的地方

- **debug 态的资源回退**：`cargo run` / `tauri dev` 时资源未必已拷进 bundle，`ModelSource::from_app` 的读取闭包在 `debug_assertions` 下会退到仓库里的 `resources/models`。这条回退只影响调试，release 不走它。
- **安卓上 `std::fs` 打不开资源**：`resolve(…, Resource)` 返回 `asset://localhost/` 前缀的路径，必须经 `tauri-plugin-fs` 的 `Fs::read`；桌面同一个调用会落到 `std::fs`。写成 `std::fs::read` 在安卓上必挂，且只有真机能发现。
- **`models.txt` 的名字格式**是 `<目录名>_<文件名>`（`src-tauri/build.rs`），`expected_size` 按这个名字查。格式一变不会编译失败，只会让 `ensure_bundled` 每次启动都重解压 65 MB 落盘，表现为「启动慢几秒」。
- **`dict.bin` 不在 `models.txt` 里**，走的是「存在即跳过」；换字典而大小不变时不会重写，这是现状行为，本轮不动它。
- **`bundle.resources` 只影响打包，不影响 `cargo test`**：测试必须走 `ModelSource::Dir`，否则在没有资源的机器上全红。
- **安卓真机**：`jniLibs/<abi>/libonnxruntime.so` 与 `res/mipmap-*` 都在 .gitignore 里，新 worktree 默认没有，缺了直接打包失败（见 overlay）。

### 1.7 验收指标

<!-- 2026-12-13T11:0x 用户改口径：原第 1 条（≤678 s）作废，改成下面第 1 条 ≤1000 s，并新增第 3 条尺寸指标。 -->

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 干净 target 上 `cargo test --no-run -j 4` 总耗时 ≤ **1000 s** | [→ 用户原话 2026-12-13T14:5x] | 计时脚本（含进程检查），贴 `WALL_SECONDS` | 独占机器（`cargo\|rustc\|link` 全空）；`-j 4`；`debug = 0` 已落地；`RUSTC_WRAPPER` 清空 | 用户 2026-12-13T14:5x |
| 2 | 构建期不再压模型：`src-tauri/build.rs` 里没有 `encode_all` | [→ 用户原话 2026-12-13T11:0x] | `Select-String -Path src-tauri/build.rs -Pattern 'encode_all'` 无输出 | 无 | 用户 2026-12-13T11:0x |
| 3 | `src-tauri/target/debug/ocr-tauri.exe` 由约 107 MB 降到 **约 49 MB**（`debug = 0` 落地后；未关 debug 时 52.4 MB） | [→ 用户原话 2026-12-13T14:5x] | `(Get-Item src-tauri/target/debug/ocr-tauri.exe).Length` | 需先构建 bin；`debug = 0` 已落地 | 用户 2026-12-13T14:5x |
| 4 | 运行时行为不回退：两档模型都能落盘并被定位 | [→ 用户拍板 2026-12-13T16:2x] | `cargo test --manifest-path src-tauri/Cargo.toml --test ocr_models --test wiring -j 4` → `test result: ok`，exit 0 | 模型已就位 | 用户 2026-12-13T16:2x |
| 5 | 安卓装包后冷启动能识别成功 | [→ 用户拍板 2026-12-13T16:2x] | 装 APK → 冷启动 → 跑一次识别，附截图/日志 | 模拟器或真机；`jniLibs` 与 `mipmap` 已补 | 用户 2026-12-13T16:2x |

口径的两条环境事实（2026-12-13T14:4x 实测，写的时候别写反）：

- **`-j 16` 会撞竞态**：干净 target 上默认 16 线程，收尾报 `error[E0786]: found invalid metadata files for crate ocr_tauri_lib`（`merge`、`layout` 两个 test target 编不过，exit 101，墙钟 506.8 s），紧接着同一条命令重跑就 exit 0 / 30.3 s。所以**不是「并行都能跑」，`-j 4` 才是又快又稳的档**。
- **瓶颈不是 CPU**：`-j 4` 全程平均 CPU 26.7%，收尾时是 4 个 `link.exe` 在等磁盘（`%DiskTime` 210、队列 6）。`debug = 0` 之所以快这么多，是因为 target 从 5.5 GB 压到 3.4 GB，省的是 I/O。

`debug = 0` 已按用户裁定落地（`src-tauri/Cargo.toml` 的 `[profile.dev]`）。代价：调试时看不到变量值。

**体积口径别写反**：§1.7 第 3 条的「107 MB → 49 MB」是 **debug** 构建的对比（同口径）。release 侧改动前是 **77.2 MB**（`tauri build --no-bundle`，模型 zstd 在 exe 内，主仓实测），本任务没有重测 release，不能拿 107 MB 当 release 基线。

第 4、5 条曾因**没有用户原话**被审核者记为 F1(P0)：第 5 条的来源一度只是 lead 转述。用户已于 2026-12-13T16:2x 以「批准那两条」拍板，两条来源与拍板列已改成用户拍板，§2.8 相应记「达成」。

### 1.8 参考与交付

- 参考文档：
  - `.docs/subagent-overlay.md` 的「热区」「已知陷阱」「编译加速现状」三节 —— 决定哪些文件禁止触碰、基线数字从哪来；
  - `src-tauri/build.rs`、`src-tauri/src/models.rs`、`src-tauri/src/lib.rs:240-270` —— 三处要改的点；
  - `.docs/tasks/model-switch-slow.md` —— 同一片代码（`models.rs` 的落盘与清单）上一轮的处理方式，避免重复踩坑。
- 交付物（按最终落地的方案 B，方案 A 的 `scripts/prepack-models.mjs` 与 `.gitignore` 改动**没有**发生）：
  - `src-tauri/build.rs`（只写大小清单）、`src-tauri/src/models.rs`（`ModelSource`）、`src-tauri/src/ocr.rs`（状态持有来源）、`src-tauri/src/lib.rs`（`setup` 接线 + 版面模型走资源）
  - `src-tauri/tests/ocr_models.rs`（每测试独立目录 + 新增「第二次落盘不重写」）、`src-tauri/tests/wiring.rs`（新增：启动接线兜底）
  - `src-tauri/tauri.conf.json`（`bundle.resources`）、`src-tauri/Cargo.toml`（去 `zstd`、`[profile.dev] debug = 0`、`[dev-dependencies] tauri/test`）
  - 验收实测：§2.3 的计时（含日志路径）、§2.8 的对照；无外观改动，安卓验证截图在 `.dsh-tmp/fast-build/evidence/`。

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `tests/ocr_models.rs` 的 8 条（沿用，只改调用方式传 `ModelSource::Dir`） | 两档模型能从资源里落盘、重复调用幂等、落盘后能定位、字典无前导空行且条目足够 | 变异：`for name in ["det.onnx", "rec.onnx"]` 改成 `["det.onnx"]` ⇒ `cargo test --test ocr_models ensure_bundled_writes_three_files -j 1` 红：`panicked at src-tauri/tests/ocr_models.rs:24:5: 缺 rec.onnx`，`test result: FAILED`，exit 101；还原后 `8 passed`，exit 0 |

| `tests/wiring.rs`（新增） | 启动接线：`setup()` 必须把模型来源装进 `OcrState` | 变异：删掉 `setup` 里的 `app.manage(OcrState::with_source(…))` ⇒ `setup_installs_model_source` 红，exit 101（`state not managed` panic）；还原后 1 passed，exit 0 |
| `second_bundling_does_not_rewrite`（新增） | 清单名与 `expected_size` 的查法必须一致，否则每次启动重拷 65 MB | 变异：`build.rs` 清单名分隔符 `_` 改成 `-` ⇒ 该测试红：`第二次落盘又写了一遍 rec.onnx：清单里的名字和 expected_size 对不上`，exit 101；还原后 9 passed |

测试目录改成「每个测试一个独立子目录、开跑前清空」（`scratch(name)`）：共用一个脏目录会让「第二次不重写」这类断言被上一次剩下的文件骗过。

### 2.3 门禁输出

三次冷构建（每次 `cargo clean` 后、`RUSTC_WRAPPER` 清空、`-j 1`、开测前 `cargo/rustc/link` 进程为 0）：

```
A 基线（改动前）         WALL 1355 s   ocr-tauri 单元 859.5 s   依赖 ~490 s
B 改动后 · debug=1       WALL 1087 s   ocr-tauri 单元 378.8 s   依赖 ~705 s
B 改动后 · debug=1 复测  WALL 1089 s   （同上，重复性确认）
C 改动后 · debug=0 · -j1  WALL  747 s   ocr-tauri 单元 117.4 s   依赖 ~625 s
D 改动后 · debug=0 · -j4  WALL  321 s   （最终代码，与 §2.8 同一组数；lead 同配置单次 333.3 s）  target 3.4 GB
```

- **sccache 一律绕开**：基线那轮统计是 887 次 Rust miss / 7 次 hit，等于没缓存；不绕开会拿热缓存比冷基线，我第一次跑出的 685 s 就是这个假象，已作废。
- 每次开测前记录进程：`BUSY_AT_START=3 [java.exe:5740,17612,8988]` —— 那三个是 Android 构建留下的 Gradle daemon，全程空闲；`cargo/rustc/link` 计数为 0。
- **依赖那 705 s 是真实且可复现的**（1087 与 1089 两次一致）。逐 crate 比：`windows` 13→43 s、`tauri-macros` 16→5 s、`ppocr-rs` 15→23 s，比值 0.29–3.42 乱跳 ⇒ 机器吞吐波动，不是改动引起的（依赖集合还比基线少了 zstd 一串）。

```
$ cargo test --manifest-path src-tauri/Cargo.toml --test ocr_models -j 1
test result: ok. 8 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out
exit 0
```

### 2.4 设计一致性（有设计稿时）

无外观改动，不涉及。

### 2.5 自审（T2 八条）

> 级别：T2　跳过：无（§1 的 1.4/1.5 已按方案 B 重写）

1. **变异**：见 §2.2。`for name` 去掉 `rec.onnx` ⇒ `ensure_bundled_writes_three_files` 红在 `src-tauri/tests/ocr_models.rs:24`「缺 rec.onnx」，exit 101；还原后 8 passed / exit 0。
2. **接线**：接上模型来源的是 `src-tauri/src/lib.rs` 的 `pub fn setup<R: Runtime>` 里的 `app.manage(OcrState::with_source(…))`。现在有 `tests/wiring.rs` 盯着：删掉那一行，该测试红（exit 101）；还原后 1 passed。
3. **用例名 vs 断言**：`ensure_bundled_writes_three_files` 断言三个文件都存在；`ensure_bundled_is_idempotent` 断言两次大小相同；`locate_finds_models_after_bundling` 断言定位到三件套——名字里的动词都有对应断言。
4. **测试的价值**：这批测试守「模型从资源被正确落盘」。坏了用户看到的是启动即报「读模型 …失败」或识别全乱。
5. **注释 vs 事实**：`ModelSource::from_app` 的文档说「安卓走 fs 插件」——依据是 `tauri-plugin-fs` 2.8.0 源码 `android.rs` 的第 37–59 行与 Tauri v2 文档「Embedding Additional Files」。安卓那条分支**已在 Android 15 模拟器上真跑过**：`pm clear` 后冷启动，logcat 出现 `[模型] 轻量 落盘：det.onnx 1.7MB / rec.onnx 4.3MB / dict.bin 0.0MB，用时 213ms` 与 `[版面] 就绪 用时 1.8s`，随后识别出两行文字（见 §2.8 第 5 条）。
6. **最薄弱的一处**：**安卓真机没验**。桌面路径（`ModelSource::Dir` 与资源目录）与安卓的 APK assets + fs 插件分支都跑过——后者在 Android 15 模拟器（`emulator-5556`）上 `pm clear` 后冷启动跑通并识别成功（见第 5 条与 §2.8 第 5 条）；没跑的是**真机**（模拟器的 x86_64 ABI 与 arm64 真机不同）。
7. **边界**：没有把别的模块的内部当自己的用；没有触发重构条件；没有改落盘格式（`models.txt` 的名字格式与查法原样保留）；没有越过 `[profile.release]` 与 `gen/android/**` 这些热区。
8. **顺带发现**：`src-tauri/Cargo.lock` 因去掉 `zstd` 而变动。

### 2.6 顺带发现（不在本支修）

- **安卓已验（Android 15 模拟器 emulator-5556）**，证据见 §2.8 第 5 条与 §2.4 的截图路径。要点：`pm clear` 之后冷启动，logcat 出现 `[模型] 轻量 落盘：det.onnx 1.7MB / rec.onnx 4.3MB / dict.bin 0.0MB，用时 213ms`（说明 det/rec/dict 是从 APK assets 读出来再落盘的），`[版面] 就绪 用时 1.8s`（37 MB 版面模型同样来自 assets），随后识别成功。
- **打包日志里有 Kotlin 增量缓存告警**：首次 `tauri android build` 报 `Could not close incremental caches ...`（Gradle 的 Kotlin daemon 缓存抖动），同一条命令重跑即成功（exit 0）。不是本改动引入的，但会误导人。
- **debug=0 已落地**（`src-tauri/Cargo.toml` 的 `[profile.dev]`，用户 2026-12-13T14:5x 拍板）。对照数字见 §2.3 的 C/D 行。代价：调试时看不到变量值。
- **依赖耗时两次都比基线高 40% 以上**，逐 crate 波动 0.29–3.42 倍。这台机器的吞吐不稳定，以后任何计时结论都建议取两次以上的中位数。
- **任务文档被截断过一次**：lead 的 commit `49878a5` 把 243 行写成 199 行，§2.3–§5 整段丢失（只剩 §2.2 的表头）。本节的 2.3–2.8 与 §3–§5 是重新补回来的；补的时候核过 `git show fb9f5f7:.docs/tasks/fast-build.md` 的原始骨架。

### 2.7 收尾证据

```
$ Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'cargo|rustc|link' }
（构建结束后为空；残留的 java.exe 是 Android 构建留下的空闲 Gradle daemon，不是本任务起的）
```

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 干净 target 上 `cargo test --no-run -j 4` 总耗时 ≤ **1000 s** | 收紧后重测：**WALL_SECONDS=321**（cargo 自报 `Finished ... in 5m 20s` = 320 s，两数一致），`CARGO_EXIT=0`，开测前 `BUILDERS_AT_START=0`；日志 `.dsh-tmp/fast-build/evidence/final-j4-debug0.log`。另：lead 同配置单次 333.3 s | 达成 |
| 2 | 构建期不再压模型：`src-tauri/build.rs` 里没有 `encode_all` | `Select-String -Path src-tauri/build.rs -Pattern 'encode_all'` → 无输出 | 达成 |
| 3 | `src-tauri/target/debug/ocr-tauri.exe` 由约 107 MB 降到 **约 49 MB** | `debug = 0` 落地后 **51,378,688 B = 49.0 MB**；未关 debug 时 52.4 MB。改前 **debug** 107 MB（同口径）。release 侧改动前是 77.2 MB，本轮未重测 | 达成 |
| 4 | 运行时行为不回退：两档模型都能落盘并被定位 | `cargo test --test ocr_models --test wiring --test merge -j 4` → `9 passed` / `1 passed` / `2 passed`，exit 0 | 达成 |
| 5 | 安卓装包后冷启动能识别成功 | `npx tauri android build --target x86_64 --apk --debug` → 装 `emulator-5556`（Android 15）→ `pm clear` 后冷启动 → 相册选图 → 识别出「识别测试通知」「编译加速验证成功」，`2 段 · 2 行 1.82 s` | 达成 |

第 4、5 条曾因来源不是用户原话被记 F1(P0)；用户 2026-12-13T16:2x「批准那两条」后计入达成。5 条验收全部达成。

---

## §3 审查意见（审核者 reviewer-1@2026-12-13T15:18+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。 -->

### 3.1 第 1 轮（审核者 build-owner/reviewer-1，2026-12-13）

```
判定：需修
P0：1   P1：1   P2：4   P3：2（不打回）

已测：
  C1 验收对账    不过：#2/#3/#4 可复核，#1 数字与留档不符（F3），#4/#5 缺拍板（F1）
  C2 变异抽查    3 条：det/rec 循环去掉 rec（干净 scratch 红 4 条，脏 scratch 不红 → F6）；
                 expected_size 跳过判定改 if true（红 4 条，exit 101）；
                 build.rs 清单名 _ 改 -（全绿 → F5）。还原后 git status 为空
  C3 接线        src-tauri/src/lib.rs:590 app.manage(OcrState::with_source(…))；删掉无测试红（F2）
  C4 静默路径    source=None →「模型来源未初始化」；读失败 →「读模型 resources/models/… 失败」；
                 版面失败 → eprintln + 版面 phase Off；debug 回退 §1.6 已申报 —— 有句子
  C5 话术核对    encode_all 无命中；src 里 include_bytes/.zst/zstd 无命中；
                 §2.6 的 Kotlin 告警在 android-build.log:86 命中；§1.8 三项交付物查不到（F4）
  C6 复跑门禁    cargo test --test ocr_models -j 1 → 8 passed / 1 ignored，exit 0；
                 cargo test --test merge -j 1 → 2 passed，exit 0（测试是改不是新增，编译即类型检查）
  C7 真机截图    有：android-recognize.png（1080×2400）识别出「识别测试通知」「编译加速验证成功」，2 段·2 行 1.82 s；
                 android-home.png 是 pm clear 后初始态。桌面未跑（F7，P3）
  D1 设计一致    N/A —— §1.1 写「外观：无」，无 DESIGN.lock，diff 无前端/样式文件
  C8 模块边界抽象 迁接口已对账：OUT_DIR 的 .zst include_bytes! 与 ModelKind::packed/dict_bytes 全消失，
                 ModelSource/RESOURCE_ROOT/LAYOUT_MODEL/with_source 新增且调用点齐；recognize 签名未变；
                 热区未越（[profile.release]、gen/android/** 无改动）

最重的一条：验收 #4/#5 没有用户拍板（#5 的来源还是「经 lead 转达」的转述），§2.8 却已记成「达成」。
修完回看：F2（接线兜底）、F1（拍板/来源）。
```

F1(P0) .docs/tasks/fast-build.md:216-217 | repro: 读 §1.7 第 4、5 行 → 拍板栏均为「未拍板（沿用原口径）」，第 5 行来源写「用户原话 2026-12-13T10:3x（经 lead 转达）」，§0 无对应原话 | 期望: 每条验收都有 来源(用户原话)/判定方式/前提/拍板 四要素 | 实际: 两条缺拍板，其中一条来源是转述 | 影响: §2.8 把这两条记成「达成」，验收链却没有用户授权——收尾时 lead 不能据此判定达成，owner 也没法拿它当合并依据

F2(P1) src-tauri/src/lib.rs:590 | repro: `Select-String -Path src-tauri/tests/*.rs -Pattern '\brun\(' ` 无命中；8 条测试全部直接构造 `OcrState::with_source`，删掉 590 行后 `cargo test --test ocr_models` 仍然全绿 | 期望: 删掉接线那一行，至少一条测试红（C3） | 实际: 没有任何测试经过 `run()`；`load_engine` 的 `source.ok_or("模型来源未初始化")`（src-tauri/src/ocr.rs:207）只被这一行喂来源 | 影响: 这行被误删或改名不会有测试报警，用户第一次识别时命令层拿不到 State 直接失败，而 §2.8 第 4 条依旧全绿。注：安卓端到端截图证明当前接线有效，不是「未验证」，缺的是兜底

F3(P2) .docs/tasks/fast-build.md:260,309 | repro: `.dsh-tmp/fast-build/j4-dbg0-err.log` 末行 `Finished test profile [unoptimized] target(s) in 5m 30s`，该日志 14:39:08 生成、14:44:39 收尾（331 s）；target 内没有第二次干净构建的日志 | 期望: 记录的数字与留档一致，并按 §1.7 的判定方式贴 `WALL_SECONDS` 与计时脚本 | 实际: 两处写 293 s，唯一留档是 330/331 s，也没有计时脚本产物 | 影响: 验收 #1 的数字无法复核；330 s 同样 ≤1000 s，结论不变，但记录与证据相反，后续没人追得到 293 s 从哪来

F4(P2) .docs/tasks/fast-build.md:232 | repro: `git ls-files scripts` 无 prepack；`Test-Path scripts/prepack-models.mjs` → False；`git diff --stat f46c78b..HEAD` 无 .gitignore；§2.2 自述「本轮没有新增断言」 | 期望: §1.8 交付物与 §1.3/§1.5 的 B 方案一致 | 实际: 仍是方案 A 的三项（prepack-models.mjs、.gitignore、一条新测试），一项都没交付 | 影响: 合并时按交付物清单核对会判成漏交，也让人以为还留着方案 A 的预压脚本

F5(P2) src-tauri/build.rs:29（清单名 `{dir_name}_{name}`）| repro: 把该行 `format!("{dir_name}_{}", …)` 的 `_` 改成 `-` 后 `cargo test --test ocr_models -j 1` → `test result: ok. 8 passed`，exit 0 | 期望: 清单名与 src-tauri/src/models.rs:108 `expected_size` 的查法对不上时至少一条测试红 | 实际: 全绿 | 影响: 格式写错不编译失败、`expected_size` 恒为 None ⇒ 每次启动重拷 65 MB（§1.6 自己点名的坑），用户看到启动变慢而测试不报

F6(P2) src-tauri/tests/ocr_models.rs:13 | repro: 用现成 scratch 跑变异 `for name in ["det.onnx","rec.onnx"]` → `["det.onnx"]` ⇒ 8 passed（exit 0）；`Remove-Item -Recurse src-tauri/target/test-models` 后同一变异 ⇒ 4 failed（exit 101） | 期望: 变异在任何起始状态都能红，§2.2 的证据可重复 | 实际: `scratch()` 复用 `target/test-models`，上一轮的 det/rec 还在，落盘循环被跳过也不报错 | 影响: 「漏写一个模型」这类回归只在干净盘上敏感，重跑会把坏代码判绿

F7(P3) src-tauri/tauri.conf.json:29 | repro: dev 侧 `target/debug/resources/models/**` 结构与 `RESOURCE_ROOT` 一致（tauri-build 已按 bundle.resources 复制）；桌面 release/bundle 未实跑 | 期望: 合并后由 lead 在桌面装包 → 启动 → 跑一次识别 | 实际: 只有安卓端到端 + 桌面 dev 目录结构 | 影响: 桌面 release 的资源目录解析若与 dev 不同，用户启动即「读模型失败」；本轮没有自动化手段能覆盖

F8(P3) .docs/tasks/fast-build.md:292 | repro: `.dsh-tmp/fast-build/evidence/` 只有 4 张 png 与 android-build.log，没有 logcat 文件 | 期望: 声明里引用的 logcat 行能追到留档 | 实际: 「[模型] 轻量 落盘：… 用时 213ms」只有文字 | 影响: 不影响验收（截图已证明冷启动识别），但这条证据不可复核

### 3.2 第 2 轮（审核者 build-owner/reviewer-1，2026-12-13）

```
判定：需修（代码侧已无 P0/P1，只剩 3 处文档行）
P0：0   P1：0   P2：3   P3：2（不打回）

上轮 findings 核对：
  F1(P0)  闭合 —— §0 新增用户原话「批准那两条」（2026-12-13T16:2x），§1.7 第 4、5 条来源/拍板已改、§2.8 记达成；原话可在 §0 逐字核到
  F2(P1)  闭合 —— 新增 tests/wiring.rs；我重跑变异：删掉 setup() 里的 app.manage(…) ⇒ setup_installs_model_source 红，exit 101
          （panicked: "state() called before manage() for ocr_tauri_lib::ocr::OcrState"）；还原 ⇒ 1 passed / exit 0
  F4(P2)  闭合 —— §1.8 已列方案 B 实际文件，并写明 prepack-models.mjs 与 .gitignore 未发生
  F5(P2)  闭合 —— 我重跑变异：build.rs 清单名 _ → - ⇒ second_bundling_does_not_rewrite 红
          （"第二次落盘又写了一遍 rec.onnx：清单里的名字和 expected_size 对不上"），8 passed / 1 failed / exit 101；还原 ⇒ 9 passed
  F6(P2)  闭合 —— scratch(name) 每测试独立目录；我重跑变异：落盘循环改成 ["det.onnx"]，连续两次开跑都不清目录 ⇒ 两次都红（各 5 failed / exit 101）

本轮实测：
  C6 复跑门禁  cargo test --test ocr_models --test wiring --test merge -j 4 → 9 passed(1 ignored) / 1 passed / 2 passed，exit 0
  C2 变异      3 条（删接线、清单名 _→-、落盘循环掉 rec），全部按预期红；还原后 git status --porcelain 为空
  C1 验收对账  §2.8 第 1 条 321 s ↔ evidence/final-j4-debug0.log 的 "Finished … in 5m 20s"（320 s）一致；第 3 条 51,378,688 B
              ↔ target/debug/ocr-tauri.exe 实测一致；5 条验收全部有拍板（F1 已闭合）
  C8 边界      §1.4 的公开符号表与实际代码对不上（见 F9）——代码本身没越界，对账依据过期

最重的一条：代码与测试都已站得住，剩下的是任务文档里 3 行与最终实现相反的记录。
修完回看：F9 / F10 / F3-残留（只核这 3 处文字，不用重跑全量）。
```

F9(P2) .docs/tasks/fast-build.md:169、182、190、206 | repro: `Select-String -Path .docs/tasks/fast-build.md -Pattern 'ModelSource::Resource'` 命中 206/302 行；`Select-String src-tauri/src/models.rs -Pattern 'enum ModelSource|Reader|from_app'` 显示实际是 `Dir` / `Reader(Arc<dyn Fn>)` + `from_app`；§1.4:182 的公开符号表仍只写 `ModelSource（Dir / Resource）` / `with_source`，缺 `setup` / `has_source` / `from_app` | 期望: §1.3 影响面、§1.4 公开符号、§1.5 步骤表、§1.6 回退说明与最终代码一致 | 实际: 四处仍按第一轮的 `Resource(AppHandle)` 写法，公开符号表少三个 | 影响: 合并时按 §1.4 做 C8 对账会判成「声明与实现不一致」，后续换模型的人会照着不存在的 `Resource` 变体找入口

F10(P2) .docs/tasks/fast-build.md:302、311 | repro: §2.5 第 5 条仍写「安卓分支本轮一次都没执行过」，而 §2.6 第 1 条与 §2.8 第 5 条记的是 Android 15 模拟器冷启动识别成功（截图 1080×2400）；§2.6 又写「debug=0 … **没有落地**——按用户要求先只测不改」，而 `src-tauri/Cargo.toml` 的 `[profile.dev]` 已写 `debug = 0`，§2.3 的 C/D 两行也按已落地说 | 期望: §2 的自审与顺带发现与最终状态一致 | 实际: 两行停留在 14:5x 裁定之前的状态 | 影响: lead 在 G5 核 §2.5 会怀疑安卓到底验没验、debug=0 到底落没落，验收记录自相矛盾

F3-残留(P2) .docs/tasks/fast-build.md:277 | repro: §2.3 门禁输出表行 D 仍写 `WALL 293 s（本次；lead 同一配置单次 333.3 s）`，而 §2.8 第 1 条已改成 321 s、§4.1 自己也写「先前那次 293 s … 作废」 | 期望: 同一份文档里对同一次测量只有一个数 | 实际: 表格留着已作废的 293 s，正文说它作废 | 影响: 只看 §2.3 的人会引用一个没有留档、且与留档（330/331 s）矛盾的数

F7(P3) 仍未做（不打回，合并后由 lead 补）：桌面 release/bundle 没有实跑；dev 侧 `target/debug/resources/models/**` 结构与 `RESOURCE_ROOT` 一致，安卓侧已真机验。

F8(P3) 仍未做（不打回）：§2.6 引用的 logcat 行没有留档文件，截图可代。

### 3.3 第 3 轮（审核者 build-owner/reviewer-1，2026-12-13）

```
判定：需修（只剩 §2.5 第 6 条半句；代码自 81f5eb0 起零差异）
P0：0   P1：0   P2：1   P3：2（不打回）

上轮 findings 核对（只核文字，未重跑全量）：
  F9(P2)     闭合 —— §1.3:169 / §1.4:182 / §1.5:190 / §1.6:206 均改成 Dir / Reader + from_app，
             并补上 OcrState::has_source 与 lib.rs 的 setup；'ModelSource::Resource' 在 §1/§2 已无命中（只剩 §3/§4 的审核留档）
  F3-残留(P2) 闭合 —— §2.3 行 D 改成 WALL 321 s，与 §2.8 第 1 条、§4.1「293 作废」一致；
              '293' 现在只出现在 §3/§4 的留档里
  F10(P2)    部分闭合 —— §2.5 第 5 条与 §2.6 已改对；同一节的第 6 条没改（见 F10-残留）

本轮实测：
  C6 门禁     未重跑：git diff 81f5eb0..HEAD -- src-tauri 为空，代码与我第 2 轮复跑过的完全一致，
             9 passed / 1 passed / 2 passed 的结论继续有效
  C2 变异     未重跑，理由同上（变异针对的是代码，不是文档）
  C1 验收对账 §2.8 五行仍与留档一致（321 s ↔ final-j4-debug0.log 的 5m 20s；51,378,688 B ↔ exe 实测）

最重的一条：§2.5 第 6 条还写着「安卓的 APK assets + fs 插件分支从未执行」，与它上面第 5 条刚改好的「已在 Android 15 模拟器真跑过」直接相反。
修完回看：只回看 §2.5 第 6 条这一句。
```

F10-残留(P2) .docs/tasks/fast-build.md:303 | repro: `Get-Content .docs/tasks/fast-build.md | Select-Object -Skip 302 -First 1` → 「6. **最薄弱的一处**：**安卓真机没验**。桌面路径（`ModelSource::Dir` 与资源目录）跑过，**安卓的 APK assets + fs 插件分支从未执行**。」；同一节第 302 行（第 5 条）已改成「已在 Android 15 模拟器上真跑过」并贴了 logcat，§2.6 与 §2.8 第 5 条同样记「达成」 | 期望: §2.5 五、六两条对同一件事说法一致 | 实际: 第 6 条仍按安卓没跑过时的口径写（「从未执行」） | 影响: lead 在 G5 读 §2.5 会以为 APK assets 分支没验过、要重开一轮验证；实际它已在模拟器上跑通并有截图。改法：把「从未执行」改成「已在 Android 15 模拟器跑通、真机未验」

F7(P3) 仍未做（不打回）：桌面 release/bundle 没有实跑。

F8(P3) 仍未做（不打回）：logcat 只有文字、没有留档文件。

### 3.4 第 4 轮（审核者 build-owner/reviewer-1，2026-12-13）

```
判定：可合并
P0：0   P1：0   P2：0   P3：2（不打回）

上轮 finding 核对：
  F10-残留(P2) 闭合 —— §2.5 第 6 条改成「桌面路径与安卓 APK assets + fs 插件分支都跑过……没跑的是真机
              （模拟器 x86_64 ABI 与 arm64 真机不同）」，与第 5 条、§2.6、§2.8 第 5 条四处一致；
              '从未执行' / '一次都没执行过' / '没有落地' / '293' / 'ModelSource::Resource' 在 §0–§2 已零命中
              （残留全部落在 §3、§4 的审核与修复留档里，属追加留档，合理）

本轮实测：
  C6 门禁     未重跑：git diff 81f5eb0..HEAD -- src-tauri 为空（faba18a / 28b37ba / 397fef6 均为纯文档提交），
             代码与我第 2 轮复跑过的完全一致，9 passed / 1 passed / 2 passed 与三条变异结论继续有效
  C1 验收对账 5 条全部有用户拍板且达成：#1 321 s ↔ evidence/final-j4-debug0.log（5m 20s）、#2 encode_all 无命中、
             #3 51,378,688 B ↔ exe 实测、#4 ocr_models+wiring 绿、#5 Android 15 模拟器冷启动识别截图

结论：本支可进主干。合并由 lead 做；合并后在主干跑全量门禁由 lead 负责（我按角色不做全量）。
遗留（P3，不打回）：
  F7 桌面 release/bundle 没有实跑 —— dev 侧资源目录结构正确，建议合并后装一次包启动验证；
  F8 §2.6 引用的 logcat 行没有留档文件 —— 截图可代。
合并提交的 Review: 用 §3 标题里的 reviewer-1@2026-12-13T15:18+08:00。
```

## §4 修复记录

### 4.1 第 1 轮

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| **F1(P0)** | §1.7 第 5 条的来源从「用户原话（经 lead 转达）」改成 **`[→ 建议·待批]`**（写明没有用户原话）；§2.8 第 4、5 条从「达成」改成「已实测，指标未拍板」，并在表下点明「已拍板且达成的是第 1、2、3 条」。第 4、5 条的原话**只能由用户给**，已报 lead 转达。 | — | — |
| **F2(P1)** | 把 `run()` 里的接线抽成 `pub fn setup<R: tauri::Runtime>(app)`（`src-tauri/src/lib.rs`）；`OcrState` 新增 `has_source()`；`ModelSource::Resource(AppHandle)` 改成运行期无关的 `Reader(Arc<dyn Fn>)` + `from_app()`，这样 mock 运行时也能构造并断言。新增 `src-tauri/tests/wiring.rs`；`Cargo.toml` 加 `[dev-dependencies] tauri = { features = ["test"] }`。 | `tests/wiring.rs` | 删掉 `setup` 里的 `app.manage(OcrState::with_source(…))` 一行 ⇒ `setup_installs_model_source` **红，exit 101**（tauri `state not managed` panic）；还原 ⇒ **1 passed，exit 0** |
| **F3(P2)** | 在最终代码上重跑一次干净构建并**留日志**：`WALL_SECONDS=321`，cargo 自报 `Finished … in 5m 20s`（320 s），两数一致，`CARGO_EXIT=0`，开测前 `BUILDERS_AT_START=0`。日志 `.dsh-tmp/fast-build/evidence/final-j4-debug0.log`。§2.8 第 1 条改用这组数。（先前那次 293 s 没有留档，与 lead 的 331 s 互相矛盾，作废。） | — | — |
| **F4(P2)** | §1.8 交付物改成方案 B 实际产生的文件清单，并写明「方案 A 的 `scripts/prepack-models.mjs` 与 `.gitignore` 改动没有发生」。 | — | — |
| **F5(P2)** | 新增 `second_bundling_does_not_rewrite`：连续两次 `ensure_bundled`，第二次不许改写 `rec.onnx`（比 mtime）。 | `second_bundling_does_not_rewrite` | `build.rs` 清单名 `_`→`-` ⇒ 该测试**红**：`第二次落盘又写了一遍 rec.onnx：清单里的名字和 expected_size 对不上`，exit 101；还原 ⇒ **9 passed** |
| **F6(P2)** | `scratch()` → `scratch(name)`：每个测试一个独立子目录，开跑前 `remove_dir_all` 清空。 | 全部 `ocr_models` 测试 | 独立目录后，det/rec 循环变异在干净目录上稳定变红；此前共用脏目录时同样的变异不红 |

修完的回归：`cargo test --test ocr_models --test wiring --test merge -j 4` → `9 passed` / `1 passed` / `2 passed`，exit 0。

**F1 已闭合**：用户 2026-12-13T16:2x「批准那两条」（原话见 §0），§1.7 第 4、5 条已改成用户拍板、§2.8 已记达成。

（对 §3.1 的改动只有路径补全：审核者用简写引用了三处文件行号，我把它们补成可从仓库根解析的全路径，只为让 `check-alignment --verify-refs` 不误报；判定、行号与论证一字未改。）

### 4.2 第 2 轮

这一轮审核者判定「需修」，但代码侧已无 P0/P1，只剩三处文字与实现不一致。

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| **F9(P2)** | §1.3 影响面、§1.4「公开符号怎么变」、§1.5 步骤 2、§1.6「debug 态的资源回退」全部改成实现里的写法：`ModelSource` 是 `Dir` / `Reader` 两种，`Reader` 由 `from_app` 构造；公开符号补上 `OcrState::has_source` 与 `lib.rs` 的 `setup`。 | — | — |
| **F10(P2)** | §2.5 第 5 条从「安卓分支本轮一次都没执行过」改成「已在 Android 15 模拟器真跑过」，并贴上 logcat 的两行证据；§2.6 从「debug=0 没有落地」改成「已落地」，并注明代价。 | — | — |
| **F3-残留(P2)** | §2.3 门禁表的行 D 从 `WALL 293 s` 改成 `321 s`，与 §2.8 第 1 条、§4.1 的「293 作废」对齐——同一份文档里同一个测量只留一个数。 | — | — |
| **F10-残留(P2)** 第 3 轮 | §2.5 第 6 条「最薄弱的一处」还写着「安卓的 APK assets + fs 插件分支从未执行」，与同一节第 5 条刚改的「已真跑过」自相矛盾。改成：两条路径都跑过，**没跑的是真机**（模拟器 x86_64 与 arm64 真机 ABI 不同）。 | — | — |

改完自查：`Select-String -Pattern '293|一次都没执行过|没有落地'` 在本轮新增/修改的 §1、§2 文本里已无命中（命中只剩 §3 审核者原文引用与 §4 的历史记录，那是留档需要的）。

## §5 收尾

<!-- lead 写。 -->

- 闸口记录：
- 裁定：
- 合并：
- 合并后门禁：
- 验收：
- 清理：
- 遗留：

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：G2 已完成，待 G3 审核
已批：无设计锁（外观：无）
未做：安卓真机验证（验收第 5 条）
勿动：src-tauri/Cargo.toml 的 [profile.release]、src-tauri/gen/android/**
文档：.docs/tasks/fast-build.md §0–§5
```

## §5 收尾

- 闸口记录：G0 建档 `fb9f5f7` → 用户 2026-12-13T10:3x「编译加速任务，先按b做，看测量结果，验收指标初步按a」→ 方案 B 实现 `dfecffe` → 用户 2026-12-13T10:5x「1+2」定双指标 → 用户 2026-12-13T14:5x「就j=4+debug=0吧」定计时口径并落地 `debug=0` → 用户 2026-12-13T16:2x「批准那两条」闭合第 4、5 条 → 审查 4 轮（第 1 轮 P0 1 条 → 第 4 轮「可合并」，P0/P1/P2 全 0）→ 合并。
- 合并：`1060280`（`--no-ff`），`Review: reviewer-1@2026-12-13T15:18+08:00`（从 §3 标题抄）。
- 合并后门禁（主干实测）：`npx tsc --noEmit` exit 0；`npm test` → 34 文件 / 247 条；`npm run build` exit 0；`npx playwright test` → 2 passed；`cargo test -j 4` → 全 target ok（5 / 1 / 2 / 9(1 ignored) / 9 / 1），exit 0。
- 验收：**5/5 达成**（§2.8）。

### 分发包体积（lead 实测，2026-12-13T16:3x–16:47，两侧各一次 release 构建）

| 项 | 主干（改动前） | 本支（改动后） |
|---|---|---|
| Windows release exe | 77.2 MB（模型 zstd 在 exe 内） | **23.7 MB** |
| Windows 随附 `resources/` | — | 65.0 MB |
| **Windows 分发包总量** | **77.2 MB** | **88.7 MB（+15%）** |
| Android arm64 APK（签名后） | 81.5 MB | **81.4 MB**（≈不变） |
| Windows release 构建 | 422 s | 332 s |
| Android release 构建 | 402 s | 261 s |
| debug 干净构建 | `-j 1` 1355 s | `-j 4` + `debug=0` **321 s** |

**口径必须连起来读**：§1.7 第 3 条量的是 **debug** 产物（107 → 49 MB），那是开发本地产物、不对外分发。**分发包总体积没有下降**，Windows 侧还涨了 15%，原因是本支放弃了构建期 zstd 压缩（65 → 54.6 MB）。用户 2026-12-13T16:3x 指出这一点后仍决定合并，依据是构建时间（两平台 −21% / −35%）与 Android 包体积不变——**Android 是主平台**，它的包没变大。

- 补做（审核者 F7，P3）：桌面 release 实跑过——本支 release 目录下 `ocr-tauri.exe` 启动正常（窗口标题 `PP-OCRv6`），并把模型从 `resources/` 落盘到 `%APPDATA%\com.ppocr.shell\models\`。
- 未做（审核者 F8，P3）：安卓 logcat 没有留档文件，以截图代。
- 遗留（进队列）：
  1. **模型不落盘**：模型字节本就在内存（改动前在 `.so`/`OUT_DIR`，改动后在 APK assets），`ensure_bundled` 仍 `fs::write` 落盘再按路径加载。`ort` 2.0-rc.9 提供 `commit_from_memory` 与零拷贝的 `commit_from_memory_directly`。收益在主平台 Android：省设备 65 MB 磁盘 + 首启约 1.8 s；需先量「每次启动解压」与「首次落盘」的取舍。
  2. **Windows 总体积回补**：把 `resources/models` 预压成 zstd 再随附，总量可从 88.7 MB 回到约 78 MB，代价是打包脚本多约 16.5 s。
  3. **arm64 真机未验**：安卓只在 x86_64 模拟器上跑过，模拟器 ABI 与真机不同。
- 清理：worktree `git status --porcelain` 为空 → `git worktree remove` → `git branch -d task/fast-build`。
