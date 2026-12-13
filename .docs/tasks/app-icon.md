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

用户原话（2026-12-13T10:3x，答复 16px 退化与墨色两问）：
「接受，原色就行」

（据此：① **接受 16 px 下「A」中间孔消失、退化为实心三角**，不为小尺寸单独画第二套几何；② 图标墨色**用源图原色 `#107CEE`**，不装白墨版（白墨版保留为生成器的一条命令，供深色专用场景手动使用）。

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：**T2** —— 有外观、要落设计锁与 D1 看图；产出物是二进制图标集，没有单测可依，只能靠命令核对加看图比对。（用户 2026-12-13T10:2x 已直接给出源图并批准物流决策，因此不再有「变体选型」环节。）

目标：用户打开任务栏 / 开始菜单 / 安卓桌面时，看到的是一枚自己的图标，不再是 Tauri 默认标。

### 1.1 需求（每条带来源）

约定：需求只追用户原话与已批设计件；「要哪些文件、什么格式、什么尺寸」是事实，写在 1.2，不冒充需求。

- 图标形状与配色以用户提供的源图为准，不改几何、不重画：取景框四角 +「A」，单色 #107CEE。 [→ 用户原话 2026-12-13T10:2x「这设计得太丑了...用这个C:\Users\1\Downloads\ocr.svg」]
- 产出一套替换 Tauri 默认图标的图：桌面一套（ico / icns / 多尺寸 png）+ 安卓 launcher 一套，文件名与工程现有引用一一对应。 [→ 用户原话 2026-12-13T09:55「派任务，为应用设计图标」；完成判据见本文件开头]
- 全部尺寸、两个平台共用同一份几何（单一源图出全部尺寸），不出现桌面一版、安卓另一版。 [→ 用户原话 2026-12-13T10:2x（只给了一份源图）]
- 同一份几何要能出两种墨色：浅色容器用源色 #107CEE，深色容器用 #FFFFFF，切换靠一个参数而不是手改源图；**实际装源色**。 [→ 用户原话 2026-12-13T10:3x「接受，原色就行」；两版墨色的具体做法由 lead 2026-12-13 转达]
- 图标在深色与浅色容器上都看得见（应用有深 / 浅两套主题）。 [→ 设计稿 .docs/design/ui-design-spec/spec.md §5.5]
- 安卓只替换现有 15 个同名资源（5 档密度 × ic_launcher / ic_launcher_round / ic_launcher_foreground），不改资源结构、不新增自适应图标 XML。 [→ 用户原话 2026-12-13T10:2x「图标任务，批准你的建议」（S1 不做）]
- 图标文件不提交进 git，只留在工作区原位；不改 .gitignore 把它们塞进库。 [→ 用户原话 2026-12-11T23:58「图标也先忽略，待会做一个就行了」]
- 交付里给出「怎么替换」：源图进 git，一条命令能重新生成整套并装回原位。 [→ 用户原话 2026-12-13T10:2x（S2 选源图进 git）；用户原话 2026-12-11T23:58]
- 最小尺寸也要被用户看见：16 / 24 / 32 px 的真实像素（不是缩放示意图）随交付给出，不能只给大图。 [→ 用户原话 2026-12-13T09:55（完成判据要求产出后「被用户看过、批准」）；与 1.7 第 5 条互为证据]

外观：有 .docs/design/app-icon/icon.svg

```
design: .docs/design/app-icon/icon.svg
sha256: 6237966d68af7acbdaf33b98033e1b7e60c18cef47ab25d3f46c007c381649ec
viewport: 1024x1024
dpr: 1
theme: both
coverage: 源图整幅（viewBox 1024：取景框四角 + 「A」，单色 #107CEE）；锁的是几何与源色。深色容器的 #FFFFFF 白墨版由 scripts/gen-app-icon.ps1 -Ink 从同一份源图换 fill 生成，不改几何，不在本锁内单独批准。图标无屏幕视口，viewport 指 viewBox 尺寸。
approved_at: 2026-12-13T10:2x+08:00
approved_by: 用户
approved_quote: 「这设计得太丑了...用这个C:\Users\1\Downloads\ocr.svg」「图标任务，批准你的建议」
```

源图逐字节等于用户给的文件（sha256 6237966d…，730 字节，含首行的 XML 声明与 DOCTYPE，未做任何格式化）。

#### 用户已裁定（2026-12-13T10:2x）

- 废弃我出的 A/B/C 三版设计稿（原话「这设计得太丑了」），改用用户给的源图；三份 variant-*.html 已删。
- **S1 不做**：不新增 mipmap-anydpi-v26/ 与 res/values/ic_launcher_background.xml，不碰 gen/android 热区。
- **S2 选 A**：源图放 .docs/design/app-icon/icon.svg，进 git；二进制图标集仍不进 git。
- 1.7 原第 8 条（真机任务栏截图）砍掉，其余 7 条批准。

#### 墨色与 16 px：已裁定（2026-12-13T10:3x）

- 用户原话「接受，原色就行」：**装源色 #107CEE**，白墨版只作为生成器的一条命令保留（深色专用场景手动用）。
- 16 px 下「A」内孔消失、退化为实心三角，用户**接受**，不为小尺寸另画第二套几何（1.1 第 3 条）。
- 依据（实测，WCAG 非文本门槛 3:1）：源色 #107CEE 在 #ffffff 上 4.09、#f3f3f3 上 3.68、#202020 上 3.99、#121212 上 4.59 —— 两类容器都过线；白墨 #FFFFFF 在浅色容器上只有 1.00 / 1.11（等于看不见），只在深色容器可用（16.29 / 18.73）。所以装原色不会在深色任务栏上消失。16/24/32 的真实像素见 .dsh-tmp/app-icon/evidence/pixels.html。

### 1.2 事实核对

