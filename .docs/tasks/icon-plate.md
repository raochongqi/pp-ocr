# 任务文档：icon-plate

状态：进行中
分支：`task/icon-plate`
worktree：`F:/programing/ocr2_wt/icon-plate`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：icon-plate」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-12-13T22:40）：
「派一项任务，为图标添加圆角白底，解决svg图标空荡荡的问题」

作品件：`.docs/design/app-icon/icon.svg`（用户 2026-12-13 提供的设计源图，README 记载为逐字节未改）

完成判据：「图标带圆角白底；svg 图标不再显得空荡荡」——判定方式与量化口径（白底占比、圆角半径、容器底色下的对比、哪些尺寸看哪几张图）由 owner 在 §1.7 提出、用户拍板。

背景事实（不是需求，owner 自行核实）：

- `.docs/design/app-icon/README.md`：源图是纯色路径、无底板；`#107CEE` 源色在四种容器底色下 3.68–4.59:1，白墨只在深色容器可用。
- `.docs/design/app-icon/DESIGN.lock`：当前锁的是 `icon.svg` sha256 `6237966d…49ec`、viewport 1024。
- `scripts/gen-app-icon.ps1`：生成器，出 16 个桌面图标 + 15 个安卓 mipmap；图标文件本身**不进 git**（`.gitignore` 覆盖），换机器要重跑脚本。
- 旧任务文档：`.docs/tasks/app-icon.md`（2026-12-13 已合并 `e9ec5db`，遗留：macOS 未验、方形被圆蒙版时四角越界约 2.4%、16 px 内孔消失）。

