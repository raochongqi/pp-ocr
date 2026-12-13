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

外观：待批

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
7. 三个变体各自跑 `npx tauri icon` 后的实测（512 px `icon.png`，不透明 / 白 / 蓝像素占比）：A 97.85 / 73.12 / 24.66；B 95.83 / 73.64 / 22.12；C 97.86 / 70.27 / 24.66；现状（无底板）不透明 24.15%，只有字形。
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
| 1 | 图标带圆角白底：512 px 生成物的左边中点是不透明白、四角透明 | [→ 用户原话 2026-12-13T22:40] | `python` 读 `icon.png`：`(0,256)` 的 alpha=255 且 RGBA=(255,255,255,255)、`(0,0)` 的 alpha=0 | Pillow 12.3、在 worktree 根、先生成完 | 未拍板 |
| 2 | 圆角半径与白底面积等于选中的设计件：512 px 不透明占比与 `mock.svg` 的渲染差 ≤ 0.3 个百分点，且占用面积反解出的半径与设计件一致（±1 px） | [→ 用户原话 2026-12-13T22:40] | 同一脚本对 `icon.png` 与 Chrome 渲染的 `mock.svg` 各算一次，两行数字相减 | 同上；渲染走 Chrome 无头 | 未拍板 |
| 3 | 字形全部落在白底内：512 px 上「偏蓝且半透明」的像素数为 0 | [→ 用户原话 2026-12-13T22:40] | 同一脚本统计 `b > r+40 且 alpha < 200` 的像素数 → 期望 0（现状为 1509，改前记着当对照） | 同上 | 未拍板 |
| 4 | 16 px 下字形不被白底吃掉：16 px 墨量 ≥ 现状 57.56 的 85%（= 48.93） | [→ 用户原话 2026-12-13T22:40「空荡荡」，小尺寸同样要清楚] | 从 `icon.ico` 取 16 px 条目，合成到白底后算 Σ(1−r/255) → 期望 ≥ 48.93 | Pillow 能解 ICO 的 16 px 条目 | 未拍板 |
| 5 | 深色容器上白底可辨，浅色容器的事实写进 README：白底对 #202020 的对比度 ≥ 3:1，且 README 出现 1.11:1 这行 | [→ 用户原话 2026-12-13T22:40] | `python` 算 WCAG 对比度（四个底色）→ 输出 16.29 / 1.11 / 1.00 / 18.73；`Select-String README -Pattern '1.11:1'` → 命中 | 无 | 未拍板 |
| 6 | 31 个文件齐套、名字与尺寸不变：桌面 16 个与工程引用逐一对应，安卓 15 个尺寸符合密度表，ICO 含 16/24/32/48/64/256，ICNS 首 4 字节为 icns | [→ 用户原话 2026-12-13T10:2x（app-icon 验收第 1–3 条）] | 三条旧命令原样复跑：`Compare-Object` 无差异、bundle.icon 五项 Test-Path 全 True、Pillow 读 ICO 尺寸与 15 行安卓尺寸 | Windows + PowerShell、生成后 | 未拍板 |
| 7 | 生成物可复现：按 README 重跑到临时目录，31 个文件与交付件逐字节相同 | [→ 用户原话 2026-12-13T10:2x（第 4 条）] | `Get-FileHash` 逐文件比 → 「不一致 0 个」 | node_modules 可读、`npx tauri icon` 可用 | 未拍板 |
| 8 | 图标文件仍不进 git：`git status --porcelain` 为空，且 `git check-ignore` 命中 icons 与 mipmap | [→ 用户原话 2026-12-11T23:58] | 两条命令原样跑 | 提交完再跑 | 未拍板 |
| 9 | 设计锁三方一致：任务书 ⇄ `DESIGN.lock` ⇄ 实际文件 | [→ 用户原话 2026-12-13T22:40（外观须由用户批准）] | `pwsh check-alignment.ps1 .docs/tasks/icon-plate.md --verify-refs --design-lock .docs\design\icon-plate\DESIGN.lock` → exit 0 | 用户已挑定并落锁 | 未拍板 |
| 10 | 五档真实像素与四种容器底色的渲染图随交付给出（用户与审核者分别打开看） | [→ 用户原话 2026-12-13T22:40「空荡荡」；app-icon 验收第 5 条] | 文件存在于 `.dsh-tmp/icon-plate/evidence/`：16/24/32/48/256 各一张、#ffffff / #f3f3f3 / #202020 / #121212 各一张 | 生成后 | 未拍板 |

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
- 设计件渲染：`F:/programing/ocr2_wt/icon-plate/.dsh-tmp/icon-plate/evidence/design.png`
- 实现：`F:/programing/ocr2_wt/icon-plate/.dsh-tmp/icon-plate/evidence/after-<state>.png`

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
文档：.docs/tasks/icon-plate.md §0–§5
```