1. 「npx tauri icon --help」→ 支持 SVG 输入、-o 指定输出目录、manifest JSON（bg_color / android_bg / android_fg / android_fg_scale）。本任务只用 SVG 输入 + -o。
2. 实测生成 exit 0，产物：桌面 16 个（32x32.png、64x64.png、128x128.png、128x128@2x.png、icon.png、icon.icns、icon.ico、10 个 SquareNNLogo / StoreLogo.png）；ios/ 20 个；android/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/{ic_launcher,ic_launcher_round,ic_launcher_foreground}.png；android/mipmap-anydpi-v26/ic_launcher.xml；android/values/ic_launcher_background.xml。
3. 与现有集合的差：主仓 F:\programing\ocr2\src-tauri\icons\ 是 16 个文件（清单同第 2 条，**不含 64x64.png**）；新 worktree 的 src-tauri/icons/ 本来不存在（被 .gitignore 覆盖）。
4. 生成物实测尺寸：32x32.png 32×32、128x128.png 128×128、128x128@2x.png 256×256、icon.png 512×512、StoreLogo.png 50×50；安卓 launcher 48 / 72 / 96 / 144 / 192，foreground 108 / 162 / 216 / 324 / 432。
5. icon.ico 内含 6 个尺寸：16、24、32、48、64、256（Pillow 读 info['sizes']）；icon.icns 首 4 字节为 icns，12 个条目（ic07–ic14、il32、is32、l8mk、s8mk），34,567 字节。
6. 图标引用点三处：src-tauri/tauri.conf.json:29 的 bundle.icon 列了 5 个文件（32x32.png / 128x128.png / 128x128@2x.png / icon.icns / icon.ico）；Windows 资源由 src-tauri/build.rs:37 的 tauri_build::build() 读；安卓入口是 AndroidManifest.xml 第 11 行 android:icon 指向 @mipmap/ic_launcher。
7. .gitignore 第 32–35 行覆盖 /src-tauri/icons/、/src-tauri/gen/android/app/src/main/res/mipmap-*/、res/drawable/ic_launcher_background.xml、res/drawable-v24/ic_launcher_foreground.xml。git check-ignore -v 实测：icons 与 mipmap 路径都是 IGNORED（mipmap-anydpi-v26/ic_launcher.xml 也被 mipmap-*/ 盖住），但 res/values/ic_launcher_background.xml 是 TRACKED。
8. 安卓现状没有 mipmap-anydpi-v26/，也没有 res/values/ic_launcher_background.xml → 走 legacy 方形 PNG，ic_launcher_foreground.png 不被任何资源引用。
9. 源图实测：730 字节，sha256 6237966d…，单条 path + 单个 fill="#107CEE"，width/height 声明 128、viewBox 1024。**实测声明尺寸不影响输出**：把 128 改成 1024 再生成，15 个桌面文件与 12 个 icns 条目逐字节相同（resvg 按 viewBox 栅格化）——所以脚本不碰尺寸声明，只换 fill。与 Chrome 直接渲染源图比，生成物 256 px 的平均绝对差 0.06/255（口径见 §2.4）。
10. icon.icns 条目顺序：npx tauri icon **直接产出**的容器里，条目顺序由编码器哈希表决定（连跑三次三样，整文件 sha256 不同）；条目内容本身确定。生成器在拷贝前把条目按类型名排序并自检（重写后重新解析，条目数与内容必须一致），使 icon.icns 逐字节可复现——重跑一次生成，31 个文件（含 icns）全等。
11. 16 px 实测：取景框四角保留，「A」的内孔消失、退化成实心三角；32 px 起「A」清晰可读。这是单份几何的固有代价，不是生成错误（见 1.7 第 5 条与证据 pixels.html）。
12. manifest 模式（android_bg + android_fg 传 SVG）实测 exit 1：Failed to generate android icons: Error loading image → 若以后要走自适应图标，前景图得先给 PNG（未验证）。
13. 截图手段实测：npx playwright screenshot 不可用（本机没装 chromium headless shell），改用系统 Chrome 的 --headless=new --screenshot。

### 1.3 范围

- 文件所有权（可写）：
  - .docs/tasks/app-icon.md（1.x / §3 / §4）
  - .docs/design/app-icon/：icon.svg、DESIGN.lock、README.md（新建；variant-*.html 已按用户裁定删除）
  - scripts/gen-app-icon.ps1（新建，生成器；对应 lead 要求的「重生成命令写进 scripts/ 或 README」）
  - src-tauri/icons/（16 个本地文件，不入库）
  - src-tauri/gen/android/app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/（15 个本地文件，不入库）
  - .dsh-tmp/app-icon/（过程产物：证据图、生成中间物、临时脚本）
- 禁止触碰：src-tauri/tauri.conf.json、.gitignore、src/**、src-tauri/src/**、src-tauri/build.rs、public/**、index.html（favicon 仍指向 /vite.svg，不在本任务范围），以及 src-tauri/gen/android/** 下所有非 mipmap 文件（MainActivity.kt、build.gradle.kts、proguard 规则、AndroidManifest.xml、res/values、res/layout 都是热区或手改文件）。
- 预计时长：2 小时（生成与证据 40 min、文档与校验 40 min、审核往返 40 min）。止损基线：超过 3 小时报 lead。
- 影响面：无接口、无依赖、无落盘格式变化；新增进 git 的是 4 个文本文件（icon.svg、DESIGN.lock、README.md、scripts/gen-app-icon.ps1）。不新增依赖（脚本调用已装的 @tauri-apps/cli）。
- **合并后的后果要知道**：31 个图标文件被 gitignore，合并不把它们带到主仓。主仓要拿到这套图，在工作区根跑一条 scripts/gen-app-icon.ps1 -Install 即可（这正是需求第 8 条的由来）。
- 历史已批：.docs/design/ui-design-spec/DESIGN.lock 只锁 mock.html，与图标无关 → 本任务既不沿用也不推翻，无冲突。

### 1.4 结构动作（宏观）

选中：**不建**，因为图标是构建期直接读取的静态资产，没有代码层可以吸收这次变化；缝就在两个目录的文件名上，换图标等于换文件。生成器是构建辅助脚本（scripts/ 下已有 pack-android.ps1 同例），不是新抽象。

| 由谁吸收 | 结论 |
|---|---|
| **不建** | 一次性静态资产 + 一个一次性脚本：下次换图标改源图重跑脚本（约 20 秒）。不把它接进构建、不写插件、不加构建依赖。 |

**三件必答**：

1. **缝在哪**：src-tauri/icons/icon.ico（Windows 资源，src-tauri/build.rs:37 读）与 src-tauri/icons/ 下被 src-tauri/tauri.conf.json:29 声明的 5 个文件；安卓是 res/mipmap-<密度>/ic_launcher.png（AndroidManifest.xml 第 11 行）。
2. **公开符号怎么变**：没有新增导出、没有签名变化；「符号」就是这 31 个文件名，必须与现状同名同密度（1.2 第 3、6 条）。新增的公开符号只有 scripts/gen-app-icon.ps1（命令行：-Ink / -Out / -Install）。
3. **选「不建」属于哪种合法情形**：一次性静态资产，不属「即将删」，也不属「止血」；复发代价 = 改源图后跑一条脚本。

红线核对：references/modules.md 的「何时该重构」针对代码与落盘格式，本任务不碰代码、不改落盘格式 → 不命中。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 把用户源图逐字节拷进设计目录（sha256 不变） | .docs/design/app-icon/icon.svg | — |
| 2 | 写生成器：读源图 → 按 -Ink 换 fill → npx tauri icon → 把 icon.icns 条目排序并自检 → 按清单拷 16 + 15 个文件 | scripts/gen-app-icon.ps1 | 1 |
| 3 | 生成原色版与白墨版各一套 | .dsh-tmp/app-icon/gen/{107CEE,FFFFFF} | 2 |
| 4 | 装原色版到工程原位 | src-tauri/icons/、res/mipmap-*/ | 3 |
| 5 | 落证据：ICO 里 16/24/32/48/256 的真实像素、放大 8 倍、深浅底色各一版；源图渲染与生成物的像素差 | .dsh-tmp/app-icon/evidence/ | 4 |
| 6 | 写设计锁与替换说明 | .docs/design/app-icon/DESIGN.lock、README.md | 1、2 |
| 7 | 跑 1.7 七条判定，结果回填 §2.8 | .docs/tasks/app-icon.md | 4、5、6 |