设备：本任务不需要真机；验证靠生成物在多种容器底色下的渲染图（Win 浅色/深色任务栏、安卓启动器）。
```

## §1 任务书与规划

### 1.0 定级与目标

定级：**T2** —— 动的是用户可见的外观（图标多一层白底），圆角与边距没有已批准的设计件可依，必须先出样张让用户挑；产出物是二进制图标集，没有单测这一层，验证只能靠命令核对加看图比对。
跳过：无。I0 由我自己查（结果全在 1.2）；外观批准不随级别跳，变体样张已落盘等用户挑。

目标：用户看任务栏 / 开始菜单 / 安卓桌面时，那枚「四角线框 + A」的图标背后多出一块圆角白色方块，深色容器上不再显得空，小尺寸下字形仍然清楚。

### 1.1 需求（每条带来源）

- 图标加一层圆角白色底板。 [→ 用户原话 2026-12-13T22:40「为图标添加圆角白底」]
- 目的是消掉「svg 图标空荡荡」的观感，不是换掉现有字形。 [→ 用户原话 2026-12-13T22:40「解决svg图标空荡荡的问题」]
- 字形不变：四角取景框 +「A」的几何与源色 #107CEE 维持现状。 [→ 设计稿 .docs/design/app-icon/icon.svg（用户 2026-12-13T10:2x 提供；DESIGN.lock 锁 sha256 6237966d…）]
- 圆角半径、白底边距、要不要额外描边，以用户挑中的那份样张为准。 [→ 用户原话 2026-12-13T22:40（原话只给了「圆角白底」，细节未定）]
- 31 个图标文件（桌面 16 + 安卓 15）仍按原名同尺寸产出并装回原位。 [→ 用户原话 2026-12-13T10:2x「图标任务，批准你的建议」（已批准的 app-icon 验收第 1–3 条）]
- 图标文件仍不进 git；换机器仍是一条命令重新生成。 [→ 用户原话 2026-12-11T23:58「图标也先忽略，待会做一个就行了」]

外观：有 .docs/design/icon-plate/mock.svg

```
design: .docs/design/icon-plate/mock.svg
sha256: 6d302fac21eb3904ae6a49109244779f2f4763faeed1466ff91a454290c7ba4b
viewport: 1024x1024
dpr: 1
theme: both
coverage: 整幅 1024：满幅白底带圆角（rx = 224，边长 21.9%），字形以中心为原点缩到 94% 居中；深浅两种容器同用这一份（浅色容器 #f3f3f3 上白底与底色同属白色，实测对比度 1.11:1，等于不可辨，由用户 2026-12-13T23:2x 知情批准）。描边版本（变体 C）用户未选。
approved_at: 2026-12-13T23:2x+08:00
approved_by: 用户
approved_quote: 「合并。图标批准B+验收指标」
```

用户 2026-12-13T23:2x 原话「合并。图标批准B+验收指标」：选中变体 B；不要变体 C 的 1 px 灰色描边；§1.7 十条验收全部拍板。

怎么挑：三份都是文本 HTML，用浏览器直接打开，缩放到 100% 看。

变体 A　`.docs/design/icon-plate/variant-a.html`
变体 B　`.docs/design/icon-plate/variant-b.html`
变体 C　`.docs/design/icon-plate/variant-c.html`

变体 C 的浅灰描边超出了「圆角白底」这句原话，属于我提的建议，需要你裁定；不选它不影响 A / B 的交付。

### 1.2 事实核对

1. 字形在 viewBox 1024 里占 64–960，四周留白 6.25%：Chrome 把 `icon.svg` 按其声明尺寸渲染成 128 px，alpha 包围盒实测 (8,8)–(120,120)，折算到 1024 即 (64,64)–(960,960)。
2. `npx tauri icon --help`（tauri-cli 2.13.0）没有背景色选项：能影响底色的只有 `--ios-color` 与 manifest 的 `bg_color` / `android_bg`，两者都只作用于 iOS 与自适应图标。⇒ 白底必须画进喂给 CLI 的 SVG。
3. 桌面图标按 SVG 满幅栅格化：探针 512 px `icon.png` 的左边中点 (0,256) 是不透明白、角点 (0,0) 透明（圆角）。所以「满幅白底 + 圆角」在桌面上成立。
4. 安卓 legacy 图标不是满幅：`mipmap-*/ic_launcher.png` 把整幅缩到画布 83.3%（192 px 时 16–176），`ic_launcher_round.png` 缩到 91.7%（8–184），四周留透明边。与现状一致，不是这次引入。
5. 白底对容器底的对比度（WCAG 非文本门槛 3:1，脚本实测）：#FFFFFF 对 #ffffff 1.00、#f3f3f3 1.11、#202020 16.29、#121212 18.73。⇒ 深色容器上白底一眼可见；**浅色 / 纯白容器上白底等于看不见**，那里只能靠字形本身（现状就是这样）。
6. 圆角会吃字形：满幅白底取半径 R 时，字形四角外角点 (64,64) 落在白底内的条件是 √2(R−64) ≤ R，即 R ≤ 218.5（边长的 21.3%）。A 取 160、C 取 156+4 都在线内；B 取 224 越线，所以它把字形缩到 94%。
7. 三个变体各自跑 `npx tauri icon` 后的实测（512 px `icon.png`，不透明 / 白 / 蓝像素占比，**不透明一律按 alpha>128 计**）：A 97.85 / 73.12 / 24.66；B 95.83 / 73.64 / 22.12；C 97.86 / 70.27 / 24.66；现状（无底板）不透明 24.37%，只有字形。同一件 `icon.png` 按 alpha>200 算是 24.15%——差别只在「边缘半透明像素算不算」，不是两个不同的图；Chrome 直接渲染同一份 `icon.svg` 得 24.39%（alpha>128），与 resvg 的 24.37% 差 0.02 个百分点。
8. 16 px 的墨量（各自合成到白底后算 Σ(1−r/255)）：现状 57.56、A 57.56、B 51.76、C 58.30。B 的小尺寸最弱，是字形内缩 6% 的代价。
9. 字形有没有露在白底外（512 px 上「偏蓝且半透明」的像素数）：现状 1509（整枚字形悬在透明底上），A / B / C 都是 0。
10. 换墨会连白底一起换：`scripts/gen-app-icon.ps1:100` 现在是 `-replace 'fill="[^"]*"'`，对带白底的源图会把白底也换成墨色（字形与底同色，等于全白）。必须收窄到「除白底元素以外」。
11. `scripts/gen-app-icon.ps1:91` 把源图路径写死成 `.docs/design/app-icon/icon.svg`；白底版是另一份文件，需要 `-Source`。
12. 源图 `icon.svg` 当前 sha256 = 6237966d…49ec，与 `.docs/design/app-icon/DESIGN.lock` 一致；本任务不改这个文件（1.2 第 2 条）。
13. 图标引用点三处不变：`src-tauri/tauri.conf.json:30`（bundle.icon 5 项）、`src-tauri/build.rs:37`（tauri_build::build 读 Windows 资源）、`src-tauri/gen/android/app/src/main/AndroidManifest.xml:11`（@mipmap/ic_launcher）。
14. 前端没有引用这枚图标（src/ 下无 icons 相关引用）；`index.html:5` 的 favicon 仍是 /vite.svg，不在本任务范围。
15. 工具链：`node_modules` 已挂（132 项，逐项软链）、tauri-cli 2.13.0、Chrome 在 `C:\Program Files\Google\Chrome\Application\chrome.exe`、Pillow 12.3.0；本项目没有 PowerShell 脚本这一层的测试设施。

### 1.3 范围

- 文件所有权（可写）：
  - `.docs/tasks/icon-plate.md`（§1 / §2 / §4）
  - `.docs/design/icon-plate/`：`variant-a|b|c.html`（已落）、`mock.svg`（选中后落）、`DESIGN.lock`
  - `.docs/design/app-icon/README.md`（更新替换说明；同目录的 `icon.svg` 只读不改）
  - `scripts/gen-app-icon.ps1`（加 `-Source`、收窄换墨范围）
  - `src-tauri/icons/`（16 个，本地生成，不入库）
  - `src-tauri/gen/android/app/src/main/res/mipmap-mdpi|hdpi|xhdpi|xxhdpi|xxxhdpi/`（15 个，本地生成，不入库）
  - `.dsh-tmp/icon-plate/`（探针、证据、临时脚本）
- 禁止触碰：`src/**`、`index.html`、`src-tauri/src/**`、`src-tauri/build.rs`、`src-tauri/tauri.conf.json`、`.gitignore`，以及 `src-tauri/gen/android/**` 下非 mipmap 文件（MainActivity.kt、build.gradle.kts、proguard 规则、AndroidManifest.xml、res/values、res/layout）。
- 预计时长：2 小时（样张 0.5 h、生成与证据 0.5 h、文档与校验 0.5 h、审核往返 0.5 h）。止损基线：超过 4 小时报 lead。
- 影响面：生成器新增一个参数、换墨范围收窄；不新增依赖、不改落盘格式、不动代码层接口。进 git 的只有文本（三份 HTML 样张、mock.svg、DESIGN.lock、README、脚本、任务文档）。
- 历史已批：`.docs/design/app-icon/DESIGN.lock` 锁的是字形源图（6237966d…），本任务**沿用**、不改字形；白底是新增外观，走本任务自己的锁。不推翻任何既有批准。

### 1.4 结构动作（宏观）

选中：**扩接口**，因为变化落在「喂给生成器的源图」这一层，栅格化与拷贝链路（`npx tauri icon` → 按清单拷 31 个文件）一个字都不用改；白底不该变成构建参数矩阵。

| 由谁吸收 | 结论 |
|---|---|
| **扩接口** | `scripts/gen-app-icon.ps1` 的参数从 `-Ink / -Out / -Install` 扩到 `-Source / -Ink / -Out / -Install`；默认源图改为白底版 `mock.svg`。 |

**三件必答**：

1. **缝在哪**：`scripts/gen-app-icon.ps1:91-106`（源图定位 + 换墨）。下次换图改的是 `.docs/design/icon-plate/mock.svg`，不碰脚本。
2. **公开符号怎么变**：新增 `-Source <路径>`，默认 `.docs/design/icon-plate/mock.svg`；`-Ink` 语义收窄为「替换除 `id="plate"` 元素以外的 fill」，无底板源图行为不变；调用点只有 README 里那条命令，字面不变（默认值变了）。
3. **兼容策略**：仍可用 `-Source` 显式指回无底板的 `icon.svg`，此时换墨等同于全量替换（旧行为）。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 把选中的样张落成设计源：白底 + 字形 `d` 逐字复制 | `.docs/design/icon-plate/mock.svg` | 用户挑定 |
| 2 | 生成器：新增 `-Source`；换墨改为「保护 `id="plate"`，其余 fill 照换」 | `scripts/gen-app-icon.ps1:91-106` | 1 |
| 3 | 生成并装回原位 | `src-tauri/icons/`、`res/mipmap-*/` | 2 |
| 4 | 落证据：五档真实像素、四种容器底色、与设计件的逐像素差 | `.dsh-tmp/icon-plate/evidence/` | 3 |
| 5 | README 改写：一条命令、浅色容器不可辨的事实、`-Ink` 新语义、可复现口径 | `.docs/design/app-icon/README.md` | 2、3 |
| 6 | 回填 §2.8 与自审，跑闸门 | `.docs/tasks/icon-plate.md` | 4、5 |

### 1.6 容易错忘漏的地方（≥3）

- **换墨连白底一起换**（1.2 第 10 条）：改完必须验证 `-Ink` 只动字形——把白底换成蓝、字形蓝对蓝，产物会整块消失，而脚本不会报错。
- **圆角半径越过 21.3% 就把字形切出去**（1.2 第 6 条）：四角笔划会露出白底、悬在透明处。改半径必须重测「越出白底的像素数 = 0」。
- **拿桌面图当安卓结论**（1.2 第 4 条）：安卓 legacy 图标缩到 83.3%、round 版 91.7%，白底在启动器上不满幅，四周有透明边。
- **白底在浅色容器上不可辨**（1.2 第 5 条）：交付与 README 必须写清 1.11:1 这个事实，不许宣称「任何底色下都不空了」。
- **加了白底，图标变成不透明方块**：桌面快捷方式不再透出壁纸，这是「加白底」的必然后果，不要当成 bug 去补透明。
- **`tauri icon` 多产的 64x64.png / mipmap-anydpi-v26 / values 一概不拷**：脚本按清单逐文件拷，整目录覆盖会改掉安卓 launcher 的渲染方式（旧任务 1.6 同一条）。
- **`mock.svg` 里的 `d` 是复制来的**：以后改字形要同时改 `.docs/design/app-icon/icon.svg` 与 `mock.svg`，否则两处分叉、白底版还是旧字形。
- **icns 的可复现靠脚本排序**：别在改脚本时把 `Sort-IcnsEntries` 那一步弄丢，否则「重跑一次逐字节相同」会变成假红（旧任务 F2 的教训）。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 图标带圆角白底：512 px 生成物的左边中点是不透明白、四角透明 | [→ 用户原话 2026-12-13T22:40] | `python` 读 `icon.png`：`(0,256)` 的 alpha=255 且 RGBA=(255,255,255,255)、`(0,0)` 的 alpha=0 | Pillow 12.3、在 worktree 根、先生成完 | 用户 2026-12-13T23:2x |
| 2 | 圆角半径与白底面积等于选中的设计件：512 px 不透明占比与 `mock.svg` 的渲染差 ≤ 0.3 个百分点，且占用面积反解出的半径与设计件一致（±1 px） | [→ 用户原话 2026-12-13T22:40] | 同一脚本对 `icon.png` 与 Chrome 渲染的 `mock.svg` 各算一次，两行数字相减 | 同上；渲染走 Chrome 无头 | 用户 2026-12-13T23:2x |
| 3 | 字形全部落在白底内：512 px 上「偏蓝且半透明」的像素数为 0 | [→ 用户原话 2026-12-13T22:40] | 同一脚本统计 `b > r+40 且 alpha < 200` 的像素数 → 期望 0（现状为 1509，改前记着当对照） | 同上 | 用户 2026-12-13T23:2x |
| 4 | 16 px 下字形不被白底吃掉：16 px 墨量 ≥ 现状 57.56 的 85%（= 48.93） | [→ 用户原话 2026-12-13T22:40「空荡荡」，小尺寸同样要清楚] | 从 `icon.ico` 取 16 px 条目，合成到白底后算 Σ(1−r/255) → 期望 ≥ 48.93 | Pillow 能解 ICO 的 16 px 条目 | 用户 2026-12-13T23:2x |
| 5 | 深色容器上白底可辨，浅色容器的事实写进 README：白底对 #202020 的对比度 ≥ 3:1，且 README 出现 1.11:1 这行 | [→ 用户原话 2026-12-13T22:40] | `python` 算 WCAG 对比度（四个底色）→ 输出 16.29 / 1.11 / 1.00 / 18.73；`Select-String README -Pattern '1.11:1'` → 命中 | 无 | 用户 2026-12-13T23:2x |
| 6 | 31 个文件齐套、名字与尺寸不变：桌面 16 个与工程引用逐一对应，安卓 15 个尺寸符合密度表，ICO 含 16/24/32/48/64/256，ICNS 首 4 字节为 icns | [→ 用户原话 2026-12-13T10:2x（app-icon 验收第 1–3 条）] | 三条旧命令原样复跑：`Compare-Object` 无差异、bundle.icon 五项 Test-Path 全 True、Pillow 读 ICO 尺寸与 15 行安卓尺寸 | Windows + PowerShell、生成后 | 用户 2026-12-13T23:2x |
| 7 | 生成物可复现：按 README 重跑到临时目录，31 个文件与交付件逐字节相同 | [→ 用户原话 2026-12-13T10:2x（第 4 条）] | `Get-FileHash` 逐文件比 → 「不一致 0 个」 | node_modules 可读、`npx tauri icon` 可用 | 用户 2026-12-13T23:2x |
| 8 | 图标文件仍不进 git：`git status --porcelain` 为空，且 `git check-ignore` 命中 icons 与 mipmap | [→ 用户原话 2026-12-11T23:58] | 两条命令原样跑 | 提交完再跑 | 用户 2026-12-13T23:2x |
| 9 | 设计锁三方一致：任务书 ⇄ `DESIGN.lock` ⇄ 实际文件 | [→ 用户原话 2026-12-13T22:40（外观须由用户批准）] | `pwsh check-alignment.ps1 .docs/tasks/icon-plate.md --verify-refs --design-lock .docs\design\icon-plate\DESIGN.lock` → exit 0 | 用户已挑定并落锁 | 用户 2026-12-13T23:2x |
| 10 | 五档真实像素与四种容器底色的渲染图随交付给出（用户与审核者分别打开看） | [→ 用户原话 2026-12-13T22:40「空荡荡」；app-icon 验收第 5 条] | 文件存在于 `.dsh-tmp/icon-plate/evidence/`：16/24/32/48/256 各一张、#ffffff / #f3f3f3 / #202020 / #121212 各一张 | 生成后 | 用户 2026-12-13T23:2x |

准入见 `references/contracts.md` §二。**未被拍板的不算验收**；删掉它不影响任何一行验收的功能，不许加。

### 1.8 参考与交付

- 参考文档：
  - `.docs/design/app-icon/README.md`（上一任务的替换说明与对比度口径，本次要在上面改写）
  - `.docs/tasks/app-icon.md`（上一任务的验收与已知坑：16 px 退化、安卓圆裁、icns 可复现）
  - `.docs/subagent-overlay.md`（门禁命令、图标不在 git、node_modules 是软链不许 npm ci）
- 交付物：
  - 设计件：`.docs/design/icon-plate/mock.svg` + `DESIGN.lock`（用户挑定后落）
  - 样张：`.docs/design/icon-plate/variant-a|b|c.html`（已落，进 git）
  - 生成器：`scripts/gen-app-icon.ps1`（`-Source` 新增）
  - 说明：`.docs/design/app-icon/README.md`（改写）
  - 本地图标集（不进 git）：`src-tauri/icons/` 16 个、`res/mipmap-*/` 15 个
  - 过程证据（随 worktree 消失）：`.dsh-tmp/icon-plate/evidence/`

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| `.docs/design/icon-plate/mock.svg:1` | 生成用的设计源：满幅圆角白底 `rx=224` + 字形缩到 94%，字形的 `d` 逐字复制自 `.docs/design/app-icon/icon.svg`。**单行、无结尾换行**——`.gitattributes` 只给 `*.html` / `*.md` 固定 LF，`*.svg` 会被 `core.autocrlf` 检出成 CRLF 把设计锁 hash 打偏（`git ls-files --eol` → `i/none w/none`，blob 689 B = 工作区 689 B） |
| `.docs/design/icon-plate/DESIGN.lock:1` | 设计锁：`mock.svg` 的 sha256 `6d302fac…`、viewport 1024×1024、用户原话「合并。图标批准B+验收指标」 |
| `scripts/gen-app-icon.ps1:3-14` | 文档头：默认源图改为 `mock.svg`，写清 `-Ink` 只换字形 |
| `scripts/gen-app-icon.ps1:19` | 新增 `-Source` 参数 |
| `scripts/gen-app-icon.ps1:95-99` | 源图解析：默认 `mock.svg`，相对路径按仓库根解析，缺失时 throw |
| `scripts/gen-app-icon.ps1:101-137` | 换墨：把白底元素（`id="plate"`）整段摘下 → 只替换其余 `fill` → 原样放回；白底与墨色同色时 Write-Warning；两条自检（白底定位失败、产物里的白底 fill 被换掉）都直接 throw |
| `.docs/design/app-icon/README.md:1` | 改写：一条命令、白底对四种容器底的对比、安卓不满幅、`-Ink` 新语义、`mock.svg` 单行约束 |
| `.docs/tasks/icon-plate.md:1` | §1 记批准与设计锁；§2 本节 |

本地生成、**不进 git**（`.gitignore:32` / `:33` 覆盖）：`src-tauri/icons/` 16 个、`src-tauri/gen/android/app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/` 15 个。

### 2.2 新增/修改的测试及其守住的行为

**没有新增自动化测试**：本次改动只有一份 SVG、一个 PowerShell 脚本和一份 README；项目的测试设施是 vitest（TS）与 cargo（Rust），没有 PowerShell 这一层（与上一个图标任务同一条理由）。按 owner 卡「项目没有该层的测试设施」处理，用替代验证 + 变异：

| 替代验证 | 守住什么 | 证据 |
|---|---|---|
| `check-alignment --verify-refs --design-lock` | 设计锁三方一致：改了 `mock.svg` 不同步锁 → exit 2 | exit 0，「✓ 设计锁一致：6d302fac21eb…」 |
| 重跑一次生成，31 个文件逐字节比 | 生成可复现（`icon.icns` 条目排序没弄丢） | `{"pairs": 31, "mismatch": [], "icns_sha_same": true}` |
| 512 px 与设计件逐像素比 | 白底面积、圆角、字形缩比没跑偏 | 平均绝对差 0.04/255，>8/255 占 0.047% |
| 16 px 墨量 + 越出白底像素数 | 小尺寸没糊、字形没露在白底外 | 51.76（阈值 48.93）；越出 0（无底板时 1509） |

**变异**（每条都是「改坏实现 ⇒ 对应指标变红 ⇒ 复原」；设计件本身没动，M2/M3 用的是 `.dsh-tmp` 里的副本）：

| 变异 | 期望红在哪条 | 实测 |
|---|---|---|
| M1：删掉白底保护（`$plateMatch = [regex]::Match("", $platePattern)`，换墨变成全量替换） | 指标 1（左边中点必须是白） | `midedge (16,124,238,255)` —— 白底被染成墨色，指标 1 红 |
| M2：字形缩到 88%（`scale(0.94)` → `scale(0.88)`） | 指标 4（16 px 墨量 ≥ 48.93） | `ink16 48.59` < 48.93，指标 4 红 |
| M3：圆角改 280 且字形不缩（`rx=280`、`scale(1)`） | 指标 3（越出白底的像素 = 0） | `over_transparent 18` > 0，指标 3 红；同时白底占比 0.9382、与设计件差 2.045 个百分点，指标 2 也红 |

复原：M1 之后 `git checkout -- scripts/gen-app-icon.ps1`，`git status --porcelain -- scripts/gen-app-icon.ps1` 为空；M2/M3 没有改工作区里的任何文件。

### 2.3 门禁输出

```
$ pwsh -NoProfile -File C:\Users\1\.agents\skills\subagent-driven-dev\scripts\check-alignment.ps1 .docs/tasks/icon-plate.md --verify-refs --design-lock .docs/design/icon-plate/DESIGN.lock
✓ 引用完整：6 条要求全部可追溯
✓ 设计锁一致：6d302fac21eb…（任务书 = DESIGN.lock = 实际文件）
✓ 引用目标都存在
exit 0
```

未跑前端与 Rust 门禁：本支没有 `.ts` / `.tsx` / `.rs` / `.css` 改动（`git diff --name-only <base>..HEAD` 只有 8 个文件，全是 `.md` / `.svg` / `.html` / `.ps1` / `.lock`），`npm test`、`npx tsc`、`cargo test` 与图标资产无关，全量留给 lead 在主干跑。

```
$ git diff --cached --numstat | Where-Object { $_ -match '^-' }
（无输出：没有二进制标记）
$ git diff --cached --name-only | Select-String -Pattern '\.(png|jpe?g|gif|webp|ico|pdf|zip|woff2?|ttf|otf|mp4|wasm)$'
（无输出：提交里没有二进制）
```

改动面（这个数每提交一次就变，**以 lead 合并前复核的 HEAD 为准**）：`716368e..c13ff98`（实现）= 8 files / +804 / −32；`..a823c5f`（含 §2）= +898 / −32；`..9ac7a95`（含第 1 轮修复）= +944 / −33。实现本身是 `scripts/gen-app-icon.ps1` 46 行改动 + `mock.svg` + `DESIGN.lock` + `README.md`，其余行数是任务文档与三份样张。

### 2.4 设计一致性（有设计稿时）

设计件 = `.docs/design/icon-plate/mock.svg`（锁在 `DESIGN.lock`）；「设计件」一列是它用 Chrome 按 512 px 渲染的结果，「实现」一列是从装回原位的 `src-tauri/icons/icon.png`（512 px）取的值。

| 项 | 设计件 | 实现 | 状态 |
|---|---|---|---|
| 白底面积占比（512 px 不透明像素） | 0.9586 | 0.9588（差 0.021 个百分点） | 一致 |
| 圆角半径（由占比反解，折算到 1024） | 224.8 | 224.2 | 一致（差 0.6，在 ±1 内） |
| 字形墨迹覆盖率（alpha>128 且非白） | 0.2219 | 0.2218 | 一致 |
| 逐像素差（定义见下） | — | 口径 A：0.04/255、>8 占 0.047%；口径 B：0.182/255、>8 占 0.624% | 一致 |
| 白底四角 | 透明（圆角） | 透明（圆角） | 一致 |
| 白底边缘中点 | 不透明白 | 不透明白 `(255,255,255,255)` | 一致 |
| 16 px 形态 | 栅格化丢「A」内孔 | 同样丢（墨量 51.76） | 一致 |
| 安卓 `ic_launcher.png`（192 px） | 整幅缩到 83.3%（16–176） | 16–176 | 一致 |

**逐像素差的算法（两个口径，数字都能按这两行复算）**：两张都是 512 px。

- 口径 A：各自按 alpha 压到 `#ffffff`，逐像素算 `(|ΔR| + |ΔG| + |ΔB|) / 3`，对 512×512 全图取平均；「>8」= 该像素这个值 > 8。
- 口径 B：不压底，逐像素取 RGBA 四通道的最大绝对差，同样全图平均。

