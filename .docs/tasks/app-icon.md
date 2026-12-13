# 任务文档：app-icon

状态：进行中
分支：`task/app-icon`
worktree：`F:/programing/ocr2_wt/app-icon`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：app-icon」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-11-12T23:20）：
「<逐字复制，不要改写>」

作品件：<路径 / 无>

完成判据：「<用户怎么判断这件事做完了；逐字原话，或从 lead 给的选项里选的那一项>」
```

## §0 原始材料

```
用户原话（2026-12-13T09:55）：
「派任务，为应用设计图标」

背景事实（lead 核过，不是需求）：
- 现在用的是 Tauri 默认图标（`src-tauri/icons/` 下 14 个文件 + 安卓 `res/mipmap-*/`）。
- 图标当前**不进 git**：用户 2026-12-11 说过「图标也先忽略，待会做一个就行了」，故 `.gitignore` 覆盖了 `src-tauri/icons/` 与 mipmap。
- 应用是离线的中文 OCR 工具（PP-OCRv6），深浅色两套主题，桌面 Windows 与安卓手机/平板都在用。

完成判据（逐字，用户原话）：「为应用设计图标」——即产出一套能替换 Tauri 默认图标的图，并被用户看过、批准。
（视觉任务：设计件与批准原话缺一不可，走设计锁。）
```

用户原话（2026-12-13T10:2x，对三版设计稿与两项物流决策的裁定）：
「这设计得太丑了...用这个C:\Users\1\Downloads\ocr.svg」
「图标任务，批准你的建议」

（据此：① **废弃 A/B/C 三版设计稿**，图标源图改用用户提供的 `ocr.svg`（取景框 +「A」，viewBox 1024，单色 #107CEE）；② S1 **不做**安卓自适应图标；③ S2 源图放 `.docs/design/app-icon/icon.svg`（文本、进 git、可重生成）；④ §1.7 八条中**砍掉第 8 条**（真机任务栏截图），其余 7 条批准。）

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：**T2** —— 外观未决：用户只说「为应用设计图标」，没有已批设计件可依，要先出变体、拿用户拍板、落设计锁，并由审核者做 D1 看图；产出物是二进制图标集，没有单测可依，只能靠命令核对加看图比对。

目标：用户打开任务栏 / 开始菜单 / 安卓桌面时，看到的是一枚自己的图标，不再是 Tauri 默认标。

### 1.1 需求（每条带来源）

约定：需求只追用户原话与已批设计件；「要哪些文件、什么格式、什么尺寸」是事实，写在 1.2，不冒充需求。

- 产出一套自己的应用图标，替换 Tauri 默认图标：桌面一套（ico / icns / 多尺寸 png）+ 安卓 launcher 一套，文件名与工程现有引用一一对应。 [→ 用户原话 2026-12-13T09:55「派任务，为应用设计图标」；完成判据见本文件开头]
- 全部尺寸、两个平台共用同一枚标志与同一份几何，不出现桌面一版、安卓另一版。 [→ 用户原话 2026-12-13T09:55（要的是「一套」图标）]
- 图标在深色与浅色背景上都可读（Windows 深色任务栏、安卓深色壁纸）。 [→ 设计稿 .docs/design/ui-design-spec/spec.md §5.5（应用有深 / 浅两套主题，颜色取 MUI 原生调色板）]
- 安卓只替换现有 15 个同名资源（5 档密度 × ic_launcher / ic_launcher_round / ic_launcher_foreground），不改资源结构。 [→ 用户原话 2026-12-13T09:55（完成判据是「替换」Tauri 默认图标）]
- 图标文件不提交进 git，只留在工作区原位；不改 .gitignore 把它们塞进库。 [→ 用户原话 2026-12-11T23:58「图标也先忽略，待会做一个就行了」]
- 交付里给出「怎么替换」的步骤，使这套图能在另一台机器或新的克隆里按步骤放回原位、并重新生成。 [→ 用户原话 2026-12-11T23:58（图标不进 git ⇒ 换机后文件不会自己回来）]

外观：待批

#### 样张（已生成，等用户挑一版）

- A ｜ 取景框 + 三行文字：.docs/design/app-icon/variant-a.html
- B ｜「文」字标：.docs/design/app-icon/variant-b.html
- C ｜ 取景框 +「文」：.docs/design/app-icon/variant-c.html

三版共用 1024×1024 设计坐标与同一块蓝色底板（#1976d2 → #0d47a1 渐变，取 MUI 主色 blue[700]），差别只在标志本身；每页都给 16–256 px 尺寸链、深底、圆裁、任务栏与安卓桌面预览。选定一版后，这一行改成「外观：有 .docs/design/app-icon/icon.svg」并补 DESIGN.lock。

#### 建议（待批）

- **S1 安卓改用自适应图标**（新增 mipmap-anydpi-v26/ic_launcher.xml 与 res/values/ic_launcher_background.xml）。
  好处：Android 8+ 由系统蒙版渲染，圆形 / 圆角方 / 方屏都自适应，观感更现代。
  代价：新增 2 个 XML；其中 res/values/ic_launcher_background.xml 目前**不在 .gitignore 覆盖内**（1.2 第 7 条实测：其余三个路径都被忽略，只有它 TRACKED），要不要入库得另外定；位置在 src-tauri/gen/android 热区。
  可删性：删掉它，1.7 的任何一条都不会红 → 默认不做，等用户拍板。
- **S2 主源图放哪**（这项会卡住 1.7 第 7 条，因为设计锁锁的就是源图）。
  A：.docs/design/app-icon/icon.svg —— 文本、可 diff、可重渲染，随分支合并留在仓库；与用户 2026-12-11「图标不进 git」有一点摩擦（那条针对的是二进制图标），需要用户裁定。
  B：src-tauri/icons/icon-source.svg —— 已被 ignore，永远进不了提交；worktree 删除后只能从别处拷，**不能再生成**。
  差别只在「任务结束后还能不能重新生成」；两个方案都要在交付里写清。

### 1.2 事实核对

1. 「npx tauri icon --help」→ 支持 SVG 输入、支持 -o 指定输出目录、支持 manifest JSON（bg_color / android_bg / android_fg / android_fg_scale）。本任务只用 SVG 输入 + -o。
2. 实测生成（.dsh-tmp/app-icon/factcheck/src.svg → out-svg）exit 0，产物：桌面 16 个（32x32.png、64x64.png、128x128.png、128x128@2x.png、icon.png、icon.icns、icon.ico、10 个 SquareNNLogo / StoreLogo.png）；ios/ 20 个；android/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/{ic_launcher,ic_launcher_round,ic_launcher_foreground}.png；android/mipmap-anydpi-v26/ic_launcher.xml；android/values/ic_launcher_background.xml。
3. 与现有集合的差：主仓 F:\programing\ocr2\src-tauri\icons\ 是 16 个文件（清单同第 2 条，**不含 64x64.png**）；本 worktree 的 src-tauri/icons/ 不存在——该目录被 .gitignore 覆盖，新 worktree 自然没有。
4. 生成物实测尺寸：32x32.png 32×32、128x128.png 128×128、128x128@2x.png 256×256、icon.png 512×512、StoreLogo.png 50×50；安卓 launcher 48 / 72 / 96 / 144 / 192，foreground 108 / 162 / 216 / 324 / 432。
5. icon.ico 实测内含 6 个尺寸：16、24、32、48、64、256（Pillow 读 info['sizes']）；icon.icns 首 4 字节为 icns，47,849 字节。
6. 图标引用点三处：src-tauri/tauri.conf.json:29 的 bundle.icon 列了 5 个文件（32x32.png / 128x128.png / 128x128@2x.png / icon.icns / icon.ico）；Windows 资源由 src-tauri/build.rs:37 的 tauri_build::build() 读；安卓入口是 AndroidManifest.xml 第 11 行 android:icon 指向 @mipmap/ic_launcher。
7. .gitignore 第 32–35 行覆盖 /src-tauri/icons/、/src-tauri/gen/android/app/src/main/res/mipmap-*/、res/drawable/ic_launcher_background.xml、res/drawable-v24/ic_launcher_foreground.xml。用 git check-ignore -v 实测：icons 与 mipmap 路径都是 IGNORED（连 mipmap-anydpi-v26/ic_launcher.xml 也被 mipmap-*/ 盖住），但 res/values/ic_launcher_background.xml 是 TRACKED。
8. 安卓现状没有 mipmap-anydpi-v26/，也没有 res/values/ic_launcher_background.xml → 现在走的是 legacy 方形 PNG，ic_launcher_foreground.png 不被任何资源引用。
9. MUI 主色实测：node 读 @mui/material/colors/blue.js → blue[700] = #1976d2；src/theme.ts:19 只覆盖了 Tabs 高度、没改 palette，所以界面主色就是 blue[700]，变体底板取它就是取界面主色。
10. manifest 模式（android_bg + android_fg 传 SVG）实测 exit 1：Failed to generate android icons: Error loading image → 若以后走 S1，前景图得先给 PNG（未验证）。
11. 截图手段实测：npx playwright screenshot 不可用（本机没装 chromium headless shell），改用系统 Chrome 的 --headless=new --screenshot，可正常出图。

### 1.3 范围

- 文件所有权（可写）：
  - .docs/tasks/app-icon.md（1.x / §3 / §4）
  - 新建 .docs/design/app-icon/：variant-a/b/c.html、icon.svg（选中后）、DESIGN.lock、README.md
  - src-tauri/icons/（16 个本地文件，不入库）
  - src-tauri/gen/android/app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/（15 个本地文件，不入库）
  - .dsh-tmp/app-icon/（过程产物：截图、生成中间物、事实核对）
- 禁止触碰：src-tauri/tauri.conf.json、.gitignore、src/**、src-tauri/src/**、src-tauri/build.rs、public/**、index.html（favicon 仍指向 /vite.svg，不在本任务范围），以及 src-tauri/gen/android/** 下所有非 mipmap 文件（MainActivity.kt、build.gradle.kts、proguard 规则、AndroidManifest.xml、res/values、res/layout 都是热区或手改文件）。
- 预计时长：2 小时（变体与 §1 约 40 min、生成与核对约 30 min、审核往返约 50 min）。止损基线：超过 3 小时报 lead。
- 影响面：无接口、无依赖、无落盘格式变化；新增进 git 的只有 .docs/design/app-icon/ 下的文本（若 S2 选 A）。不新增依赖（用已装的 @tauri-apps/cli）。
- **合并后的后果要知道**：这 31 个图标文件被 gitignore，合并不把它们带到主仓。主仓要保持有自己的图标，得从本工作区拷（worktree 删除前）或按 README 重新生成——这正是需求第 6 条的由来。
- 历史已批：.docs/design/ui-design-spec/DESIGN.lock 只锁 mock.html，与图标无关 → 本任务既不沿用也不推翻，无冲突。

### 1.4 结构动作（宏观）

选中：**不建**，因为图标是构建期直接读取的静态资产，没有代码层可以吸收这次变化；缝就在两个目录的文件名上，换图标等于换文件。

| 由谁吸收 | 结论 |
|---|---|
| **不建** | 一次性静态资产：下次换图标重跑一条生成命令 + 拷贝两个目录（约 1 分钟）。不做「写生成脚本并接进构建」那档，代价是每次手工一步。 |

**三件必答**：

1. **缝在哪**：src-tauri/icons/icon.ico（Windows 资源，src-tauri/build.rs:37 读）与 src-tauri/icons/ 下被 src-tauri/tauri.conf.json:29 声明的 5 个文件；安卓是 res/mipmap-<密度>/ic_launcher.png（AndroidManifest.xml 第 11 行）。下次同类改动落在这些文件名上。
2. **公开符号怎么变**：没有新增导出、没有签名变化；「符号」就是这 31 个文件名，必须与现状同名同密度（1.2 第 3、6 条）。
3. **选「不建」属于哪种合法情形**：一次性静态资产，不属「即将删」，也不属「止血」。复发时要花的：一条生成命令 + 31 次文件拷贝，1 分钟量级。

红线核对：references/modules.md 的「何时该重构」针对代码与落盘格式，本任务不碰代码、不改落盘格式 → 不命中。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 把选中的那一版几何定稿成主源图：1024×1024，手绘路径，无文字元素 | 新建 .docs/design/app-icon/icon.svg | 用户选中变体 + S2 拍板 |
| 2 | 生成整套位图到过程目录 | npx tauri icon .docs/design/app-icon/icon.svg -o .dsh-tmp/app-icon/gen | 1 |
| 3 | 按 1.2 清单逐文件复制：桌面 16 个 → src-tauri/icons/；安卓 15 个 → res/mipmap-*/（不整目录覆盖） | 两个目标目录 | 2 |
| 4 | 落证据：icon.png 缩到 256 / 48 / 16 各一张；派看图助手把选中变体与生成物逐项比对 | .dsh-tmp/app-icon/evidence/ | 3 |
| 5 | 写替换说明：路径、一条生成命令、拷贝清单、校验命令、hash 表 | 新建 .docs/design/app-icon/README.md | 可与 2 并行 |
| 6 | 跑 1.7 每条的判定命令，结果回填 §2.8 | .docs/tasks/app-icon.md | 3、4、5 |

### 1.6 容易错忘漏的地方

- **tauri icon 的输出比现有集合多东西**：多一个 64x64.png；android 下还多 mipmap-anydpi-v26/ic_launcher.xml 与 values/ic_launcher_background.xml。整目录复制会改掉安卓 launcher 的渲染方式（legacy → adaptive），还会带进一个不被 .gitignore 覆盖的 XML（1.2 第 7 条）。必须按清单逐文件复制。
- **安卓圆裁**：ic_launcher_round.png 会被系统按圆形裁切，四角角标会被切掉；主体必须落在内切圆里。三份样张都画了圆裁预览，选型时就看这个。
- **16 px 是真正的下限**：小于 2 设备像素的细线会消失。A 的三行和 C 的角标在 16 px 会糊——这是形态取舍的一部分，已写进样张说明。
- **主源图不能有文字元素**：用 text 画「文」会让渲染依赖本机字体，hash 与形态都不可复现；「文」必须是手绘路径。
- **worktree 缺 src-tauri/icons/ 与 mipmap 是正常状态**（被 .gitignore 覆盖），不是工具坏了；也不要为补它跑 npm ci —— node_modules 是 junction，跑 npm ci 会清空主仓那份（2026-12-13 已经踩过）。
- **生成后 git status 必须是空**：除两个被忽略的目录外不能出现第三个未跟踪文件，尤其是 res/values/ic_launcher_background.xml。
- **ICNS 只验格式**：本机没有 macOS，icon.icns 只验 magic bytes 与体积，macOS 打包不在验收范围。

### 1.7 验收指标（候选，全部未拍板）

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 桌面图标 16 个文件名与现有集合逐一相同，且 tauri.conf.json 声明的 5 个路径都存在 | [→ 用户原话 2026-12-13T09:55] | Get-ChildItem src-tauri/icons -Name 与 1.2 第 3 条清单 Compare-Object → 无输出；bundle.icon 五项逐个 Test-Path → 5 个 True | Windows + PowerShell 5.1+，在 worktree 根执行 | 未拍板 |
| 2 | icon.ico 内含 16 / 24 / 32 / 48 / 64 / 256 六个尺寸；icon.icns 首 4 字节为 icns 且大于 10 KB | [→ 用户原话 2026-12-13T09:55] | Pillow 读 Image.open(icon.ico).info['sizes'] → 含这六项；ReadAllBytes 前 4 字节转 ASCII → icns | Python 3 + Pillow（本机 bundled：C:\Users\1\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe） | 未拍板 |
| 3 | 安卓 15 个文件齐套，尺寸符合密度表（launcher 48/72/96/144/192，foreground 108/162/216/324/432） | [→ 用户原话 2026-12-13T09:55] | 列 res/mipmap-*/ 与 1.2 第 3 条清单比对 → 无差异；System.Drawing 输出每个 PNG 宽高与上表逐行相同 | 无需构建，文件在 worktree 内 | 未拍板 |
| 4 | 生成物可复现：按 README 的命令重跑到临时目录，31 个文件逐一 sha256 与交付件相等 | [→ 用户原话 2026-12-11T23:58（图标不进 git ⇒ 必须能重放）] | 照 README 跑一次；Get-FileHash 逐文件比 → 差异数 0 | node_modules junction 可读、npx tauri icon 可用、同一份 icon.svg | 未拍板 |
| 5 | 生成的图标与用户选中的那版形态一致 | [→ 用户原话 2026-12-13T09:55（「被用户看过、批准」的那一版就是它）] | 看图助手用两张图（选中变体渲染 / 生成物放大）出 ≤10 行逐项表，6 项全「一致」；任一「不一致」即未达成 | 生成结果落盘到 .dsh-tmp/app-icon/evidence/ | 未拍板 |
| 6 | 图标文件不进 git：git status --porcelain 为空，且 git check-ignore 命中 icons 与 mipmap 路径 | [→ 用户原话 2026-12-11T23:58] | 两条命令都跑：status 输出空；check-ignore 对 src-tauri/icons/icon.ico 与 res/mipmap-mdpi/ic_launcher.png 都返回 0 | 在 worktree 根执行，生成完再跑 | 未拍板 |
| 7 | 设计锁三方一致：DESIGN.lock 的 sha256 等于主源图实测值，approved_quote 是用户原话 | [→ 用户拍板（待填）] | Get-FileHash 比 lock；check-alignment.ps1 加 --design-lock 跑出 exit 0 | 用户已选中一版并给出原话；S2 已定 | 未拍板 |
| 8 | （可选，代价高）Windows 任务栏 / 开始菜单实机显示新图标 | [→ 用户原话 2026-12-13T09:55（「能替换」的最终形态）] | 拷 5 个模型文件 → npm run tauri build -- --no-bundle → 启动 exe，截任务栏 | 模型 5 件在工作区；构建 8–12 分钟；本机 Windows | 未拍板 |

准入自查：8 条都能落到一条命令或一张对照表；第 8 条代价高，默认建议不做，由用户决定要不要。

### 1.8 参考与交付

- 参考文档：
  - .docs/design/ui-design-spec/spec.md §5.5（深 / 浅主题与配色口径）、§2.2（空态取景框——变体 A / C 的形态母题来自这里）
  - npx tauri icon --help（生成器的输入输出契约，1.2 第 1 条）
  - Android 自适应图标规范：只有用户批了 S1 才需要读
- 交付物：
  - 变体 3 份（文本，进 git）：.docs/design/app-icon/variant-a.html、variant-b.html、variant-c.html
  - 主源图 + 设计锁：.docs/design/app-icon/icon.svg + DESIGN.lock（位置待 S2 拍板，内容待用户选中）
  - 替换说明：.docs/design/app-icon/README.md（路径、生成命令、拷贝清单、校验命令、hash 表）
  - 本地图标集（不进 git）：src-tauri/icons/ 16 个、src-tauri/gen/android/app/src/main/res/mipmap-*/ 15 个
  - 过程证据（随 worktree 消失）：.dsh-tmp/app-icon/evidence/

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|

### 2.3 门禁输出

```
$ <命令>
<最后一行>
exit <code>
```

### 2.4 设计一致性（有设计稿时）

<!-- 这张表来自 §五 的看图助手（≤10 行那张）；图片不进 owner 上下文。
     不一致的项自己先修，修完重拍受影响的状态、再问一次。不拼并排图。 -->

| 项 | 设计件 | 实现 | 状态 |
|---|---|---|---|

截图（各自一张，供审核者分别看）：
- 设计件渲染：`F:/programing/ocr2_wt/app-icon/.dsh-tmp/app-icon/evidence/design.png`
- 实现：`F:/programing/ocr2_wt/app-icon/.dsh-tmp/app-icon/evidence/after-<state>.png`

### 2.5 自审（T2/T3 八条；T1 只做 1/5/6）

> 级别：<T1 / T2 / T3>　跳过：<I0、规划批准、C3–C6…，附理由；外观批准不在可跳项里>

1. 变异：<变异 / 期望红 / 实际红在哪条>
2. 接线：<哪一行，删掉哪条测试红>
3. 用例名 vs 断言：<…>
4. 注释 vs 事实：<grep 了什么>
5. 静默路径：<失败时用户看到什么>
6. 最薄弱的一处：<如实写>
7. 边界：<reach-in / 重构触发 / 格式三件 / 越界申报>

### 2.6 顺带发现（不在本支修）

- <…>

### 2.7 收尾证据

```
# POSIX
$ ps -eo pid,ppid,args | grep -E '<测试/构建/浏览器进程名>'
# PowerShell
$ Get-CimInstance Win32_Process | Where-Object CommandLine -match '<同上>'
<输出：应只有这条命令自己>
```

### 2.8 验收对照

<!-- owner 写，G2 报告前必须填完。§1.7 有几条这里就有几行；编号与指标原文照抄，不重新措辞。 -->

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | <同 §1.7 原文> | `<命令>` → `<最后一行>`，exit <code> | 达成 |

结果只许四种：**达成 / 未达成 / 没法验 / 不适用**。
没法验写清缺什么前提（网络、端口、设备、系统时间）；不适用写清哪条需求被用户撤了。
「跑过了」「应该没问题」不算实测——要命令、要最后一行输出、要截图路径。

---

## §3 审查意见

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮

```
F1(P0) <file:line> | repro: <命令/测试> | 期望: <…> | 实际: <…> | 影响: <用户会怎样>