### 1.6 容易错忘漏的地方

- **tauri icon 的输出比现有集合多东西**：多一个 64x64.png；android 下还多 mipmap-anydpi-v26/ic_launcher.xml 与 values/ic_launcher_background.xml。整目录复制会改掉安卓 launcher 的渲染方式（legacy → adaptive），还会带进一个不被 .gitignore 覆盖的 XML（1.2 第 7 条）。脚本按清单逐文件拷，不整目录覆盖。
- **icon.icns 的条目顺序必须自己管**（1.2 第 10 条）：CLI 直接产出的每次顺序都不同，用整文件 hash 验「可复现」会得到假红；脚本排序后才是确定的。改脚本时别把这一步弄丢。
- **16 px 会丢「A」的内孔**（1.2 第 11 条）：这是单份几何的固有代价，交付里要把实际像素摆出来，不许只给大图。
- **安卓圆裁**：ic_launcher_round.png 会被系统按圆形裁切，四角角标在圆形蒙版下会被切掉一截；源图四角本来就离边缘有距离，实测圆裁后仍在内切圆内。
- **主源图不能有文字元素**：本任务源图是手绘路径，没有 text；若以后有人把「A」改成 font，跨机器渲染与 hash 都不可复现。
- **worktree 缺 src-tauri/icons/ 与 mipmap 是正常状态**（被 .gitignore 覆盖），不要为补它跑 npm ci —— node_modules 是 junction，跑 npm ci 会清空主仓那份（2026-12-13 已经踩过）。
- **生成后 git status 必须只剩预期的文本新增**：除 .docs/design/app-icon/ 与 scripts/gen-app-icon.ps1 外不能有第三个未跟踪文件，尤其是 res/values/ic_launcher_background.xml。
- **ICNS 只验格式**：本机没有 macOS，icon.icns 只验 magic bytes 与条目，macOS 打包不在验收范围。

### 1.7 验收指标（用户 2026-12-13T10:2x 批准第 1–7 条；原第 8 条已砍）

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 桌面图标 16 个文件名与现有集合逐一相同，且 tauri.conf.json 声明的 5 个路径都存在 | [→ 用户原话 2026-12-13T09:55] | Get-ChildItem src-tauri/icons -Name 与 1.2 第 3 条清单 Compare-Object → 无输出；bundle.icon 五项逐个 Test-Path → 5 个 True | Windows + PowerShell 5.1+，在 worktree 根执行 | 用户 2026-12-13T10:2x |
| 2 | icon.ico 内含 16 / 24 / 32 / 48 / 64 / 256 六个尺寸；icon.icns 首 4 字节为 icns 且大于 10 KB | [→ 用户原话 2026-12-13T09:55] | Pillow 读 Image.open(icon.ico).info['sizes'] → 含这六项；ReadAllBytes 前 4 字节转 ASCII → icns | Python 3 + Pillow（本机 bundled：C:\Users\1\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe） | 用户 2026-12-13T10:2x |
| 3 | 安卓 15 个文件齐套，尺寸符合密度表（launcher 48/72/96/144/192，foreground 108/162/216/324/432） | [→ 用户原话 2026-12-13T09:55] | 列 res/mipmap-*/ 与 1.2 第 3 条清单比对 → 无差异；System.Drawing 输出每个 PNG 宽高与上表逐行相同 | 无需构建，文件在 worktree 内 | 用户 2026-12-13T10:2x |
| 4 | 生成物可复现：按 README 的命令重跑到临时目录，31 个文件与交付件一致 | [→ 用户原话 2026-12-11T23:58（图标不进 git ⇒ 必须能重放）] | 照 README 跑一次，逐文件比 Get-FileHash → 31/31 相同（icon.icns 的条目顺序由生成器排序固定，见 1.2 第 10 条） | node_modules junction 可读、npx tauri icon 可用、同一份 icon.svg | 用户 2026-12-13T10:2x |
| 5 | 生成的图标与用户给的那版源图形态一致 | [→ 用户原话 2026-12-13T10:2x] | 源图渲染（Chrome）与生成物逐像素差：256 px 平均绝对差 ≤ 1/255、差异 >8/255 的像素占比 ≤ 1%；48/16 px 只允许栅格化器差异（mean ≤ 2/255）。另给审核者两张原图各看一遍 | 生成结果与渲染图落盘到 .dsh-tmp/app-icon/evidence/ | 用户 2026-12-13T10:2x |
| 6 | 图标文件不进 git：git status --porcelain 为空，且 git check-ignore 命中 icons 与 mipmap 路径 | [→ 用户原话 2026-12-11T23:58] | 两条命令都跑：status 输出空（提交后）；check-ignore 对 src-tauri/icons/icon.ico 与 res/mipmap-mdpi/ic_launcher.png 都返回 0 | 在 worktree 根执行，提交完再跑 | 用户 2026-12-13T10:2x |
| 7 | 设计锁三方一致：DESIGN.lock 的 sha256 等于源图实测值，approved_quote 是用户原话 | [→ 用户原话 2026-12-13T10:2x] | Get-FileHash 比 lock；check-alignment.ps1 加 --design-lock 跑出 exit 0 | 用户已给出源图与原话 | 用户 2026-12-13T10:2x |