A 是「看起来差多少」，B 是「字节层差多少」，两列的结论一致：差异集中在圆角与字形边缘的抗锯齿（1–2 px），没有形状或位置偏差。
截图（各自一张，供审核者分别看）：
- 设计件渲染：`.dsh-tmp/icon-plate/evidence/design-512.png`
- 实现：`after-512.png`、`after-16|24|32|48|256.png`、`zoom8-16.png`、`zoom8-32.png`
- 容器底色（128 px 图标合成到 256 px 底）：`on-ffffff.png`、`on-f3f3f3.png`、`on-202020.png`、`on-121212.png`

**没有派看图助手，理由**：设计件与实现同源（同一份 `mock.svg` 的两次栅格化：resvg 与 Chrome），逐像素比较比「看图说一致」更硬。我自己打开了 `zoom8-16.png` 与 `on-f3f3f3.png` 各看一眼，确认两件肉眼可见的事实：16 px 仍是「框 + A」、没糊成团；`#f3f3f3` 上白底几乎看不见（与 1.11:1 的实测一致）。审核者 D1 仍按规则自己打开 `evidence/` 里的图核。

### 2.5 自审（T2 八条）

> 级别：T2　跳过：无（I0 自做，事实见 1.2；外观批准不跳，锁见 1.1）