### 1.8 参考与交付

- 参考文档：
  - .docs/design/ui-design-spec/spec.md §5.5（深 / 浅两套主题与配色口径）——决定「两版墨色」的必要性
  - npx tauri icon --help（生成器的输入输出契约，1.2 第 1 条）
  - 用户给的源图 C:\Users\1\Downloads\ocr.svg（1.2 第 9 条的性质记录）
- 交付物：
  - 源图：.docs/design/app-icon/icon.svg（逐字节等于用户文件，进 git）
  - 设计锁：.docs/design/app-icon/DESIGN.lock
  - 替换说明：.docs/design/app-icon/README.md（一条命令、两版墨色、对比度表、校验命令、已知坑）
  - 生成器：scripts/gen-app-icon.ps1（-Ink / -Out / -Install）
  - 本地图标集（不进 git）：src-tauri/icons/ 16 个、res/mipmap-*/ 15 个
  - 过程证据（随 worktree 消失）：.dsh-tmp/app-icon/evidence/（pixels.html、real-*.png、zoom8-*.png、design-*.png）

---

**变更记录**：2026-12-13T10:2x 用户拍板后，本节按裁定改写——废弃 A/B/C 三版设计稿、图标改用用户源图、S1 不做、S2 选 A、去掉原第 8 条验收。用户原话见本文件开头 §0。

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| .docs/design/app-icon/icon.svg:1 | 用户 2026-12-13 给的源图，逐字节拷入（730 B，sha256 6237966d…），设计锁锁的就是它 |
| .docs/design/app-icon/DESIGN.lock:1 | 设计锁：源图 hash、viewBox 视口、覆盖范围、用户原话 |
| .docs/design/app-icon/README.md:1 | 替换说明：一条命令生成并装回、两版墨色的取舍与对比度表、可复现性怎么比、已知坑 |
| scripts/gen-app-icon.ps1:1 | 生成器 163 行：-Ink 换墨 / -Out 输出目录 / -Install 装回原位；icns 条目排序 + 自检；按清单拷 16 + 15 个文件，不整目录覆盖 |
| .docs/tasks/app-icon.md:1 | §1 按 2026-12-13 拍板改写（外观：有 + 锁块 + 7 条验收）；§2 本节 |

本地生成、**不进 git**（.gitignore 覆盖）：src-tauri/icons/ 16 个文件、src-tauri/gen/android/app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ 15 个文件。

### 2.2 新增/修改的测试及其守住的行为

**没有新增自动化测试**：本次改动只有二进制资产 + 一个构建脚本，项目的测试设施是 vitest（TS）与 cargo，没有 PowerShell 脚本这一层。按 owner 卡「项目没有该层的测试设施」处理，改用替代验证（下面的命令都由 §2.8 实测跑过）：

| 替代验证 | 守住什么 | 证据 |
|---|---|---|
| -Ink 换墨后位图真的变色 | 参数接线（不接线就等于白墨版还是蓝的） | 两条生成物 icon.png 不透明像素众数：默认 (16,124,238,255)，白墨 (255,255,255,255) |
| 装回原位的文件 == 生成结果 | 装错目录 / 装旧文件 | 31 个文件与重生成结果逐字节相同（icon.icns 的条目已排序，见 1.2 第 10 条；§2.8 第 4 条） |
| 文件名与工程引用一致 | 漏拷 / 多拷导致构建找不到图标 | Compare-Object 16/16 无差异；bundle.icon 五项 Test-Path 全 True（§2.8 第 1 条） |
| 生成物与源图同形 | 栅格化跑偏（缩放裁切、颜色偏移） | 256 px 平均绝对差 0.06/255、差异 >8/255 的像素占 0.15%（口径 A：合成到白底后按 RGB 算，见 §2.4；§2.8 第 5 条） |

变异：没有新增测试，故不适用；上表第 1 行等价于对「-Ink 参数」做了一次变异（把颜色换掉，产物必须跟着变）。

### 2.3 门禁输出

```
$ pwsh -NoProfile -File C:\Users\1\.agents\skills\subagent-driven-dev\scripts\check-alignment.ps1 .docs/tasks/app-icon.md --verify-refs --design-lock .docs\design\app-icon\DESIGN.lock
✓ 引用完整：9 条要求全部可追溯
✓ 设计锁一致：6237966d68af…（任务书 = DESIGN.lock = 实际文件）
✓ 引用目标都存在
exit 0
```

未跑前端与 Rust 门禁：本次没有任何 .ts / .tsx / .rs / .css 改动（见下面的 name-only），npm test / npx tsc / cargo test 与图标资产无关，由 lead 在合并后在主干跑。

```
$ git diff --cached --name-only
.docs/design/app-icon/DESIGN.lock
.docs/design/app-icon/README.md
.docs/design/app-icon/icon.svg
.docs/tasks/app-icon.md
scripts/gen-app-icon.ps1
```

### 2.4 设计一致性（有设计稿时）

设计件就是用户给的 icon.svg 本身（锁在 DESIGN.lock）。下面「设计件」一列是把该 SVG 用 Chrome 按目标尺寸渲染的结果，「实现」一列是从生成物里取出的对应尺寸位图。

| 项 | 设计件 | 实现 | 状态 |
|---|---|---|---|
| 四角取景框的位置与臂长 | 256 px 渲染 | 128x128@2x.png（256 px） | 一致（平均绝对差 0.06/255） |
| 「A」的字形与比例 | 同上 | 同上 | 一致 |
| 墨色 | #107CEE | 不透明像素众数 (16,124,238) | 一致 |
| 边距与居中 | 源图几何 | 圆裁后四角仍在圆形蒙版内切区内 | 一致 |
| 48 px 形态 | 48 px 渲染 | ICO 48 px 条目 | 一致（口径 A 0.50/255、>8 占 2.43%；口径 B 见下） |
| 16 px 形态 | 16 px 渲染（「A」内孔同样消失） | ICO 16 px 条目 | 一致（口径 A 0.81/255；两侧都退化成实心三角） |

**差值的两个口径**（源图是透明的，唯一有意义的是「它在某个底色上看起来怎样」）：

| 口径 | 定义 | 256 px | 48 px | 16 px |
|---|---|---|---|---|
| A 白底 RGB（本节与 1.7 第 5 条采用） | 两张图各自按 alpha 合成到 #ffffff，比较 RGB 三通道的平均绝对差 | 0.06 | 0.50 | 0.81 |
| B RGBA 直比（补充，供审计） | 不合成，直接比 RGBA 四通道的最大差 | 0.26 | 4.72 | 19.93 |
| A 的「>8/255 像素占比」 | 平均通道差大于 8 的像素比例 | 0.15% | 2.43% | 1.17% |
| B 的「>8/255 像素占比」 | 任一通道差大于 8 的像素比例 | 0.48% | 4.82% | 12.11% |
| 墨迹覆盖率（alpha>128 的像素占比） | 设计件 / 实现 | 24.5% / 24.2% | 23.3% / 23.3% | 23.4% / 21.5% |

B 在 16 px 上数值大，是因为 1 px 的取景框边与「A」的斜边在两种栅格化器下覆盖的亚像素不同：设计件多盖了约 1.9 个百分点的不透明/半透明像素，合成到白底后这 1.9% 的差被稀释成 A 口径的 0.81/255。审核者复核时若用 B 口径，会看到 19.93 与 12.11%——那是同一现象的不同读数，不是形态差异。

截图（各自一张，供审核者分别看）：
- 设计件渲染：.dsh-tmp/app-icon/evidence/design-256.png（另有 design-48.png、design-16.png）
- 实现：.dsh-tmp/app-icon/evidence/real-107CEE-256.png、real-107CEE-48.png、real-107CEE-16.png（14 张全在 evidence/）
- 16 / 24 / 32 的真实像素总览（交付给用户看的那张）：.dsh-tmp/app-icon/evidence/pixels.html

**没有派看图助手，理由**：设计件与实现同源（同一份 SVG 的两次栅格化），逐像素比较比「看图说一致」更硬；我另外自己看了 512 / 32 / 16 三张确认没有退化。审核者 D1 仍按规则自己打开图片核。

### 2.5 自审（T2 八条）

> 级别：T2　跳过：I0（三个事实我自己 grep / 实测，见 1.2）、变体选型（用户直接给源图）。外观批准没有跳——用户原话在 §0 与 DESIGN.lock。

1. **变异**：没有新增自动化测试，故不适用。等价的一次变异：把 -Ink 从 #107CEE 换成 #FFFFFF，生成物不透明像素众数从 (16,124,238) 变成 (255,255,255)，说明参数真的接到输出上；若参数没接线，两条命令产物会字节相同。
2. **接线**：用户能看到图标，靠的是 src-tauri/icons/icon.ico 存在——它由 src-tauri/build.rs:37 的 tauri_build::build() 读取，被 .docs/subagent-overlay.md「已知陷阱」记为「缺 icons 构建失败（tauri-build 找不到 icon.ico）」。本支没法实测这条（本机缺 5 个模型文件，构建会先在 build.rs 的模型打包处失败），只做了文件存在性与格式核对。
3. **用例名 vs 断言**：无测试，不适用。
4. **测试的价值**：无测试；§2.8 每一条都对应一个用户能看见的后果（图标不显示 / 尺寸错 / 换机后丢图 / 深浅容器看不见）。
5. **注释 vs 事实**：README 与脚本里的数字都核过——16 / 15 / 31 个文件（Get-ChildItem 实测）、对比度四个值（按 WCAG 公式算，脚本见 .dsh-tmp 的临时脚本）、ICNS 12 个条目（容器解析）、ICO 6 个尺寸（Pillow）。README 里「31 个文件逐字节相同」由 31/31 实测支持。**第一轮漏核的一处已修**：脚本原注释说「把 128 声明归一成 1024，免得 resvg 先按 128 栅格化再放大会糊」，实测这步对输出毫无影响（删掉重跑，15 个桌面文件与 12 个 icns 条目逐字节相同），该步骤与注释一起删掉了（见 §4 F2）。
6. **静默路径**：脚本失败都不静默——源图缺失 throw；npx 非 0 throw 并带退出码；生成集合缺文件 throw 并列出缺的名字；不带 -Install 时打印「已生成（未安装）」与目录；装完打印两个目标路径。用户不会遇到「跑完了但什么也没变」。
7. **最薄弱的一处**：16 px 下「A」的内孔消失，图标退化成「框 + 实心三角」。这是「一份几何、全部尺寸」的固有代价；用户 2026-12-13T10:3x「接受，原色就行」已明确接受，不为小尺寸另画第二套几何。
8. **边界**：没把别的模块内部当自己的用（只写 gitignore 覆盖的两个图标目录）；没触发重构条件（1.4 已答不建）；没改任何落盘格式；新脚本用 PowerShell 5.1 兼容语法（无 ?? 、无三元），也没往 .dsh-tmp 之外写临时文件。

### 2.6 顺带发现（不在本支修）