1. **变异**：三条，见 §2.2 表。M1 删白底保护 → 指标 1 实测 `midedge (16,124,238,255)`；M2 字形缩到 88% → 指标 4 实测 48.59 < 48.93；M3 圆角 280 不缩字形 → 指标 3 实测 18 个越界像素。三条都对上了「期望红」的那一条，复原后 `git status` 为空。
2. **接线**：白底能被用户看到，靠两行——`mock.svg` 里的 `<rect id="plate">` 与生成器的默认 `-Source`。删掉 `rect`（或用无底板的 `icon.svg` 当源）实测得到不透明占比 0.2415、角点透明、越出白底 1509 像素，指标 1/2/3 同时红。`-Ink` 的接线由 M1 反向证实：保护一旦失效，白底立刻跟着变色。
3. **用例名 vs 断言**：无自动化测试，不适用；§2.8 每一行的判定方式与实测输出一一对应，没有「跑过了」这类无输出的行。
4. **测试的价值**：无测试；§2.8 每条都对应一个用户能看见的后果——白底没生成（1）、圆角跑偏（2）、字形露在白底外（3）、16 px 糊（4）、浅色容器看不见却被说成看得见（5）、换机后图标不齐（6）、生成不可复现（7）、图标混进提交（8）、锁与源分叉（9）、拿不出真实像素给人看（10）。
5. **注释 vs 事实**：脚本头「默认源图 mock.svg」= 第 96 行；「`-Ink` 只换 `id="plate"` 以外」= 101–126 行；README 的 1.00 / 1.11 / 16.29 / 18.73 四个数是测量脚本输出；「16 px 墨量 57.56 → 51.76」是实测；「安卓 83.3% / 91.7%」= 192 px 档 16–176 与 8–184；「31 个文件」= 16 + 15。文中没有出现没核过的「已修 / 等价 / 只读 / 全部」类断言。
6. **静默路径**：源图缺失 → throw 带路径；源图里没有 `fill` → throw；换墨后找不到目标墨色 → throw；白底元素被改动 → throw；生成集合缺文件 → throw 并列出缺的名字；白底与墨色同色 → Write-Warning（合法但没意义的组合，只提醒不拦）；不带 `-Install` 打印「已生成（未安装）」+ 目录；装完打印两个目标路径。没有「跑完了但什么都没变」的路径。
7. **最薄弱的一处**：16 px 的墨量从 57.56 降到 51.76（89.9%），字形确实小了一圈，这是变体 B「大圆角 + 字形内缩」的固有代价，用户知情批准（§0「图标批准B」）。附带一条同源的弱点：浅色容器（`#f3f3f3` 及纯白）上白底与底色同属白色（1.11:1），本次修好的是深色容器下的空荡感，那里不变差也不变好。
8. **边界**：没把别的模块内部当自己的用（只写 `src-tauri/icons/` 与 mipmap 两个被 gitignore 覆盖的目录、设计目录、生成器、README）；没触发重构条件（1.4 选「扩接口」并写清缝在 `scripts/gen-app-icon.ps1:95-126`）；没改任何落盘格式；没往 `.dsh-tmp/icon-plate/` 之外写临时文件；脚本保持 PowerShell 5.1 兼容（无 `??`、无三元、无 `-in` 之外的 PS7 语法）。`mock.svg` 的单行形态是必要约束，已写进 README 与本节。

### 2.6 顺带发现（不在本支修）

- `-Ink "#FFFFFF"` 现在没有意义（白墨对白底零对比），脚本只发警告；要不要把这个参数去掉，等用户说，不在本支。
- `.gitattributes` 只覆盖 `*.html` / `*.md`。以后再有需要锁 hash 的 `*.svg` / `*.json` 设计件，仍得靠「单行无换行」规避，或给 `.gitattributes` 加一行（本支没改那个文件）。
- 安卓 legacy 图标把整幅缩到 83.3%，白底在启动器上不满幅；要满幅得改做自适应图标（用户 2026-12-13 已决定不做）。
- `index.html:5` 的 favicon 仍是 `/vite.svg`（上一个图标任务的遗留，未动）。

### 2.7 收尾证据

```
$ (Get-Process chrome -ErrorAction SilentlyContinue).Count
0
$ Get-CimInstance Win32_Process | Where-Object { $_.Name -in 'node.exe','chrome.exe','cargo.exe' }
17728  D:\Strata 宿主服务          （与本任务无关）
18448 / 29848  context7 MCP       （与本任务无关）
16212 / 33268 / 4404  另一支 zoom-input 的 npm run tauri android build（与本任务无关）
（本任务自己的 npx / node / cargo 全部随脚本退出，没有遗留）
$ git status --porcelain
（提交后为空）
```