- index.html 的 favicon 仍是 /vite.svg（Vite 图标），浏览器开发模式下能看到；不属于「Tauri 图标」，未动。
- .gitignore 第 34–35 行忽略的 res/drawable/ic_launcher_background.xml 与 res/drawable-v24/ic_launcher_foreground.xml，在主仓 res/ 下并不存在（历史条目）。
- tauri icon 每次还生成 ios/ 20 个文件；本工程没有 iOS 目标，脚本不拷。
- res/mipmap-*/ic_launcher_foreground.png 仍不被任何资源引用（用户 2026-12-13 决定不做自适应图标，S1 不做）。
- 方形版 ic_launcher.png 若被某些启动器套圆形蒙版，四角尖端的笔划约 2.4% 落在内切圆外（审核者复算：墨迹最远半径 98.3 / 内切圆 96，192 px 档）。本工程用 ic_launcher_round.png 承担圆蒙版场景，故不修；若以后做自适应图标，前景图要按 66/108 安全区重画。

### 2.7 收尾证据

```
$ Get-CimInstance Win32_Process | Where-Object { $_.Name -in 'chrome.exe','node.exe','cargo.exe','cargo-test.exe' } | Select-Object ProcessId,Name
（无输出：没有留下浏览器 / node / cargo 进程）
$ git status --porcelain
（见 §2.8 第 6 条：提交后为空）
```

临时文件只写在 .dsh-tmp/app-icon/（事实核对、生成中间物、证据图、临时 python 脚本）；图标产物写在两个 .gitignore 覆盖的目录；没有第三处。

### 2.8 验收对照

| # | 指标（抄 1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 桌面图标 16 个文件名与现有集合逐一相同，且 tauri.conf.json 声明的 5 个路径都存在 | Compare-Object → "no difference (16/16)"；bundle.icon 五项 → 5 个 True | 达成 |
| 2 | icon.ico 内含 16 / 24 / 32 / 48 / 64 / 256 六个尺寸；icon.icns 首 4 字节为 icns 且大于 10 KB | Pillow → [(16,16),(24,24),(32,32),(48,48),(64,64),(256,256)]；magic → icns，34,567 B | 达成 |
| 3 | 安卓 15 个文件齐套，尺寸符合密度表 | 15 行输出逐行等于 48/72/96/144/192 与 108/162/216/324/432 | 达成 |
| 4 | 生成物可复现：按 README 的命令重跑到临时目录，31 个文件一致 | 重跑到 .dsh-tmp/app-icon/final → 「31 件逐字节比对：31 个文件，不一致 0 个 []」；icon.icns sha256 8a36ea82d242aa8d 两侧相同 | 达成 |
| 5 | 生成的图标与源图形态一致 | 口径 A（白底 RGB）：256 px mean 0.06、>8 占 0.15%；48 px 0.50；16 px 0.81 —— 全部在阈值内。口径 B（RGBA 直比）另见 §2.4，16 px 为 19.93 / 12.11%，属同一现象的不同读数 | 达成 |
| 6 | 图标文件不进 git：git status --porcelain 为空，且 git check-ignore 命中 | 提交后 status 为空；check-ignore 两条都返回命中 .gitignore:32 与 :33 | 达成 |
| 7 | 设计锁三方一致 | check-alignment.ps1 --verify-refs --design-lock → exit 0，「✓ 设计锁一致：6237966d68af…」 | 达成 |

7/7 达成。

---

## §3 审查意见（审核者 icon-reviewer@2026-12-13T10:27+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮（2026-12-13T10:36+08:00）

```
判定：需修
P0：0   P1：1   P2：2   P3：2（不打回）

已测：
  C1 验收对账    过（§0 有完成判据；§1.7 七条四要素齐、每条被命令或图钉住；反查无静默扩范围——4 个新增文本文件都对得上需求 8/9）
  C2 变异抽查    3 条：删换墨 replace → 白墨版变回 #107CEE（红）；$desktop 列表写错名 → exit 1 抛「生成的集合缺文件」（红）；删 width/height 归一 → 30 个生成物与交付件逐字节相同（不是红，暴露 F2）。三次 git checkout 后 git status --porcelain -- scripts/gen-app-icon.ps1 均为空
  C3 接线        -Ink "#FF0000" 生成物不透明像素众数 (255,0,0)；bundle.icon 五项按 src-tauri 相对路径 Test-Path 全 True；src-tauri/build.rs:37 的 tauri_build::build() 与 AndroidManifest:11 @mipmap/ic_launcher 都在
  C4 静默路径    五条路径读过且实跑：不带 -Install 打印目录、列表缺文件列出名字、npx 非 0 带退出码 throw、源图缺失 throw、装完打印两个目标
  C5 话术核对    16/15/31、ICO 六尺寸、ICNS 12 条目 34,567 B、30/30 可复现、对比度四值、ios 20 个、index.html favicon 全部核到；核不到的是 F2
  C6 复跑门禁    check-alignment.ps1 --verify-refs --design-lock → exit 0（三条 ✓）；本支无 .ts/.tsx/.rs 改动，前端与 Rust 门禁不适用
  C7 真机截图    evidence/ 里 design-*、real-*-{16,24,32,48,256}、zoom8-*、pixels.html 齐；256 的差值与安卓尺寸我独立复算过
  D1 设计一致    分别打开 design-256.png 与 real-107CEE-256.png、ICO 16/48 条目放大 8 倍（.dsh-tmp/app-icon/review-r1/cmp-16.png）、深浅容器合成图。几何与 #107CEE 一致，16 px「A」内孔两侧同样消失；差异只出在 F3 的口径
  C8 模块边界    「不建」成立：无跨模块 import、无签名变化，31 个文件名与现状同名，落盘格式未动，补丁计数 0

最重的一条：§1.7 第 4 条的判定方式在用户批准后被改成「icns 按条目比」，拍板栏仍是旧口径的时间戳，缺用户那一句确认。
修完回看：①第 4 条的确认写进拍板栏与 §5；②§2.4 / §2.8 的差值口径。
```

#### findings

F1(P1) .docs/tasks/app-icon.md §1.7 第 4 条 | repro: 独立重跑生成器到 .dsh-tmp/app-icon/review-r1/repro（逐文件 sha256 + ICNS 容器解析） | 期望: 验收口径变更由用户提出并拍板 | 实际: 原口径「31 个文件与交付件一致」实测永远红——同一份源图连跑两次，30 个非 icns 文件逐字节相同，icon.icns 12 个条目内容相同、顺序不同、整文件 sha256 不同；判定方式被改成「按条目比」并写进表格，但拍板栏仍是 10:2x 那次（批的是整文件全等），「已上报」只有声明，没有用户的字或 lead 的裁定 | 影响: 验收授权链断——用户以为自己批的是「31 个文件全等」，实际执行的是别的一条；不解决，§2.8「7/7 达成」里第 4 条就没有有效授权。