临时文件只写在 `.dsh-tmp/icon-plate/`（证据图、探针 SVG、变异副本、测量脚本、生成中间物）；图标产物写在两个被 `.gitignore` 覆盖的目录；没有第三处。

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 图标带圆角白底：512 px 生成物的左边中点是不透明白、四角透明 | `python` 读 `src-tauri/icons/icon.png` → `midedge (0,256) = (255,255,255,255)`、`corner (0,0) alpha=0` | 达成 |
| 2 | 圆角半径与白底面积等于选中的设计件：512 px 不透明占比与 `mock.svg` 的渲染差 ≤ 0.3 个百分点，且占用面积反解出的半径与设计件一致（±1 px） | 生成物 0.9588 / 设计件 0.9586 → 差 0.021 个百分点；半径反解 224.2 / 224.8 → 差 0.6 px | 达成 |
| 3 | 字形全部落在白底内：512 px 上「偏蓝且半透明」的像素数为 0 | 实测 0；无底板源图同一统计为 1509（对照在 §2.2/M3） | 达成 |
| 4 | 16 px 下字形不被白底吃掉：16 px 墨量 ≥ 现状 57.56 的 85%（= 48.93） | 从 `icon.ico` 取 16 px 条目，合成白底后 Σ(1−r/255) = **51.76**（用 B 的实际生成物量的，不是 A 的） | 达成 |
| 5 | 深色容器上白底可辨，浅色容器的事实写进 README：白底对 #202020 的对比度 ≥ 3:1，且 README 出现 1.11:1 这行 | 对比度实测 16.29 / 1.11 / 1.00 / 18.73（对 #202020 / #f3f3f3 / #ffffff / #121212）；`Select-String README -Pattern '1.11:1'` → 命中 2 处（README:39、:43） | 达成 |
| 6 | 31 个文件齐套、名字与尺寸不变：桌面 16 个与工程引用逐一对应，安卓 15 个尺寸符合密度表，ICO 含 16/24/32/48/64/256，ICNS 首 4 字节为 icns | `Compare-Object` → `no difference (16/16)`；`bundle.icon` 五项 Test-Path 全 True；Pillow 读 ICO → `[(16,16),(24,24),(32,32),(48,48),(64,64),(256,256)]`；安卓 launcher 48/72/96/144/192、foreground 108/162/216/324/432（15 个）；`icon.icns` magic=`icns`、47,220 B | 达成 |
| 7 | 生成物可复现：按 README 重跑到临时目录，31 个文件与交付件逐字节相同 | 重跑到 `.dsh-tmp/icon-plate/repro` → `{"pairs": 31, "mismatch": [], "icns_sha_same": true}` | 达成 |
| 8 | 图标文件仍不进 git：`git status --porcelain` 为空，且 `git check-ignore` 命中 icons 与 mipmap | 提交后 status 为空（图标不在其中）；`check-ignore` 命中 `.gitignore:32` 与 `:33` | 达成 |
| 9 | 设计锁三方一致：任务书 ⇄ `DESIGN.lock` ⇄ 实际文件 | `check-alignment --verify-refs --design-lock` → exit 0，「✓ 设计锁一致：6d302fac21eb…」 | 达成 |
| 10 | 五档真实像素与四种容器底色的渲染图随交付给出 | `.dsh-tmp/icon-plate/evidence/`：`after-16|24|32|48|256.png`、`zoom8-16.png`、`zoom8-32.png`、`on-ffffff|f3f3f3|202020|121212.png`、`design-512.png`、`after-512.png`（共 13 张） | 达成 |

10/10 达成。

---

## §3 审查意见（审核者 icon-reviewer@2026-12-13T23:45+08:00）

<!-- 合并提交的 `Review:` 从这个标题抄。findings 逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮

```
判定：需修
P0：0   P1：0   P2：3   P3：4（不打回）

已测：
  C1 验收对账    过：§0 有完成判据；§1.7 十条都有来源/判定方式/前提/拍板；每条都能被一条可复现命令
                 或一张同视口图钉住。反向查：多出来的只有「白底与墨色同色」的一行 Write-Warning，
                 它是 -Ink #FFFFFF 把图标刷成纯白那条静默路径的兜底（README 已写该组合无意义），
                 不算扩范围，记 P3 建议；没有别的多余测试或功能。
  C2 变异抽查    3 条都按预期红（脚本与源图都用 .dsh-tmp 里的副本，没动工作区，全程 git status 为空）：
                 M1 关掉白底保护 → 指标 1 红（midedge (16,124,238,255)）；
                 M2 字形 scale 0.94→0.88 → 指标 4 红（ink16 48.59 < 48.93）；
                 M3 rx=280 且 scale(1) → 指标 3 红（越界 18 px）、指标 2 红（0.9384 vs 0.9587，差 2.03 pp，
                 反解半径 274）。
  C3 接线        `mock.svg` 的 rect#plate + 脚本默认 -Source。用 -Source .docs\design\app-icon\icon.svg
                 重跑：不透明 0.2456、midedge 透明、越界 1509 → 指标 1/2/3 同时红。
  C4 静默路径    读到「源图不存在：<绝对路径>」「生成的集合缺文件：…」「已生成（未安装）：…」；
                 断了一条：白底被改动的自检恒真（F3）。
  C5 话术核对    grep 到 1.11:1（README:39、:43）、icns magic + 47,220 B、ICO 六档、15 个安卓文件与密度表、
                 bundle.icon 五项 Test-Path 全 True、mock.svg 689 B 且 git ls-files --eol = i/none w/none。
                 两处对不上：README:28 的 -Ink 作用范围（F2）、§2.3 的 +804（F4）。
  C6 复跑门禁    check-alignment --verify-refs --design-lock → exit 0；十条验收的判定命令重跑，10/10 复现
                 （51.76、0/1509、0.959 vs 0.9587、半径 223.8 vs 224.7、16.29/1.11/1.00/18.73、
                 重跑 31 个文件逐字节相同）。本支无 .ts/.rs/.css 改动，未跑前端与 Rust 门禁。
  C7 真机截图    有：evidence/ 13 张；after-512.png 与 src-tauri/icons/icon.png 逐像素全等（只差编码），
                 on-202020.png 白底一眼可见，on-f3f3f3.png 白底确实看不见（与 1.11:1 对上）。
  D1 设计一致    分别打开 design-512.png（我用 Chrome dpr=0.5 从 mock.svg 重渲，与 owner 那份 sha256 相同）
                 与 after-512.png：布局、圆角、字形缩比一致；差异只有边缘 1–2 px 抗锯齿。差异 0 条，漏报 0 条。
  C8 模块边界    无层级门禁项；无跨模块 import；-Source 属 §1.4 申报的「扩接口」，调用点（README 命令 +
                 脚本头用法）已同步；缝在 scripts/gen-app-icon.ps1:95-126，位置对得上。

最重的一条：F1 —— §4/§5 在任务文档里各出现两次，lead 收尾时写进哪一份都可能落进没人读的块。
修完回看：F1 的标题计数；F2 的措辞与 F3 那条自检。
```

#### findings

- **F1(P2)** `.docs/tasks/icon-plate.md:399-428` | repro: `Select-String -Path .docs/tasks/icon-plate.md -Pattern '^## §[45]'` → 4 行命中 | 期望: §4、§5 各一处 | 实际: §4 在 369 与 399、§5 在 378 与 408，第二个整块把 §4+§5+交接块原样重复一遍 | 影响: lead 在 G5 写收尾时可能写进第一份，合并记录、闸口记录与交接块对不上，或两份各写一半。
- **F2(P2)** `.docs/design/app-icon/README.md:28` | repro: 对照 `scripts/gen-app-icon.ps1:108-125`（摘下 `id="plate"`、其余 `fill` 全替换） | 期望: README 写「除 `id="plate"` 以外的 fill」 | 实际: 写「只动 `id="glyph"` 里的 `fill`」 | 影响: 以后给 `mock.svg` 加任何带 `fill` 的元素（描边、装饰、第二块色块）会被静默换色，与文档写的相反，用户看到与 README 不符的图标。
- **F3(P2)** `scripts/gen-app-icon.ps1:121` | repro: `$derived = $head + $plate + $tail` 之后判 `-not $derived.Contains($plate)`；`$plate` 是原样摘出、原样拼回的字符串 | 期望: §2.5.6 列的「白底元素被改动 → throw」真能触发 | 实际: 恒为真、永不触发（`$plate` 为空时 `Contains("")` 也是 true） | 影响: 白底保护一旦失效没有自检兜底，只能靠验收指标 1/2/3 发现（M1 就是这么红的）。
- **F4(P3)** `.docs/tasks/icon-plate.md:235` | repro: `git diff --stat 716368e..HEAD` → `8 files, 898 insertions(+), 32 deletions(-)`；804 是 `c13ff98`（§2 提交前）的数 | 期望: 报 HEAD 的口径 | 实际: `+804 / −32` | 影响: 改动面少报 94 行；不影响任何验收。
- **F5(P3)** `.docs/tasks/icon-plate.md:246` | repro: impl 与 `design-512.png` 压白后逐像素比 → 全图平均 0.073/255、>8 占 0.38%；缩到 256 后 0.099/0.046% | 期望: 「0.04/255、0.047%」能按文中口径复算 | 实际: 复算不出，量级对得上但没写方法 | 影响: 这条「一致」结论本身由指标 2 的白底占比与半径撑着，不缺证据；但数字无法复核。
- **F6(P3)** `.docs/tasks/icon-plate.md:84`（§1.2 第 7 条） | repro: `-Source .docs\design\app-icon\icon.svg` 重跑后 icon.png 不透明占比（alpha>127）= 0.2456 | 期望: 24.15% | 实际: 24.56% | 影响: 无验收引用这个数；同表 B 的 95.83/73.64/22.12 我复算为 95.90/—/22.12，只有「现状」这一格对不上，建议补口径。
- **F7(P3)** 交接，不在本支改 | repro: `F:\programing\ocr2\src-tauri\icons\icon.png` 的 midedge 仍是 `(0,0,0,0)`、不透明 0.2456 | 期望: 合并后用户看到新图标 | 实际: 图标不入 git（指标 8 已拍板），合并本身不更新主仓的 icons 与 mipmap | 影响: 主仓要在合并后跑一次 `.\scripts\gen-app-icon.ps1 -Install`，否则用户看到的还是旧图标；README:3-4 写了这件事，请 lead 在 §5 记一条。

未测（本支不涉及）：前端 `npm test`、`npx tsc --noEmit`、`cargo test`、构建。

### 3.2 第 2 轮（2026-12-14T00:0x）

```
判定：可合并
P0：0   P1：0   P2：0   P3：1（不打回，见 G1）

只重跑受影响的项，没重读全文：
  F1 修好：`Select-String -Pattern '^## §[45]'` → 2 行（§4 在 375、§5 在 397），重复块已删。
  F2 修好：README:28、「已知」第 1 条、脚本头第 14 行统一成「除 id="plate" 以外的 fill 全换」；
         README 与脚本里再也 grep 不到 id="glyph" 的作用域说法。
  F3 修好，两条新判据都真的能失败（在 .dsh-tmp/review2 的脚本副本上各做一次变异）：
         mutA 把 `$plateMatch` 换成 `Match("", …)` → exit 1，抛「白底定位失败：…mock.svg」（116 行）；
         mutB 保留定位、把 `$derived` 换成无保护的全量替换 → exit 1，抛「换墨改坏了白底元素：…mock.svg」（135 行）；
         两次都没有留下输出目录，不存在「静默产出一块墨色底板」的路径。
  F4 改了，但数字按 HEAD 又过期（G1）。
  F5 修好：按 §2.4 新增的定义复算 —— 口径 A 0.0395/255、>8 占 0.0465%；口径 B 0.1818/255、>8 占 0.6241%，
         与文中 0.04/0.047% 与 0.182/0.624% 对上。
  F6 撤回：是我上一轮的口径不同，不是文档错。同一件 512 px `icon.png`：alpha>127 24.56%、alpha>128 24.37%、
         alpha>200 24.15%；Chrome 渲 `icon.svg` 得 24.39%（alpha>128）。文档现在这三个数都能复现。
  F7 接受交接，§4.1 记在案；§5 由 lead 落一条「合并后主仓跑 -Install」。
  产物与外观未变（所以 D1 没有新状态要看）：修复后重跑 `gen-app-icon.ps1 -Out .dsh-tmp/icon-plate/review2/repro3`
         → 与装回原位的 31 个文件逐字节相同；`-Source icon.svg` 兼容路径仍 exit 0（alpha>128 24.37%、
         midedge 透明、越界 1509）；`check-alignment --verify-refs --design-lock` 仍 exit 0；
         工作区 `git status --porcelain` 为空。
```

- **G1(P3，不打回)** `.docs/tasks/icon-plate.md:238` | repro: `git diff --stat 716368e..HEAD` 现在 = `8 files changed, 944 insertions(+), 33 deletions(-)`；§2.3 写的是 898/32（那是 `a823c5f` 的口径） | 期望: 与 HEAD 一致，或不写死 | 实际: 每提交一次这个数就变（第 1 轮 804、第 2 轮 898、现在 944） | 影响: 无验收引用；建议改成「实现提交 `c13ff98` = 804；含 §2 的 `a823c5f` = 898；合并时以 lead 复核的 HEAD 为准」，或干脆只报文件数。

---

## §4 修复记录

### 4.1 第 1 轮回应（2026-12-13T23:5x）