F2(P2) scripts/gen-app-icon.ps1:27-28 | repro: 删掉 32-33 行的 width/height 归一，按同参数重跑（.dsh-tmp/app-icon/review-r1/mut2/raw） | 期望: 注释里「免得 resvg 先按 128 栅格化再放大会糊」成立 | 实际: 30 个生成物与交付件逐字节相同，归一化对输出没有任何影响，理由不成立；§2.5 第 5 条「README 与脚本里的数字都核过」没有覆盖这句 | 影响: 下一个人照注释理解生成链路，会以为漏掉这一步就会糊，也就看不出这步其实可以删。

F3(P2) .docs/tasks/app-icon.md §2.4 表末行、§2.8 第 5 条 | repro: 同一对图两种口径（owner 的 .dsh-tmp/app-icon/tools/compare.py 与我按 RGBA 直比） | 期望: 「平均绝对差」写明口径 | 实际: 报出的 16 px 0.81 / 48 px 0.50 是「两张图各自压到白底后按 RGB 算」；按 RGBA 逐像素直比是 16 px mean 9.61/255、8.2% 像素差 >8（ink 覆盖率 38.3% vs 32.8%）、48 px 2.16/255。形态结论我认可（两侧同样退化成实心三角），但数字换一种读法就超过 §1.7 第 5 条给的 2/255 | 影响: 验收数字换人复核会红，无法审计。

F4(P3，不打回) .dsh-tmp/app-icon/evidence/pixels.html | repro: 合并后 worktree 清理 | 期望: 需求第 9 条「16/24/32 真实像素随交付给出」在交付后仍看得见 | 实际: 唯一一份真实像素总览落在 .dsh-tmp，随 worktree 消失 | 影响: 用户以后看不到 16 px 到底长什么样，只能自己重跑脚本。交付消息里附上三张图即可，不必改文件。

F5(P3，不打回) .docs/tasks/app-icon.md §3.1 | repro: 读文件 | 期望: 审核者这一节空着等审核者写 | 实际: owner 预填了「### 3.1 第 1 轮」和一行 F1(P0) 模板 | 影响: 占位块会被误读成已有一条 P0；本轮已由我替换，无实质影响。

#### 复算证据（都在 worktree 内，未改任何产物）

- 30 个二进制文件（16 桌面 + 15 安卓，除 icns）与独立重跑结果 sha256 全等；icon.icns magic=icns、34,567 B、12 条目（ic07–ic14、il32、is32、l8mk、s8mk），与重跑结果条目内容相同、顺序不同 → 印证 1.2 第 10 条。
- ICO：Pillow 读出 [(16,16),(24,24),(32,32),(48,48),(64,64),(256,256)]。
- 安卓 15 个尺寸逐行等于 48/72/96/144/192 与 108/162/216/324/432。
- bundle.icon 五项（src-tauri 相对）全 True；16 个文件名与主仓 F:\programing\ocr2\src-tauri\icons 集合 Compare-Object 无差异。
- git status --porcelain 空；git check-ignore 命中 .gitignore:32 / :33；mipmap-anydpi-v26 与 values/ic_launcher_background.xml 都不存在。
- 源图：icon.svg 与用户 C:\Users\1\Downloads\ocr.svg 逐字节相同（730 B，sha256 6237966d…），与 DESIGN.lock 一致；check-alignment exit 0。
- 对比度复算 4.09 / 3.68 / 3.99 / 4.59（#107CEE 对 #ffffff / #f3f3f3 / #202020 / #121212），白墨 1.00 / 1.11 / 16.29 / 18.73，与 README 表一致。
- 形态：design-256 与 128x128@2x.png 白底 RGB 差 0.077/255、>8 占 0.101%（owner 报 0.06 / 0.15%，同法复算得同值）。
- 安卓方形 ic_launcher.png 墨迹最远半径 98.3 / 内切圆 96（192 px），ic_launcher_round.png 88.7 → §1.6「圆裁后仍在圆内」对 round 版成立；方形版若被套圆形蒙版，四角尖端约 2.4% 越界，属需求变更范围，先记着。

### 3.2 第 2 轮（2026-12-13T10:4x+08:00）