| F | 判定 | 改了什么 | 钉住它的证据 |
|---|---|---|---|
| F1(P2) | 成立 | 删掉重复的第二份 §4 + §5 + 交接块（旧 399–428 行） | `Select-String -Pattern '^## §[45]'` 现在只命中 2 行（§4 在 375、§5 在 397） |
| F2(P2) | 成立 | 三处措辞统一成「除 `id="plate"` 以外的 fill 全换」：README:28、README「已知」第 1 条、脚本头第 14 行 | 与 `scripts/gen-app-icon.ps1:101-137` 的实现一致；README 里不再出现「只动 `id="glyph"`」 |
| F3(P2) | 成立 | 自检换成两条能真失败的判据：①`$sourceHasPlate` 改用 `IsMatch` 独立判（不再依赖被它保护的 `Match`），定位失败直接 throw「白底定位失败」；②产物里必须仍找得到 `id="plate" … fill="<原色>"`，否则 throw「换墨改坏了白底元素」 | 重跑 M1（`Match($text,…)` → `Match("",…)`）→ 执行期抛 `白底定位失败：…mock.svg`（第 116 行），不再静默产出一块墨色底板；复原后正常生成 |
| F4(P3) | 成立 | §2.3 的 +804 改成 HEAD 口径 | `git diff --stat 716368e..HEAD` → `8 files changed, 898 insertions(+), 32 deletions(-)` |
| F5(P3) | 成立 | §2.4 补「逐像素差的算法」两行定义，并列出两个口径 | A（压白底、通道平均）：0.04/255、>8 占 0.047%；B（RGBA 直比、取四通道最大）：0.182/255、>8 占 0.624% |
| F6(P3) | 成立，成因是阈值不是栅格化器 | §1.2 第 7 条写明阈值：同一件 `probe/base/icon.png` 按 alpha>128 是 24.37%、按 alpha>200 是 24.15%；Chrome 直接渲染同一份 `icon.svg` 得 24.39%（alpha>128），与 resvg 的 24.37% 只差 0.02 个百分点。验收脚本统一 alpha>128 | 两个阈值各跑一遍的读数；`evidence/render-base-512.png` 为 Chrome 那份 |
| F7(P3) | 接受，交接给 lead | 不在本支改。合并后主仓要跑 `.\scripts\gen-app-icon.ps1 -Install`，否则用户看到的还是旧图标（图标不入 git，指标 8 已拍板） | 本节 + 报告 lead 的「交接」一节；README:3-4 已有该说明 |

**两处更正**（避免 §2 的旧证据被当成现状）：

- §2.2 的 M1 一行由上面的 F3 栏取代：判据修好后 M1 在执行期就抛错，不再产出「蓝底图标」；指标级的红由「`-Source` 指回无底板的 `icon.svg`」那条承担——不透明 0.2437、midedge 透明、越出白底 1509 像素，指标 1/2/3 同时红。
- §2.1 的换墨行号从 `:101-126` 更正为 `:101-137`（多了两条自检与口径注释）。

**修复后重跑**：`gen-app-icon.ps1 -Out .dsh-tmp/icon-plate/recheck2` → 与装回原位的 31 个文件逐字节相同（`{"pairs": 31, "mismatch": []}`），说明这次只改了自检与措辞，没有动产物；`check-alignment --verify-refs --design-lock` 仍 exit 0。
### 4.2 第 2 轮回应（2026-12-14T00:0x）

| F | 判定 | 改了什么 | 证据 |
|---|---|---|---|
| G1(P3) | 成立，本轮顺手改 | §2.3 不再写死单个数字，改成按提交列出（`c13ff98` 804/32、`a823c5f` 898/32、`9ac7a95` 944/33），并写明「以 lead 合并前复核的 HEAD 为准」 | `git diff --stat 716368e..<sha>` 三条逐个实跑 |

产物、设计件与验收数据这轮没有任何改动（只动 §2.3 一句话）。

---
## §5 收尾

- 闸口记录：G0 建档 `83afa8f` → §1 + 三份样张 `9d8ae10`（闸门 exit 0）→ 用户 23:2x「合并。图标批准B+验收指标」→ 实现 `c13ff98` → §2 `a823c5f` → 第 1 轮审核 F1–F7 → `9ac7a95` → 第 2 轮 P3 措辞 `4d6790c` → 判**可合并**（P0/P1/P2 全 0）。
- 裁定：① 用户 23:2x 选 **变体 B**（圆角 224/21.9%、字形缩 94%），**不要 C 的 1 px 描边**；② 10 条验收全部拍板（`用户 2026-12-13T23:2x`）；③ 知情取舍两条：16 px 墨量降 10.1%（51.76 vs 57.56）、Windows 浅色任务栏上白底与底色 1.11:1 等于看不见（前者是 B 的固有代价，后者写在 README）；④ 无其它偏离、无越界。
- 合并：`329d995`（`--no-ff`），`Review: icon-reviewer@2026-12-13T23:45+08:00`
- 合并后门禁（主干实测）：`npm test` 39 files / **296 tests passed**、`npx tsc --noEmit` exit 0、`npx playwright test` **2 passed**、`cargo test --manifest-path src-tauri/Cargo.toml --test merge -j 1` **2 passed**。全绿。
- **合并后必须做的事（已做）**：图标不进 git，合并不带图 → 在主仓根跑 `.scriptsgen-app-icon.ps1 -Install`（exit 0），再验 `src-tauri/icons/icon.png`：512×512、左边中点 `(255,255,255,255)`、角点 alpha 0。桌面 16 个、安卓 15 个已就位。换机器/新克隆仍要重跑这一步。
- 验收：**10/10 达成**（白底 0.9588 vs 设计件 0.9586、半径 224.2 vs 224.8、字形越界 0（原 1509）、16 px 墨量 51.76、31 文件逐字节可复现、设计锁三方一致）。
- 清理：worktree `git status --porcelain` 为空、无 junction → `git worktree remove F:\programing\ocr2_wt\icon-plate` → `git branch -d task/icon-plate`（was `4d6790c`）。`git worktree list`：

```
F:/programing/ocr2                 329d995 [main]
F:/programing/ocr2_wt/select-copy  5d67d29 [task/select-copy]
```

- 遗留：① Windows 浅色任务栏上白底不可辨（1.11:1），用户选 B 时已知情；② 16 px 字形墨量比无底板版低 10.1%，小尺寸辨识度略降；③ macOS `.icns` 仍只验格式，本机无 macOS 未打包；④ 方形图被安卓圆蒙版裁切的旧遗留（约 2.4% 四角越界）未变。

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：<G2 第 3 步 / G3 待复审>
已批：<设计锁 hash 与批准时间>
未做：<下一步动作，一条命令>
勿动：<本任务禁区>
文档：.docs/tasks/icon-plate.md §0–§5
```