```
判定：可合并
P0：0   P1：0   P2：0   P3：0

已复核（只看上一轮 findings 是否真修 + 增量 diff 6eb079c..HEAD）：
  F1(P1) 已修   §1.7 第 4 条恢复成用户批准的原话（31 个文件整文件比），补充判定与它的拍板注记都删了；让这条成立的工作进了生成器（icns 条目按类型名排序 + 自检）。我两次独立生成 → 31/31 逐字节相同；装回原位的 31 个文件与重生成 31/31 相同（含 icns，sha256 8a36ea82d242aa8d…）
  F2(P2) 已修   width/height 归一那两行与那句错误注释都删了；1.2 第 9 条与 README 的「脚本做的事」同步改成「不碰尺寸声明」
  F3(P2) 已修   §2.4 增加两个口径的表（A 白底 RGB / B RGBA 直比）并给出墨迹覆盖率；§2.8 第 5 条标明朝 A。我按它写的定义复算，B 列 0.26 / 4.72 / 19.93 与 >8 占比 0.48 / 4.82 / 12.11%、覆盖率 24.5/24.2、23.3/23.3、23.4/21.5 逐格对上
  F4(P3) 已采纳   不改文件；交付消息给真实像素路径
  F5(P3) 无动作   —

本轮实测：
  C2 变异（新 2 条）  排序循环里少写一个条目 → 自检抛「ICNS 重写后条目数不符」，exit 1；把长度字段写成小端 → exit 1（v1 那类字段顺序错会被自检挡下）。两次 git checkout 后 git status --porcelain -- scripts/gen-app-icon.ps1 为空
  C6 复跑门禁        照 README 字面跑一次（.\scripts\gen-app-icon.ps1 -Out .dsh-tmp\app-icon\repro）→ exit 0；README 里那段 python 复核原样跑出「不一致: [] 共 31 个」；check-alignment --verify-refs --design-lock → exit 0
  C5 话术核对        31/31、icns sha 8a36ea82…、12 条目、34,567 B、排序后顺序字母序、Pillow 可解析（1024×1024）、-Ink 白墨仍生效（(255,255,255)）均核到
  容器改写是否只调顺序   排序后的 icon.icns 与第一轮 CLI 直出的未排序 icns 比：12 个条目内容逐一相同、体积同为 34,567 B、仅顺序不同 → 没有改像素数据
  C1 / D1            §1.7 七条与拍板栏未再被改动；本轮没有像素变化（PNG/ICO 31 个文件与上一轮交付件逐字节相同），故未重看截图，上一轮 D1 结论继续有效
  C8                 新增代码只在 scripts/gen-app-icon.ps1 内（函数 + 自检），无跨模块 import、无签名变化；「不建」结论不变

非阻塞观察（P3，不影响合并）：
- §1.2 第 9 条与脚本注释写「15 个桌面文件与 12 个 icns 条目逐字节相同」，我复算连 15 个安卓文件也相同（31/31）——表述偏保守，不是错。
- 排序自检比较的是内存里的 payload 与重写后读回的 payload；它能挡字段顺序/长度/条目数这类序列化错误（上面两条变异已证），挡不住「写盘前就地改坏 payload」——当前代码里没有这种写法，记一句备查。
- macOS 打包仍未验（§1.7 第 2 条的前提，排序后只验了容器结构）——既有前提，不是本轮新增。

---

## §4 修复记录

### 4.1 第 1 轮回应（2026-12-13T10:4x）

| # | 判定 | 改了什么 | 钉住它的证据 |
|---|---|---|---|
| F1(P1) | 成立，按「不改验收口径」修 | 第 4 条**恢复成用户批准的原话**（31 个文件与交付件一致，整文件比），不再有任何补充判定；让这条成立的工作放进生成器：拷贝前把 icon.icns 的容器条目按类型名排序，并自检（重写后重新解析、条目数与内容必须与排序前一致）。§1.7 第 4 条的判定方式与拍板栏保持 2026-12-13T10:2x 不动 | 两次独立生成（.dsh-tmp/app-icon/can5、can6）32/32 文件字节相同、icns 相同；装回原位后与重生成比对「31 个文件，不一致 0 个」；icon.icns 仍 34,567 B、12 条目、Pillow 可解析出 10 档图像尺寸 |
| F2(P2) | 成立 | 删掉 width/height 归一那两行与那句注释；事实写进 1.2 第 9 条（声明 128 不影响输出，实测删掉后逐字节相同）；脚本注释改成只讲换 fill | 1.2 第 9 条；README「脚本做的事」同步删掉该步 |
| F3(P2) | 成立 | §2.4 增加「差值的两个口径」表：A 白底 RGB（1.7 第 5 条采用）与 B RGBA 直比，两列都给出 256/48/16 的值与「>8」占比，并给出墨迹覆盖率；§2.8 第 5 条标明朝的是口径 A | §2.4 表；复算脚本 .dsh-tmp/app-icon/tools/compare2.py |
| F4(P3) | 接受，不改文件 | 交付消息里直接给 16/24/32 的真实像素路径与说明；README 已写「过程证据随 worktree 消失，长期留存靠重跑脚本」 | 交付报告正文 |
| F5(P3) | 已由审核者处理 | 无动作 | §3.1 |

**F1 的返工过程（如实记）**：排序实现第一版把「长度」写在「类型」前面，Pillow 打不开该文件；第二版自检里 `Read-BeUInt32 $check 4 -ne $out.Count` 被 PowerShell 当成三个位置参数，自检误报长度不符。两次都是先跑起来才暴露，靠「写完自检 + 用 Pillow 反读」抓到并修掉；现在的版本连跑两次产物逐字节相同，且自检通过。

**修复后重跑**：§2.8 七条全部重跑（不是只跑改动的几条），结果见 §2.8；`check-alignment.ps1 --verify-refs --design-lock` 仍 exit 0。

---

## §5 收尾

- 闸口记录：G0 建档（`4b3ae94`）→ G1 闸门 exit 0 → 设计方向由用户直接给源图 `ocr.svg`（三版手绘稿被否）→ 实现 → 审查 2 轮（第 1 轮需修：擅自放宽「可复现」口径 → 第 2 轮可合并，P0/P1/P2/P3 全 0）。
- 裁定：
  1. 用户 2026-12-13T10:2x 给定源图并批准两项物流决策：**S1 不做自适应图标**、**S2 源图放 `.docs/design/app-icon/icon.svg`（进 git）**。
  2. 用户 2026-12-13T10:3x「接受，原色就行」——接受 16 px 下「A」内孔消失，墨色用源色 `#107CEE`。
  3. 审核曾判「第 4 条验收被 owner 擅自改成 icns 按条目比」，owner 未改口径而是改实现（icns 条目排序 + 自检），使原口径成立。
- 合并：`e9ec5db`（`--no-ff`），`Review: icon-reviewer@2026-12-13T10:27+08:00`。
- 合并后主干门禁：`npx tsc --noEmit` exit 0；`npm test` 34 files / 236 passed；构建与 Rust 门禁本支无相关改动，主干沿用现有绿。
- 合并后必做的一步（已执行）：主干根跑 `.scriptsgen-app-icon.ps1 -Install` → 桌面 16 个、安卓 15 个图标已装回原位（`src-tauri/icons/` 与 `res/mipmap-*/`，两者仍被 gitignore）。**换机器 / 新克隆必须重跑这一步，否则还是 Tauri 默认图标。**
- 验收：7/7 达成（§2.8）。
- 清理：worktree `git status --porcelain` 为空 → `git worktree remove` → `git branch -d`。
- 遗留：
  1. **macOS 打包未验**（本机无 macOS，icns 只验容器结构与条目）。
  2. 方形 `ic_launcher.png` 被套圆形蒙版时四角尖端约 2.4% 越界；圆蒙版场景由 `ic_launcher_round.png` 承担。
  3. 16 px 下「A」内孔消失（用户已接受），若将来要小尺寸专用几何，另开任务。
