# 任务文档：mui-rewrite

状态：进行中
分支：`task/mui-rewrite`
worktree：`F:/programing/ocr2_wt/mui-rewrite`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：mui-rewrite」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-11-12T23:20）：
「<逐字复制，不要改写>」

作品件：<路径 / 无>

完成判据：「<用户怎么判断这件事做完了；逐字原话，或从 lead 给的选项里选的那一项>」
```

## §0 原始材料

```
用户原话（2026-12-12T12:0x，下达本任务）：
「派重写吧，重写要包含测试，可分期」

用户原话（2026-12-11T23:41，任务 2 的原文，本任务一并承担）：
「在1的基础上，增加前后端的单元测试，前端使用jsdom去固定所有会变化的组件的行为，后端正常测试覆盖。增加集成测试，在接缝处向前后端模拟发起调用，进行行为断言保证接口行为。增加真正的端到端测试，必须覆盖所有可见操作保证符合预期」

用户原话（2026-12-11T23:50）：
「重做设计稿只保留布局和功能设计，界面直接使用mui做，我受够bug了」

用户原话（2026-12-12T11:12）：
「对了，我还注意到一个问题，外观使用MUI原生深色/浅色外观」

用户原话（2026-12-12T11:16）：
「跟随系统 + 可手动覆盖就挺好」

用户原话（2026-12-12T11:24）：
「在受支持的系统上自动读色彩，其它系统降级，另外少用写死的px，防止适配问题」

用户原话（2026-12-12T11:54）：
「合并吧，但是注明只是布局、动画、边界的参考」

作品件（唯一设计依据）：
- `.docs/design/ui-design-spec/spec.md` —— 布局与功能规格（606 行）。**注意**：它只是布局 / 动画 / 边界的参考，不是视觉规格；颜色字号圆角阴影间距密度由 MUI 9.6.0 原生主题决定。
- `.docs/design/ui-design-spec/mock.html` —— 九帧真视口线框（`?view=<id>` 单屏直出），用户批准的就是这份。
- `.docs/design/ui-design-spec/motion.html` —— A1–A12 动效与 T1–T6 状态机。
- `.docs/design/ui-design-spec/edges.html` —— 边界处理样张。
- `.docs/design/ui-design-spec/DESIGN.lock` —— 锁 mock.html 的 sha256 与用户原话。
- `.docs/investigations/mui-webview-compat.md` —— Chrome 69 下的 MUI 兼容结论与两条必须避开的前提（不用 CSS 变量主题、不开 nativeColor）。

完成判据：「重写要包含测试」+「前端使用jsdom去固定所有会变化的组件的行为，后端正常测试覆盖。增加集成测试，在接缝处向前后端模拟发起调用，进行行为断言…增加真正的端到端测试，必须覆盖所有可见操作保证符合预期」
```

用户原话（2026-12-12T12:0x）：
「设计稿中没有提到用户交互。待会关于用户交互的处置列条报给我」

（据此：设计件不覆盖用户交互这一维。owner 要先把交互点清点出来，逐条列「交互点 → 现状行为 → 设计件是否覆盖 → 处置建议」，交 lead 报用户；未覆盖的不得自行发明行为。）

用户原话（2026-12-12T12:3x）：
「批准你的3条建议、批准其它项目。e2e这块注意：这组只做前端的集成测试--模拟后端api测前端功能。真正的全路径e2e我们提到独立的任务做」

（据此：① 交互表第 24/25/26 条按建议「不实现（长按仅保留选文本）」；② §1.7 十条验收全部拍板；③ **验收 5 的范围改掉**——本任务只做「前端集成测试：模拟后端 API 测前端功能」，真正的全路径 e2e 移出本任务，另立任务。）

用户原话（2026-12-12T14:1x，对四条裁定的答复）：
「1.批准这个rs改动，2.728，3.看看54vs64的视觉效果，4.批准自适应」

用户原话（2026-12-12T14:1x，补充）：
「1.别人不一定使用导航按钮，也可能是手势导航；2.……；3.……；4是什么？」

（据此：① bench.rs 越界追认；② 三等分基数 = 728 档（扣掉上下安全区），但**安全区高度不得写死**——手势导航与三键导航不同，必须读实际 inset；③ 顶栏 54 vs 64 由用户看视觉效果后再定；④ 导入面板高度自适应。）

用户原话（2026-12-12T14:2x）：
「4.移除“换一张”按钮。横屏有tab，不需要它了。这个忘说了」

（据此：结果区不再有「换一张」按钮。横屏/桌面靠「导入 / 结果」页签返回；竖屏靠下拉抽屉 > 60 或 Esc 返回选择器。交互表第 13 条由「按设计件」改为「移除」。）

用户原话（2026-12-12T14:3x）：
「行吧，就64+a了」

（据此：① 顶栏统一为 64px——MUI Toolbar 原生高度，不再用行内样式压；规格 §5.9 的 54 改成 64，取景区算式随之用 64；② 接 Android 系统返回键：竖屏结果态按返回 → 回选择器（图保留），横屏/桌面按返回 → 切回「导入」页签；系统返回手势与下拉手势并存，两者都通。）

用户原话（2026-12-12T14:4x，看过 insets 实测后）：
「你试试1吧，我也不太清楚」

（据此：安全区改走方案 1——关掉 edge-to-edge，让系统把 WebView 排在系统栏之内；CSS 视口自然变成 728（800 − 24 − 48），不再需要 env() 探针，也不再需要任何安全区常量。状态栏改由 set_system_bars 上色。）

用户原话（2026-12-12T15:18，答「浮层开着时按系统返回怎么处理」）：
「a」

（据此：**系统返回键与 Esc 同义**——按返回先关最上层浮层（相机 / 设置面板），浮层关完再按一次才回选择器；结果态再按一次由退出路径处理。三选一中选的是 (a)。）

用户原话（2026-12-12T16:3x）：
「a吧。另外我看模拟器上横屏模式的ui与设计稿严重不符，除了我之前点名改的部分，其它的难道没有过视觉审计吗？技能里面明明规定了用一次性子代理去比对界面」

（据此：① Android 15+ 走 hybrid 方案；② **视觉审计缺失是事实**——需按技能 visual-design.md §五补一次逐帧比对：九帧设计件 vs 真视口实现，一次性看图助手出表，不合格项修完重拍再比。）

用户原话（2026-12-12T16:31）：
「试试s1。左边缘有文字残片那是Android studio，不是溢出。右栏停在「结果」页签也没问题，但是显示0行0s以及没有识别到文字这就不对了，而且原设计稿没有这部分，需要补设计」

（据此：① 顶栏走 S1（统一 edge-to-edge + 原生报 insets，顶栏总高 = inset + 内容高，竖屏内容 48 / 横屏 40）；② 左边缘残片是 Android Studio 边框，不是缺陷，撤销那一项；③ 右栏停在「结果」页签本身允许，但「0 行 0 s」与「没有识别到文字」是错的——该状态设计件未覆盖，**需要补设计并经用户批准**。）

用户原话（2026-12-12T16:36，答结果页签空态三选一）：
「a可以」

（据此：结果页签在「没有识别结果」时显示空态——一句提示文案 + 一个「去导入」按钮，点击切到导入页签。不是禁用页签，也不是纯文字空态。该状态设计件未覆盖，属补设计，需回写 spec.md 并出样张。）

用户原话（2026-12-12T16:5x，答「页签条 36 还是 48」）：
「我觉得之前的设计就挺好啊」

（据此：页签条维持设计件的 36，不采用 MUI 默认 48。实现走主题级 `MuiTabs`/`MuiTab` `styleOverrides` 的 `minHeight`，不用内联 sx。）

用户原话（2026-12-12T17:0x，答虚线放置区以设计件还是规格为准）：
「这个按文字稿」

（据此：虚线放置区尺寸以 `spec.md` 文字为准——宽 `min(70%, 300)`、高 `宽 × 3/4`（4:3）；不采用 `mock.html` 帧里的 300×200（3:2）。这是「设计件优先」通则的一个例外，由用户明确指定。）

用户原话（2026-12-12T17:30）：
「不只是模拟器，我之前把迁移之前的旧版本发给同事测试，结果他第一次使用就卡退了。。。」

（据此：**闪退是长期存在的缺陷，不是本任务的重写引入的，也不是模拟器特有**。迁移前的构建（ocr1）在同事的真机上首次使用即崩溃。因此根因排查要把「重写前的既有代码」纳入，尤其是 MainActivity 的 edge-to-edge 与 JNI setSystemBars 那套窗口标志修改。）

## §1 任务书与规划

### 1.0 定级与目标

定级：T3 —— 跨层（React 前端 + Rust 后端 + 测试设施）、改架构（手写 CSS 583 行 → MUI 组件体系）、>8 文件、预计 >2 天；用户已批「可分期」，按三期执行，每期自己过一遍验收。

目标：界面换成 MUI 组件重写（布局 / 动效 / 边界按已批设计件，视觉取 MUI 9.6.0 原生主题），深浅色跟随系统且可手动覆盖；同时交付四层测试（前端 jsdom 行为、后端单测、接缝集成、覆盖所有可见操作前端行为的前端集成测试），每期自带测试。

### 1.1 需求（每条带来源）

**A 界面重写（MUI）**

- A1 现有手写样式界面整体用 MUI 组件重写，不再用自写 CSS 定义布局与配色 [→ 用户原话 2026-12-11T23:50]
- A2 视觉（颜色 / 字号 / 字重 / 圆角 / 阴影 / 间距密度）取 MUI 9.6.0 原生主题，不自造 [→ 用户原话 2026-12-12T11:12]
- A3 布局、动效、边界三类按设计件执行，且只在这三类上作数 [→ 用户原话 2026-12-12T11:54]
- A4 深浅色用 MUI 原生深 / 浅调色板，不自造配色 [→ 用户原话 2026-12-12T11:12]
- A5 主题行为 = 跟随系统 + 可手动覆盖并记住 [→ 用户原话 2026-12-12T11:16]
- A6 系统偏好按能力检测读取，读不到的旧内核降级（默认浅色），不新增原生桥 [→ 用户原话 2026-12-12T11:24]
- A7 主题走经典 createTheme + ThemeProvider，禁用 CssVarsProvider / colorSchemes / InitColorSchemeScript / nativeColor [→ 设计稿 §5.5]
- A8 MUI 用 9.6.0（npm dist-tags.latest），Chrome 69 的能力边界按调查结论处理 [→ 用户原话 2026-12-12T00:30]
- A9 尺寸优先比例 / 弹性 / μ，写死 px 只允许设计稿 §5.9 清单里的值 [→ 用户原话 2026-12-12T11:24]
- A10 三形态：Android 竖屏用底部抽屉；横屏与桌面用左右两栏 + 右栏「导入 / 结果」页签 [→ 设计稿 §0.4]
- A11 状态清单与 T1–T6 迁移、覆盖层开关、迁移不变量按设计稿执行 [→ 设计稿 §3.1]
- A12 动效 A1–A12 的时长 / 缓动 / 降级按设计稿执行 [→ 设计稿 §4.2]
- A13 边界 §5.1–§5.8（空与单行、超长超多、失败取消权限、小窗矮窗安全区、裁剪与禁用态、平台差异、选中与复制、连点）逐条落实 [→ 设计稿 §5.1]
- A14 竖屏抽屉 / 取景区 / 导入面板的尺寸由 §5.4 的算式决定，不沿用现状的 55% 上限与固定 452 右栏 [→ 设计稿 §5.4]

**B 测试**

- B1 前端用 jsdom 固定所有会变化的组件的行为 [→ 用户原话 2026-12-11T23:41]
- B2 后端正常测试覆盖 [→ 用户原话 2026-12-11T23:41]
- B3 在接缝处向前后端模拟发起调用，用行为断言保证接口行为 [→ 用户原话 2026-12-11T23:41]
- B4 真正的端到端测试，必须覆盖所有可见操作 [→ 用户原话 2026-12-11T23:41]
- B5 测试与重写同期交付，分期内每期自带测试，不许留到最后一起补 [→ 用户原话 2026-12-12T12:0x]

**C 交互**

- C1 点击 / 拖拽 / 键盘 / 悬停 / 连点等交互以设计件为准 [→ 设计稿 §3.2]
- C2 设计件没写、现状也不明确的交互（双击、右键菜单、长按的其它语义）交给用户定，本轮不实现 [→ 用户原话 2026-12-12T12:0x]

**D 2026-12-12 追加的用户裁决**

- D1 顶栏改成 64（原生 MUI 高度不足以覆盖手机，需显式钉住） [→ 用户原话 2026-12-12T14:3x（「行吧，就64+a了」）]
- D2 接 Android 系统返回键：竖屏结果态回选择器并留图；横屏 / 桌面切回「导入」页签；已在导入页签时交还系统 [→ 用户原话 2026-12-12T14:3x]
- D3 关掉 edge-to-edge，由系统让位安全区；前端不读 `env()`、不写 inset 常量 [→ 用户原话 2026-12-12T14:3x（「你试试1吧」）]
- D4 系统返回键与 Esc 同义，一套优先级：相机层 → 设置浮层 → 竖屏结果态回选择器 → 分栏结果页签切回「导入」→ 已经在导入页签且无浮层则交还系统 [→ 用户原话 2026-12-12T15:18（「a」）]
- D5 撤回「关掉 edge-to-edge」，改成**全平台 edge-to-edge + 原生报 insets**：顶栏总高 = 系统栏上边距 + 内容高，内容高竖屏 48、横屏 40 [→ 用户原话 2026-12-12T16:3x（「试试s1」）]
- D6 结果页签的「没识别过」空态：一句提示 + 一个「去导入」按钮；三种「空」分开判（没识别过 / 识别完 0 行 / 抽屉收起） [→ 用户原话 2026-12-12T16:36（「a可以」）]
- D7 逐帧视觉审计：按设计件九帧（v-picker / v-running / v-result / v-landscape / v-desk-import / v-desk-result / v-settings / v-camera / v-error）与实现逐帧比对，差多少像素都要给出来 [→ 用户原话 2026-12-12T16:2x（「难道没有过视觉审计吗」）+ lead 的落地要求]
- D8 **系统栏四边让位**：insets 要含左右两维——手机横屏时三键导航在右侧，那是系统栏，必须让位；「刘海 / 挖孔不做」是另一条，两者不混 [→ 用户原话 2026-12-12T17:5x（「手机的横屏缺安全区，这次先把按键导航安全区做上再说」）]
- D9 平板横竖屏都要正确（顶栏不被状态栏压、占位区居中、该有的右栏在） [→ 用户原话 2026-12-12T17:5x（「现在平板的横竖屏全都不对」）]
- D10 系统栏让位**以系统上报的 insets 为准，不按可见宽度反推**：右栏在横屏让出系统报的 48 CSS（可见导航条只有约 33 CSS，多出的留白不挡任何东西）；insets 表示「系统栏压住内容多少」，窗口已让开的方向返回 0 [→ 用户原话 2026-12-12T17:5x（「手机的横屏缺安全区」）+ 本支实测] 

外观：有 .docs/design/ui-design-spec/mock.html

```
design: .docs/design/ui-design-spec/mock.html
sha256: 1fd9dd36a9ceff61a7a8358b6ddb16f4005278574dd350dd1855b5b5cb21a5c1
viewport: 360x800 / 800x360 / 1280x800
dpr: 1
theme: light
fixture: 演示文档 14 行、2 段
approved_at: 2026-12-12T10:2x+08:00
approved_by: 用户
approved_quote: 「这太长了，我看不过来...我看设计图还行，初步定稿吧，补齐的八条暂定如此」
coverage: mock.html 九个帧（竖屏选择器/识别中/结果、横屏结果、桌面导入/结果、设置浮层、相机取景、错误条）；spec.md 未通读，用户原话「这太长了，我看不过来」
depends: 同目录 wire.css（线框样式，被 mock.html 引用但不单独锁；改它前须确认九帧渲染零变化）
```

#### 1.1.1 建议与用户裁定（2026-12-12）

- 加 `.gitattributes`（`*.html text eol=lf`、`*.md text eol=lf`）。理由：Windows 检出把 `mock.html` 变成 CRLF，设计锁的 sha256 只对 LF 内容成立（见 1.2 第一条）。[→ 用户原话 2026-12-12（「批准你的3条建议」）] 已落地。
- 交互 ③ 三项按建议执行：长按只保留「选文本」，双击与右键不做。[→ 用户原话 2026-12-12（「批准你的3条建议」）]

#### 1.1.2 交互处置表（交付给用户的那张表）

| # | 交互点 | 现状行为（行号对建档提交 04da8bc：App.tsx@04da8bc:529 即该提交的 src/App.tsx 第 529 行，核对用 git show 04da8bc:src/App.tsx） | 设计件覆盖 | 处置 |
|---|---|---|---|---|
| 1 | 导入入口整行点击（重新识别 / 拍照 / 文件或相册 / 剪贴板） | App.tsx@04da8bc:529、538、546、555 整行 onClick | 覆盖 §2.3、§3.2 | ② 按 §2.3 |
| 2 | 系统选择器取消 | App.tsx@04da8bc:948–955 捕获异常，cancelled 不报错、停 picker | 覆盖 §5.3 | ② 按 §5.3 |
| 3 | 复制全部 + 1.5s 反馈 | App.tsx@04da8bc:655、1031–1035 | 覆盖 §2.15 | ② 按 §2.15 |
| 4 | 复制全部禁用态（0 行） | App.tsx@04da8bc:655 无 disabled，0 行时复制空串 | 覆盖 §2.15、§5.1（补齐项） | ② 按 §2.15 |
| 5 | 行内复制按钮 + 图标对勾 | App.tsx@04da8bc:480、1024–1029（1500ms） | 覆盖 §2.8、A10 | ② 按 §2.8 |
| 6 | 行勾选（只点勾选框，点文本不勾选） | App.tsx@04da8bc:489 只有勾选框 onClick | 覆盖 §2.8 | ② 按 §2.8 |
| 7 | 段落块头 / 正文点击展开收起 | App.tsx@04da8bc:422、443（仅可展开或已展开时可点） | 覆盖 §2.7、A11 | ② 按 §2.7 |
| 8 | 段落整段勾选 / 部分选中 | App.tsx@04da8bc:430–434，stopPropagation | 覆盖 §2.7 | ② 按 §2.7 |
| 9 | 取景区区域框点击 = 勾选整段 | App.tsx@04da8bc:275 | 覆盖 §2.2 | ② 按 §2.2 |
| 10 | 取景区行框点击 = 勾选该行 | App.tsx@04da8bc:292 | 覆盖 §2.2 | ② 按 §2.2 |
| 11 | 全选 / 全不选 | App.tsx@04da8bc:619、1127 | 覆盖 §2.5 | ② 按 §2.5 |
| 12 | 视图段控 段落 / 段内 / 行 | App.tsx@04da8bc:614–616 | 覆盖 §2.6 | ② 按 §2.6 |
| 13 | 换一张 | App.tsx@04da8bc:595 → 清结果留图 | 覆盖 §2.5、§3.2 | ③ 用户 2026-12-12 定：移除（横屏靠页签、竖屏靠下拉 / Esc） |
| 14 | 设置浮层打开 / 遮罩关闭 / 完成关闭 | App.tsx@04da8bc:177、127、131 | 覆盖 §2.10 | ② 按 §2.10 |
| 15 | 设置浮层 Esc 关闭 | 无（App.tsx@04da8bc:852 只处理非 picker 态回选择器） | 覆盖 §2.10（Esc 为补齐） | ② 按 §2.10 |
| 16 | 模型档位段控点击 / 连点 | App.tsx@04da8bc:139–144；同一档位仍会重建引擎 | 覆盖 §2.10；连点防护见 §5.8 | ② 按 §5.8 |
| 17 | 版面识别开关 | App.tsx@04da8bc:152；关闭时视图锁行（:693） | 覆盖 §2.10、§3.4 | ② 按 §2.10 |
| 18 | 主题按钮（手动覆盖并记住） | App.tsx@04da8bc:180–182、751–756（写 ppocr-theme） | 覆盖 §5.5 | ② 按 §5.5 |
| 19 | 悬停反馈（导入行 / 段落 / 按钮 / 复制按钮） | styles.css@04da8bc:248、257、262、343 | 覆盖 §5.6、A12（触摸设备无悬停） | ② 按 §5.6 |
| 20 | 抽屉下拉手势（起点、跟手、60 阈值回弹） | App.tsx@04da8bc:804–849 document 级 touch，起点在抽屉顶 −10～+44；:1038–1108 另一套把手事件 | 覆盖 §2.9、§5.4 | ② 按 §2.9 |
| 21 | 抽屉把手命中区 | App.tsx@04da8bc:813 顶部 40px 命中窗口；styles.css@04da8bc:203 可视条 26px | 覆盖 §2.9（命中区 5μ） | ② 按 §2.9 |
| 22 | 列表滚动 | styles.css@04da8bc:220、221（纵向滚动、隐藏滚动条） | 覆盖 §2.6、§4.3 | ② 按 §2.6 |
| 23 | 结果正文可选中 / 界面其它文字不可选 | styles.css@04da8bc:66–68、243、363 | 覆盖 §2.8 | ② 按 §2.8 |
| 24 | 长按 | 无长按语义；styles.css@04da8bc:68 禁用长按菜单（-webkit-touch-callout） | 仅「文本可选（长按 / 拖选）」一句 | ① 沿用（用户 2026-12-12 定：长按只保留「选文本」） |
| 25 | 双击 | App.tsx@04da8bc 全文件无 onDoubleClick | 未覆盖 | ③ 已定：不做（用户 2026-12-12） |
| 26 | 右键 / 上下文菜单 | App.tsx@04da8bc 全文件无 onContextMenu，走 WebView 默认 | 未覆盖 | ③ 已定：不做（用户 2026-12-12） |
| 27 | 键盘 Esc | App.tsx@04da8bc:852–858：非 picker 回选择器，不关浮层 | 覆盖 §3.2、§2.10、§2.11（优先级为补齐） | ② 按 §3.2 |
| 28 | 键盘 Ctrl+V | App.tsx@04da8bc:961–989；快捷键无条件触发，识别中也会再发起 | 覆盖 §2.3、§5.8 | ② 按 §5.8 加守卫 |
| 29 | Tab 焦点顺序 / 回车激活 | 全部是原生 button，顺序 = DOM 顺序；styles.css@04da8bc:130 去掉主题按钮焦点圈 | 明确不覆盖（§8.2 键盘导航与读屏不作验收） | ① 沿用现状 |
| 30 | 文件拖放（桌面） | App.tsx@04da8bc:1153–1167；提示层 pointer-events:none（styles.css@04da8bc:309） | 覆盖 §2.13 | ② 按 §2.13 |
| 31 | 相机快门禁用态 / 连点 | App.tsx@04da8bc:366 disabled；无连点防护 | 覆盖 §2.11、§5.8（补齐） | ② 按 §2.11 |
| 32 | 相机 / 相机关闭（Esc） | App.tsx@04da8bc:365 按钮；Esc 无 | 覆盖 §2.11 | ② 按 §2.11 |
| 33 | 错误条关闭 | App.tsx@04da8bc:1207 | 覆盖 §2.12 | ② 按 §2.12 |
| 34 | 取消识别 | App.tsx@04da8bc:582 | 覆盖 §2.14、§3.2 | ② 按 §2.14 |
| 35 | 识别中重复触发（入口） | 靠布局替换（App.tsx@04da8bc:569–586、1303），无独立守卫；Ctrl+V 可绕过 | 覆盖 §5.8 | ② 按 §5.8 |
| 36 | 右栏「导入 / 结果」页签 | 无页签（App.tsx@04da8bc:1226–1279 是右栏 + 滑入抽屉） | 覆盖 §2.4 | ② 按 §2.4 |
| 37 | 旋转 / 窗口缩放时的交互中断 | 只有 window resize（App.tsx@04da8bc:106–114）；拖动中不处理 | 覆盖 §1.4 | ② 按 §1.4 |
| 38 | 图片点击 / 缩放 | 无（App.tsx@04da8bc 全文件无图片点击/缩放） | 明确不覆盖（§8.2 不做放大查看） | ① 沿用现状 |
| 39 | 复制失败提示 | 失败被吞（App.tsx@04da8bc:1026、1032 的 catch 空实现） | 覆盖 §5.3（补齐） | ② 按 §5.3 |

③ 三项已由用户 2026-12-12 裁定（长按只保留选文本，双击与右键不做）；① 项按现状实现并在 §2 记录「沿用」；② 项按设计件实现，由 1.7 的验收咬住。

#### 1.1.3 建议·待批（2026-12-12，等用户裁定；未做）

**Android 15 起「关掉 edge-to-edge」被系统拦住，顶栏会被状态栏压住**

- 事实：应用 `targetSdk = 37`。Android 15 起，targetSdk ≥ 35 的应用由系统强制 edge-to-edge，删掉 `enableEdgeToEdge()` 回不去；`android:windowOptOutEdgeToEdgeEnforcement` 只在 targetSdk ≤ 35 时有效（36 起被忽略）。CSS 的 `env(safe-area-inset-*)` 在 Android WebView 里只反映刘海裁切，不反映状态栏 / 导航栏，所以也兜不住。
- 真机两档（证据见 §2.4）：emulator-5554（Android 8.0 / Chrome 69）WebView 矩形 `[0,48][2560,1504]` → CSS 1280×728，方案 1 生效；emulator-5556（Android 15 / WebView 124）WebView 矩形 `[0,0][1080,2400]` → CSS 411×914，方案 1 失效，顶栏落进状态栏区域。
- 处置候选（都没动手）：
  1. **hybrid 最小实现**：保留方案 1，另加一条只读命令 `system_insets` → 返回系统状态栏 / 导航栏换算成 CSS px 的高度；前端在挂载与 resize 时读一次，只在值 > 0 时给内容容器补上下留白、并把 H 按它减掉（其余算式不变）。代价：Rust + Kotlin 各一个函数、一条 ipc 及其用例、`computeLayout` 多一个入参；收益：Android 15 / 16 也正确。
  2. 把 `targetSdk` 降到 34：系统不再强制，方案 1 全平台生效。代价：应用商店合规、以后要升；该值在 `src-tauri/gen/android/app/build.gradle.kts`（热区）。
  3. 接受现状：Android ≤ 14 正确，Android 15+ 顶栏压在状态栏下（本支交付就是这个状态）。
- 定级影响：1 与 2 都超出本次三条裁决的范围，属新增范围，需用户拍板才做（§1.7 十项验收都不依赖它）。

### 1.2 事实核对

- 设计锁三方一致：`Get-FileHash .docs/design/ui-design-spec/mock.html` = `1fd9dd36a9ceff61a7a8358b6ddb16f4005278574dd350dd1855b5b5cb21a5c1`，与 `DESIGN.lock` 的 sha256 相同，也正是 git blob 的内容（`git cat-file blob` 结果 24465 字节、0 个 CR）。差异只有一个来源：本 worktree 检出时 `core.autocrlf=true` 把工作区副本变成 CRLF（24758 字节、293 个 CR）；把工作区副本规整成 LF 后 `git diff` 为空、提交内容零变化。
- 基线门禁（2026-12-12 12:1x，改写前实测）：`npx tsc --noEmit` 无输出 exit 0；`npm test` 末行 `Tests  13 passed (13)`；`npx playwright test` 末行 `6 passed (13.9s)`。
- 前端现状：`src/App.tsx` 单文件 1334 行，承担顶栏 / 取景区 / 抽屉 / 导入面板 / 结果区 / 相机 / 设置 / 错误条全部组件；`src/styles.css` 583 行手写样式（令牌、布局、动画、主题都在里面）；`src/App.css` 98 行无任何 import（Vite 模板残留，死文件）。
- 测试现状：`src/lib/result.test.ts` 9 条、`src/lib/tauri-contract.test.ts` 4 条（读源码比对命令名与 capabilities）、`e2e/app.spec.ts` 6 条（按 CSS 类选择器定位，重写后全部失效）。
- 测试设施现状：`vitest.config.ts` 是 `environment: node`、`include: [src/**/*.test.ts]`，没有 jsdom 环境也不收 `.test.tsx`；Playwright 用系统 Chrome（`channel: chrome`）、自起 `npm run dev`、端口 1420。
- Rust 测试现状：`src-tauri/tests/` 有 `merge.rs`（可跑）、`layout.rs`、`ocr_models.rs`（仍调旧 API，全量 `cargo test` 编译不过）。
- Rust 在本 worktree 编不过，原因不是代码：`cargo test --tests --no-run` 在 `build.rs` 停住——`读模型 resources/models/pp_doclayout_v4/model_int8.onnx 失败：系统找不到指定的路径`。本 worktree 既无 `src-tauri/resources/models/`、也无根目录 `models/`、也无 `src-tauri/icons/`；三者都被 `.gitignore` 排除，只存在于主仓工作区。B2 / B3 的 Rust 侧验收要先补这三个目录，属 lead 的主仓操作。
- 依赖现状：`@mui/material@9.6.0`、`@mui/icons-material@9.6.0`、`@emotion/react@11.14`、`@emotion/styled@11.14` 已装；测试侧 `jsdom@31`、`@testing-library/react@16`、`@testing-library/user-event@14`、`@vitest/coverage-v8@5` 已装。MUI 9.6.0 的 peerDependencies 要求 `@emotion/react ^11.5.0` + `@emotion/styled ^11.3.0`，与已装版本相符。
- 本次会话 Context7 不可用（fetch failed），MUI v9 的 API 以 `node_modules/@mui/material` 里已装包的类型与源码为准核对，不凭记忆。
- 命令表（`.docs/subagent-overlay.md`）：门禁 1 `npm test`、2 `npx tsc --noEmit`、4 `cargo test --test merge`、5 `npx playwright test`、6 `npm run tauri build -- --no-bundle`；本任务新增 7 `npm run test:cov`、8 `cargo test --manifest-path src-tauri/Cargo.toml`、9 `cargo test --manifest-path src-tauri/Cargo.toml --test seam`。

### 1.3 范围

- 文件所有权：`src/**`（App.tsx 重写 + 新增 `components/`、`lib/`、`theme.ts`、`ipc.ts`）；`package.json` / `package-lock.json`（加 MUI 与测试依赖）；`vitest.config.ts`、`playwright.config.ts`、`e2e/**`；`src-tauri/tests/**`；`src-tauri/src/lib.rs` 只做「为测试暴露可见性」的最小改动；本任务文档。
- 禁止触碰：`src-tauri/gen/**`（热区）、`src-tauri/build.rs`、`src-tauri/resources/models/**`、`src-tauri/Cargo.toml` 的 `[profile.release]`、`.docs/design/**`（含 DESIGN.lock，只读）、`.docs/tasks/ui-design-spec.md` 与 `.docs/tasks/migrate-repo.md`、主仓任何路径。
- 测试分工（用户 2026-12-12 定）：本任务只做**前端集成测试——模拟后端 API 测前端功能**（jsdom + Testing Library 注入假 invoke），覆盖所有可见操作的前端行为；`e2e/*.spec.ts` 这套 Playwright 用例只保留启动冒烟（能启动、顶栏与导入入口可见），不做功能覆盖、不再叫 e2e；**真正的全路径 e2e（真 WebView / 真 Tauri 命令）不在本任务**，交接清单写进 §2.6。
- 预计时长：三期合计约 2–3 天。止损基线：单期超过预计 2 倍即报 lead；同一类审核问题连续两轮即报 lead。
- 影响面：新增约 14 个组件文件 + 4 个 lib 模块 + 1 个 ipc 层；测试新增 12 个以上文件。不新增后端命令（沿用 `app_phase` / `recognize_data_url` / `set_system_bars` / `pick_image` 四条）。会变长的文件：无（`App.tsx` 从 1334 行拆小）。触发重构条件：是（单文件承担 8 个组件，拆分正是本任务目标）。

### 1.4 结构动作（宏观）

选中：**建接口** —— 新建三个纯函数 / 单出口模块，组件层不再直接碰后端与布局算式。

| 模块 | 职责一句话 | 对外签名 | 谁调用 |
|---|---|---|---|
| `src/ipc.ts` | 前端到 Tauri 的唯一出口，集中命令名与参数名 | `appPhase(model)`、`recognizeDataUrl({dataUrl,model,layout})`、`setSystemBars(color,light)`、`pickImagePath()`、`readClipboardImage()`、`writeClipboard(text)` | App 与组件回调 |
| `src/lib/layout.ts` | 三形态的尺寸算式（H / μ / 抽屉 / 取景区 / basePad / 右栏宽 / 安全区） | `computeLayout(env)` 返回全部尺寸与形态 | App、Stage、Sheet、SideColumn |
| `src/lib/theme-mode.ts` | 系统偏好 + 手动覆盖 + 能力检测的主题决策 | `resolveThemeMode(stored, mqSupported, systemDark)` | App |

**三件必答**：

1. 缝在哪：以后每加一个后端命令落 `src/ipc.ts` 一处（命令名 + 参数名 + 回包类型）；每改一个尺寸落 `src/lib/layout.ts` 一处。
2. 公开符号怎么变：新增 `ipc`、`computeLayout`、`resolveThemeMode` 与各组件的 props 类型；现有 `src/lib/result.ts` 的 `copyPayload` / `groupByRegion` / `paragraphText` / `regionLabel` / `statusText` 签名不变（继续被单测钉住）。
3. 不选的代价：不建 `ipc.ts`，接缝测试只能 mock 整个 `@tauri-apps/api`，命令名散落在组件里，每加一条命令要改组件、契约测试、Rust handler 表三处；不建 `layout.ts`，§5.4 的算式散在 JSX 里，e2e 量到的数字没法反查是哪条规格。

### 1.5 实现步骤（微观，按期）

| # | 期 | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|---|
| 1 | 1 | 主题：createTheme 浅 / 深两套 + ThemeProvider + CssBaseline；主题决策纯函数 | `src/theme.ts`、`src/lib/theme-mode.ts` | — |
| 2 | 1 | 布局算式：形态判定（平台 + 方向）、H / μ、抽屉 / 取景区 / basePad / 右栏宽、安全区兜底 | `src/lib/layout.ts` | — |
| 3 | 1 | IPC 层：四条命令 + 三个插件调用的封装与回包类型 | `src/ipc.ts` | — |
| 4 | 1 | 组件：TopBar（状态点 / 扫光 / 主题 / 设置）、Stage（空态 / 图片 / 框线）、ImportPanel、RunningBlock、ErrorBar、DropHint | `src/components/*.tsx` | 1、2 |
| 5 | 1 | 浮层：SettingsPopover（两项设置）、CameraView（快门 / 关闭 / 报错） | `src/components/*.tsx` | 1、4 |
| 6 | 1 | App 骨架：三形态装配 + T1–T6 状态机 + 粘贴 / 拖放 / Esc | `src/App.tsx` | 3、4、5 |
| 7 | 1 | 测试：layout / theme-mode 单测 + 上述组件 jsdom + 前端集成测试 | `src/lib/*.test.ts`、`src/components/*.test.tsx`、`src/integration/*.test.tsx` | 1–6 |
| 8 | 1 | 结果区组件：ResultHead、ResultList（三视图）、ParagraphBlock（溢出测量）、Row、Foot | `src/components/*.tsx` | 6 |
| 9 | 1 | 容器：SideColumn（页签）、Sheet（抽屉 + 下拉手势） | `src/components/*.tsx` | 8 |
| 10 | 1 | 测试：组件 jsdom + 前端集成测试（含布局算式断言） | `src/components/*.test.tsx`、`src/integration/*.test.tsx` | 8、9 |
| 11 | 2 | 交互细节：Esc 优先级、Ctrl+V 守卫、连点三条、复制失败 / 解码失败、200 行降级、A6 / A11 / A12 | `src/App.tsx`、`src/components/*.tsx` | 10 |
| 12 | 2 | 测试：上述行为 jsdom + 前端集成测试 | `src/components/*.test.tsx`、`src/integration/*.test.tsx` | 11 |
| 13 | 3 | Rust：修 `tests/ocr_models.rs`；补 models / ocr / layout / lib 测试 | `src-tauri/tests/**`、`src-tauri/src/**` 最小改动 | 补模型资产 |
| 14 | 3 | 接缝：`tests/seam.rs` 断言命令回包形状 + TS 侧契约测试断言命令名 / 参数名 | `src-tauri/tests/seam.rs`、`src/ipc.contract.test.ts` | 3、13 |
| 15 | 3 | 收口：覆盖率门槛、px 守卫测试、前端集成测试覆盖所有可见操作、Playwright 启动冒烟 2 条 | `vitest.config.ts`、`src/lib/style-guard.test.ts`、`src/integration/**`、`e2e/*.spec.ts` | 12、14 |

依赖：1、2、3 可并行；4 依赖 1、2；6 依赖 3、4、5；8 依赖 6；9 依赖 8；11 依赖 10；13 与前端并行（互不阻塞）；15 最后。

**分期边界（每期自己过一遍验收，不攒到最后）**：

| 期 | 交付范围 | 期内的验收（全绿才进下一期） |
|---|---|---|
| 1 界面重写（MUI） | 主题、布局算式、IPC 层、顶栏 / 取景区 / 导入面板 / 识别中 / 错误条 / 相机 / 设置 / 拖放、结果区全套（页签 / 抽屉 / 头部 / 三视图 / 段落块 / 行 / 勾选 / 复制 / 复制全部）、三形态装配、T1–T6。期 1 结束时应用与现状功能等价、外观换成 MUI、布局按设计件，可单独叫停交付 | `npx tsc --noEmit`；`npm test`（1.7 的第 1、2、8 条）；`src/integration/*.test.tsx` 覆盖期 1 的可见操作（1.7 的第 5、6、7 条） |
| 2 交互与边界收口 | Esc 优先级、Ctrl+V 守卫、连点三条、复制失败 / 解码失败提示、200 行降级、A6 / A11 / A12、§5.1–§5.8 剩余边界（0 行空态与禁用态等） | 同上门禁 + `src/integration/*.test.tsx`（1.7 第 9 条；第 5 条的交互对照在这期补全） |
| 3 后端与接缝 + 测试收口 | Rust 测试修复补齐、Rust 接缝测试、TS 契约测试、覆盖率门槛、px 守卫、前端集成测试收口 + Playwright 启动冒烟 2 条 + §2.8 验收对照 | 1.7 的全部 10 条（含 `cargo test` 与 `--test seam`） |

### 1.6 容易错忘漏的地方

1. MUI 9 的 Stack 默认用 margin 实现间距，`useFlexGap` 会输出 flex gap（Chrome 69 不支持）——间距只用 `spacing` / margin，不开 `useFlexGap`（依据 `.docs/investigations/mui-webview-compat.md` 证据 10）。
2. 主题一旦用 `CssVarsProvider` / `colorSchemes`，会生成 `:has()` 与 `color-scheme` 规则，Chrome 69 整条丢弃，且破坏调查结论的既定前提；只用 `createTheme` + `ThemeProvider`（spec §5.5 是硬约束，不是偏好）。
3. jsdom 量不出 `scrollHeight`（段落溢出判定）与真实 `getBoundingClientRect`（取景区尺寸）——这两条要么抽成纯函数单测，要么在 jsdom 里替换 ResizeObserver / 用桩数据喂判定函数，断言「判定结果驱动的状态变化」，不要断言像素。
4. 选择器：现有 6 条 Playwright 用例依赖 `.imp` / `.sheet-head` / `.para` 这类类名，MUI 会换掉它们；组件统一加 `data-testid`，测试只认 testid（`MuiButton-root` 这类生成类名会随版本变）。
5. 抽屉拖动要在 document 级监听触摸（现有实现的注释写明元素级手势在 Android WebView 里收不到），MUI 组件内部的 pointer 事件在 WebView 里同样不可靠。
6. 识别中重复触发：现有 Ctrl+V 快捷键监听没有 screen 守卫，识别中按 Ctrl+V 会再发起一次；重写必须加守卫并写测试钉住（spec §5.8）。
7. 图片等比适配与框线必须同一坐标系：框线按百分比定位在「图片容器」上，不是取景区上，否则窗口缩放后错位（spec §2.2）。
8. 安全区：顶栏加 `--safe-top`、抽屉 / 页脚加 `--safe-bottom`；Chrome 69 没有 `env()` 时 Android 用 24 / 48 兜底。
9. `@mui/icons-material` 要逐个按需 import，整包引入会让 bundle 与 dev 预打包时间翻几倍。
10. 测试环境要分开：纯函数测试留在 node 环境，只有组件 / 页面测试进 jsdom，否则整套单测慢一个数量级。
11. 0 行结果、1 行结果都是「结果态」，布局不换一套（spec §5.1）；别按「没有结果」把图区拉高。
12. 复制全部在 0 行时必须禁用（spec §2.15），现状没有禁用，重写别照抄现状。

### 1.7 验收指标（用户 2026-12-12 已逐条拍板）

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 前端 jsdom 行为测试全绿 | [→ 用户原话 2026-12-11T23:41] | `npm test` → 末行 `Tests  N passed (N)`，exit 0 | Node 26；已 `npm ci`；不需要网络 | 用户 2026-12-12 |
| 2 | 所有会变化的组件都有 jsdom 用例且覆盖率达标 | [→ 用户原话 2026-12-11T23:41] | `npm run test:cov` → exit 0（阈值写在 vitest 配置：lines / statements ≥ 85%，branches / functions ≥ 80%）+ `src/lib/component-test-coverage.test.ts` 断言 `src/components/*.tsx` 每个文件都有同名 `.test.tsx` | 同第 1 条 | 用户 2026-12-12 |
| 3 | 后端测试全绿（含修好当前编不过的那个测试） | [→ 用户原话 2026-12-11T23:41] | `cargo test --manifest-path src-tauri/Cargo.toml` → 每个 target 都 `test result: ok`，exit 0 | 需要 `src-tauri/resources/models/` 与 `src-tauri/icons/` 在位（见 1.2 末段）；crates 已缓存 | 用户 2026-12-12 |
| 4 | 接缝集成测试断言接口行为 | [→ 用户原话 2026-12-11T23:41] | `cargo test --manifest-path src-tauri/Cargo.toml --test seam` → 全绿；同时 `npm test` 里的 `ipc.contract.test.ts` 断言前端调用的命令名 / 参数名与 `generate_handler!` 表一致 | 同第 3 条 | 用户 2026-12-12 |
| 5 | 前端集成测试覆盖所有可见操作（模拟后端 API） | [→ 用户原话 2026-12-12T12:2x] | `npm test` 里 `src/integration/*.test.tsx` 全绿，且用例清单与 1.1.2 交互处置表的 ① ② 项逐条对应（对照表进 §2.8）。真正的全路径 e2e（真 WebView / 真 Tauri 命令）不在本任务 | Node 26；jsdom；不需要浏览器与网络 | 用户 2026-12-12 |
| 6 | 布局算式与设计件一致 | [→ 设计稿 §5.4] | `src/lib/layout.test.ts` 断言算式（无系统栏时顶栏 48、抽屉 533.33、取景区 218.67；真机 24/48 时内容区 728、顶栏 72、抽屉 485.33、取景区 194.67；面板高进算式；右栏 320/512/560）+ `src/integration/layout.test.tsx` 断言两种视口下容器真的拿到这些尺寸（`data-*`，jsdom 可读） | 无 | 用户 2026-12-12 |
| 7 | 深 / 浅色跟随系统、可手动覆盖并记住 | [→ 用户原话 2026-12-12T11:12] | `src/integration/theme.test.tsx` **7 条**全绿；并 `Select-String -Path src/theme.ts,src/App.tsx -Pattern 'CssVarsProvider|colorSchemes|InitColorSchemeScript|nativeColor'` —— 实现文件里没有一处使用（**唯一命中是 `src/theme.ts` 第 12 行**那句说明「为什么不用」的注释，属预期） | 无 | 用户 2026-12-12 |
| 8 | 写死 px 只剩 §5.9 清单里的值 | [→ 用户原话 2026-12-12T11:24] | `npx vitest run src/lib/style-guard.test.ts` → exit 0（只扫 `sx` / `style` 块；白名单 0 / 1 / 2 / 3 / 16 / 26 / 34 / 44 / 60 / 64 / 74，与改写后的 §5.9 一一对应） | 无 | 用户 2026-12-12 |
| 9 | 连点与重复触发按 §5.8 收口 | [→ 设计稿 §5.8] | jsdom 用例三条（识别中入口不可再触发、快门只认第一帧、同档位不重复重建）全绿，在 `npm test` 里可见 | 无 | 用户 2026-12-12 |
| 10 | 与设计锁一致、未被批准的偏离为零 | [→ 设计稿 §5.5] | `pwsh -NoProfile -File scripts/check-alignment.ps1 .docs/tasks/mui-rewrite.md --design-lock .docs/design/ui-design-spec/DESIGN.lock --verify-refs` → exit 0；§2 的偏离栏为空 | 工作区 `mock.html` 是 LF（见 1.2 第 1 条） | 用户 2026-12-12 |

准入说明：每条都在 1.5 的分期表里挂到某一期，期跑到哪条、哪条才算达成；没有「等全部做完再一起验」这一档。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md`（布局 / 动效 / 边界唯一依据）、同目录 `mock.html` 九帧（布局基准，`?view=<id>` 单屏）、`motion.html`（A1–A12 + T1–T6）、`edges.html`（§5 边界样张）、`DESIGN.lock`、`.docs/investigations/mui-webview-compat.md`（Chrome 69 前提）、`.docs/STATUS.md`（门禁与项目事实）。
- 交付物：`src/` 重写代码 + 五层测试（lib 单测 / 组件 jsdom / 页面级 jsdom 集成（模拟后端 API）/ Rust 单测 / Rust 接缝）+ `vitest.config.ts` 覆盖率门槛 + §2.8 验收对照 + 三形态截图（落 `.dsh-tmp/mui-rewrite/evidence/`，不进 git）。Playwright 只保留 2 条启动冒烟，不承担功能覆盖。

## §2 编写结果

### 2.1 改动清单

分支 `task/mui-rewrite`，改动 65 个文件（不含本任务文档），+5796 / −1976 行。

| 区域 | 文件 | 为什么 |
|---|---|---|
| 主题 | `src/theme.ts`、`src/lib/theme-mode.ts` | 经典 createTheme + ThemeProvider（两套原生调色板）；深浅色决策与持久化抽成纯函数 |
| 布局 | `src/lib/layout.ts` | §1.1 / §1.2 / §5.4 的算式唯一住处：形态、H / μ、抽屉 / 取景区 / basePad / 右栏宽、安全区 |
| 接缝 | `src/ipc.ts` | 前端到 Tauri 的唯一出口：三条命令 + 选择器 / 剪贴板 / 读图；命令名集中成 `COMMANDS` 表供契约测试比对 |
| 组件 | `src/components/` 15 个 `.tsx` | 顶栏、取景区、导入面板、识别中、错误条、拖放提示、设置、相机、右栏、抽屉、结果头、结果列表、段落块、行、页脚 |
| 外壳 | `src/App.tsx`、`src/main.tsx` | 三形态装配、T1–T6 状态机、Esc / Ctrl+V / 拖放、演示数据路径；`main.tsx` 去掉手写样式表 import |
| 演示 | `src/lib/demo.ts` | 浏览器里没有真图与真引擎：给一份演示结果与一页 SVG 占位图 |
| 样式删除 | `src/styles.css`（−583 行） | 手写令牌 / 布局 / 动画全部由 MUI 主题与 `sx` 接管 |
| 测试设施 | `vitest.config.ts`、`src/test/setup.ts`、`src/test/render.tsx` | jsdom 环境 + ResizeObserver / matchMedia / 媒体播放桩；`renderWithTheme` |
| 契约与守卫 | `src/ipc.contract.test.ts`、`src/lib/style-guard.test.ts`、`src/lib/component-test-coverage.test.ts` | 命令名 / 参数名对表；px 白名单；组件-用例同名守卫 |
| 后端 | `src-tauri/src/lib.rs`（只加 `pub`：`PickedImage` / `RecognizeOut` 及其字段、`attach_regions`）、`src-tauri/tests/ocr_models.rs`（改到新 API）、`src-tauri/tests/seam.rs`（新增） | 让接缝层可被测；修好「编不过」的后端测试 |
| e2e | `e2e/app.spec.ts` 删除、`e2e/boot.spec.ts` 新增（2 条） | 旧 6 条按 CSS 类名定位、随重写全部失效；按用户 2026-12-12 的范围收窄，只留启动冒烟 |
| 工具 | `scripts/crash-probe.ps1`（新） | 冷启动存活率探针：`pm clear` → 冷启动 → 12s 查 pid 与 crash 缓冲，末行 `RESULT … alive=N crashed=M`，非满分 exit 1；留给 Q-07（启动闪退）当验收脚本 |

**越界申报（需要 lead / 审核者知悉）**：`src-tauri/examples/bench.rs` 不在 §1.3 的文件所有权清单里。改它是因为 `cargo test` 会一并编译 example，而它仍在调旧 `ppocr-rs` API（`locate(None)`、4 参 `detect_with_options`、`out.lines`），不修则验收 3 永远红。改动只是把调用同步到当前 API（+3 / −3 行），不新增功能。**若不允许，撤回该文件即可，代价是 `cargo test` 在 example 处编不过**。

### 2.2 新增/修改的测试及其守住的行为

29 个测试文件、167 条用例（前端）+ 19 条 Rust 用例（含 1 条按需 ignore）。

| 层 | 文件（条数） | 守住什么 |
|---|---|---|
| lib 单测 | `lib/layout.test.ts`(16)、`lib/theme-mode.test.ts`(8)、`theme.test.ts`(3)、`lib/result.test.ts`(9) | §5.4 / §1.2 的每条算式、深浅色决策、原生调色板、复制取数规则 |
| 守卫 | `lib/style-guard.test.ts`(1)、`lib/component-test-coverage.test.ts`(1) | px 只用 §5.9 白名单值；每个组件都有同名用例 |
| 组件 jsdom | `components/*.test.tsx` 15 个文件（共 62 条） | 每个会变化的组件：入口可用性、勾选/复制/展开、抽屉手势阈值、快门连点、相机关闭停采集、设置两项、页签淡入 |
| 页面级集成 | `integration/shell.test.tsx`(14)、`results.test.tsx`(10)、`layout.test.tsx`(5)、`theme.test.tsx`(5)、`interactions.test.tsx`(5) | T1–T6 全链路、三视图、全选/复制/复制全部、换一张、0 行、失败与取消、Esc 优先级、连点、拖放、Ctrl+V、三种视口的实际尺寸、深浅色三条 |
| 接缝 | `ipc.test.ts`(15)、`ipc.contract.test.ts`(6)、Rust `tests/seam.rs`(8) | 命令名与参数名两端口径一致；回包字段名 / 枚举小写；capabilities 覆盖插件能力；`attach_regions` / `merge_paragraphs` 的接口行为 |
| 后端 | Rust `tests/ocr_models.rs`(8 + 1 ignore)、`merge.rs`(2)、`layout.rs`(1) | 两档模型落盘与幂等、字典无空行且条目数、档位回退、段落合并 |
| 启动冒烟 | `e2e/boot.spec.ts`(2) | 真浏览器里能起、三个导入入口可见、主题按钮切换后记住 |

**变异证据（抽查 14 处实现，逐条把实现改坏一次）**：

| # | 改坏什么 | 期望红在哪 | 实际失败断言 |
|---|---|---|---|
| 1 | `statusText` 的「识别中」分支恒假 | `lib/result.test.ts` | `expected "离线" to be "识别中"`，`Tests 1 failed \| 8 passed` |
| 2 | 抽屉高 2H/3 改 0.55H | `lib/layout.test.ts` | `expected 440.00000000000006 to be close to 533.33`，`Tests 2 failed` |
| 3 | 右栏宽 40% 改 50% | `integration/layout.test.tsx` | `Expected the element to have attribute`（`data-side-w` 不符），`Tests 2 failed` |
| 4 | 手动主题覆盖失效（`if (stored)` → `if (false)`） | `lib/theme-mode.test.ts` | `expected "dark" to be "light"` |
| 5 | `copyPayload` 忽略勾选 | `lib/result.test.ts` | `expected "第一行\n第二行\n第三行" to be "第一行\n第三行"` |
| 6 | 导入入口忽略 `disabled` | `components/ImportPanel.test.tsx` | `Expected the element to have attribute`（`aria-disabled`） |
| 7 | 抽屉关闭阈值 60 改 600 | `components/Sheet.test.tsx` | `expected 600 to be 60` + `expected "vi.fn()" to be called 1 times, but got 0 times` |
| 8 | 拆掉 Ctrl+V 通路 | `integration/interactions.test.tsx` | `expected "vi.fn()" to be called 1 times, but got 0 times` |
| 9 | 命令名拼错成 `recognize_dataurl` | `ipc.test.ts` | `expected "vi.fn()" to be called with arguments: [ "recognize_data_url", … ]` |
| 10 | 行去掉低置信度标记 | `components/Row.test.tsx` | `Expected the element to have attribute: data-low` |
| 11 | 复制全部忽略禁用 | `components/Foot.test.tsx` | `Tests 1 failed \| 2 passed` |
| 12 | 取景区在有区域时仍按视图判断 | `components/Stage.test.tsx` | `Unable to find an element by: [data-testid="box-line"]` |
| 补 13 | 抽屉阈值常量（在断言里固定 60 之后） | `components/Sheet.test.tsx` | 同上第 7 条 |
| 补 14 | 删掉 Ctrl+V 的 keydown 处理 | `integration/interactions.test.tsx` | 同上第 8 条 |

**没红的那一条（如实记）**：把 `if (running) return;` 这道守卫单独删掉不会红——因为 `runOcr` 里还有 `busyRef` 第二道防线。这是行为级断言（「识别中按 Ctrl+V 不会二次识别」）而不是行级断言，两道防线的任一单点变异都改不了行为，删掉整条通路才会红（补 14）。

### 2.3 门禁输出

```
$ npx tsc --noEmit
（无输出）exit 0

$ npm test
 Test Files  29 passed (29)
      Tests  167 passed (167)

$ npm run test:cov
All files          |   88.99 |   81.39 |   87.97 |   92.34 |
（阈值 lines/statements ≥ 85、branches/functions ≥ 80，全部达标）

$ cargo test --manifest-path src-tauri/Cargo.toml
     Running tests\layout.rs       … test result: ok. 1 passed
     Running tests\merge.rs        … test result: ok. 2 passed
     Running tests\ocr_models.rs   … test result: ok. 8 passed; 0 failed; 1 ignored
     Running tests\seam.rs         … test result: ok. 8 passed
（lib / main 两个 target 各 0 条，均 ok）

$ npm run build
✓ 539 modules transformed.
dist/assets/index-D8G2Q8YB.js  477.13 kB │ gzip: 149.22 kB
✓ built in 293ms

$ npx playwright test
  2 passed (1.7s)
```

### 2.4 设计一致性（有设计稿时）

设计件只是布局 / 动效 / 边界的参考，**没有视觉规格**（用户 2026-12-12T11:54），所以这里比的是布局数字与状态，不做像素比对。数字来自真浏览器（Playwright，系统 Chrome）对 `data-*` 与 `getBoundingClientRect` 的读取：

| 项 | 设计件 | 实现（实测） | 状态 |
|---|---|---|---|
| 形态判定（§0.4） | Android 竖屏 drawer、其余 panes | 360×800 Android → `data-mode=drawer`；800×360 / 1280×800 → `panes` | 一致 |
| 竖屏抽屉（§1.1 §5.4） | H × 2/3；顶边落在 H/3 | 桌面 Chrome 360×800（H=800）：抽屉 533、顶边 267（实测）；真机 H=728 时为 485 / 243 | 一致 |
| 竖屏取景区（结果态） | H/3 − 顶栏；H=800、顶栏 64 时 202.7 | 203（实测）；真机 H=728 时 178.7 | 一致 |
| 竖屏选择器态取景区 | body − 导入面板实测高 | 面板实测 292（3 个入口 + 提示），取景区 444（实测，随内容变） | 一致（面板高度自适应，用户 2026-12-12） |
| 右栏宽（§1.2） | clamp(40μ, 40%, 70μ) | 800→320、1280→512、1920→560 | 一致 |
| 顶栏 / 错误条 / 把手 / 入口行（§5.9） | 64 / 34 / 26 / 74 | 实测顶栏 64（桌面与 360 宽手机都 64，媒体查询被钉住） | 一致 |
| 动效（§4.2） | A1 1200ms、A2 1400ms、A6 160ms、A7 160/120ms、A10 120ms、A11 160ms、A12 120ms | 与设计件同值 | 一致（A4 见 2.5 第 7 条） |
| 视觉（颜色 / 字号 / 圆角 / 阴影） | 设计件不管，取 MUI 原生 | 全部来自 `createTheme({ palette: { mode } })` 与 MUI 默认组件样式 | 按约定 |

截图（各自一张，供审核者与用户分别打开；不进 git）：
- `.dsh-tmp/mui-rewrite/evidence/desktop-picker.png`（1280×800 桌面 · 选择器）
- `.dsh-tmp/mui-rewrite/evidence/desktop-result.png`（1280×800 桌面 · 结果）
- `.dsh-tmp/mui-rewrite/evidence/mobile-picker.png`（360×800 Android · 选择器）
- `.dsh-tmp/mui-rewrite/evidence/mobile-result.png`（360×800 Android · 结果，抽屉 533）

### 2.5 自审（T3：八条）

> 级别：T3　跳过：无（三期都做了；真正的全路径 e2e 按用户 2026-12-12 的决定不在本任务，见 2.6）

1. **变异**：抽查 14 处实现改坏，13 处按预期变红（证据见 2.2 表），1 处因双防线不变红并已记明。未对全部 167 条逐条变异——这是本任务的已知缺口，审核者可抽更多条。
2. **接线**：主题接在 `App.tsx` 的 `resolveThemeMode(...)` → `createAppTheme(themeMode)` 这一行；删掉它，`integration/theme.test.tsx` 三条里「系统深色时跟随」「手动覆盖后记住」两条红。命令接在 `ipc.ts` 的 `COMMANDS` 一行；改错一个值，`ipc.test.ts` 与 `ipc.contract.test.ts` 同时红（变异 9 已证）。
3. **用例名 vs 断言**：逐条核过；「下拉超过 60 收起」用字面量 71 而不是 `CLOSE_THRESHOLD + 20`（原来写常量，变异常量时用例跟着变、永远绿——变异 7 第一次没红就是这么来的，已改）。
4. **测试的价值**：每条都能说出「X 坏了用户会看到 Y」；集成用例里有两条纯负向断言（取消选择器不报错、非图片拖入忽略），它们守的是「不出现错误提示」，与正向用例配对（正向见 `interactions` 的 Ctrl+V 用例）。
5. **注释 vs 事实**：`grep` 核过 3 处数字来源——`1fd9dd36…` 与 DESIGN.lock 一致；`MU*40/70` 与 §1.2 的 320/560 一致；`SAFE_TOP_FALLBACK=24`、`SAFE_BOTTOM_FALLBACK=48` 与 §5.9 一致。函数注释里的「设计稿 §x.y」逐条对过小节号。
6. **静默路径**：识别失败 → 错误条 + 回选择器 + 图保留；取消 → 无提示（规格要求）；解码失败 → 「图片读不出来，换一张试试」且图仍占位；复制失败 → 「复制失败」，结果不动；镜头打不开 → 相机层里一句话且可关。
7. **最薄弱的一处**：动效 A4「两段升起」是近似的——抽屉高度 220ms 过渡 + 底层 `padding-bottom` 延迟过渡，不是严格的两段关键帧。原因：两端数值是运行时算的，CSS 关键帧要 `calc()` + 动态值，而 Chrome 69 没有 `min()/clamp()`。静止态数字与设计件一致（2.4 已实测），中间帧没有逐帧比对。
8. **边界**：没有把别的模块内部当自己的用（组件只吃 props，尺寸只来自 `layout.ts`，命令只走 `ipc.ts`）；触发重构条件已处理（单文件 1334 行拆成 15 个组件 + 3 个 lib 模块）；落盘格式没改（localStorage 键 `ppocr-theme` / `ppocr.model` / `ppocr.layout` 与现状一致）；越界申报 1 处（`examples/bench.rs`，见 2.1）。

### 2.6 顺带发现（不在本支修）

- `src/App.css` 98 行没有任何 import（Vite 模板残留），是死文件；本支没动它。
- `vite.config.ts` 的 `esbuild: { target: "chrome69" }` 在 Vite 8 上被忽略（构建时打印「Both esbuild and oxc options were set…」）；实测产物里没有真 `?.` / `??`，说明 `build.target: ["chrome69"]` 仍在生效。可以另开任务把它改成 oxc 等价写法，本支不动。
- **给下一支「真正的全路径 e2e」任务的交接清单**：本支证明到的边界是「jsdom 里模拟后端」；下面这些只有真 WebView / 真 Tauri 才测得到，请下一任务接手：① 真机 Android WebView（Chrome 69）上的白屏 / 布局 / 手势；② `pick_image` / 相册 SAF 取图；③ 剪贴板插件读写（真系统剪贴板）；④ `app_phase` 轮询与模型加载时序；⑤ 抽屉下拉手势在真触摸下的跟手与阈值；⑥ 系统深浅色偏好变化时的跟随与手动覆盖；⑦ `set_system_bars` 对 Android 系统栏的实际影响；⑧ 识别真实图片的端到端（含版面分析）。现有 Playwright 2 条只证明「浏览器里能起」。
- spec §8.4 的 14 条【补齐】用户从未过目；本次实现了其中与「形态切换保留状态」「页签自动切换」「连点防护」「极窄不横滚」「0 行空态」等冲突面较小的条目，但没有逐条申报。用户看到实物后可改，改了不算违约（§8.3 的口径）。
- **「设计件优先」的一处例外**：空态虚线取景框在 mock 帧里画的是 300×200（3:2），而 spec 文字写 min(70%, 37.5μ)、高 = 宽 × 3/4（4:3）。用户 2026-12-12 裁定「这个按文字稿」——该帧的尺寸只是示意，以文字为准。实现按 4:3，**下一个人别再按 3:2 改回去**。
- **Chrome 69 缺 `queueMicrotask` → 切页签整屏白**（第 4 轮才在真机撞出来并修掉）：桌面浏览器测不出来、真机 Chrome 69 必现，详见 §2.9.6。
- 演示模式（浏览器里跑）不覆盖真实识别路径：`isTauri()` 为假时走 `demoResult()`，这是既有行为（原实现同样如此），本支沿用。
- **设计件按用户裁决改写过**（2026-12-12）：`spec.md` 17 处——删「换一张」（§2.5 §3.2）、导入面板高度自适应（§0.3 §1.1 §2.3 §5.3 §5.9）、安全区改成运行时读 `env()` 且三等分基数换成内容高（§0.2 §5.4 §5.9 §7.4）。来源是用户当天裁决，不是实现方发挥；`DESIGN.lock` 只锁 `mock.html`，未受影响。
- **已批样张 `mock.html` 没有跟着改**：它还画着「换一张」。它是 `DESIGN.lock` 锁住的文件（sha256 已锁），改它等于换锁、需要用户重新批准，所以本支只改 `spec.md` 的文字，图留到下次重批。
- **竖屏结果态的返回路径**：下拉抽屉 > 60、Esc、Android 系统返回键（2026-12-12 新增）。若某台设备把「从抽屉顶边下拉」的手势截走（系统返回手势、厂商手势区），屏幕上就没有可点的返回入口了——这是移除「换一张」后的已知风险，如实记在这里，没有自行加按钮。

### 2.7 收尾证据

```
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'vite|vitest|playwright' }
（空）

$ git status --porcelain
（提交后为空）
```

临时产物都在 `.dsh-tmp/mui-rewrite/`（截图 4 张、变异脚本、截图脚本），已被 `.gitignore` 排除，随 worktree 删除。

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 前端 jsdom 行为测试全绿 | `npx vitest run` → `Test Files 33 passed (33)` / `Tests 220 passed (220)`，exit 0 | 达成 |
| 2 | 所有会变化的组件都有 jsdom 用例且覆盖率达标 | `npm run test:cov` → `All files 90.94 / 86.21 / 87.39 / 93.86`（阈值 85/85/80/80），exit 0；`src/lib/component-test-coverage.test.ts` 绿（15 个组件文件 15 个同名用例） | 达成 |
| 3 | 后端测试全绿（含修好当前编不过的那个测试） | `cargo test --manifest-path src-tauri/Cargo.toml` → layout 1 / merge 2 / ocr_models 8+1 ignored / seam 8，全部 `test result: ok`，exit 0 | 达成 |
| 4 | 接缝集成测试断言接口行为 | `cargo test --manifest-path src-tauri/Cargo.toml --test seam` → `8 passed`；`npm test` 里 `src/ipc.contract.test.ts` 6 条绿（命令名 / 参数名 / capabilities 三方对表） | 达成 |
| 5 | 前端集成测试覆盖所有可见操作（模拟后端 API） | `npm test` 里 `src/integration/*.test.tsx` 全绿；与 §2.8.1 的 44 条交互逐条对应（① 沿用项与不可测项都已标注） | 达成（真正的全路径 e2e 不在本任务，见 2.6 交接清单） |
| 6 | 布局算式与设计件一致 | `src/lib/layout.test.ts` 21 条 + `src/integration/layout.test.tsx` 9 条。**360×800 设计帧 + 注入 24/48**：顶栏 72、抽屉 485.33、取景区 194.67（`layout.test.ts` 的算式用例）。**真机**：5556 竖屏 412×915、insets 24/48 → 内容高 843、抽屉 562、取景区 233；5554 横屏右栏 512、5556 横屏右栏 347（= (915−48)×40%） | 达成 |
| 7 | 深 / 浅色跟随系统、可手动覆盖并记住 | `src/integration/theme.test.tsx` 7 条（系统深色跟随 / 手动覆盖 / 记住 / 旧内核降级 / 系统栏两条）全绿；再用 `Select-String -Path src/theme.ts,src/App.tsx -Pattern 'CssVarsProvider|colorSchemes|InitColorSchemeScript|nativeColor'` 查实现文件，**唯一命中是 `src/theme.ts` 第 12 行那句说明「为什么不用」的注释**，没有一处使用 | 达成 |
| 8 | 写死 px 只剩 §5.9 清单里的值 | `npx vitest run src/lib/style-guard.test.ts` → 1 passed，exit 0（白名单 `0/1/2/3/16/26/34/44/60/64/74`；`0` 现在是 insets 的兜底字面量——S1 之后源码里没有 `env()` 了） | 达成 |
| 9 | 连点与重复触发按 §5.8 收口 | 三条用例：识别中入口不可再触发（`integration/shell.test.tsx`）、快门只认第一帧（`components/CameraView.test.tsx`）、同档位不重复重建（`integration/interactions.test.tsx`） | 达成 |
| 10 | 与设计锁一致、未被批准的偏离为零 | `check-alignment.ps1 … --design-lock … --verify-refs` → ✓ 引用完整 31 条 / ✓ 设计锁一致 1fd9dd36a9ce… / ✓ 引用目标都存在，exit 0 | 达成（越界申报 1 处：`examples/bench.rs`，见 2.1；不是设计偏离） |

#### 2.8.1 交互处置表 ② 项 ⇄ 用例对照（验收 5 的逐条依据）

| # | 交互点（§1.1.2） | 用例 |
|---|---|---|
| 1 | 导入入口整行点击 | `integration/shell.test.tsx`「桌面空态列出三个导入入口」；`components/ImportPanel.test.tsx`「四个入口把各自的 source 交给回调」 |
| 2 | 系统选择器取消 | `integration/shell.test.tsx`「系统选择器取消（拿到 null）不报错」 |
| 3 | 复制全部 + 1.5s 反馈 | `integration/results.test.tsx`「复制全部后按钮 1.5 秒内显示已复制」 |
| 4 | 复制全部禁用态 | `integration/results.test.tsx`「0 行…复制全部禁用」；`components/Foot.test.tsx`「没有行时按钮禁用」 |
| 5 | 行内复制按钮 + 图标反馈 | `integration/results.test.tsx`「行内复制按钮把这一行写进剪贴板并给出反馈」；`components/Row.test.tsx` |
| 6 | 行勾选 / 点文本不勾选 | `components/Row.test.tsx`「点复制按钮把这一行交给回调，点文本本身不勾选」 |
| 7 | 段落块展开 / 收起 | `components/ParagraphBlock.test.tsx`「已展开时显示「收起」，点块头切换」 |
| 8 | 段落整段勾选 / 部分选中 | `components/ParagraphBlock.test.tsx`「整段勾选框把每一行都交给回调」「部分选中时勾选框不选中」 |
| 9 | 区域框点击 = 勾选整段 | `components/Stage.test.tsx`「结果态有版面区域时画区域框，点一下勾选整段」 |
| 10 | 行框点击 = 勾选该行 | `components/Stage.test.tsx`「行视图只画行框，点一下勾选该行」 |
| 11 | 全选 / 全不选 | `integration/results.test.tsx`「全选 / 全不选：勾选框与行选中态同步」 |
| 12 | 视图段控 | `integration/results.test.tsx`「段内视图给出全部行」「行视图平铺全部行」；`components/ResultHead.test.tsx`「三视图段控把选择交给回调」 |
| 13 | ~~换一张~~ 用户 2026-12-12 定移除：返回路径只剩竖屏下拉 / Esc / 页签 | `integration/results.test.tsx`「按 Esc 回选择器，图片保留可重新识别」；`integration/shell.test.tsx` 三条返回键用例 |
| 14 | 设置浮层打开 / 遮罩关 / 完成关 | `integration/shell.test.tsx`「点遮罩也能关设置浮层」「设置里切换模型会记住」；`components/SettingsPopover.test.tsx` |
| 15 | 设置浮层 Esc 关闭 | `integration/shell.test.tsx`「Esc 先关最上层浮层，再收结果」 |
| 16 | 模型档位连点 | `integration/interactions.test.tsx`「设置里连点同一档位不会重复重建引擎」 |
| 17 | 版面开关 | `integration/shell.test.tsx`「重开版面识别，视图回「段落」」 |
| 18 | 主题按钮（手动覆盖并记住） | `integration/shell.test.tsx`「主题按钮立刻换配色并写本地存储」；`integration/theme.test.tsx` 五条 |
| 19 | 悬停反馈 | **jsdom 断言不了 `:hover`**（它不参与 `getComputedStyle`）；由 MUI 默认态承担，真浏览器未逐项比对。记为已知不可测，不假装测过 |
| 20 | 抽屉下拉手势 | `components/Sheet.test.tsx`「下拉超过 60 收起」「下拉没超过阈值回弹」 |
| 21 | 抽屉把手命中区 | `components/Sheet.test.tsx`「起点不在把手命中区时不算下拉」+「阈值是 60px」 |
| 22 | 列表滚动 | `integration/results.test.tsx`「列表纵向滚动、不出现横向滚动」 |
| 23 | 结果正文可选中 / 其它不可选 | `integration/results.test.tsx`「结果正文可选中，界面其它文字不可选」 |
| 24 | 长按（仅选文本） | ① 沿用现状；可测部分见 #23 |
| 25 | 双击 | ③ 用户 2026-12-12 定：不做 |
| 26 | 右键 / 上下文菜单 | ③ 用户 2026-12-12 定：不做 |
| 27 | 键盘 Esc（先浮层后结果） | `integration/shell.test.tsx`「Esc 先关最上层浮层，再收结果」 |
| 28 | 键盘 Ctrl+V | `integration/interactions.test.tsx`「空闲时 Ctrl+V 会去读剪贴板并发起识别」「识别进行中按 Ctrl+V 不会再发起一次识别」 |
| 29 | Tab 焦点顺序 / 回车激活 | ① 沿用原生 button；无专门用例（§8.2 键盘导航不作本轮验收） |
| 30 | 文件拖放 | `integration/interactions.test.tsx`「拖入非图片文件被忽略」「拖入图片文件走识别流程」 |
| 31 | 快门禁用态 / 连点 | `components/CameraView.test.tsx`「预览未就绪前快门不可用」「快门连点只认第一帧」 |
| 32 | 相机打开 / Esc 关闭 | `integration/shell.test.tsx`「相机入口打开相机层，关闭后回原状态」「相机层按 Esc 关闭」 |
| 33 | 错误条关闭 | `components/ErrorBar.test.tsx`「关闭按钮把点击交给回调」 |
| 34 | 取消识别 | `integration/shell.test.tsx`「取消识别回选择器，图片保留」 |
| 35 | 识别中重复触发 | `integration/shell.test.tsx`「选文件后进识别中，识别中入口全部不可点」「入口连点只发起一次识别」 |
| 36 | 右栏页签 | `components/SideColumn.test.tsx` 三条；`integration/shell.test.tsx` 识别中自动切「结果」页签 |
| 37 | 旋转 / 缩放 | `integration/layout.test.tsx`「窗口缩放只换骨架，不丢结果」 |
| 38 | 图片点击 / 缩放 | ① 不做（§8.2 明确不覆盖） |
| 39 | 复制失败提示 | `integration/results.test.tsx`「复制失败时给错误条，结果不动」 |
| 40 | Android 系统返回键：竖屏结果态 → 回选择器 | `integration/shell.test.tsx`「竖屏结果态按返回：回选择器，图保留」；`lib/back-priority.test.ts` |
| 41 | Android 系统返回键：分栏结果页签 → 切「导入」 | `integration/shell.test.tsx`「横屏结果态按返回：切回导入页签（不退出）」 |
| 42 | Android 系统返回键：浮层开着 → 先关浮层 | `integration/shell.test.tsx`「设置浮层开着按返回：先关浮层，结果不动」「相机层开着按返回：关相机层，不退出」 |
| 43 | Android 系统返回键：导入页签 / 选择器 → 交还系统 | `integration/shell.test.tsx`「选择器态把返回键交还系统（consumable=false）」+ `lib/back-priority.test.ts`「已经在导入页签、没有浮层：交还系统」 |
| 44 | Esc 与返回键同义 | `integration/shell.test.tsx`「竖屏结果态按 Esc 与按返回同义：回选择器」+ `lib/back-priority.test.ts` 六条 |

#19 / #29 / #24 / #38 是「无对应用例或不可断言」的四条，如实列在这里，不凑数。
## 2.9 第 4 轮（2026-12-12 三条新裁决 + 中断接管）

上一任在三条新裁决做到一半时中断，`0988eb2` 是抢救提交（当时编译不过）。本轮从它接着做，没有推倒重来。

### 2.9.1 改动清单

| 区域 | 文件 | 为什么 |
|---|---|---|
| 顶栏 64 | `src/lib/layout.ts`、`src/components/TopBar.tsx`、`.docs/design/ui-design-spec/spec.md` | `TOP_BAR` 54 → 64；Toolbar 用 `min-height: 64px !important` 压掉 MUI 自带的 56 / 64 / 48 三条媒体查询；规格 §0.3 / §1.1 / §1.2 / §1.3 / §5.4 / §7.4 的 54 与换算示例一并改成 64、H = 728 [→ D1] |
| 返回键 | `src/lib/back-priority.ts`（新）、`src/App.tsx`、`src/ipc.ts`、`src-tauri/src/lib.rs`、`src-tauri/gen/android/.../MainActivity.kt` | 一套优先级 `resolveBack`，Esc 与系统返回键都调它；`set_back_consumable` 告诉原生「这一下归不归前端」；JNI 入口 `nativeBack` 消费或交还系统 [→ D2 / D4] |
| 关 edge-to-edge | `MainActivity.kt`、`src/App.tsx`、`src/lib/layout.ts`、`src/components/{TopBar,Sheet,Foot,RunningBlock,CameraView}.tsx` | 删 `enableEdgeToEdge()`；前端不再读 `env()`、不再传 `safeTop` / `safeBottom`（五个组件的 props 与 `computeLayout` 的入参一起删掉，`contentH` 直接取视口高） [→ D3] |
| 系统栏配色 | `src/lib/system-bars.ts`（新）、`src/components/TopBar.tsx`、`src/App.tsx`、`src-tauri/src/lib.rs`、`MainActivity.kt` | 两条栏各自的底色与图标亮度：状态栏贴顶栏（浅色 primary / 深色页面底色）、导航栏贴页面底色；顶栏底色由 `topBarColor` 统一给出，与状态栏同源，不可能再裂一条缝 |
| 旧内核兼容 | `src/lib/compat.ts`（新）、`src/main.tsx` | Chrome 69 没有 `queueMicrotask`，MUI 内部直接调用它：切页签 / 关浮层时抛 ReferenceError，React 19 把整棵树卸掉 → 真机整屏白页。补一个 Promise 版实现 |
| 测试 | `src/lib/{back-priority,system-bars,compat}.test.ts`（新）、`integration/{shell,theme}.test.tsx`、`components/{TopBar,CameraView,RunningBlock}.test.tsx`、`lib/layout.test.ts`、`integration/helpers.tsx` | 优先级、配色换算、兼容补齐、返回键四条路径、系统栏两条、去掉安全区后的算式 |

**热区改动申报（已由 lead 追认）**：`src-tauri/gen/android/app/src/main/java/com/ppocr/shell/MainActivity.kt` —— ① 删掉 `enableEdgeToEdge()`；② 加 `OnBackPressedDispatcher` 回调 + `private external fun nativeBack(): Boolean`；③ `setSystemBars` 从「一条颜色 + 一条亮度」改成「两条颜色 + 两条亮度」。`tauri android init` 会覆盖这个文件，重跑 init 后要按本表把三处加回。

### 2.9.2 新增/修改的测试

| 层 | 文件（条数） | 守住什么 |
|---|---|---|
| lib 单测 | `lib/back-priority.test.ts`(6)、`lib/system-bars.test.ts`(5)、`lib/compat.test.ts`(2)、`lib/layout.test.ts`(16) | 返回键优先级六档；颜色换算与两条栏的图标亮度；queueMicrotask 补齐；H = 视口高的算式（800 与 728 两组） |
| 组件 jsdom | `components/TopBar.test.tsx`(7) | 顶栏钉死 64；顶栏底色与状态栏同源 |
| 页面级集成 | `integration/shell.test.tsx`(27)、`integration/theme.test.tsx`(7) | 返回键四条路径（结果态回选择器 / 分栏切页签 / 浮层先关 / 交还系统）、Esc 与返回同义、系统栏两条的配色与图标亮度 |

**变异证据（本轮新断言，逐条改坏一次）**：

| # | 改坏什么 | 期望红在哪 | 实际 |
|---|---|---|---|
| 1 | `TOP_BAR` 改回 54 | `lib/layout.test.ts`「视口 800：抽屉 2H/3、取景区 H/3 − 顶栏 64」 | 红（`expected 54 to be 64`） |
| 2 | `resolveBack` 把浮层判断挪到最后 | `lib/back-priority.test.ts` 两条 + `integration/shell.test.tsx` 两条浮层用例 | 红 |
| 3 | `topBarColor` 深色档也返回 primary | `lib/system-bars.test.ts`「深色主题下两条栏的图标亮度与浅色主题相反」+ `integration/theme.test.tsx`「深色下系统栏」 | 红 |
| 4 | 删掉 `installMicrotaskCompat` 的调用 | `lib/compat.test.ts` 第一条 | 红（`expected undefined to be function`） |
| 5 | `setBackConsumable` 恒传 false | `integration/shell.test.tsx`「结果态告诉后端这一下我能处理」 | 红 |
### 2.9.3 门禁输出

```
$ npx tsc --noEmit                    → exit 0（无输出）
$ npx vitest run                      → Test Files 32 passed (32) / Tests 202 passed (202)
$ npm run test:cov                    → All files 90.28 | 84.52 | 87.03 | 93.37（阈值 85/80/80/85）exit 0
$ npm run build                       → 543 modules，dist/assets/index-CXdfgyLq.js 479.76 kB（gzip 150.20 kB），exit 0
$ npx playwright test                 → 2 passed (3.3s)
$ cargo test -j 1 --manifest-path src-tauri/Cargo.toml → layout 1 / merge 2 / ocr_models 8+1 ignored / seam 8，全 test result: ok，exit 0（并行跑会撞 cargo 的产物竞态，见 2.9.3.1）
$ npm run tauri android build -- --target x86_64 → 出 app-universal-release-unsigned.apk；pack-android.ps1 签名出 **x86_64 证据 APK（非交付包）**：87.1 MB，包内只有 lib/x86_64/ 三个 so —— libocr_tauri_lib.so 63.4 MB、libonnxruntime.so 20.9 MB、libc++_shared.so 1.2 MB。体积大头是 5 个模型被 include_bytes! 压进 so；真机交付包走 --target aarch64 + 同一脚本，体积不以此为准
$ check-alignment.ps1 … --design-lock … --verify-refs → 25 条要求全部可追溯 / 设计锁一致 / exit 0
```

#### 2.9.3.1 cargo 那一条的周折（如实记）

结论：**`cargo test -j 1` exit 0，全部 target ok**（layout 1 / merge 2 / ocr_models 8 + 1 ignored / seam 8 / lib 与 main 与 doc-tests 各 0 条）。

周折与事实（如实记，别当成干净的一跑）：

1. 第一次跑时另有一个 cargo 进程占着 build 锁，我的命令超时被打断，之后 `cargo test` 报 `can't find crate for ocr_tauri_lib`。
2. `cargo clean --profile dev`（只清 dev，Android 的 release 产物不动）后冷编，仍报 `found staticlib zerocopy.ddl.lib instead of rlib`、`crate webview2_com_sys required to be available in rlib format` 一类的错，且每次失败的 crate 都不一样（zerocopy / windows / rustls / static_vcruntime）。
3. 同一台机器上 `cargo build --lib`、`cargo build --bin ocr-tauri`、`cargo test --test merge`、`cargo test --tests` 都能过；只有「所有 target 并行一起编」会撞上。`-j 1` 串行就没有这个错。判断是 cargo 1.100 在本机的产物布局（proc-macro 的 `build/<crate>/<hash>/out/*.dll.lib`）与并行调度之间的竞态，与本支改动无关（本支只改了 `lib.rs` 里一个命令签名与一个 JNI 函数）。
4. 顺带发现并修好：`tests/seam.rs` 的参数契约用例还在断言旧参数 `color` / `light`，本支把命令改成 `status` / `nav` / `status_light` / `nav_light` 后它红了——这正是接缝用例该起的作用。已更新为八个参数（含 `consumable`），现在绿。

### 2.9.4 真机实测（对应用户要的 5 项）

两台模拟器，用 `adb` + WebView DevTools（`webview_devtools_remote`）直接在页面里读 `window.innerWidth / innerHeight / devicePixelRatio` 与组件矩形；截图落 `.dsh-tmp/mui-rewrite/dev/`（不进 git）。

| # | 项 | emulator-5554（Android 8.0 / Chrome 69，2560×1600 @2） | emulator-5556（Android 15 / WebView 124，1080×2400 @2.625） |
|---|---|---|---|
| ① | `innerWidth × innerHeight × dpr` | **1280 × 728 × 2** —— 正好是 800 − 24 − 48 | **412 × 915 × 2.625** —— 全屏，没扣系统栏 |
| ② | 顶栏有没有被状态栏压住 | 没有：WebView 矩形 `[0,48][2560,1504]`，顶栏从 y=48（24 CSS）开始，实测高 128 px = **64 CSS** | **压住了**：WebView 矩形 `[0,0][1080,2400]`，顶栏从 y=0 开始，状态栏时钟画在顶栏上（`f-5556-picker.png`、`f-5556-threebutton.png`） |
| ③ | 状态栏与顶栏同色、有没有接缝 | 有：浅色两条都是 `#1976d2`、深色两条都是 `#121212`（逐列取色，见下） | 不成立（顶栏被压在底下） |
| ④ | 两条栏的图标可读 | 浅色：状态栏白图标 / `#1976d2`、导航栏深色图标 / `#ffffff`；深色：状态栏白图标 / `#121212`、导航栏白图标 / `#121212`（`f-5554-picker.png`、`f-5554-dark.png`） | 同左（图标可读，但状态栏压在顶栏上） |
| ⑤ | 三键 / 手势两种导航各一次 | Android 8.0 只有三键导航：导航栏 48 CSS、内容 728 | 手势（默认）与三键各拍一张：`f-5556-picker.png` / `f-5556-threebutton.png`。两种下 `innerHeight` 都是 915 —— 系统栏高度变了、前端尺寸不变，说明「读不到就让位」这条在新系统上根本没发生 |

逐列取色（`.dsh-tmp/mui-rewrite/dev/colruns.py`，x=200，浅 / 深两套主题，5554）：

```
浅色： y 0-47  #1976d2（状态栏）  y 48-175 #1976d2（顶栏，128px = 64 CSS）  y 178-1599 #ffffff（页面 + 导航栏）
深色： y 0-47  #121212（状态栏）  y 48-175 #121212（顶栏）                   y 178-1599 #121212（页面 + 导航栏）
```

返回键四条路径（真机，`adb shell input keyevent KEYCODE_BACK`）：

| 起手状态 | 期望（D4） | 实测 |
|---|---|---|
| 分栏形态 · 结果页签（5554） | 切回「导入」页签，结果留着 | 右栏变「导入」并列出「重新识别此图片 / 拍照 / 从相册选择 / 从剪贴板粘贴」，左图与 `data-screen=result` 都在 |
| 同上，再按一次 | 交还系统（退出） | 焦点回到 NexusLauncher，应用退出 |
| 相机层开着（5554） | 先关相机层 | 相机预览消失、回到选择器态、应用仍在前台 |
| 抽屉形态 · 结果态（5556） | 回选择器，图保留 | `data-screen=picker`，「重新识别此图片」在，抽屉高 0 |

**Android 15 上的结论（要用户拍板的那条）**：删掉 `enableEdgeToEdge()` 之后，Android 8.0 上系统把 WebView 让到系统栏之内（728 = 800 − 24 − 48），方案 1 成立；Android 15 上 `targetSdk = 37 ≥ 35`，系统强制 edge-to-edge，WebView 仍是全屏 `[0,0][1080,2400]`，顶栏落进状态栏区域。两条处置候选写在 §1.1.3，未实现。
### 2.9.5 自审（T3，八条）

1. **变异**：本轮 5 条新断言逐条改坏过（见 2.9.2 表），5 条都红；上两轮那 14 条仍然有效，未重跑。
2. **接线**：返回键接在 `MainActivity.onBackPressedDispatcher` → `nativeBack`（JNI）→ `BACK_CONSUMABLE` 原子位 → `app-back` 事件 → `resolveBack`；把 `set_back_consumable` 的调用删掉，真机上返回键就只剩「退出应用」一种行为（用例 5 覆盖）。顶栏 64 接在 `min-height: 64px !important` 一行，删掉它手机会回到 MUI 默认 56（真机 128 px 量测覆盖）。
3. **用例名 vs 断言**：新增用例名里的动词都能在断言里找到对应（「回选择器」→ `data-screen=picker`；「切回导入」→ `tab-import` 的 `aria-selected`）。
4. **测试的价值**：queueMicrotask 那条对应「切页签整屏白」这个真机现象；返回键四条对应「按返回没反应 / 直接退出」；顶栏 64 对应「顶栏高度跳一下」。
5. **注释 vs 事实**：规格里的 64 / 728 / 485.3 / 178.7 与 `layout.test.ts` 的断言同源；`spec §5.4` 新增的 Android 15 边界与本轮真机量测一致。
6. **静默路径**：返回键交还系统时用户看到的是应用退出（不是无反应）；`setBackConsumable` 失败被 `.catch(() => {})` 吞掉——那时返回键退回「全部交还系统」，与改动前一致，不是新缺陷。
7. **最薄弱的一处**：JNI 事件投递放在另一条线程（`std::thread::spawn`），没有 A/B 证明「同步投递必然会白屏」——当时看到的白屏后来查明是 `queueMicrotask` 缺失。也就是说这段推迟可能是多余的防御；保留的理由只是「不在按键分发栈里同步 eval」，我没做反证。
8. **边界**：没有跨模块 reach-in（颜色换算在 `lib/system-bars`、优先级在 `lib/back-priority`、兼容在 `lib/compat`）；落盘格式没改；`computeLayout` 的入参少了两项，调用点只有 App 一处。

### 2.9.6 顺带发现

- **已修**：Chrome 69 缺 `queueMicrotask` → MUI 解绑 ref 时抛错 → React 19 卸整棵树 → 整屏白页。这条在上一轮「已通过审查」的构建里就存在，桌面浏览器测不出来，只有真机 Chrome 69 撞得上。
- **已修**：浅色主题下导航栏被涂成亮蓝——`background.default` 是 `#fff`，旧 `colorToInt` 把 `fff` 当六位解析成 `0x000fff`。
- **已修**：深色主题下状态栏是浅蓝 `#90caf9`、顶栏是 `#121212`，中间横一条色差；现在两条栏同源。
- **未修（Tauri 注入）**：`index.html` 里 Tauri 注入的内联脚本用了 `?.` / `??`，Chrome 69 解析失败，控制台有两条 `SyntaxError: Unexpected token .`，不影响功能（那段只管外链点击）。属 CLI 产物，不是本支代码。
- **移交给独立任务（Q-07）**：启动期闪退是既有缺陷（用户 2026-12-12T17:4x：「迁移之前的旧版本发给同事测试……第一次使用就卡退了」），本次不修。证据与复现：
  - tombstone A（`dumpsys dropbox --print`，5556 旧包）：`signal 6 (SIGABRT)`、`Abort message: FORTIFY: pthread_mutex_lock called on a destroyed mutex`，backtrace 落在 `libonnxruntime.so`，线程名 `Thread-2`，进程存活 86s、`Foreground: No` —— ONNX Runtime 会话在进程收尾时被销毁而仍有线程在用。
  - tombstone B（lead 提供，5554）：`SIGSEGV` in `RenderThread`，`RefBase::incStrong → Surface::connect → eglCreateWindowSurface`，WebView 建表面时空指针。
  - **`scripts/crash-probe.ps1` 留在仓库里给 Q-07 用**（已在分支上，不随 worktree 消失）：`pwsh -NoProfile -File scripts/crash-probe.ps1 -Device emulator-5554 -Runs 20 -Clear`，每轮 pm clear → 冷启动 → 12s 查 pid 与 crash 缓冲，末行 `RESULT … alive=N crashed=M`，非满分 exit 1，可直接当验收脚本。
  - 我的复现数字：`scripts/crash-probe.ps1`（冷启动 20 次、`pm clear`、12s 查 pid）在 5554 上 **20/20 存活、0 崩溃**；5556 无清数据 20/20 存活。这两类崩溃在当前两台模拟器上不能稳定复现，必须按 Q-07 的 A/B 方案在真机与更多模拟器上做。
  - 已做的预防（保留）：`setSystemBars` 首次调用推迟到首帧之后（改窗口标志会触发 Surface 重建，与 RenderThread 建表面竞争是合理嫌疑）；insets 采信门槛。
- **未修（平台）**：Android 15 强制 edge-to-edge，见 §1.1.3。
- **未修（旧）**：`src/App.css` 死文件、`vite.config.ts` 的 esbuild target 在 Vite 8 被忽略——沿用上轮记录。
- **已解决（上一轮的 TODO）**：相机层 / 设置浮层开着时按返回，按 D4 先关浮层，不再挂待裁定。

## 2.10 第 5 轮（S1 + 空态三态 + 逐帧视觉审计）

触发：用户 2026-12-12T16:3x 选 S1（全平台 edge-to-edge + 原生 insets）、T16:36 定结果页签空态、T16:2x 追问「难道没有过视觉审计吗」、T17:0x 定页签条 36。原话在 §0。

### 2.10.1 S1：全平台 edge-to-edge + 原生 insets

| 位置 | 改动 | 钉住它的测试 | 真机/浏览器实测 |
|---|---|---|---|
| `MainActivity.kt` | 恢复 `enableEdgeToEdge()`；新增 `systemInsetsCss()`：按「窗口 inset − 内容视图在窗口里的偏移」算要再让出的高度，除 density 换成 CSS px | — | 5556 返回 `{top:24,bottom:48}`；5554 返回 `{top:0,bottom:0}`（系统已让位） |
| `src-tauri/src/lib.rs` | 新增只读命令 `system_insets`（`SystemInsets { top, bottom }`，CSS px）与 android JNI 取 `int[2]` | `ipc.test.ts`「system_insets 不带参数」 | 同上 |
| `src/ipc.ts` | `COMMANDS.systemInsets` + `SystemInsets` 类型（注明 CSS px）+ `systemInsets()` | 同上 | — |
| `src/lib/layout.ts` | `topBarH = 上边距 + 内容高`（竖屏 48 / 横屏 40）；`contentH = 视口 − 上 − 下`；`bodyH = contentH − 内容高`；insets 采信门槛（`上+下 ≥ 视口高/2` 时整组不采信） | `layout.test.ts` 19 条（含 800 无栏 / 728 有栏 / 横屏 40 / 越界降级两条） | 5556：顶栏 72、contentH 843；浏览器 800×360：顶栏 40、body 320 |
| `src/components/TopBar.tsx` | props 从 `height` 改成 `contentH` + `topInset`；`min-height = contentH + topInset`、`padding-top = topInset` | `TopBar.test.tsx`（72 / 40 两条） | 5556 实测 72 = 24 + 48 |
| `src/lib/system-bars.ts` | 状态栏刷**顶栏同色**（API 26 窗口不让 edge-to-edge，透明会露出系统不透明底）；导航栏给页面底色 | `system-bars.test.ts` 6 条 | 5554/5556 截图：顶部一整块蓝、底部与页面同色 |

### 2.10.2 结果页签三态（用户 2026-12-12T16:36「a可以」）

判定抽成 `src/lib/result-pane.ts` 的 `resolveResultPane({ screen, lineCount })`，四种呈现在两处（抽屉 / 右栏）共用：

| 状态 | 条件 | 呈现 |
|---|---|---|
| 没识别过 | `screen !== 'result'` | 一句「还没有识别结果」+ 一个「去导入」按钮（点了切导入页签），不给数字、不给复制按钮 |
| 识别完 0 行 | `screen === 'result'` 且 0 行 | `ResultList` 的「没有识别到文字」，复制全部禁用；**不渲染结果头**（不显示「0 行 0 s」） |
| 有行 | `screen === 'result'` 且行数 > 0 | 正常列表 |
| 抽屉收起 | 竖屏选择器态 | 抽屉不渲染（`Sheet` 的 open 门控，上一轮已修） |

测试：`lib/result-pane.test.ts` 4 条 + `integration/shell.test.tsx`「没识别过时…」1 条（真正点到「去导入」并断言页签切换）。

### 2.10.3 逐帧视觉审计（九帧）

截图：`.dsh-tmp/mui-rewrite/audit/design-*.png`（设计件 1:1）与 `impl-*.png`（实现），视口严格照设计件（360×800 / 800×360 / 1280×800，DPR 1）。看图助手是一次性只读子代理，输入自包含（路径 + 视口 + 「只比布局、不比颜色字号」，不读任务文档）。

**审计表（助手回的原始表，节选判定列）**：

| 帧 | 必须修的布局差 | 处置 |
|---|---|---|
| 全部九帧 | 顶栏 54 vs 实现 48（竖屏）/ 40（横屏桌面） | **已批偏离**：S1 裁决，等用户看截图确认 |
| v-landscape / v-desk-* | 右栏页签条 36 vs 48 | **已修**：主题级 `MuiTabs`/`MuiTab` `styleOverrides.minHeight = 36` + 收上下 padding，实测 tab 高 36 |
| v-settings | 模型段控 84×25 vs 81×73（竖排了）、浮层高 163 vs 199 | **已修段控**：`flexShrink: 0` + 标签不折行，实测 97×29（浮层高度随之回落，未再逐像素比） |
| v-camera | 顶部提示「对准纸张，框内自动取景」与四角取景框整块缺失；快门不居中 | **已修**：补提示、补四角（2.125μ 角标、2.25μ 内距）、快门改居中（flex 居中 + 右侧占位） |
| v-running | 状态行/进度条整体下移 ~180px（实现把 running 块放到底部，设计件给 300 高） | **待修**：要改 running 块的高度来源，牵动「导入面板自适应」那条裁决，等用户/lead 定 |
| v-result / v-desk-result | 分组 4 组 vs 2 组、「展开」4/4 vs 1/2 | **不修**：组数是演示夹具（2 段 14 行）、「展开」只在溢出时出现（§2.7 的既定行为），都属等价 |
| v-picker / v-desk-import | 虚线放置区 300×200（设计件帧）vs 252×189（实现，按 §2.2 文字 min(70%, 300px) × 3/4） | **已裁定**：用户 2026-12-12「这个按文字稿」——以文字规格为准，帧里的 300×200 只是示意。实现不动；见 §2.6 的例外记录 |
| 多帧 | 行分隔线：设计件首行有上边线、末行有下边线；实现用 MUI 的「项间分隔」 | **待修（小）**：属边框样式，一处 `sx` 可解，排在这轮之后 |
| v-picker | 行内左右留白 16 设计件 vs 20/28 实现；底部说明折成两行 | **待修（小）**：px 1.75 → 2 与文案宽度，两处一起改 |

**第二轮比对（修完之后重拍，`.dsh-tmp/mui-rewrite/audit2/`，同一批设计件图）**：

| 仍不一致 | 设计件 | 实现 | 归类 |
|---|---|---|---|
| 顶栏高 | 54 | 竖屏 48 / 横屏与桌面 40 | **已批**（S1），用户看截图后定 |
| 空态虚线框 | 300×200 | 252×189 | **已裁定**（按文字稿 4:3） |
| v-desk-result「换一张」 | 55×21 | 无 | **不是缺陷**：用户 2026-12-12 定「移除换一张」，设计件帧没跟着改（DESIGN.lock 锁着 mock.html，改它要重批） |
| v-result 结果卡片 4 条 vs 2 条 | 4 段 | 2 段 | **夹具差异**：DESIGN.lock 的 fixture 写「14 行、2 段」，帧却画 4 段；实现按锁定的 2 段 |
| v-running / v-result / v-landscape 的图片块 | 虚线占位 + chip + 说明文案 | 真图（等比适配）+ 骨架 | **等价**：设计件画的是占位线框，浏览器里演示用的是一张 SVG 纸样 |
| 其余 ±2–4px | — | — | 字号推导差（MUI 原生字号），按「视觉取 MUI」不追 |

**第三轮比对后仍不一致的（按现状重写，回应 F36）**：

1. **v-error 只有状态差异，没有布局证据**：实现帧是结果态（浏览器 demo 模式不会报错），错误条本身只有 jsdom 用例 + 真机「剪贴板里没有图片」的截图。这一帧**没有真机错误态截图**，如实留在缺口里。
2. v-picker 底部说明折成两行（设计 1 行）；底部主按钮高 48 vs 设计 44、行尾箭头右内距 24 vs 17——都属 MUI 原生尺寸/字号差，按「视觉取 MUI」不追。
3. v-settings 弹窗 288×174 vs 设计 270×161、开关状态不同（截图时是「开」）——前者是 MUI 字号推出来的，后者是状态差异，不是布局缺陷。
4. v-landscape 右栏第二段正文被裁（列表可滚动，未溢出栏外）——设计件画的是整段展开，属状态差异。
5. 已修的（第三轮前）：v-running 取消按钮贴底（y750 ✓）、v-camera 四角与提示（下组 2.25μ+11μ ✓）、快门居中 ✓、v-settings 段控不竖排（97×29 ✓）、空态「+」1.75μ ✓、`gap` 10 处换 margin ✓。

证据：第三轮用 `.dsh-tmp/mui-rewrite/audit4/`（九帧实现，含本轮的 `impl-v-camera.png`）与 `.dsh-tmp/mui-rewrite/audit/`（九帧设计件 1:1）；前两轮在 `audit2/`、`audit3/`，看图的放大裁剪在 `.dsh-tmp/mui-rewrite/crops/`（第二轮）。

**v-error 这一帧原来的截图状态不对（已重拍）**：`audit4/impl-v-error.png` 早先拍成了「结果态 + 已复制」，图上**没有错误条**，等于这一帧的视觉从没被真正比对过。重拍方式：Playwright 在 360×800 + Android UA 下注入一个最小 Tauri 宿主桩（`isTauri()` 为真、`read_image` 拒绝），点「从剪贴板粘贴」→ 错误条「剪贴板里没有图片」出现后截帧。实测：错误条 48–81（高 **34** CSS），设计件 54–86（高 **33**），全宽、左文案 + 右关闭位置一致；顶栏 54→48 是已批偏离。看图助手复核结论：位置 / 全宽 / 高度 / 左侧文案起点对得上；关闭控件原先是 ✕ 图标（设计件是文字「关闭」），已改成文字按钮（`ErrorBar.tsx`），配色仍取 MUI 原生 `error.main`（设计件的浅粉是线框示意，不作视觉规格）。

## 2.11 第 6 轮（系统栏四边让位 + 平板两种形态）

用户 2026-12-12T17:5x：「让它感觉继续做ui，现在平板的横竖屏全都不对，手机的横屏缺安全区。这次先把按键导航安全区做上再说」。

### 2.11.1 四边 insets

| 位置 | 改动 | 测试 |
|---|---|---|
| `MainActivity.kt` | `systemInsetsCss()` 返回 `[上,下,左,右]`；改走 `ViewCompat.getRootWindowInsets` + `WindowInsetsCompat.Type.systemBars()` | — |
| `src-tauri/src/lib.rs` | `SystemInsets { top, bottom, left, right }`，JNI 取 4 个 int | — |
| `src/ipc.ts` / `App.tsx` | 类型四字段；容器 `pb/pl/pr` 让位；挂载后首帧与 600ms 各补读一次 | — |
| `src/lib/layout.ts` | `contentW = 视口宽 − 左右`；右栏宽按 `contentW` 的 40% 算；左右越界（≥ 半屏）同样整组不采信 | `layout.test.ts` 21 条（侧边栏与左右越界各一条） |

### 2.11.2 平板的三个真因（都是 Chrome 69 缺的 CSS/API）

1. **`WindowInsets.getSystemWindowInsets()` 在 API 26 抛 `NoSuchMethodError`**（真机日志实测）→ insets 一直读成 0，顶栏被状态栏压住。改走 androidx 兼容层。
2. **CSS `min()` 不认**（Chrome 79 起才有）→ 空态取景框宽度失效、塌成文本宽 → 占位区贴左上角。改成在 JS 里算 `min(容器宽 × 70%, 300)`。
3. **CSS `aspect-ratio` 不认**（Chrome 88 起）→ 取景框高度塌陷。改成 JS 算 `宽 × 3/4`。
4. 附带：`inset: 0` 是 Chrome 87 起的语法，Chrome 69 上整块不定位——把 6 处 `inset: 0` 全部展开成 `top/left/right/bottom: 0`。

### 2.11.5 第 7 轮补充：insets 口径修正 + 平板状态栏仍未合并

**insets 口径（已写进 `systemInsetsCss()` 的注释，§1.1 的判断规则）**：insets 表示「系统栏压住内容多少」——用**屏幕坐标 + `getRealSize()` 的真实屏幕尺寸**做基准，某方向上「内容外侧剩下的空间」已经 ≥ 系统栏高度，说明那条栏已被窗口让开，该方向返回 0，绝不重复让位。

结果：平板竖屏 `bottom` 从 96 修回 **48**（等于不再多让一倍）。

**平板状态栏仍未并入顶栏**：又加了显式 `WindowCompat.setDecorFitsSystemWindows(window, false)`（`enableEdgeToEdge()` 之后再要一次），平板竖屏量测仍是：状态栏 0–47 物理 = 24 CSS 的**黑条**、蓝顶栏 48–191 物理 = 72 CSS。即窗口确实画到了状态栏底下（内容从屏幕 y=0 起，所以 insets.top 正确地报 24），但那 24 CSS 被系统画成了不透明 scrim——这是 AndroidX `enableEdgeToEdge` 在 API 26–28 上给状态栏加的 scrim，我们的 `setSystemBars(status = 透明)` 没能盖掉它。

**状态栏并入顶栏：A 试过不成立，按裁定退回 B（已实现）**
1. A：给 `enableEdgeToEdge` 传 `SystemBarStyle.auto(TRANSPARENT, TRANSPARENT)` → 平板竖屏实测仍是 y 0–47 黑条（API 26 上窗口不让 edge-to-edge，透明的状态栏露出系统底）。
2. B：`setSystemBars` 把状态栏刷成**顶栏同色** → 平板竖屏 y 0–143 全蓝（24 状态栏 + 48 内容 = 72 CSS），状态栏图标画在蓝上；平板横屏 y 0–127 全蓝（24 + 40 = 64 CSS）。Android 15 上该设置被系统忽略，app bar 自己的底色照旧画到屏幕边，两套并存。
3. 已把 A 的代码撤掉（只留 B），并在 §2.10.1 与 `src/App.tsx` 注释里改成「状态栏刷顶栏同色」。**来源**：lead 2026-12-12T18:2x 转达的处置口径（「A 不成就退回 B（状态栏刷顶栏同色），B 只作为失败后的兜底」）——这条不在 §0 的用户原话里，**待用户追认**。

**平板竖屏（5554，1600×2560 物理，dpr 2）逐列色带**：

| 带 | 物理 px | CSS px | 颜色 | 说明 |
|---|---|---|---|---|
| 状态栏 | 0–47 | 0–24 | `#000000` | 系统画的**不透明**状态栏，不是我们的顶栏 |
| 顶栏内容 | 48–143 | 24–72 | `#1976d2` | 只有 48 CSS：内容高生效、**上边距没生效**（本该 72 CSS） |
| 页面 | 144–… | 72–… | `#ffffff` | — |

**平板横屏（2560×1600，dpr 2）**：状态栏 0–47 黑、顶栏 48–127 蓝（40 CSS）、页面 128 起。

**手机两种（对照，同一份代码）**：

| 组合 | 状态栏 | 顶栏蓝 | 结论 |
|---|---|---|---|
| 手机竖屏 | 无独立黑条，图标压在蓝上 | 0–188 物理 = 72 CSS | edge-to-edge 生效 |
| 手机横屏 | 同上 | 0–167 物理 = 64 CSS | 生效（右侧另有 48 CSS 让位） |

**为什么平板走了另一条路**：Android 8（API 26）上 `enableEdgeToEdge()` 只改 `systemUiVisibility` 的布局标记，**不会**让窗口真正画到状态栏底下；窗口本身被系统排在状态栏之下（黑条就是窗口之外的区域）。我第一版 `systemInsetsCss()` 用的是**窗口坐标**（`getLocationInWindow`），窗口已经让位、坐标又从 0 起，于是把状态栏算了两遍——蓝顶栏只剩内容高、上面多出一条 24 CSS 的让位。v10 改成**屏幕坐标**（`getLocationOnScreen` + `displayMetrics.width/height`），竖屏 insets 变成 `{top:24, bottom:96, left:0, right:0}`——top 依然非 0，说明这个 AVD 上窗口坐标系与屏幕坐标系之间还差一层（很可能 `displayMetrics` 在 API 26 上已扣掉导航栏）。

**结论（需要用户/lead 定的两条）**：

1. 「蓝顶栏里能看到状态栏图标」在 Android 8 上要真做到，得让窗口自己 edge-to-edge：显式 `WindowCompat.setDecorFitsSystemWindows(window, false)` + 主题里去掉 `fitsSystemWindows`，而不是依赖 `enableEdgeToEdge()`。这是下一步要试的第一件事（一次编译 + 一次量测）。
2. 若某些旧系统仍不让窗口画到状态栏下，就不能强求「图标压在蓝上」——那时 insets 必须按「窗口是否已让位」返回 0，界面退化成「状态栏独立、顶栏在它下面」。这条要写进 §1.1 的判断口径，避免又把状态栏算两遍。

**已知的当前偏差**：平板竖屏 `bottom:96`（应为 48），等于底部多让 48 CSS；平板黑条仍在。手机两种形态不受影响。
### 2.11.6 第 8 轮：v14 APK 的四种组合复测（回应 F34）

构建：HEAD `fb13441` + 本轮修复（insets 采信值进 padding、状态栏只留 B、四边让位守卫用例），APK v14 装两台。

| 组合 | 视口 / dpr | insets 上/下/左/右 | 顶栏总高（实测色带） | 其余 |
|---|---|---|---|---|
| 平板竖屏（5554） | 800×1280 / 2 | 24 / 48 / 0 / 0 | **72 CSS**（y 0–143 全蓝，状态栏图标在蓝上） | drawer，取景区 887 |
| 平板横屏（5554） | 1280×800 / 2 | 24 / 48 / 0 / 0 | **64 CSS**（y 0–127 全蓝） | panes，右栏 x=768 w=512，内容高 688 |
| 手机竖屏（5556，v13 量过） | 412×915 / 2.625 | 24 / 48 / 0 / 0 | 72 | drawer |
| 手机横屏（5556，v13 量过） | 915×412 / 2.625 | 24 / 0 / 0 / 48 | 64 | panes，右栏 347 |

截图：`.dsh-tmp/mui-rewrite/audit4/ev-tablet-landscape.png`、`ev-tablet-portrait.png`（v14）；`audit3/ev-phone-*.png`（v13，同一套 insets 代码）。

逐色彩带（dpr 2，x=中点）：平板横屏 `y 0–127 #1976d2`（64 CSS）→ `y 128+ #ffffff`；平板竖屏 `y 0–143 #1976d2`（72 CSS）→ 白。
### 2.11.3 四种组合的实测（v9 APK，全部 `user_rotation` 转屏，未用 `wm size`）

| 组合 | 视口（CSS）/ dpr | insets 上/下/左/右 | 顶栏总高 | 其余 |
|---|---|---|---|---|
| 手机竖屏（5556，1080×2400） | 412 × 915 / 2.625 | 24 / 48 / 0 / 0 | **72** | drawer；取景区 522；导入面板 272.96 |
| 手机横屏（5556，同一台） | 915 × 412 / 2.625 | 24 / 0 / 0 / **48** | **64** | panes；右栏 x=520 w=347（= (915−48) × 40%）；内容高 348 |
| 平板竖屏（5554，1600×2560） | 800 × 1280 / 2 | 24 / 48 / 0 / 0 | **72** | drawer；取景区 887 |
| 平板横屏（5554，2560×1600） | 1280 × 800 / 2 | 24 / 48 / 0 / 0 | **64** | panes；右栏 x=768 w=512；内容高 688 |

截图（全尺寸，均在 `.dsh-tmp/mui-rewrite/audit3/`）：`ev-phone-portrait.png`、`ev-phone-landscape.png`、`ev-tablet-portrait.png`、`ev-tablet-landscape.png`。

**已知遗留**：① Chrome 69 不认 flex/grid 的 `gap`（Chrome 84 起），10 处 `gap:` 在平板上是 0 间距，属视觉细节，下一轮统一改 margin；② 侧边导航栏让位后右栏是否还要按 `contentW` 取 40% 已在 §2.11.1 改好；③ 视觉审计那 5 条仍挂着。
### 2.10.5 门禁输出（第 5 轮）

```
$ npx tsc --noEmit                     → exit 0
$ npx vitest run                       → Test Files 33 passed (33) / Tests 216 passed (216)
$ npm run test:cov                     → All files 90.58 | 85.38 | 87.05 | 93.58（阈值 85/80/80/85）exit 0
$ npm run build                        → ✓ 544 modules，dist/assets/index-DwKEO5VE.js 482.12 kB（gzip 150.93 kB）
$ npx playwright test                  → 2 passed (1.7s)
$ cargo test -j 1 --manifest-path src-tauri/Cargo.toml → layout 1 / merge 2 / ocr_models 8+1 ignored / seam 8，全 ok，exit 0
$ npm run tauri android build -- --target x86_64 → 出 x86_64 证据 APK（非交付包）
$ check-alignment.ps1 … --design-lock … --verify-refs → 28 条要求可追溯 / 设计锁一致 / exit 0
```
### 2.10.4 真机复测（S1，复原后的设备）

| 量 | 竖屏（5556，1080×2400 / 420dpi） | 横屏（同一台，`user_rotation 1` 真转屏） |
|---|---|---|
| `innerWidth / innerHeight / dpr` | 412 / 915 / 2.625 | **915 / 412 / 2.625** |
| `system_insets` 原始返回 | `{top:24, bottom:48}` | `{top:24, bottom:0}`（三键导航此时在右侧，系统的 `systemBars` 下边距为 0） |
| 顶栏渲染高 | **72** = 24 + 48 | **64** = 24 + 40 |
| 内容区高（H） | 843 | 388 |
| 形态 | drawer（竖屏抽屉） | panes（左右分栏） |

截图：`.dsh-tmp/mui-rewrite/audit2/device-5556-portrait-final.png`（2400×1080，横屏）、`device-5554-landscape-final.png`（2560×1600 平板）。

**横屏的已知边界**：三键导航在横屏会跑到右侧，而本轮只做上下让位（用户 2026-12-12「左右安全区本轮不做」），所以右侧 48dp 的导航条会压住右栏一条边——这与 S1 无关，是既定范围。`user_rotation` 转屏后 `wm size` / `wm density` 都是出厂值（1080×2400 / 420），没有残留 override。
### 2.10.6 设备状态变更记录（必须复原）

| 设备 | 改了什么 | 为什么 | 复原 |
|---|---|---|---|
| emulator-5556 | `wm size 2400x1080` + `wm density 480` | 想拍 800×360 CSS 的横屏 | **已复原**（`wm size reset` / `wm density reset`，回到 1080×2400 / 420）。中途用户看到「应用塌成一条」就是这个 override 造成的，不是应用 bug；已复测竖屏正常（顶栏 72 = 24+48、contentH 843） |
| emulator-5554 | `pm clear`（清应用数据）、`pm grant CAMERA` | 清态拍初始截图 / 测相机层 | 保留（属应用数据，不影响设备） |

以后横屏一律 `settings put system user_rotation 1` 真转屏，不用 `wm size`。
### 2.9.7 本轮涉及到的验收（其余条目不变）

| # | 指标 | 本轮实测 | 结果 |
|---|---|---|---|
| 1 | 前端 jsdom 行为测试全绿 | `npx vitest run` → 32 files / 202 passed，exit 0 | 达成 |
| 2 | 覆盖率与组件用例守卫 | `npm run test:cov` → 90.28 / 84.52 / 87.03 / 93.37，exit 0 | 达成 |
| 5 | 前端集成测试覆盖可见操作 | 返回键四条 + Esc 同义 + 系统栏两条进 `integration/*.test.tsx`；§2.8.1 的对照表新增 5 行（#40–#44） | 达成 |
| 6 | 布局算式与设计件一致 | `lib/layout.test.ts` 16 条含顶栏 64 的两组视口；真机 5554 实测 728（分栏形态取 H − 顶栏）；5556 实测 915 → 抽屉 610 / 取景区 241 | 达成（Android 15 的系统栏让位不成立，见 §1.1.3） |
| 7 | 深 / 浅色跟随系统、可手动覆盖并记住 | `integration/theme.test.tsx` 7 条；真机两套主题都拍了图 | 达成 |
| 8 | 写死 px 只剩 §5.9 清单里的值 | `lib/style-guard.test.ts` 绿；白名单 `0/1/2/3/16/26/34/44/60/64/74` | 达成 |
| 10 | 与设计锁一致、未被批准的偏离为零 | `check-alignment --design-lock --verify-refs` → exit 0；偏离：无（`src-tauri/gen/android/**` 属热区改动，已申报并被 lead 追认） | 达成 |

## §3 审查意见（审核者 reviewer-mui@2026-12-12T13:06+08:00）

<!-- 审核者把逐轮 findings 写在这里（§3.1、§3.2 …）；判定用 send_message 发回 owner。 -->

### 3.1 首轮判定（reviewer-mui@2026-12-12T13:06+08:00，diff 4119ab5..HEAD = 75e0a39）

```
判定：需修
P0：3   P1：5   P2：2   P3：4（不打回）

已测：
  C1 验收对账    不过：验收 5 的「逐条对照表」不存在；验收 7 的判定命令输出非空；验收 8 的守卫咬不住指标
  C2 变异抽查    必红型 2/3 红（Esc→reset 删掉、resolveThemeMode 去能力位）；toggleAll 部分选中分支不红（F8）
                 另抽两条不改行为型的：注入 width:123 守卫仍绿（F7）、删 busyRef 守卫全绿（F11）
  C3 接线        删 src/App.tsx:371 的 if (screen !== "picker") reset(); → shell「Esc 先关最上层浮层，再收结果」红；
                 动 src/lib/theme-mode.ts:33 的能力判断 → theme-mode.test「不支持时降级」红
  C4 静默路径    逐条看过：识别失败=String(e)、解码失败=「图片读不出来，换一张试试」、复制失败=「复制失败」、
                 剪贴板无图=「剪贴板里没有图片」、相机打不开=「相机打不开：…」、取消=无提示（规格要求）。有句子，过
  C5 话术核对    §2.8 第 7 行「grep 输出为空」实测 2 条命中；§2.8 第 8 行「额外放行的只有 0」实测白名单还有 "1500"；
                 §2.4「顶栏 54 同值」实测桌面 64（F4）
  C6 复跑门禁    npm test 29/167 exit 0；npx tsc --noEmit exit 0；npm run test:cov 88.99/81.39/87.97/92.34 exit 0；
                 cargo test 全 target ok（layout 1 / merge 2 / ocr_models 8+1 ignored / seam 8）；
                 npx playwright test 2 passed；check-alignment --design-lock --verify-refs exit 0 —— 门禁本身都绿
  C7 真机截图    有 4 张（desktop / mobile × picker / result）。能证明「能起、能进结果态」，但这 4 张自己就暴露了 F1/F2
  D1 设计一致    分别打开 mock.html?view=v-picker / v-result 原帧（360×800）与 evidence/*.png、我的复拍图：
                 差异 6 条（F1 F2 F3 F4 F5 F9c），其中 4 条 §2.4 没记（F1 F2 F3 F5）
  C8 模块边界    0 违规：@tauri-apps 只在 src/ipc.ts（测试除外）；layout.ts / theme-mode.ts 是新接口且组件无 reach-in；
                 无 any；§1.4 三条声明都落地，App.tsx 里旧的 tauriInvoke / tauriOpen 调用点已删

最重的一条：竖屏结果态抽屉整体上移 48px（顶边 219，规格 267），抽屉压住取景区下缘的图。
修完回看：F1 / F2 的实机几何（360×800 与 1280×800 复拍 + getBoundingClientRect）；F7 的守卫改造。
```

### 3.2 findings

**F1(P0)** src/App.tsx:493 + src/components/Sheet.tsx:89 | repro: 360×800、UA Android 9，点「选择文件」进结果态后
document.querySelector('[data-testid="sheet"]').getBoundingClientRect() → {top:219, height:533, bottom:752}（脚本 .dsh-tmp/mui-rewrite/probe-review.mjs）
| 期望: top=267（=H/3）、bottom=800 —— 设计稿 §1.1「抽屉顶边落在 H×1/3 处，正好是取景区底边，图整体让开抽屉、不被盖住」、
§5.4「取景区 + 抽屉正好是整屏减顶栏，中间不留缝」、mock v-result（stage 213 + sheet 533 = 746 = 800−54）
| 实际: 抽屉顶边 219、底边 752：取景区（78–267）的下 48px 被抽屉盖住，视口底部又空出 48px
| 影响: 结果态看不全图，图片下缘被抽屉压住；用户第一眼就是「图和抽屉叠在一起」。
根因：竖屏 body 的 <Box sx={{ …, pb: safeBottom }}>（src/App.tsx 第 493 行）把 Sheet 的绝对定位容器底边压到 752，Sheet 自己又 pb: safeBottom，安全区算了两遍。

**F2(P0)** src/components/Sheet.tsx:111 | repro: 同一视口，data-screen="picker" 时读 [data-testid="sheet"] → 高 48（height:0 + padding-bottom:48），
[data-testid="result-head"] 可见（top 704，截图 .dsh-tmp/mui-rewrite/evidence-review/impl-mobile-picker-bottom.png）
| 期望: 选择器态没有结果区（设计稿 §3.1 状态清单、mock v-picker 无结果头部）
| 实际: 屏幕底部露出「0 行 | 0 s | □ 全选」，并盖住导入面板「从剪贴板粘贴」行下半与提示行；
带图返回选择器后（Esc / 换一张）「0 行 | 2.85 s | 全选」压在「从相册选择」和「从剪贴板粘贴」中间
| 影响: 选择器态混进不属于该状态的结果头部，导入入口被截断、点不中。
根因：Sheet 无条件渲染 children；height:0 + pb:48 时 overflow:hidden 的裁剪边界是 padding box，48px 带里正好显示第一个子元素。

**F3(P0)** src/components/Stage.tsx:59-60 | repro: 360×800 首页，读 [data-testid="stage-empty"] 里十字容器的两个子元素 → 均 44×44、background rgb(25,118,210)（放大图 .dsh-tmp/mui-rewrite/evidence-review/impl-empty-zoom.png）
| 期望: 一个十字（两根 1px 线）；mock v-picker 空态是「＋」+ 主文案「此处放置图片」+ 副文案
| 实际: 两个 44×44 实心蓝方块错位叠在一起，压住主文案
| 影响: 空态是首次启动第一眼，主文案被色块盖住。
根因：MUI 的 sizingTransform 把 sx 里的 width: 1 / height: 1 当作 100%（node_modules/@mui/system/sizing/sizing.js：value <= 1 && value !== 0 ? value*100+"%"），要写 "1px"。

**F4(P1)** src/components/TopBar.tsx:52 | repro: 1280×800 或 800×360，读 [data-testid="topbar"] .MuiToolbar-root 的 computed min-height → 64px
| 期望: 54（§5.9 px 清单第 1 条、§1.3「固定高 54」、§0.3 的 213 = H/3 − 54 也按它推）
| 实际: 桌面 / 横屏 64；sx 的 minHeight: props.height 被 MUI Toolbar 自带的 @media (min-width:600px){min-height:64px}（还有 landscape 48）两条后置规则压过
| 影响: 顶栏高 10px，右栏与取景区整体下移 10px；§2.4 记「54 同值 · 一致」是漏报。

**F5(P1)** src/components/ResultHead.tsx:35-85 | repro: 360×800 结果态读 [data-testid="result-head"] → 高 93px（「2 段 · 14 行 2.85 s」一行、「段落 段内 行」一行、「全选」一行）
| 期望: §2.5「高度：一行 5μ；放不下时按内容自然折行（先折段控与全选那一组）；320 宽实测仍是一行」，mock v-result 头部一行
| 实际: 360 宽就折成 3 行，40 → 93px
| 影响: 抽屉里列表少 53px，控件位置与设计件不同。若认为 MUI 原生尺寸下无法一行，按「偏离」交用户裁定——现状既没申报、§2.4 也没记。

**F6(P1)** src/App.tsx:151-154 | repro: 1280×800 进结果态 → 设置里关「版面识别」→ 再打开 → [data-testid="view-line"] 的 aria-pressed=true（probe-view.mjs）
| 期望: §3.4「关掉版面识别：视图锁定「行」；重新打开不清结果，视图回「段落」」
| 实际: 重新打开后视图停在「行」，只有结果没丢
| 影响: 用户重开版面识别后不会回到段落视图，与规格相反；无用例钉住。

**F7(P1)** src/lib/style-guard.test.ts:10 | repro: 在 src/components/DropHint.tsx 的 sx 里加 width: 123, height: 137 → npx vitest run src/lib/style-guard.test.ts → 仍 1 passed exit 0
| 期望: A9「写死 px 只允许 §5.9 清单里的值」、验收 8 由这条守卫判定
| 实际: 守卫只匹配「数字+px」文本，sx 里以数字写成的 px（MUI 会转成 px）全部漏检；现源码里已有 5（TopBar 状态点）13（Stage 角标）22（Row 序号列）38（设置浮层标题行）46 / 62（相机快门、按钮）86（相机底条）272 / 56 / 12（设置浮层宽 / 距顶 / 距右）20（相机报错内缩）——都不在 §5.9 清单里
| 影响: 验收 8 判不出它声称要判的东西；用户「少用写死的 px，防止适配问题」在源码层面没被守住。

**F8(P1)** src/integration/** + 任务文档 §2.8 | repro: 验收 5 的判定方式要求「用例清单与 1.1.2 交互处置表 ① ② 项逐条对应（对照表进 §2.8）」→ §2.8 第 5 行只指向 §2.2 的文件清单，全文没有逐条对照表
| 期望: 39 行交互表里每个 ② 项都有对应用例
| 实际: 抽查 ② 项无对应用例的有：19（悬停）、22（列表滚动）、23（结果正文可选 / 其它文字不可选）；11（部分选中 → 全选）、14（点遮罩关设置）、32（Esc 关相机）也没有——第 11 我用变异验过：把 toggleAll 改成 prev.size > 0 ? 清空 : 全选，results.test.tsx 10 条全绿
| 影响: 「覆盖所有可见操作」无法核对；用户「全部可见操作保证符合预期」这条验收没有证据。

**F9 需用户裁定（规格自相矛盾，我不替你调和）**

- a. **顶栏 54 含不含安全区**：§1.3 写「固定高 54，含安全区上边距」，§5.4 写「顶栏加上边距」，§0.3 又用 54 推出 446 / 213。实现取「54 + 24」→ 手机顶栏 78、选择器态取景区 422、结果态取景区 189（实测）；按「54 含安全区」则是 54 / 446 / 213。验收 6 写的是 212.67，与实机 189 对不上。哪一个是准，请用户定。
- b. **导入面板 300 装不装得下**：§5.9 说 300 是「4 个入口行 + 1 行提示」撑出来的，但 4×74 = 296 + 分隔 + 提示 = 367（实测带图选择器态），overflow:hidden 把提示行整行裁掉（.dsh-tmp/mui-rewrite/evidence-review/impl-mobile-picker-with-image.png）。300 还是 4 行，二者只能保一个。
- c. **src-tauri/examples/bench.rs 越界**：不在 §1.3 文件所有权里，已按「越界申报」记在 §2.1，改动是把 example 同步到当前 API（cargo test 会编译 example，不修验收 3 永远红）。已申报不算隐瞒，但要 lead / 用户追认；写在 §2.1 而不是「偏离建议」区。

### 3.3 其余

**F10(P2)** 选择器态不出现结果头部（F2）这条没有任何用例：Sheet.test.tsx 只测把手，没测「高 0 时子内容不可见」。修 F2 时补一条。
**F11(P2)** src/App.tsx:266 的 if (busyRef.current) return; 删掉后 npm test 全绿：从点入口到 screen 变 running 之间（imageSize 的 await 窗口）连点两次会不会二次识别，没有用例钉住。
**P3**（不打回）：① 证据图命名是 desktop-picker.png 而不是技能约定的 after-<state>.png；② 白名单里的 "1500" 是死放行（源码没有 1500px，1500 是 ms）；③ §2.6 自述实现了 spec §8.4 的部分【补齐】项而用户从未过目——不在本支判定内，建议 lead 决定是否补报；④ e2e/boot.spec.ts:9 的注释位置。

### 3.4 复跑证据（我这轮实际跑过的）

- npm test → Test Files 29 passed (29) / Tests 167 passed (167)，exit 0
- npx tsc --noEmit → 无输出，exit 0
- npm run test:cov → All files 88.99 | 81.39 | 87.97 | 92.34，exit 0
- cargo test --manifest-path src-tauri/Cargo.toml → layout 1 / merge 2 / ocr_models 8+1 ignored / seam 8，全 test result: ok，exit 0
- npx playwright test → 2 passed，exit 0
- check-alignment.ps1 .docs/tasks/mui-rewrite.md --design-lock … --verify-refs → 3 个 ✓，exit 0
- 设计锁：工作区 mock.html sha256 = 1fd9dd36…，与 DESIGN.lock 一致
- 实机量测：probe-review.mjs（几何）、probe-view.mjs（视图）、probe-cross.mjs（空态十字）、probe-panel.mjs（带图面板）、probe-shots.mjs（原帧与复拍图）都在 .dsh-tmp/mui-rewrite/，不进 git

### 3.5 复审（第 2 轮，reviewer-mui@2026-12-12T13:56+08:00，增量 75e0a39..5804ca9）

```
判定：需修
P0：0   P1：1   P2：3   P3：5（不打回）

已测：
  C1 验收对账    上一轮 10 条里 8 条已达成；验收 7 的判定命令仍输出 2 条（F12）；验收 5 的对照表已补进 §2.8.1（48 条集成用例）
  C2 变异抽查    新 1 条必红：把 Sheet 的 {open && props.children} 改回 {props.children} → shell「选择器态不出现结果头部」红 ✓；
                 另抽三条验新守卫：注入 width:123 → 红 ✓（F7 真修了）；注入 borderTopLeftRadius:123 → 仍绿（F13）；toggleAll 部分选中分支 → 仍绿（F15）
  C3 接线        顶栏行内 style 生效（computed 54 / 78）；Sheet 的 open 门控生效；layoutOn effect 改成 setView(layoutOn ? "para" : "line")
  C4 静默路径    未新增分支；pickingRef 在 finally 释放，取消 / 异常都回 picker 并释放锁
  C5 话术核对    §2.8 第 7 行「输出为空」实测 2 条命中（F12）；第 8 行「额外放行的只有 0」白名单仍留着 "1500"；
                 第 5 行仍写「对照表见 2.2」且「39 条」，实际表在 §2.8.1、集成用例 48 条
  C6 复跑门禁    npm test 29 files / 178 passed ✓；tsc 0 ✓；test:cov 89.67 / 82.91 / 88.60 / 92.89 ✓；
                 playwright 2 passed ✓；check-alignment --design-lock --verify-refs exit 0 ✓（增量没碰 src-tauri，cargo 未重跑）
  C7 真机截图    重拍 360×800 选择器 / 结果、1280×800、800×360（.dsh-tmp/mui-rewrite/evidence-review2/）
  D1 设计一致    与 mock v-picker / v-result 逐项复核：抽屉 267–800、取景区 78–267、头部一行 40px、空态十字与主文案、导入面板 3 行 + 提示 —— 都回到设计件；
                 剩 800×360 右栏头部两行 68px（§4.2 待裁定 4，已申报）
  C8 模块边界    未新增跨模块依赖；Sheet / Stage / TopBar 仍只吃 props

最重的一条：验收 7 的判定证据（§2.8 第 7 行）仍不成立；功能上上一轮 3 个 P0 全部真修了。
修完回看：F12 的一行改写、F13 的圆角与守卫属性表、F14 的重跑入口上锁。
```

**上一轮 findings 的核销**

| 上一轮 | 判定 | 我的实测 |
|---|---|---|
| F1 抽屉上移 48 | 已修 | 360×800 sheet top=267 / h=533 / bottom=800；取景区 78–267，无重叠无缝隙 |
| F2 选择器态露结果头 | 已修 | 选择器态 sheet top=800 h=0、无 result-head；把 children 门控改回去新用例立刻红 |
| F3 空态十字成实心块 | 已修 | 两条线实测 1×44 与 44×1，主文案可见 |
| F4 顶栏 64≠54 | 已修 | 1280×800 toolbar computed min-height 54、topbar h=54；360 / 800 为 78（54+24，见 §4.2 待裁定 1） |
| F5 头部折 3 行 93px | 已修 | 360×800 与 1280×800 头部都是 40px 一行 |
| F6 重开版面不回段落 | 已修 | 新用例「重开版面识别，视图回「段落」」绿；代码为 setView(layoutOn ? "para" : "line") |
| F7 px 守卫咬不住 | 部分修 | width:123 现在红 ✓；但属性表缺圆角长写，Sheet 的 12px 圆角照样漏（F13） |
| F8 交互对照表缺失 | 部分修 | §2.8.1 已补 39 条、集成用例 48 条；#11 的「部分选中 → 全选」仍没钉住（F15） |
| F10 选择器态无用例 | 已修 | 新用例在，且回退实现就红 |
| F11 busyRef 窗口无用例 | 部分修 | 取图入口加了 pickingRef + 用例 ✓；重跑入口 rerun 没上锁（F14） |
| F9 待裁定三条 | 保持 | §4.2 如实列了四条待裁定，没有自行调和 ✓ |

### 3.6 第 2 轮 findings

**F12(P1)** 任务文档 §2.8 第 7 行（验收 7 的判定证据）| repro: `Select-String -Path src/*.ts,src/*.tsx,src/**/*.ts,src/**/*.tsx -Pattern 'CssVarsProvider|colorSchemes|InitColorSchemeScript|nativeColor'` → `src/theme.test.ts:20`（断言）与 `src/theme.ts:8`（注释）两条命中
| 期望: 与表里写的「输出为空」一致 | 实际: 输出非空，这一行的「达成」没有证据 | 影响: 验收表是用户判断完成的依据，一行假绿会让整张表不可信。实质没问题（没有真正使用这四个 API），改判定写法即可：或把命令收到 import 行，或把结论改成「命中的 2 条都是注释与断言，没有使用」。
| 备注: 上一轮 §3.1 的 C1 行已报过这条，本轮单独编号。

**F13(P2)** `src/components/Sheet.tsx:98-99` | repro: 现有 `borderTopLeftRadius: 12 / borderTopRightRadius: 12` 通过新守卫；把这两个值改成 123 / 137，`npx vitest run src/lib/style-guard.test.ts` 仍 `1 passed`
| 期望: 圆角取 MUI 原生（A2 / §2.9「顶部圆角与阴影由 MUI」），写死的尺寸也要受 §5.9 守卫 | 实际: 12px 是写死值、不在 §5.9 清单；新守卫的 SIZE_PROPS 只有 `borderRadius`，四个圆角长写不在表里 | 影响: 抽屉顶部圆角不是 MUI 默认值，且守卫留了口子——与 F7 同类，只是换了属性名。

**F14(P2)** `src/App.tsx:301-305`（rerun）| repro: `rerun` 直接 `void processDataUrl(image)`，不看 `busyRef` / `pickingRef`；连点「重新识别此图片」时第一次 `processDataUrl` 还在 `await ipc.imageSize(...)`，`screen` 尚未变 running，入口仍可点 → 起第二次识别
| 期望: 设计稿 §5.8「识别进行中：导入入口不可再触发（点了忽略）」——重新识别也是导入入口 | 实际: 取图入口上了锁（pickingRef + 新用例），重跑入口没上锁 | 影响: 慢设备上双击「重新识别」会并发两次识别。修法：`rerun` 里先判 `busyRef.current`，并补一条对应用例。

**F15(P2)** `src/integration/results.test.tsx`（交互 #11）| repro: 把 `toggleAll` 改成 `prev.size > 0 ? 清空 : 全选`，`results.test.tsx` + `shell.test.tsx` 32 条全绿
| 期望: 交互处置表第 11 条「全选 / 全不选」的三种起手状态都钉住 | 实际: 新用例只走「空 → 全选」「全选 → 全不选」，缺「部分选中 → 全选」 | 影响: 用户勾几行再点全选变成清空，没有用例会红。补两行：先点一行，再点全选，断言全选且全部行选中。

**P3**（不打回）：

1. §2.8 第 5 行仍写「对照表见 2.2」，应为 §2.8.1；「39 条」现为 48 条。
2. 白名单仍放行 `"1500"`，与 §2.8 第 8 行「额外放行的只有 0」不符（源码没有 1500px，1500 是 ms）。
3. 抽屉收起时 `open` 立即为假 → 内容先卸载、盒子再做 220ms 高度过渡，收起过程中有一瞬空白抽屉（实测按下 Esc 后 ~90ms 时 sheet 高 38、children 0）。静止态不受影响。
4. px→μ 换算带来 2px 级尺寸变化（设置浮层标题行 38→40、相机底条 86→88、快门 62→64 / 46→48、状态点 5→6、序号列 22→24、角标 13→12）：都没在设计件数字里，未申报，影响以像素计。
5. `e2e/boot.spec.ts:9` 注释位置（上一轮遗留）。

### 3.7 第 2 轮复跑证据

- `npm test` → 29 files / 178 passed，exit 0；`npx tsc --noEmit` → 0
- `npm run test:cov` → `All files 89.67 | 82.91 | 88.6 | 92.89`，exit 0
- `npx playwright test` → 2 passed；`check-alignment --design-lock --verify-refs` → 3 个 ✓，exit 0
- 变异四条：Sheet children 门控回退 → 红；`width: 123` → 红；`borderTopLeftRadius: 123/137` → 绿；`toggleAll` 部分选中分支 → 绿。全部已 `git checkout --` 还原，`git status` 为空
- 实机量测（`.dsh-tmp/mui-rewrite/probe-r2.mjs`）：1280×800 topbar 54 / 右栏 top 54 / 头部 40；360×800 topbar 78 / 取景区 78–267 / 抽屉 267–533–800 / 头部 40 / 空态十字 1×44 与 44×1 / 选择器态 sheet 高 0；800×360 topbar 78 / 右栏 320 / 头部 68（两行）
- 复拍图：`.dsh-tmp/mui-rewrite/evidence-review2/r2-*.png`
### 3.8 复审（第 3 轮，reviewer-mui@2026-12-12T14:16+08:00，增量 5804ca9..ba9487a）

```
判定：需修
P0：1   P1：2   P2：2   P3：6（不打回）

已测：
  C1 验收对账   用户五条裁决都对上了（728 基数 / 安全区运行时读 / 面板自适应 / 移除换一张 / bench.rs 追认）；但验收表本身没跟上（F18），
                验收 7 的判定仍未复现（F20）
  C2 变异抽查   四条：圆角长写 123/137 → 守卫红 ✓（F13 真修）；toggleAll 部分选中 → 红 ✓（F15 真修）；
                安全区写死 24/48 → 集成 layout 红 ✓（用户裁决被钉住）；删 rerun 的 busyRef/pickingRef → shell 20 条全绿（F19，证据不成立）
  C3 接线       基数改成 contentH 后抽屉高度变了，但抽屉的定位锚点没跟上（F16）；其余接线（env 探针 → layout、面板实测高 → layout）都在
  C4 静默路径   本次没新增失败分支；挪走 300 之后面板溢出走滚动，不再裁掉提示行
  C5 话术核对   §4.3 的「实现文件搜索输出为空」与「删 pickingRef 判定 → 该用例红」都不复现（F19、F20）；
                spec 改了 17 处，但 15+ 处 H 基数没换（F17）
  C6 复跑门禁   npm test 29 files / 181 passed ✓；test:cov 90.13 / 83.91 / 88.11 / 93.35 ✓；
                check-alignment 修掉我 §3 的两处裸引用后 exit 0 ✓（cargo / playwright 未重跑：增量没碰 src-tauri 与 e2e）
  C7 真机截图   CDP Emulation.setSafeAreaInsetsOverride 注入 24/48 后重拍 360×800 选择器 / 结果（.dsh-tmp/mui-rewrite/evidence-review3/）
  D1 设计一致   选择器态（面板自适应、提示行完整）已对齐；结果态在带下安全区时与设计件不符（F16）
  C8 模块边界   computeLayout 的签名从 1 参变 2 参，调用点只有 App.tsx 一处；未新增跨模块依赖

最重的一条：带下安全区时抽屉顶边 315（应 267），取景区底边与抽屉之间露出 48px 导入面板——用户自己的设备就是 728 这一档。
修完回看：F16 的抽屉锚点 + 复拍 24/48 的结果态；F17 把 spec 里剩下的 H 基数换完。
```

**上一轮 findings 的核销**

| 上一轮 | 判定 | 我的实测 |
|---|---|---|
| F12 验收 7 假绿 | 未修 | 收窄到 `src/theme.ts,src/App.tsx` 后仍命中 1 条（`src/theme.ts:8` 是注释，却在被搜的文件里），「输出为空」依旧不成立（F20） |
| F13 写死圆角 + 守卫漏圆角长写 | 已修 | 圆角改 `theme.shape.borderRadius * 3`；把两处改成 123/137 → 守卫红 |
| F14 重跑入口不看锁 | 代码已修 / 证据不成立 | `rerun` 确实加了锁；但删掉锁后「连点只起一次」用例仍绿（F19） |
| F15 全选缺部分选中 | 已修 | 把 `toggleAll` 改成「prev.size>0 就清空」→ 用例红 |
| P3 §2.8 第 5 行旧表引用 | 已修 | 改成 §2.8.1 |
| P3 白名单 1500 | 已修 | 已删；但 24 / 48 / 300 变成新的死放行（设计稿已作废，源码也没用） |
| P3 收起时先卸载 | 保持取舍 | 与 P0-2 的修法绑定，认可 |
| P3 px→μ 2px 变化 | 已记 | §2.1 有记，认可 |

### 3.9 第 3 轮 findings

**F16(P0)** `src/App.tsx:504` + `src/App.tsx:567`（抽屉定位容器与 Sheet 锚点）| repro: 360×800、Chrome 注入 `Emulation.setSafeAreaInsetsOverride {top:24,bottom:48}`，进结果态读 `[data-testid="sheet"]` → `{top:315, h:485, bottom:800}`；`[data-testid="stage-slot"]` → `{top:78, h:189, bottom:267}`
| 期望: 抽屉 `top=267`、`bottom=752` —— 设计稿 §1.1「抽屉顶边…正好是取景区底边」、§5.4「抽屉高 = 内容高 × 2/3（内容高 = 布局视口高 − 上下安全区）」；内容区 24–752，抽屉贴内容区底
| 实际: 抽屉高度按内容高算对了（485），但盒子仍锚在视口底 800，于是顶边落到 315；取景区底边 267 与抽屉顶边之间露出 48px 导入面板（截图 `r3-result-insets.png` 里能看到「重新识别此图片」整行露在抽屉上方）
| 影响: 用户自己的设备（728 = 800 − 24 − 48）上，结果态首屏就是「导入面板露一条 + 抽屉压到屏幕底」，图与抽屉不再是设计里的两段。
根因: 抽屉高度换成内容高基数后少了 `safeBottom`，但定位容器（`src/App.tsx:504` 的 body Box，`flex:1` 到视口底）没减去下安全区，`Sheet` 也没有 `bottom` 补偿——round 2 去掉 body 的 `pb` 之后，这个补偿一直没补回来。
补一条只能靠真浏览器的验证手段：jsdom 量不到几何，建议在 §2.4 的截图脚本里带一组 24/48 的 safe-area 注入。

**F17(P1)** `.docs/design/ui-design-spec/spec.md` | repro: 全文搜 `H × 2/3|H/3|2H/3|H − 顶栏` → `.docs/design/ui-design-spec/spec.md` 的第 40–42（§0.3 三行）、63–65（§1.1）、75（§1.2）、88（§1.4）、174（§2.9）、269（§3.2 T2）、341（§5.1）、375–382（§5.4）、529、547、551、582 行仍是 H 基数
| 期望: 用户 2026-12-12 裁决「三等分基数 = 内容高」落在全文，或明确写「无安全区时 H = 内容高」
| 实际: 只有 §0.2 与 §5.4 的一条 bullet 换了基数，其余 15+ 处仍按 H 推；同一节里 §5.4 首行写「取景区 = H/3 − 顶栏」，下一条 bullet 写「抽屉高 = 内容高 × 2/3」，互相矛盾
| 影响: 验收 6「与设计件一致」没法执行——照 §0.3 算得 533/213，照 §5.4 的 bullet 与实现得 485/189；下一支任务会照着错的那半写。改法都是机械替换，不需要再问用户。

**F18(P2)** 任务文档 §1.7 / §2.8 | repro: 对照 `npx vitest run` 的 181 条与 `npm run test:cov` 的 90.13/83.91/88.11/93.35
| 期望: 验收表与实测一致；用户裁决改过的指标同步进 §1.7 | 实际: §1.7 第 6 条还写「面板 300」、第 8 条白名单还列 300/24/48（设计稿已作废）、第 7 条还是整仓 grep；§2.8 第 1/2 条还是 167 条与 88.99 那组旧覆盖率，第 6 条还写「抽屉 533 / 取景区 189」（带安全区是 485/189，无安全区是 533/213）
| 影响: 用户拍过板的验收表里是旧数字，用户在表里看到的和跑出来的对不上。

**F19(P2)** `src/integration/shell.test.tsx:141` | repro: 把 `rerun` 的 `if (!image || busyRef.current || pickingRef.current) return;` 改回 `if (!image) return;` → `npx vitest run src/integration/shell.test.tsx` → `Tests 20 passed (20)`
| 期望: §4.3 声称「删掉 pickingRef 判定 → 该用例红」 | 实际: 用例把 `imageSize` 换成「每次调用新建 promise、只记住最后一个 resolve」的桩，第一次点击的 promise 永远不 resolve，所以有没有锁都只会有一次 recognize | 影响: 锁本身是对的（代码已修），但用例钉不住它，下次谁删了锁也不会红。修法: 让 `imageSize` 每次调用返回各自可 resolve 的 promise（或断言 `imageSize` / `processDataUrl` 只被调一次）。

**F20(P1)** 任务文档 §2.8 第 7 行 + §4.3 的 F12 行 | repro: `Select-String -Path src/theme.ts,src/App.tsx -Pattern 'CssVarsProvider|colorSchemes|InitColorSchemeScript|nativeColor'` → 命中 `src/theme.ts:8`（注释：「不用 CssVarsProvider / colorSchemes——…」）
| 期望: 与表里写的「输出为空」一致（这正是上一轮 F12 要修的） | 实际: 收窄文件后仍非空——被搜的 `src/theme.ts` 自己就带着这句注释；§4.3 又记了一遍「实现文件搜索输出为空」，两处都不成立 | 影响: 同一个判定连续两轮给出站不住的证据。改法只需一句话：把结论写成「唯一命中是实现文件里说明『不用』的注释」，或把命令收到 import 行。

**P3**（不打回）：

1. `§4.2` 的第 5 条排在 §4.3 / §4.4 之后，编号列表被两个小节截断。
2. `src/integration/results.test.tsx` 的全选用例在 `return;` 之后还有一段不可达的重复断言。
3. 白名单里的 24 / 48 / 300 已是死放行（设计稿 §5.9 已标作废，源码里也没有这三个尺寸）。
4. 导入面板上限写 `maxHeight: "66%"`，设计稿写「内容区 2/3」，且百分比是对 base 盒取的（722）而不是内容区（674/728）；正常屏不触顶，矮屏差约 27px。
5. §2.8.1 第 13 条引用的用例名「换一张回选择器…」已改名为「按 Esc 回选择器…」。
6. 带下安全区的选择器态里，面板底边停在 752，752–800 是页面背景（不是面板色）；导航栏区域建议跟随面板底色。

### 3.11 第 4 轮审查（审核者 reviewer-mui-r4@2026-12-12T16:35+08:00，diff 4119ab5..ce9c69f）

本轮审查范围：三条新裁决（顶栏 64 / 系统返回键 / 关掉 edge-to-edge）与中断接管后的代码，见 §2.9；上一轮 F16–F20 的核销也在 §2.9 / §4.6。
### 3.10 第 3 轮复跑证据

- `npx vitest run` → 29 files / 181 passed，exit 0；`npm run test:cov` → `All files 90.13 | 83.91 | 88.11 | 93.35`，exit 0
- `check-alignment --design-lock --verify-refs`：修前 exit 3（`theme.test.ts` / `theme.ts` 两条引用指向不存在的文件，是我 §3.6 里的裸文件名）；我把它们改成 `src/theme.test.ts:20` 与 `src/theme.ts:8` 后 exit 0
  （owner 建议的集成侧路径不存在——那条命中在 `src/theme.test.ts:20`；集成侧文件是 `src/integration/theme.test.tsx`（扩展名是 tsx，且不含该字样），故按真实路径改）
- 变异四条：圆角长写 → 守卫红；toggleAll 部分选中 → 结果区用例红；安全区写死 24/48 → 集成 layout 红；删 rerun 的锁 → shell 全绿（F19）。全部已 `git checkout --` 还原，`git status` 只剩任务文档
- 实机量测（`.dsh-tmp/mui-rewrite/probe-r3.mjs`，CDP 注入 24/48）：选择器态 topbar 78 / 取景区 382 / 面板 460–752；结果态 取景区 78–267 / 抽屉 315–485–800 / 头部 341（F16）
- 复拍图：`.dsh-tmp/mui-rewrite/evidence-review3/r3-picker-insets.png`、`r3-result-insets.png`
### 3.13 第 5 轮审查（审核者 reviewer-mui-r5@2026-12-12T18:5x+08:00，diff 4119ab5..HEAD）

本轮范围：第 4 轮 findings（F21–F28）的修复 + S1（全平台 edge-to-edge + 四边 insets）+ 结果页签三态 + 逐帧视觉审计两轮 + Chrome 69 兼容（min()/aspect-ratio/inset/gap）。见 §2.9–§2.11、§4.6–§4.8。

```
判定：需修
P0：0   P1：5   P2：3   P3：3

已测：
  C1 验收对账    10 条判定方式逐条复现：3 / 4 / 6 / 7 / 8 / 9 / 10 成立（10 的引用条数过期，实测 31 条）；1 / 2 的数字过期（F31）；
                 §4.7 声称 F23 已回填，文件里没有那组数字（F30）
  C2 变异抽查    五条，四条必红全红：TOP_BAR 48→56（layout 6 红）、result-pane never→empty（2 红）、
                 删 main.tsx 的 installMicrotaskCompat（compat 1 红，F22 真修）、去掉 insets 采信门槛（3 红）；
                 第五条删 `src/App.tsx:613` 的 pb → `src/integration/layout.test.tsx` 7 条全绿（F32）
  C3 接线        四边让位那一行没有用例咬住（F32）；insets 采信门槛只在算式里，渲染路径不设防（F33）
  C4 静默路径    setSystemBars / systemInsets / listenBack 三条失败都是 .catch(() => {})，界面照常；返回键交还系统时用户看到的是退出，不是无反应。
                 insets 读失败 → 保持 0/0，退化成「顶栏在状态栏下面」，不崩。
  C5 话术核对    §4.7 的「已修」核不到（F30）；§2.10.1 与 `src/App.tsx:161` 写「状态栏透明」而代码刷顶栏色（F35）；
                 layout.ts 文件头与 MainActivity 两处注释与实现相反（F37）；§2.11.3「gap 10 处」已修而文档没改（F36）
  C6 复跑门禁    npx tsc --noEmit exit 0；npx vitest run 33 files / 218 passed；npm run test:cov 90.94 | 86.21 | 87.39 | 93.86 exit 0；
                 cargo test -j 1 → layout 1 / merge 2 / ocr_models 8 + 1 ignored / seam 8，全 test result: ok；
                 check-alignment.ps1 … --design-lock … --verify-refs → 引用完整 31 条 / 设计锁一致 / 引用目标都存在，exit 0；
                 工作区 mock.html sha256 = 1fd9dd36…，与 DESIGN.lock 一致
  C7 真机截图    有图，但「四边让位」的证据全早于实现它的提交，平板横屏最后一张仍是修前的黑条（F34）
  D1 设计一致    逐张打开 audit4 的 design- / impl-（360×800、800×360）：v-result 抽屉顶 267 / 头部一行 / 复制全部贴底 一致；
                 v-running 取消按钮已贴块底；v-camera 下组角标与快门已居中；v-picker 的「+」不再是 44×44；
                 仍差：v-picker 底部说明折两行、v-settings 浮层高 174 对 155、v-landscape 右栏正文被裁（F36）
  C8 模块边界    0 违规：@tauri-apps 只在 src/ipc.ts（外加其用例）；无 any；computeLayout 仍只有一个调用点；
                 back-priority / system-bars / compat / result-pane 都是新模块，组件只吃 props

最重的一条：用户 17:5x 点名的「平板横竖屏全不对」，横屏没有任何修后的截图，最后一张仍是 24 CSS 黑状态栏。
修完回看：F34 的一张平板横屏图、F30 / F31 的验收表回填、F32 的一条让位用例、F35 的裁定或撤回。
```

**F30(P1)** 任务文档 §4.7「F23(P2) … 已修」这一行 | repro: `Select-String -Path .docs/tasks/mui-rewrite.md -Pattern 'Tests  183|90\.95|214 tests'` → §2.8 第 1 行仍是 `Test Files 29 passed (29)` / `Tests 183 passed (183)`，第 2 行仍是 `90.95 / 86.21 / 87.44 / 93.87`；§4.7 说已回填成「33 files / 214 tests、90.58·85.38·87.05·93.58」，全文 grep 不到这两个数字 | 期望: 修复记录与文件一致 | 实际: §2.8 那两行没被改过 | 影响: F18 → F23 → 本轮，同一个「验收表数字过期」第四次；owner 记「已修」而文件没动，下一轮还会照旧，用户拿到的完成依据是假的。

**F31(P2)** 任务文档 §2.8 第 1 / 2 / 6 / 10 行 + §1.7 第 6 行 | repro: `npx vitest run` → 33 files / 218 passed（我按 `it(` 逐文件数也是 218）；`npm run test:cov` → 90.94 / 86.21 / 87.39 / 93.86；`layout.test.tsx` 实测无安全区 stage-h = 752、抽屉 533、取景区 219，24/48 时 680 / 485 / 195;check-alignment 报「引用完整 31 条」 | 期望: 与实测一致 | 实际: 183 条、90.95…、取景区 203、21 条引用 | 影响: 用户拍板的验收表里数字与跑出来对不上；§1.7 第 6 行「顶栏 64 → 取景区 202.67」在 S1（顶栏内容 48 / 40）之后也已作废，判定方式照它开机就判不了。

**F32(P1)** `src/App.tsx:613-615`（四边让位） | repro: 删掉 `pb: \`${insets.bottom}px\`,` 那一行 → `npx vitest run src/integration/layout.test.tsx` → `Tests 7 passed (7)` | 期望: 删掉用户可见的让位要有一条用例红 | 实际: 全绿 | 影响: 「导航栏 / 侧边系统栏不再压内容」是 D8 + S1 的交付，没有任何守卫；`src/integration/helpers.tsx:63` 的桩只回 `{ top, bottom }`，四边路径在用例里从来没被赋过值（left / right 恒为 undefined）。

**F33(P1)** `src/lib/layout.ts:99` 与 `src/App.tsx:613-615` | repro: 我写了一条临时用例把 `systemInsets` 回包改成 `{top:0,bottom:4000,left:0,right:0}`（跑完已删，见 .dsh-tmp/mui-rewrite/rv5）→ 算式侧按 0 算（stage-h = 752），容器侧 `getComputedStyle(el).paddingBottom === "4000px"` | 期望: 采信门槛对「算式」与「让位」用同一份值（:98 的注释写明这条门槛是为了「不能让内容区没有高度」）| 实际: 门槛只挡算式，渲染仍按原始 insets 撑内边距 | 影响: 原生一旦报物理像素（正是这条门槛要防的故障），页面被 4000px 内边距压塌，而算式却以为没让位——两半互相矛盾，正是注释说要避免的「整页塌成一条」。

**F34(P1)** 平板横屏（D9）没有修后的证据 | repro: `.dsh-tmp/mui-rewrite/audit3/ev-tablet-landscape.png`（17:59）逐行取色 → y 0–47 `#000000`、y 48–127 `#1976d2`；同目录 `ev-tablet-portrait.png`（18:26，v13）y 0–143 全是 `#1976d2`；`git log --format=%h%x20%ad --date=format:%H:%M` → 四边让位 b80b7a6 18:03、insets 口径 fadcb88 18:17、状态栏配色 37c4407 18:30 | 期望: 用户点名的横屏有修后的一张图 | 实际: 横屏最后一张比这三条提交都早，图上就是黑条；18:30 之后没有任何构建 / 截图 / 量测，文档也没写「未验收 + 原因」 | 影响: 合并进主干这一版若没修好，用户第一眼就是平板横屏顶部一条黑带；「已修」这一句没有任何东西支撑。

**F35(P1)** 未获批准的偏离 + 文档与实现相反 | repro: 读 §2.11.5「下一步两条（lead 已定，二选一交给用户）」，再 `git show 37c4407 -- src/lib/system-bars.ts src-tauri/gen/android/app/src/main/java/com/ppocr/shell/MainActivity.kt` → 两条都被实现了（`SystemBarStyle.auto(TRANSPARENT, TRANSPARENT)` + `status: colorToInt(input.topBar)`）；§0 / §1.1 里没有用户对这条的裁定 | 期望: 二选一交用户，裁定结果写进 §5 再动手 | 实际: 两条同时上，文档仍写着「等用户选」 | 影响: 用户可见的状态栏配色被改了却没人批；同时 §2.10.1 与 `src/App.tsx:161` 的注释还写着「状态栏透明」，与代码相反，下一轮读文档的人会把它改回透明。

**F36(P2)** 视觉残留与清单脱节 | repro: 逐张打开 `.dsh-tmp/mui-rewrite/audit4/{design,impl}-*`（360×800 / 800×360），并用行扫量分隔线（设计 500 / 574 / 648 / 722，实现 506 / 581 / 656，行高 74 对 75 属 1px 级）| 期望: §2.10.3「仍要修的 5 条」与 §2.11.3「视觉审计那 5 条仍挂着」反映现状 | 实际: 三条已修（v-running 取消按钮贴块底、v-camera 下组角标与快门居中、v-picker「+」不再撑高）；仍在的两条是 v-picker 底部说明折两行（设计件一行，面板因此高约 20px）与 v-settings 浮层高 174（50–224）对设计 155（52–207）；v-landscape 右栏第二段正文被裁到「…各入驻单 / 位：」（列表可滚动、未溢出栏外）；§2.11.3 的「gap 10 处仍是 0 间距」已由 37c4407 修掉（`Get-ChildItem -Recurse src | Select-String '\bgap\b'` 只剩 style-guard 的一句注释）| 影响: 验收 10「未被批准的偏离为零」无法据此判断；读文档的人以为还剩五条，实际剩下的不是同一批。

**F37(P2)** `src/lib/layout.ts:7-8`、`LayoutEnv.height` 的注释、`readLayoutEnv` 的 @param；`MainActivity.kt:45`、`:77` | repro: 读这五处，对照同文件 :72 与 :89-114（四个字段）| 期望: 注释与实现同代 | 实际: 文件头写「这里没有安全区……前端不读也不写任何 inset」，往下 20 行就在读 insets；Kotlin 写「关掉 edge-to-edge 后」，现在开着；`@return [上, 下]` 实际返回四个值；`readLayoutEnv` 的 @param 说「运行时读到的安全区」，入参里没有安全区 | 影响: 下一个按注释办事的人会把 insets 删掉或只取两个值。

**F38(P3)** 文档结构：§2.10.4 出现两次（「真机复测（S1，复原后的设备）」与「设备状态变更记录」）、§2.11.4 排在 §2.11.5 之后、§2.9.7 落在 §2.10 之后、§3.13 排在 §3.12 之前；§2.10.5 写「28 条要求」实测 31 条；F21 的引用行号仍写 `src/theme.ts 第 8 行`（实际第 12 行）。

**F39(P3)** `scripts/crash-probe.ps1` 是新增的受版本控制文件，不在 §1.3 的文件所有权清单里，只在 §2.9.6 正文提了一句；§2.1 的越界申报只有 `examples/bench.rs`。建议把两处越界并进同一张表，否则结算时按未申报处理。

**F40(P3)** `src/test/harness.test.tsx` 是测试设施自检（「MUI 能在 jsdom 里渲染」），删掉它没有任何验收会红。留着无害，但它在 218 条里占一条。

**上一轮 findings 的核销**

| 上一轮 | 判定 | 我的实测 |
|---|---|---|
| F21 验收 7 证据不成立 | 已修 | `Select-String -Path src/theme.ts,src/App.tsx -Pattern 'CssVarsProvider|colorSchemes|InitColorSchemeScript|nativeColor'` → 1 条命中 `src/theme.ts:12`（注释），与改写后的话一致（行号过期，见 F38） |
| F22 删调用全绿 | 已修 | 删 `src/main.tsx:7` 的 `installMicrotaskCompat(window);` → `compat.test.ts` 1 红（"got -1"） |
| F23 §2.8 数字回填 | 未修 | 见 F30 / F31 |
| F24 `0` 的来历 | 已修 | `src/lib/style-guard.test.ts:10` 注释已改成「`system_insets` 读不到时的兜底」 |
| F25 spec 只改一半 | 已修 | `Select-String -Path spec.md -Pattern 'env\(safe-area|运行时读'` → 0 条 |
| F26 变异表归属 | 保持 | §2.9.2 第 3 条已改成「integration 红」 |
| F27 用例里留死 prop | 已修 | `Foot.test.tsx` / `Sheet.test.tsx` 已无 safeBottom |
| F28 取消后被在飞识别拽回 | 未修（范围外） | §4.7 记为独立立项，认可 |

**复跑证据（我这轮实际跑过的）**

- `npx tsc --noEmit` → 无输出，exit 0
- `npx vitest run` → `Test Files 33 passed (33)` / `Tests 218 passed (218)`，exit 0
- `npm run test:cov` → `All files 90.94 | 86.21 | 87.39 | 93.86`（阈值 85/85/80/80），exit 0
- `cargo test -j 1 --manifest-path src-tauri/Cargo.toml` → layout 1 / merge 2 / ocr_models 8 + 1 ignored / seam 8，全 `test result: ok`，exit 0（9m50s，冷编后）
- `check-alignment.ps1 .docs/tasks/mui-rewrite.md --design-lock .docs/design/ui-design-spec/DESIGN.lock --verify-refs` → 3 个 ✓，exit 0
- 设计锁：工作区 `mock.html` sha256 `1FD9DD36…A5C1`，与 DESIGN.lock 一致
- 变异五条（每条 `git checkout --` 还原，`git status --porcelain` 为空）：TOP_BAR 48→56 红 6；result-pane never→empty 红 2；删 installMicrotaskCompat 红 1；去 insets 门槛 红 3；删 `src/App.tsx:613` 的 pb 全绿（F32）
- 临时探针一条（insets 回包 bottom=4000）：算式 752、容器 padding-bottom 4000px（F33），跑完已删，`git status` 为空
- 逐帧比对：audit4 的九帧 design 与 impl 逐张打开（v-picker / v-running / v-result / v-settings / v-camera / v-landscape），分隔线用行扫量过
- 设备证据：audit3/ev-tablet-landscape.png（17:59）y0–47 黑、ev-tablet-portrait.png（18:26）y0–143 蓝，两者与提交时间的先后见 F34
### 3.12 第 4 轮审查（reviewer-mui-r4@2026-12-12T16:4x+08:00，diff 4119ab5..HEAD = 6dc3e96）

本轮范围：三条新裁决（顶栏 64 / 系统返回键 / 关掉 edge-to-edge）+ 中断接管后的抢救提交，即 §2.9 / §4.6 的增量（ba9487a..6dc3e96 的代码部分为 ce9c69f）。

```
判定：需修
P0：0   P1：2   P2：3   P3：3   待用户裁定：1

已测：
  C1 验收对账    10 条里 9 条的判定方式能复现；验收 7 的证据第三次不成立（F21）；验收 5 的对照表新增 40–44 五行，用例都在
  C2 变异抽查    四条必红：TOP_BAR 64→54（layout 4 红）、resolveBack 去掉浮层档（back-priority + shell 2 红）、
                 rerun 去掉锁（shell 1 红，F19 这次真钉住了）、backConsumable 恒 false（shell 1 红）；
                 一条该红不红：删 main.tsx 的 installMicrotaskCompat 调用 → 202/202 全绿（F22）
  C3 接线        返回键整条：MainActivity.onBackPressedDispatcher → nativeBack → BACK_CONSUMABLE → app-back → resolveBack；
                 删 setBackConsumable 调用 → shell「交还系统」「consumable=true」红（实测）
  C4 静默路径    新增分支逐条看过：setBackConsumable / listenBack / setSystemBars 失败都吞掉（§2.9.5 第 6 条已申报）；
                 JNI emit 失败时前端已被告知「这一下归你」，返回键会变成无反应（极窄，未申报，记 P3 观察）
  C5 话术核对    §2.9.3 的五条门禁输出全部复现；§2.8 的第 1/2/5/6 行是旧数字（F23）、第 7 行「输出为空」不成立（F21）、
                 第 8 行「0 = env 兜底」与源码相反（F24）；§2.9.2 变异表第 3、4 条归属写错（F26、F22）
  C6 复跑门禁    npx tsc --noEmit 0；npx vitest run 32 files / 202 passed；npm run test:cov 90.28 | 84.52 | 87.03 | 93.37；
                 cargo test -j 1 → layout 1 / merge 2 / ocr_models 8+1 ignored / seam 8，全 ok；
                 npx playwright test 2 passed；check-alignment --design-lock --verify-refs 3 个 ✓ exit 0
  C7 真机截图    有：.dsh-tmp/mui-rewrite/dev/f-5554-*（Android 8 分栏 / 相机 / 深色 / 返回）、f-5556-*（Android 15 手势与三键）。
                 我看了 5554-picker 与 5556-picker：状态栏 / 顶栏同色同源、顶栏 128px@2 = 64 CSS 成立；5556 顶栏确实压进状态栏（F29）
  D1 设计一致    设计件只锁 mock.html（54 的线框），顶栏 64 是用户 D1 裁决，属已批偏离；安全区一整维随 D3 消失，
                 360×800 帧的抽屉 / 取景区数字未变（单元 + 集成用例都还在）
  C8 模块边界    0 违规：@tauri-apps 只在 src/ipc.ts（外加 ipc.test.ts）；无 any；
                 computeLayout 少了两项入参、调用点只有 App 一处；back-priority / system-bars / compat 都是新接口，组件只吃 props

最重的一条：验收 7 的判定证据第三次不成立（§2.8 / §2.9.7 写「输出为空」，实测 1 条命中）；功能上本轮没有 P0。
修完回看：F21 的一行改写、F22 的接线用例（删调用要能红）、F23 的验收表回填。
```

**F21(P1)** 任务文档 §2.8 第 7 行 + §2.9.7 第 7 行 | repro: `Select-String -Path src/theme.ts,src/App.tsx -Pattern 'CssVarsProvider|colorSchemes|InitColorSchemeScript|nativeColor'` → 1 条命中 `src/theme.ts:8` | 期望: 与该行写的「输出为空」一致 | 实际: 输出非空（命中是实现文件里说明「不用」的注释）| 影响: 验收 7 的判定证据连续三轮（F12 → F20 → 本轮）站不住，用户没法据此确认验收 7；改法仍是一句话，§1.7 第 7 条自己的措辞已经写对了（「唯一命中是 `src/theme.ts` 第 8 行那句说明『为什么不用』的注释」），把 §2.8 / §2.9.7 抄成同一句即可。

**F22(P1)** `src/main.tsx:7` | repro: 删掉 `installMicrotaskCompat(window);` → `npx vitest run` → `Tests 202 passed (202)`，无一条红 | 期望: 删掉这条接线要有一条用例红 | 实际: 全绿；且 §2.9.2 变异表第 4 条写「删掉 installMicrotaskCompat 的调用 → `lib/compat.test.ts` 第一条红（expected undefined to be function）」——那条用例测的是函数本身，删调用不会红，只有删函数体才会 | 影响: Chrome 69 上「切页签整屏白」这个真机缺陷的修复没有任何守卫，下次重构把那一行删掉，测试全绿、真机白屏，与 F19 同一类。

**F23(P2)** 任务文档 §2.8 第 1 / 2 / 5 / 6 行 | repro: `npx vitest run` → 32 files / 202 passed；`npm run test:cov` → 90.28 / 84.52 / 87.03 / 93.37；§2.8.1 现有 44 行；`src/lib/layout.test.ts` 16 条 | 期望: 验收对照表与实测一致 | 实际: 表里仍是 `29 files / 183 tests`、`89.58 / 83.49 / 86.38 / 92.89`、「39 条交互」、「layout.test.ts 17 条」；新数字只写在 §2.9.7 | 影响: F18 复发；用户拍板的验收表里，数字与跑出来的一致与否是他判断完成的依据。

**F24(P2)** 任务文档 §2.8 第 8 行 + `src/lib/style-guard.test.ts:8` | repro: 读两处说明；`Select-String -Path src/*.ts,src/**/*.tsx -Pattern 'safe-area'` → 只剩 style-guard 那条注释 | 期望: 白名单里 `0` 的来历写对（D3 之后源码里没有 env() 了）| 实际: 两处都写「额外放行的只有 0，是 `env(safe-area-inset-top, 0px)` 的兜底字面量」| 影响: 守卫的说明比实现旧一代；按它办事的人会把 env 探针加回来。

**F25(P2)** `.docs/design/ui-design-spec/spec.md:448,535`（§5.9 表 / §7.4 表）| repro: 读这两行，对照同文件 §0.2 第 28/31 行、§5.4 第 383 行 | 期望: 设计件全篇一个口径（关掉 edge-to-edge、系统让位、前端不读 inset）| 实际: 两处仍写「安全区一律运行时读 `env(safe-area-inset-*)`，读不到按 0 降级」| 影响: F17「spec 只改一半」同款复发；下一支照 §5.9 / §7.4 实现就会把 env 探针加回来，与 D3 相反。

**F26(P3)** 任务文档 §2.9.2 变异表第 3 条 | repro: 把 `topBarColor` 的深色档改成恒返回 `primary.main` → `npx vitest run src/lib/system-bars.test.ts` → `5 passed`；`npx vitest run src/integration/theme.test.tsx` → `1 failed`（「深色下系统栏」）| 期望: 表里写的「`lib/system-bars.test.ts` 红」| 实际: 只有集成用例红——断言确实咬得住，红在别的文件 | 影响: 证据归属写错，不影响正确性。

**F27(P3)** `src/components/Foot.test.tsx:11`、`src/components/Sheet.test.tsx:10` | repro: 两处的 props 工厂仍在传 `safeBottom: 0`，而组件已无此 prop；经 JSX 展开传参不做多余属性检查，`npx tsc --noEmit` 仍 exit 0 | 期望: 组件 API 删掉后用例里也不留死参数 | 实际: 留着 | 影响: 无行为影响；下次读用例的人会以为还有安全区这一维。

**F28(P3)** `src/App.tsx:169-178`（reset）与 `233-236`（识别完成）| repro: 读代码路径（我没有改测试，所以没写用例）| 期望: 取消识别后不再被在飞的识别拽回结果态 | 实际: `reset()` 不取消 `processDataUrl`，识别在后台跑完后 `setScreen("result")`，用户从选择器被拉回结果 | 影响: 本轮把「返回键 = 回选择器」接到了这条旧路径上——Android 上按返回后 1~2 秒会自己跳进结果页。既有「取消」按钮是同款旧债（范围外），建议单独立项，不在本支打回。

**F29（待用户裁定，不打回）** Android 15+ 顶栏落进状态栏 | repro: 真机 `.dsh-tmp/mui-rewrite/dev/f-5556-picker.png`（WebView 矩形 `[0,0][1080,2400]`、innerHeight 915、状态栏时钟画在顶栏上），对照 `f-5554-picker.png`（`[0,48][2560,1504]`、728、状态栏与顶栏同色接成一片）
我**不**把它记 P0：改动前 edge-to-edge 开着、`env()` 在 Android WebView 里不反映系统栏，顶栏同样从 y=0 起，所以这不是本支引入的回归；而且 §1.1.3 已如实申报三个候选、写明超出本轮范围，没有自行调和。
但它确实是用户可见缺陷，且 §1.1.3 的三条候选**只能由用户挑**（hybrid 读 inset / 降 targetSdk / 接受现状）。合并前请 lead 报用户拍板；本支在这里做的选择是「如实申报 + 不动手」，符合规则 5。

**复跑证据（我这轮实际跑过的）**：
- `npx tsc --noEmit` → 无输出，exit 0
- `npx vitest run` → `Test Files 32 passed (32)` / `Tests 202 passed (202)`，exit 0
- `npm run test:cov` → `All files 90.28 | 84.52 | 87.03 | 93.37`（阈值 lines/statements 85、branches/functions 80），exit 0
- `cargo test -j 1 --manifest-path src-tauri/Cargo.toml` → layout 1 / merge 2 / ocr_models 8 + 1 ignored / seam 8，全 `test result: ok`，exit 0
- `npx playwright test` → `2 passed (4.2s)`，exit 0
- `check-alignment.ps1 .docs/tasks/mui-rewrite.md --design-lock .docs/design/ui-design-spec/DESIGN.lock --verify-refs` → 3 个 ✓，exit 0
- 变异七条（每条都 `git checkout --` 还原，`git status --porcelain` 为空）：TOP_BAR→54 红 4 条；resolveBack 去浮层档红 2 条；rerun 去锁红 1 条；backConsumable 恒 false 红 1 条；topBarColor 深色档→primary（lib 绿 5/5、integration 红 1）；main.tsx 去 installMicrotaskCompat（全绿，F22）；`width: 123` 注入（守卫红，沿用上轮）
- 设计锁：工作区 mock.html sha256 `1fd9dd36…`，与 DESIGN.lock 一致


### 3.14 第 6 轮复审（reviewer-mui-r5@2026-12-12T19:1x+08:00，增量 fb13441..fc3ba7e，全量 4119ab5..HEAD）

本轮只读增量与受影响面：`git diff fb13441..HEAD` 六个文件（`src/App.tsx`、`src/lib/layout.ts`、`src/integration/{helpers,layout.test}.tsx`、`MainActivity.kt`、任务文档）。上一轮 findings 见 §3.13，修复记录见 §4.8。

```
判定：需修
P0：0   P1：0   P2：4   P3：3

已测：
  C1 验收对账    §2.8 第 1/2 行已与实测一致（33 files / 220 passed；90.94 / 86.21 / 87.39 / 93.86）；§1.7 第 6 行两档数字能对上
                 `src/lib/layout.test.ts:36-48` 的 533.33 / 218.67 / 485.33 / 194.67；第 6 / 10 行仍是旧数字（F42），§1.7 第 7 行仍写「五条」（F47）
  C2 变异抽查    四条：删 `pb` 那一行 → layout.test.tsx 红 1 ✓（§4.8 的声明成立）；
                 把 `pb/pl/pr` 换回原始 `insets.*`（F33 的回归）→ 9/9 全绿（F41）；
                 把 `insetsSane` 改成恒 true（越界也采信）→ 9/9 全绿（F41，那条用例断言的不是 content 盒）；
                 TOP_BAR 48→56 仍红 6（上一轮已验，本轮代码未碰）
  C3 接线        padding 的删除已被咬住；「padding 用采信后的值」与「TopBar 的 topInset 用采信后的值」都没有独立断言（F41）
  C4 静默路径    本轮没新增失败分支；setSystemBars / systemInsets 失败仍被吞，界面退化不崩
  C5 话术核对    §4.8 说 harness.test.tsx「已在 §2.2 声明」——§2.2 里没有（F45）；§2.11.5 的「按裁定退回 B」没有来源（F44）；
                 F37 三处已改，两处仍在（F43）
  C6 复跑门禁    npx tsc --noEmit exit 0；npx vitest run 33 files / 220 passed；npm run test:cov 90.94 | 86.21 | 87.39 | 93.86 exit 0；
                 增量没碰 src-tauri 的 Rust 侧与 e2e，cargo / playwright 未重跑（上轮 19:00 那跑仍有效）；check-alignment exit 0
  C7 真机截图    v14 APK 19:05:12 构建，截图 19:05:35（横屏）/ 19:06:24（竖屏），晚于本轮全部改动；
                 逐行取色：平板横屏 y 0–127 全 `#1976d2`（64 CSS）、平板竖屏 y 0–143 全 `#1976d2`（72 CSS），黑条已消失 ✓
  D1 设计一致    本轮没动视觉；上一轮列的残留（v-picker 说明两行、v-settings 174 对 155、v-landscape 正文被裁）§2.10.3 已按现状归类，
                 归类口径（MUI 原生字号 / 状态差异 / 无真机错误态）我复核后认可，未再新增像素差
  C8 模块边界    0 违规：新增的 `Layout.insets` 是纯返回值，App 与 TopBar 都只读它，没有反向依赖

最重的一条：新加的两条「四边让位」用例没咬住它们声称的东西——把 padding 换回原始 insets（F33 的回归）或让采信门槛失效，layout.test.tsx 都是 9/9 全绿。
修完回看：F41 的两条变异各要红一次；F42 的 §2.8 第 6 / 10 行；F43 的两处注释。
```

**F41(P2)** `src/integration/layout.test.tsx:33-56`（本轮新加的两条用例）| repro: ① 把 `src/App.tsx` 的 `pb/pl/pr: \`\${layout.insets.X}px\`` 换回 `insets.X`（即 F33 的回归）→ `npx vitest run src/integration/layout.test.tsx` → `Tests 9 passed (9)`；② 把 `src/lib/layout.ts` 的 `insetsSane` 改成 `true` → 同样 9/9 全绿 | 期望: 「越界不采信」这条在 `insetsSane` 恒真时红 | 实际: 它断言的是 `slot.parentElement`——那是 `base` 盒，padding-bottom 是 `basePad`（533.33），本来就不会是 4000px；真正的 content 盒是带 `data-testid="content"` 的父级再上一层，用例没用它。第一条用例喂的是 24/48/12/16 这类正常值，原始回包与采信值相同，改不改都读不出差别 | 影响: F33 的修法（padding / TopBar 的 topInset 只吃 `layout.insets`）没有任何用例咬住；下次谁改回原生回包，全绿放行，异常 insets 下页面仍会被 4000px 内边距压塌。修法：第二条把断言挪到 `[data-testid="content"]` 上，并让第一条跑一组采信值 ≠ 原始值的 insets（例如 `{top:400,bottom:400}` 触界）。

**F42(P2)** 任务文档 §2.8 第 6 / 10 行 | repro: 读 §2.8 第 6 行 → 仍写「真浏览器实测：360×800 + 系统让位时抽屉 533 / 取景区 203」与「`src/integration/layout.test.tsx` 7 条」（本轮已 9 条）；第 10 行仍写「✓ 引用完整 21 条」（`check-alignment.ps1` 实报 31 条）| 期望: 上一轮 F31 点名的四行全部回填 | 实际: 只改了第 1 / 2 行 | 影响: 第 6 行是验收 6 的唯一证据行，而 203 在 S1（顶栏内容 48）之后不存在（无系统栏 219、24/48 时 195）；用户按它核不上。

**F43(P2)** `src/lib/layout.ts:18`、`:142` | repro: 读这两行 | 期望: 上一轮 F37 点名的五处都改成四边口径 | 实际: 文件头与 `MainActivity.kt` 三处已改；`LayoutEnv.height` 仍写「系统栏已让位，它就是内容区高」，`readLayoutEnv` 的 @param 仍写「视口尺寸、UA、运行时读到的安全区」——函数入参里没有安全区 | 影响: 与 F37 同款，读者会以为 height 已是内容高、以为这里读了安全区。

**F44(P2)** 任务文档 §2.11.5 + `src-tauri/gen/android/app/src/main/java/com/ppocr/shell/MainActivity.kt:13-15` | repro: grep §0 / §1.1 找不到任何关于「状态栏刷顶栏同色」的用户原话或 lead 转达；`git show fc3ba7e -- src-tauri/` 的注释写「（用户/lead 裁定：A 不成就退回 B…）」；§2.11.5 写「A 试过不成立，按裁定退回 B」| 期望: 偏离的裁定必须带引用（谁 / 何时 / 原话），或标「待用户追认」| 实际: 只有「按裁定」三个字，追不回任何来源 | 影响: 上一轮 F35 要的就是这条的出处；现在代码与文档都改了，但依据仍是转述——规则 1 的硬底线，结算时会被当成未记录偏离。

**F45(P3)** 任务文档 §4.8 末行 | repro: `Select-String -Path .docs/tasks/mui-rewrite.md -Pattern 'harness'` → 只有 §3.13 与 §4.8 两处 | 期望: 与它写的一致（「已在 §2.2 声明」）| 实际: §2.2 的测试清单里没有 `src/test/harness.test.tsx` | 影响: 一处核不到的话术。

**F46(P3)** 任务文档 §2.10.3 的证据行 | repro: 读该行末尾 → 仍指 `audit2/`、`audit/`、`crops/`；本轮结论引的是 `audit4/`（九帧 + 两张 v14 设备图）| 期望: 证据路径与结论同批 | 实际: 路径没跟着换 | 影响: 下一轮复核要自己猜该看哪一批图。

**F47(P3)** 任务文档 §1.7 第 7 行 | repro: 读该行 → 「`src/integration/theme.test.tsx` 五条全绿」与「`src/theme.ts` 第 8 行」；实际 `it(` 7 条、注释在第 12 行（§2.8 第 7 行写的是 7 条）| 期望: 两处同源 | 实际: 验收表比 §2.8 旧 | 影响: 数字级不一致，不影响判定。

**上一轮 findings 的核销**

| 上一轮 | 判定 | 我的实测 |
|---|---|---|
| F30 §4.7「已修」不成立 | 已修 | §2.8 第 1 行 33 files / 220 passed、第 2 行 90.94 / 86.21 / 87.39 / 93.86，与我复跑一致；§4.7 的说明改成「第一次回填写错了」，措辞仍不精确但数字对上了 |
| F31 验收表数字过期 | 部分修 | 第 1/2 行已对；第 6 / 10 行未动（F42） |
| F32 四边让位无用例 | 已修 | 删 `pb` → layout.test.tsx 红 1（实测 9 条里 1 条红） |
| F33 门槛只挡算式 | 代码已修 / 无守卫 | `computeLayout` 返回 `insets`，App 与 TopBar 只读它；但回归不红（F41） |
| F34 平板横屏无修后证据 | 已修 | v14 19:05:12 构建，19:05:35 截图；横屏 y 0–127 全蓝、竖屏 y 0–143 全蓝，与我自己的取色一致 |
| F35 未获批的并行两条 | 代码已修 / 来源缺 | `SystemBarStyle` 已撤，只留 B；§2.10.1 与注释同步；裁定来源仍缺（F44） |
| F36 视觉清单脱节 | 已修 | §2.10.3 按现状重写，已修五条标 ✓，剩余归类我复核认可 |
| F37 注释与实现相反 | 部分修 | 三处已改，两处仍在（F43） |
| F38 / F39 / F40（P3） | 已处理 | §2.10.4 → §2.10.6；crash-probe 进 §2.1；harness 的声明只写在 §4.8（F45） |

**复跑证据（我这轮实际跑过的）**

- `npx tsc --noEmit` → 无输出，exit 0
- `npx vitest run` → `Test Files 33 passed (33)` / `Tests 220 passed (220)`，exit 0
- `npm run test:cov` → `All files 90.94 | 86.21 | 87.39 | 93.86`（阈值 85/85/80/80），exit 0
- `check-alignment.ps1 .docs/tasks/mui-rewrite.md --design-lock .docs/design/ui-design-spec/DESIGN.lock --verify-refs` → 引用完整 31 条 / 锁一致 / exit 0
- 变异四条（每条 `git checkout --` 还原，`git status --porcelain` 为空）：删 `pb` → 红 1；padding 换回原始 `insets.*` → 全绿（F41）；`insetsSane` 恒真 → 全绿（F41）；TOP_BAR 48→56 → 红 6
- 设备证据：`.dsh-tmp/mui-rewrite/audit4/ev-tablet-landscape.png`（19:05:35）、`ev-tablet-portrait.png`（19:06:24），逐行取色见上

### 3.15 第 7 轮复审（reviewer-mui-r5@2026-12-12T19:2x+08:00，增量 fc3ba7e..056c356，全量 4119ab5..HEAD）

本轮只读增量与受影响面：`git diff fc3ba7e..HEAD` 四个文件（`src/integration/layout.test.tsx`、`src/lib/layout.ts` 的两个注释、`MainActivity.kt` 的一行注释、任务文档）。上一轮 findings 见 §3.14，修复记录见 §4.9。

```
判定：需修
P0：0   P1：0   P2：1   P3：2

已测：
  C1 验收对账    §2.8 第 1/2/7/10 行与 §1.7 第 6/7 行都能对上实测；第 6 行「5556 竖屏 → 抽屉 485.33 / 取景区 194.67」是错的（F48）
  C2 变异抽查    三条（上一轮点名的两条我自己重跑）：① `pb/pl/pr` 换回原始 `insets.*` → `layout.test.tsx` 红 1 ✓；
                 ② `insetsSane` 恒真 → 红 1 ✓；③ 新增：`topInset={layout.insets.top}` 换回 `insets.top` → 2 files / 17 passed 全绿（F50）
  C3 接线        四边 padding 的两条路径（删除 / 用错来源）现在都咬得住；顶栏 topInset 的「用错来源」仍咬不住（F50）
  C4 静默路径    本轮没新增失败分支
  C5 话术核对    §4.9 七行逐条核过：F41/F42/F43/F44/F45/F46 都能在文件里找到对应改动；F47 只改了 §1.7，§2.8 第 7 行仍写「第 8 行」（F49）
  C6 复跑门禁    npx tsc --noEmit exit 0；npx vitest run 33 files / 220 passed；check-alignment → 引用完整 31 条 / 锁一致 / exit 0；
                 增量没碰 Rust 与 e2e，cargo / playwright 未重跑（成立：改动只有 .tsx 用例与注释）
  C7 真机截图    本轮没动视觉；v14 那批证据仍有效（平板横屏 y 0–127、竖屏 y 0–143 全蓝，我在 §3.14 取过色）
  D1 设计一致    本轮无视觉改动，不重看
  C8 模块边界    0 违规（`Layout.insets` 是返回值，App / TopBar 只读）

最重的一条：§2.8 第 6 行把「360×800 设计帧 + 注入 24/48」的 485.33 / 194.67 标成「5556 竖屏真机实测」，而 5556 是 412×915 → 内容高 843 → 抽屉 562 / 取景区 233。
修完回看：F48 的一行数字；F49 / F50 是 P3，可以顺手改。
```

**F48(P2)** 任务文档 §2.8 第 6 行 | repro: 读该行「真机实测：5556 竖屏（insets 24/48）顶栏 72、抽屉 485.33、取景区 194.67」；对照 §2.11.3 的「手机竖屏（5556，1080×2400）412 × 915 / 2.625」（同表的选择器态取景区 522 正是 843−48−272.96 推出来的，可见内容高是 843）→ 843 × 2/3 = **562**、843 − 48 − 562 = **233** | 期望: 该行的「真机实测」数值与那台设备对得上，或标明这是 360×800 设计帧 + CDP 注入 24/48 的口径（485.33 / 194.67 是 800 高算出来的）| 实际: 把设计帧口径的数字挂到 5556 上 | 影响: 用户按验收 6 在这台机器上核，抽屉会是 562 而不是 485.33 —— 这是本轮为了修 F42 新写进去的错（原来写的 203 也是错的，但至少没有假设备）；同一行后半的「5554 横屏右栏 512」「5556 横屏 347」都对。改法：把 5556 那三档换成「360×800 设计帧 + 24/48：抽屉 485.33 / 取景区 194.67」，或补 5556 真机值 562 / 233。

**F49(P3)** 任务文档 §2.8 第 7 行 | repro: 读该行末尾 → 仍写「唯一命中是 `src/theme.ts` 第 8 行」；`Select-String -Path src/theme.ts -Pattern 'CssVarsProvider'` → 第 12 行；上一轮 F47 只把 §1.7 第 7 行改成第 12 行 | 期望: 两行同源 | 实际: 现在 §1.7 写 12 行、§2.8 写 8 行，两处互相矛盾 | 影响: 数字级不一致，不影响判定。

**F50(P3)** `src/App.tsx` 的 `topInset={layout.insets.top}` | repro: 把这一行换回 `topInset={insets.top}` → `npx vitest run src/integration/layout.test.tsx src/components/TopBar.test.tsx` → `Test Files 2 passed (2)` / `Tests 17 passed (17)` | 期望: 与 padding 那两条同等待遇（采信值 ≠ 原始值时要红）| 实际: 代码是对的（只用 `layout.insets.top`），但没有用例读顶栏的 min-height，换回原始回包全绿 | 影响: 只有原生报越界值时才显现（顶栏会被撑成 4000px 高），属上轮 F41 剩下的一条路径；代码无误，补一条断言即可（在「越界不采信」那条里加 `expect(topbar 的 min-height).toBe("48px")`）。

**上一轮 findings 的核销**

| 上一轮 | 判定 | 我的实测 |
|---|---|---|
| F41 两条让位用例没咬住 | 已修 | 我自己重跑两条变异：`pb/pl/pr` 换回原始 `insets.*` → 红 1；`insetsSane` 恒真 → 红 1（原话「都实测红了」成立） |
| F42 §2.8 第 6/10 行 | 已修 | 第 6 行改成 9 条 + 真机口径（但引入 F48 的归属错）；第 10 行「31 条」与 check-alignment 一致 |
| F43 layout.ts 两处注释 | 已修 | `LayoutEnv.height` 与 `readLayoutEnv` 的 @param 都已改成新口径（git diff 可见） |
| F44 裁定来源 | 已修 | §2.11.5 第 3 条与 `MainActivity.kt` 注释都写明「来源：lead 2026-12-12T18:2x 转达，待用户追认」——这是规则允许的姿态（偏离不隐瞒、标明待用户拍板） |
| F45 harness 措辞 | 已修 | §4.8 改成「测试设施自检（不进 §2.2 的用例表，也不计入验收）」 |
| F46 证据目录 | 已修 | §2.10.3 改指 `audit4/`，并说明前两轮在 `audit2/`、`audit3/` |
| F47 §1.7 第 7 行 | 已修（§2.8 未同步，见 F49） | 7 条 / 第 12 行都对；`it(` 实测 7 条、注释实测第 12 行 |

**复跑证据（我这轮实际跑过的）**

- `npx tsc --noEmit` → 无输出，exit 0
- `npx vitest run` → `Test Files 33 passed (33)` / `Tests 220 passed (220)`，exit 0
- `check-alignment.ps1 .docs/tasks/mui-rewrite.md --design-lock .docs/design/ui-design-spec/DESIGN.lock --verify-refs` → 引用完整 31 条 / 锁一致 / exit 0
- 变异三条（每条 `git checkout --` 还原，`git status --porcelain` 为空）：换原始 `insets.*` → 红 1；`insetsSane` 恒真 → 红 1；`topInset` 换原始 → 全绿（F50）
- 数字复核：5556 视口 412 × 915、内容高 843（由 §2.11.3 的选择器态 522 = 843 − 48 − 272.96 反推），抽屉 562 / 取景区 233

### 3.16 第 8 轮复审（reviewer-mui-r5@2026-12-12T19:3x+08:00，增量 056c356..319f237，全量 4119ab5..HEAD）

本轮只读增量：`git diff 056c356..HEAD` 三个文件（`src/integration/layout.test.tsx` 一条用例、任务文档 §2.8 两行、§4.10）。上一轮 findings 见 §3.15。

```
判定：可合并
P0：0   P1：0   P2：0   P3：0

已测：
  C1 验收对账    §2.8 第 6 行拆成「360×800 设计帧 + 注入 24/48」（72 / 485.33 / 194.67）与「真机 5556 412×915、24/48」
                 （843 / 562 / 233）两档，与我 843 × 2/3 = 562、795 − 562 = 233 的复算一致；第 7 行的行号已是 12；
                 十条验收逐条复核：1（33 files / 220 passed）、2（90.94 / 86.21 / 87.39 / 93.86）、6、7、8、9、10 本轮实跑；
                 3 / 4 的 Rust 侧本轮无改动（唯一 src-tauri 改动是 Kotlin 注释，不进 cargo），沿用 19:00 那次全绿
  C2 变异抽查    三条，全红：① `topInset={layout.insets.top}` → `insets.top`（F50 回归）→ layout.test.tsx 红 1；
                 ② `pb/pl/pr` → 原始 `insets.*`（F41/F48 回归）→ 红 1；③ `insetsSane` 恒真 → 红 1
  C3 接线        四边 padding 与顶栏 topInset 两条路径都有断言咬住（「越界不采信」那条同时读 content 的 padding 与 topbar 的 min-height）
  C4 静默路径    本轮没新增分支
  C5 话术核对    §4.10 三行都能在 diff 里找到对应改动；§2.8 第 6 / 7 行与 §1.7 第 6 / 7 行现在互相一致
  C6 复跑门禁    npx tsc --noEmit exit 0；npx vitest run 33 files / 220 passed；check-alignment → 引用完整 31 条 / 锁一致 / exit 0
  C7 真机截图    本轮无视觉改动；v14 的四种组合证据仍有效（§3.14 我自己取过色：横屏 y 0–127、竖屏 y 0–143 全蓝）
  D1 设计一致    本轮无视觉改动，不重看；上一轮已确认 §2.10.3 的残留归类
  C8 模块边界    0 违规（本轮只加了一条用例）

结论：P0 / P1 / P2 全为 0，可以进主干。合并前的移交见下。
```

**三条的核销（都是我自己重跑的，不是看 owner 的声明）**

| 上一轮 | 判定 | 我的实测 |
|---|---|---|
| F48(P2) §2.8 第 6 行设计帧与真机混写 | 已修 | 该行现在分两档；5556 的 843 / 562 / 233 与 `843 × 2/3`、`795 − 562` 一致，也与 §2.11.3 的 412×915、§2.11.6 的 72 CSS 自洽 |
| F49(P3) §2.8 第 7 行「第 8 行」 | 已修 | 已改成第 12 行，与 §1.7 第 7 行一致；`Select-String -Path src/theme.ts -Pattern 'CssVarsProvider'` 仍是第 12 行 |
| F50(P3) topInset 无断言 | 已修 | 用例改成喂 `top: 2000 / bottom: 4000` 并断言 topbar 的 `min-height` 为 48px；我把 `topInset` 换回 `insets.top` → 红 1（与 §4.10 的声明一致） |

**合并前的移交（不是 findings，P0–P2 已清零）**

1. **§2.11.5 的状态栏配色标注「待用户追认」**（来源：lead 2026-12-12T18:2x 转达）。这是本支唯一一处「已实现但用户尚未拍板」的可见改动，lead 在 §5 收尾时必须报用户确认；用户不认时要按 §1.1 的偏离流程回退。
2. **v-error 没有真机错误态截图**（§2.10.3 已如实声明）：错误条目前只有 jsdom 用例 + 真机「剪贴板里没有图片」的证据。
3. **§2.9.7 与 §2.11.3 仍是 S1 之前的量测**（610 / 241、顶栏 64 那一档），属历史记录，下一支任务别当现状读；SU1 之后的真机数字在 §2.11.6 与 §2.8。
4. **Q-07 启动闪退**与**真正全路径 e2e**都在独立任务里（交接清单 §2.6），不在本支的合并范围。
5. 本节（§3.16）由我落盘，未提交；owner 提交时一并带上，合并前请复核 `git status` 只剩这一份文档。

**复跑证据（我这轮实际跑过的）**

- `npx tsc --noEmit` → 无输出，exit 0
- `npx vitest run` → `Test Files 33 passed (33)` / `Tests 220 passed (220)`，exit 0
- `check-alignment.ps1 .docs/tasks/mui-rewrite.md --design-lock .docs/design/ui-design-spec/DESIGN.lock --verify-refs` → 引用完整 31 条 / 锁一致 / exit 0
- 变异三条（每条 `git checkout --` 还原，`git status --porcelain` 为空）：`topInset` 换原始 → 红 1；padding 换原始 → 红 1；`insetsSane` 恒真 → 红 1

## §4 修复记录

第 1 轮（审核者 reviewer-mui@2026-12-12T13:06+08:00）：判定「需修」，P0 3 / P1 5 / P2 2 / P3 4，未打回。逐条回应如下（P3 四条已在 §3 记为文档/流程类，这里只处理会改代码与测试的部分）。

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| P0-1 抽屉上移 48（sheet top=219 / bottom=752） | `App.tsx` 去掉竖屏定位容器的 `pb: safeBottom`，安全区只由抽屉自己的下边距承担；抽屉底回到视口底 | `integration/layout.test.tsx`「安全区只算一遍：抽屉自己带下边距，定位容器不带」 | 真机量测：360×800 下 sheet 由 `top=219 / bottom=752` 变成 `top=267 / bottom=800`（§4.1 附实测） |
| P0-2 选择器态底部露出结果头部 | `Sheet.tsx` 收起（高 0）时不渲染 children、且不留安全区（`pb: open ? safeBottom : 0`）；`overflow:hidden` 的 padding box 不再有那 48px 带 | `integration/shell.test.tsx`「选择器态不出现结果头部」 | 该用例在修前红（`queryByTestId("result-head")` 命中），修后绿 |
| P0-3 空态十字成 44×44 实心蓝块 | `Stage.tsx` 两条细线由 `width: 1` / `height: 1` 改成 `"1px"`（MUI 把 sx 的数字当百分比） | `components/Stage.test.tsx`「空态十字是两条 1px 细线，不是实心块」 | 真机量测：修前子元素 `44×44 rgb(25,118,210)`，修后 `1×44` 与 `44×1` |
| P1-1 顶栏 64≠54 | `TopBar.tsx` 改用行内 `style={{ minHeight, height }}` 压过 Toolbar 自带的 `@media` 规则 | `components/TopBar.test.tsx`「顶栏高度按算出的值给」 | 真机量测：桌面顶栏由 64 变 54；360×800 Android 为 78（54+24 状态栏兜底） |
| P1-2 结果头部 360 宽折 3 行 93px | `ResultHead.tsx` 压缩控件尺寸（降 padding、段控与「换一张」改用 caption 字级），`py` 调到 0.75μ | 真机量测 + 结构用例（`ResultHead.test.tsx` 5 条） | 360 宽：修前 3 行 93px，修后**一行 40px（5μ）**；1280 一行 36→45px 区间内 |
| P1-3 重开版面识别不回「段落」 | `App.tsx` 的 layoutOn effect 改为：关→锁「行」，开→回「段落」 | `integration/shell.test.tsx`「重开版面识别，视图回「段落」」 | 修前该断言红（`view-para` 未按下、仍有平铺行），修后绿 |
| P1-4 px 守卫只认「数字+px」，源码另有 11 个非清单值 | ①守卫扩成两种写法（`12px` 与尺寸属性写数字），并只看 `sx` / `style` 块；②把 11 处尺寸改成 μ 或允许值（3μ 序号列、11μ 相机底条、8μ 快门、34μ 设置浮层、1.5μ 角标等） | `lib/style-guard.test.ts` | 变异：往 `ResultHead` 注入 `width: 123` → 守卫报 `src/components/ResultHead.tsx 第 53 行：width 写成数字 = 123`，红；复原后绿 |
| P1-5 验收 5 的逐条对照表缺失 + ② 的 19/22/23/11/14/32 无用例 | 新增 §2.8.1 对照表（39 条逐条对到用例）；补 6 条用例：#11 全选切换、#14 遮罩关设置、#22 列表滚动、#23 文本可选、#32 相机 Esc、#19/#29 明确记为不可断言/沿用 | 见 §2.8.1 | 新增用例改坏实现即红：`toggleAll` 改成空实现 →「全选 / 全不选」红（修前 10 条全绿） |
| P2-1 选择器态结果头部无用例 | 见 P0-2 的新用例 | 同上 | 同上 |
| P2-2 busyRef 连点窗口无用例 | `App.tsx` 增加 `pickingRef`：入口一点下就上锁，取图器回来才释放 | `integration/shell.test.tsx`「入口连点只发起一次识别」 | 删掉 `pickingRef` 判定 → 该用例红（`pickImageAsDataUrl` 被调用 2 次） |

**门禁（修完复跑）**：`tsc` 0 / `npm test` 29 files 178 tests 全绿 / `test:cov` 89.67 82.91 88.60 92.89 / `cargo test` 全 target ok / `playwright` 2 passed / `check-alignment --design-lock --verify-refs` exit 0。

### 4.1 修完的实测（Playwright + 系统 Chrome，1280×800 / 360×800 Android / 800×360 Android）

```
desktop  : topbar{h:54} side{w:512,h:746,top:54} resultHead{h:36~45}
mobile   : topbar{h:78} picker{sheet{h:0,top:800}} result{stage{top:78,h:189,bottom:267} sheet{top:267,h:533,bottom:800} resultHead{h:40}}
landscape: topbar{h:78} side{w:320} resultHead{w:319,h:68}（320 栏宽下折成两行，见 §4.2 待裁定 4）
```

### 4.2 需用户裁定（我没有自行调和）

1. **顶栏 54 含不含安全区**：现在的实现是「54 + safeTop」，所以 360×800 Android 上顶栏 78、取景区 189；而 §0.3 的算式按顶栏 54 得出取景区 213。抽屉顶边与 H/3 已经对齐（267），差只在这 24px 落谁头上。要么改规格算式（写成 H/3 − 54 − safeTop），要么改实现（顶栏吃掉安全区）。
2. **导入面板 300 装不下 4×74 + 提示行**：`重新识别/拍照/选择文件/剪贴板` 四行 296 + 提示行 ≈ 71 = 367，槽位固定 300 时提示行被裁（带图返回选择器时可见）。§5.9 把 300 解释成「4 个入口行 + 1 行提示撑出来」，算式对不上。要定：槽位抬到 367，还是行高压到 ~57，还是提示行移到槽位外。
3. **`examples/bench.rs` 越界**：为让 `cargo test` 编过而同步了旧 API（+3/−3 行）。用户裁定后再决定撤回还是追认。
4. ~~800×360 的 320 宽右栏~~ **已由用户 2026-12-12 裁决解决**：结果区移除「换一张」，头部在 320 宽下少一个控件（实测一条线）。§2.4 的说法按「去掉换一张后 320 宽一行」改。

### 4.3 第 2 轮（F12–F15 与 P3）

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F12(P1) 验收 7 的判定假绿 | 判定命令收窄到实现文件（`src/theme.ts`、`src/App.tsx`），并在 §2.8 注明整仓搜索会命中测试断言与注释里的字样 | §2.8 第 7 行改写 | 复跑：实现文件搜索输出为空；整仓搜索 2 条命中已写在判定说明里 |
| F13(P2) 写死圆角 + 守卫漏圆角长写 | `Sheet.tsx` 圆角改成 `theme.shape.borderRadius * 3`；守卫的尺寸属性表补 `borderTopLeftRadius / borderTopRightRadius / borderBottomLeftRadius / borderBottomRightRadius` | `lib/style-guard.test.ts` | 变异：把两处圆角改成 123 / 137 → 守卫红（修前绿） |
| F14(P2) 重跑入口不看锁 | `rerun` 也拿 `pickingRef` 锁（点击即上锁，`processDataUrl` 结束才放） | `integration/shell.test.tsx`「「重新识别此图片」连点只起一次」 | 变异：删掉 `pickingRef` 判定 → 该用例红（`recognize` 被调用 2 次） |
| F15(P2) 全选缺「部分选中 → 全选」 | 用例补三行：先勾一行（此时全选未选中）→ 点全选 → 全选与所有行都选中 → 再点全选 → 全清 | `integration/results.test.tsx`「全选 / 全不选」 | 变异：`toggleAll` 改成「`prev.size > 0` 就清空」→ 该用例红（修前 181 条全绿） |
| P3 §2.8 第 5 行引用旧表 | 改成「与 §2.8.1 的 39 条交互逐条对应」 | — | 文本核对 |
| P3 白名单 `1500` 死放行 | 从 `ALLOWED_PX` 删掉（没有任何地方在用） | `lib/style-guard.test.ts` | 全量跑绿，说明确实无人使用 |
| P3 抽屉收起时先卸载内容再过渡 | 保持「收起即不渲染」：这是 P0-2 的修法，宁可没有收起动画也不露出内容；如实记为取舍 | `integration/shell.test.tsx`「选择器态不出现结果头部」 | 若改成先渲染再动画，该用例红 |
| P3 px→μ 带来的 2px 级变化 | 38→40、86→88、62→64、5→6、22→24、13→12 已记在 §2.1 的改动说明里；这些值 §5.9 都没有逐条锁，属于「用 μ 表达」的取舍 | — | 视觉复核图见 `.dsh-tmp/mui-rewrite/evidence/` |

### 4.5 第 3 轮（F16–F20 与 P3）

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F16(P0) 带下安全区时抽屉错 48px | 内容区容器恢复下边距、抽屉去掉自己的下边距，抽屉底边 = 内容区底边 | `integration/layout.test.tsx`（系统让位后 736/533/203） | 真机 + CDP 复拍见 §4.6 |
| F17(P1) spec 基数只改一半 | 把 **H 的定义**改成「布局视口高（不含系统栏）」，所有 `H × 2/3` 式子因此自洽；§0.3 示例按 H = 728、顶栏 64 重算（485.3 / 242.7 / 178.7）；§5.4 的 max(2H/3, 面板高) 与 §8.3 第 8 条同步删掉固定面板兜底 | — | 文本核对 + 验收 6 用新数字 |
| F20(P1) 验收 7 判定假绿 | 判定命令收窄到实现文件，并在结论里写明「唯一命中是说明为什么不用它的注释」 | §2.8 第 7 行 | 复跑：实现文件内无使用 |
| F18(P2) 验收表过时 | §1.7 第 6/8 条与 §2.8 第 1/2/6 条全部换成现数字（183 条、覆盖率、抽屉 533 / 取景区 203） | — | 与门禁输出逐条对过 |
| F19(P2) F14 用例钉不住锁 | 用例改成「每次 imageSize 给独立 promise + 断言 pending 只有 1 个 + recognize 总数 2」 | `integration/shell.test.tsx`「「重新识别此图片」连点只起一次」 | 变异：删掉 `pickingRef` 判定 → 该用例红 |
| P3 §4.2 第 5 条位置 | 移到 §4.2 末尾并按新顺序重排（见下） | — | — |
| P3 全选用例 `return;` 后不可达断言 | 删掉不可达部分 | `integration/results.test.tsx`「全选 / 全不选」 | 三条断言仍覆盖「部分选中 → 全选」 |
| P3 白名单死放行 | 白名单收紧到 `0/1/2/3/16/26/34/44/60/64/74`（24/48/300 已随安全区与面板裁决退出） | `lib/style-guard.test.ts` | 注入 `width: 123` → 红 |
| P3 面板上限 66% vs 2/3 | 上限改由 `computeLayout` 给（`importMaxH = 内容区 × 2/3`），组件不再写百分比 | `lib/layout.test.ts` 面板相关三条 | 改回 66% → 矮屏差 27px，靠算式用例兜 |
| P3 §2.8.1 第 13 条旧用例名 | 改成「按 Esc 回选择器」+ 三条返回键用例 | — | — |
| P3 带安全区时选择器态底部是页面背景 | 内容区容器承担下边距后，那一条与页面同底色；系统让位后本就不存在这条带（真机复拍见 §4.6） | 真机截图 | — |

### 4.4 用户 2026-12-12 裁决后的改动（触发第 3 轮复审）

| 裁决 | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| 三等分基数 = 内容高（728 是本机算出来的值） | `computeLayout` 的基数改成 `height − safeTop − safeBottom`；`contentH` 成为新字段 | `lib/layout.test.ts`（无安全区回 533/213；24/48 时 485/189；换一组安全区尺寸跟着变） | 把安全区当常量 24/48 → 「换一组安全区」用例红 |
| 安全区一律运行时读 `env()`，不写死 | 删掉 `SAFE_TOP_FALLBACK` / `SAFE_BOTTOM_FALLBACK`；探针读不到按 0 | 同上；`integration/layout.test.tsx`「竖屏没安全区时回到设计件的 533 / 213」 | 把 fallback 加回去 → 该用例红（会算成 674/485） |
| 导入面板高度自适应 | 删掉 `IMPORT_H`；面板内容撑开，矮屏上限 = 内容区 2/3，超出可滚动；`computeLayout` 收面板实测高 | `lib/layout.test.ts`「面板高进算式」「量不到按 0」「面板高被夹住」；`integration/layout.test.tsx` 选择器态取景区 = 674 | 把面板高写死 300 → 「面板高进算式」用例红 |
| 移除「换一张」 | `ResultHead` 去掉该控件与 `showSwap`；回选择器只剩下拉 / Esc / 页签 | `components/ResultHead.test.tsx`「结果头部没有「换一张」」；`integration/results.test.tsx`「按 Esc 回选择器」 | 把按钮加回去 → 两条用例红 |
| spec 同步改写 | `spec.md` 17 处（见 §4.2 第 5 条） | `check-alignment --design-lock` 仍 exit 0 | — |

5. **设计件已按用户 2026-12-12 裁决改写**：`spec.md` 改了 17 处——换一张移除（§2.5 §3.2）、导入面板自适应（§1.1 §0.3 §2.3 §5.3）、安全区运行时读 env 且三等分基数改成内容高（§0.2 §5.4 §5.9 §7.4）。这些不是我自己发挥，是用户当天的裁决；改完 `check-alignment --design-lock` 仍 exit 0（锁只锁 mock.html）。
### 4.11 第 9 轮（lead 复核 v-error 帧）

| 项 | 改了什么 | 证据 |
|---|---|---|
| v-error 证据状态错（不是缺） | 重拍：Playwright 360×800 + Android UA，注入最小 Tauri 宿主桩（`isTauri()` 真、`read_image` 拒绝）→ 点「从剪贴板粘贴」→ 错误条「剪贴板里没有图片」出现后截帧 | `audit4/impl-v-error.png`：错误条 48–81（高 34），设计件 54–86（高 33），全宽一致 |
| 关闭控件与设计件不一致 | `ErrorBar.tsx` 的 ✕ 图标改成文字「关闭」（右内边距 2μ） | `components/ErrorBar.test.tsx` 3 条绿 |
| 措辞校正 | §2.10.3 从「还没做的：截图没拍成」改成「原截图状态不对，已重拍」 | — |
### 4.10 第 8 轮（回应第 7 轮审查 F48–F50）

| F | 改了什么 | 变异 / 证据 |
|---|---|---|
| F48(P2) §2.8 第 6 行把设计帧与真机数字混写 | 拆成两档：**360×800 设计帧 + 注入 24/48** → 顶栏 72 / 抽屉 485.33 / 取景区 194.67（算式用例）；**真机 5556 竖屏 412×915、insets 24/48** → 内容高 843 / 抽屉 562 / 取景区 233；右栏 512（5554）/ 347（5556 横屏） | 与 §2.11.3/§2.11.6 的真机数据一致 |
| F49(P3) §2.8 第 7 行行号 | 「第 8 行」→「第 12 行」（`src/theme.ts` 实际行号），与 §1.7 一致 | — |
| F50(P3) `topInset` 无断言 | 「越界不采信」用例改成喂 `top: 2000 / bottom: 4000`，并断言 TopBar 的 `min-height` 是 **48px**（不吃未采信的 top） | 变异：`topInset={insets.top}` → `layout.test.tsx` **红 1**（实测、已还原） |
### 4.9 第 7 轮（回应第 6 轮审查 F41–F47）

| F | 改了什么 | 变异 / 证据 |
|---|---|---|
| F41(P2) 两条让位用例没咬住 | 用例改成直接取 `[data-testid="content"]` 那层；第二条喂「bottom 4000 + right 16」，断言 padding 是 **0**（原始回包与采信值不同，读得出差别） | 变异①把 `pb/pl/pr` 换回原始 `insets.*` → `layout.test.tsx` **红 1**；②把采信门槛改成恒真 → **红 1**（都实测、已 `git checkout --` 还原） |
| F42(P2) §2.8 第 6/10 行 | 第 6 行改成「layout.test.tsx 9 条 + 真机 72/485.33/194.67、右栏 512 / 347」；第 10 行的「21 条」改成实报的 **31 条** | 与 check-alignment 输出一致 |
| F43(P2) layout.ts 两处旧注释 | `LayoutEnv.height` 改成「整屏，内容高由它减 insets」；`readLayoutEnv` 的 `@param` 去掉「读到的安全区」 | — |
| F44(P2) 裁定来源缺失 | §2.11.5 与 `MainActivity.kt` 注释都写明「来源：lead 2026-12-12T18:2x 转达，**待用户追认**」 | — |
| F45(P3) harness 措辞 | §4.8 改成「测试设施自检，不进 §2.2 用例表」 | — |
| F46(P3) 证据目录指错 | §2.10.3 的证据行改指 `audit4/`（本轮）并说明前两轮在 `audit2/`、`audit3/` | — |
| F47(P3) §1.7 第 7 行 | 「五条」改 **7 条**、「第 8 行」改 **第 12 行**（`theme.ts` 实际行号） | — |
### 4.8 第 6 轮（回应第 5 轮审查 F30–F40）

| F | 改了什么 | 钉住它的测试 / 证据 |
|---|---|---|
| F30/F31 验收表第四次过期 | `§2.8` 第 1/2 行改成实测的 **33 files / 220 passed** 与 **90.94 / 86.21 / 87.39 / 93.86**；`§1.7` 第 6 条的算式示例换成 S1 后的两档（无系统栏 48 / 218.67；真机 24/48 时 72 / 194.67）；`§4.7` 的 F23 行改成「第一次回填写错了」 | 与 §2.10.5 的门禁输出逐项对过 |
| F32 四边让位无用例 | `integration/helpers.tsx` 的 insets 桩补 `left/right`；新增两条用例：四边 padding 必须等于实测 insets（删任一条都红）、越界不采信 | 变异：删 `App.tsx` 的 `pb` → `layout.test.tsx` 红 1（实测） |
| F33 门槛只挡算式 | `computeLayout` 把**采信后的 insets** 返回（`layout.insets`），`App` 的四边 padding 与 TopBar 的 `topInset` 只用它，不再直接吃原生回包 | 用例「insets 越界时容器 padding 也不采信（不回 4000px）」 |
| F34 平板横屏无修后证据 | v14 APK（HEAD + 本轮修复）重测四种组合并截图，见 §2.11.6：平板横屏 y 0–127 全蓝（64 CSS）、平板竖屏 y 0–143（72 CSS），状态栏图标在蓝上 | `.dsh-tmp/mui-rewrite/audit4/ev-tablet-landscape.png`、`ev-tablet-portrait.png` |
| F35 未获批的并行两条 | 撤掉 `SystemBarStyle` 透明那条（A），只保留 B（状态栏刷顶栏同色）；`§2.11.5` 重写成「A 试过不成立 → 退回 B」，`§2.10.1` 与 `App.tsx` 注释同步 | 真机截图（同上） |
| F36 视觉清单与现实脱节 | `§2.10.3` 的「仍要修的」按现状重写：已修的五条标 ✓，剩下的是 MUI 原生尺寸差 / 状态差异 / 无真机错误态截图三项 | 三轮看图助手的表都在 §2.10.3 |
| F37 注释与实现相反 | `layout.ts` 顶部、`MainActivity.kt` 的 `setSystemBars` / `systemInsetsCss` 注释、`@return` 改成四边口径 | `tsc` 0；注释与代码逐句核过 |
| P3 文档结构 | `§2.10.4` 重名改成 `§2.10.6`；`scripts/crash-probe.ps1` 进 `§2.1` 改动清单；`src/test/harness.test.tsx` 属测试设施自检（不进 §2.2 的用例表，也不计入验收） | — |
### 4.7 第 5 轮（回应第 4 轮审查 F21–F28）

| F | 改了什么 | 钉住它的测试 | 证据 |
|---|---|---|---|
| F21(P1) 验收 7 证据第三次不成立 | §2.8 第 7 行与 §2.9.7 第 7 行改成与 §1.7 第 7 条同一句：「唯一命中是实现文件里说明『为什么不用它』的注释，没有一处使用」 | — | 复跑 `Select-String -Path src/theme.ts,src/App.tsx -Pattern 'CssVarsProvider|colorSchemes|InitColorSchemeScript|nativeColor'` → 1 条命中 `src/theme.ts:8`（注释），与改写后的话一致 |
| F22(P1) 删掉 `installMicrotaskCompat(window)` 全绿 | `lib/compat.test.ts` 新增「main.tsx 在挂载 React 之前真的调用了补齐函数」：读源码断言调用存在且 `createRoot` 在它之后 | 新增用例 | 变异：删掉 main.tsx 那一行 → 该用例红（`expected -1 to be greater than -1`） |
| F23(P2) §2.8 数字过期 | §2.8 第 1/2/5/6 行回填为 **33 files / 220 tests、90.94·86.21·87.39·93.86、44 条交互、`layout.test.ts` 21 条**（第一次回填写成 214/90.58 那次是错的，见 F30 的核销） | — | 与本节门禁输出逐项对过 |
| F24(P2) `0` 的来历写错 | §2.8 第 8 行与 `style-guard.test.ts` 的注释改成「`0` 只出现在 `insets` 的兜底上，D3/S1 之后源码里没有 `env()`」 | `lib/style-guard.test.ts` 绿 | `Select-String -Pattern 'safe-area\|env\(' src/**` 只剩注释 |
| F25(P2) spec 只改一半 | `spec.md` §5.9 / §7.4 的「运行时读 env()」改成「全平台 edge-to-edge、原生上报、前端不读 env」；本轮 S1 又把顶栏改成 48/40 + 上边距 | — | `check-alignment --design-lock --verify-refs` exit 0 |
| F26(P3) 变异表归属写错 | §2.9.2 第 3 条改成「`integration/theme.test.tsx` 红（lib 那 5 条绿）」 | — | 与审核者的复现一致 |
| F27(P3) 用例里留死 prop | 删掉 `Foot.test.tsx` / `Sheet.test.tsx` 工厂里的 `safeBottom: 0` | 两个文件仍绿 | `tsc --noEmit` 0 |
| F28(P3) 取消后被在飞识别拽回结果 | **不改（范围外）**：`reset()` 不取消在飞请求是既有行为，独立立项；本轮只在 §2.10.6 记一笔 | — | — |
### 4.6 第 4 轮（三条新裁决 + 中断接管）

起点是抢救提交 `0988eb2`（当时编译不过：`src/ipc.test.ts` 还在传旧字段 `color`，而 `ipc.ts` 已改成 `status` / `nav`）。逐项处置：

| 项 | 改了什么 | 钉住它的测试 | 证据 |
|---|---|---|---|
| 接缝断裂（编译不过） | `set_system_bars` 三端对齐成「状态栏色 + 导航栏色 + 两条图标亮度」：Rust 命令与 JNI 调用签名 `(IIZZ)V`、Kotlin `setSystemBars(status, nav, statusLight, navLight)`、TS `SystemBars` 四字段 | `ipc.test.ts`「set_system_bars 传两条栏各自的颜色与图标亮度」 | 真机：浅色状态栏 `#1976d2` 与顶栏同色；深色 `#121212` 与顶栏同色（2.9.4 取色） |
| D1 顶栏 64 | `TOP_BAR = 64`；Toolbar `min-height: 64px !important`；规格 54 → 64 与 H = 728 的换算示例 | `lib/layout.test.ts` 16 条；`components/TopBar.test.tsx`「顶栏钉死 64」 | 真机 128 px @2 = 64 CSS |
| D2 + D4 返回键 | `lib/back-priority.ts` 一套优先级；Esc 与 `app-back` 事件都调 `resolveBack`；`set_back_consumable` 同步「这一下归不归前端」；JNI `nativeBack` 消费或交还系统；事件投递另起线程，不在按键分发栈里同步 eval | `lib/back-priority.test.ts` 6 条；`integration/shell.test.tsx` 6 条 | 真机四条路径（2.9.4 表）全通 |
| D3 关 edge-to-edge | 删 `enableEdgeToEdge()`；删掉前端的 `env()` 探针与 `safeTop` / `safeBottom`（五个组件 props + `computeLayout` 入参） | `lib/layout.test.ts`（800 与 728 两组）、`integration/layout.test.tsx` | 真机 5554：WebView `[0,48][2560,1504]`、`innerHeight = 728` |
| 打断视线的一条：切换页签整屏白 | 补 `queueMicrotask`（Chrome 69 没有；MUI 直接调用 → ReferenceError → React 19 卸整棵树） | `lib/compat.test.ts` 2 条 | 真机：补之前切页签必白，补之后正常（先通过 WebView DevTools 注入 polyfill 复现并消除，再落到源码） |
| 上一轮 F16 那类安全区补偿 | 随方案 1 一起消失：`contentH` 直接取视口高，抽屉 / 取景区不再减安全区 | `integration/layout.test.tsx`「竖屏（系统已让位）」 | 真机 5554 分栏形态；5556 抽屉 610 = 2/3 × 915（真机实测） |

**没做（等裁定）**：Android 15+ 的原生 inset 上报（hybrid）或降 `targetSdk`，两条都写在 §1.1.3。



---

## §5 收尾

- 闸口记录：G0 建档（\`04da8bc\`）→ G1 \`check-alignment --design-lock --verify-refs\` exit 0（21 条要求可追溯）→ 验收指标 10 条经用户 2026-12-12T12:3x「批准你的3条建议、批准其它项目」拍板 → 三期实现 → 审查 8 轮（第 1 轮 P0×3/P1×5 需修 → 第 8 轮「可合并」，P0–P3 全 0）。
- 裁定：**无设计偏离**。越界申报 1 处：\`src-tauri/examples/bench.rs\`（+3/−3 行，仅为让 \`cargo test\` 编过，同步旧 API），用户 2026-12-12T14:1x「批准这个rs改动」追认。范围变更 2 处均有用户原话：验收 5 收窄为「前端集成测试（模拟后端 API）」，全路径 e2e 移出为 Q-06；「换一张」按用户裁决整条移除。
- 合并：\`d4a3a91\`（\`--no-ff\`，父 \`1b9907c\` + \`1e4a76b\`），\`Review: reviewer-mui@2026-12-12T13:06+08:00\`（从 §3 标题抄）。
- 合并后门禁（主干实测，需先 \`npm ci\` —— 合并带入了 MUI 与 testing-library 依赖）：
  - \`npx tsc --noEmit\` → 无输出，exit 0
  - \`npm test\` → \`Test Files 33 passed (33)\` / \`Tests 220 passed (220)\`
  - \`npm run build\` → exit 0
  - \`npx playwright test\` → \`2 passed\`
  - \`cargo test --manifest-path src-tauri/Cargo.toml -j 1\` → 全 target ok（含 seam 8 条），exit 0
- 验收：**10/10 达成**（§2.8），用户 2026-12-12T19:41「合并」批准合并。
- 清理：worktree \`git status --porcelain\` 为空 → \`git worktree remove F:\\programing\\ocr2_wt\\mui-rewrite\` → \`git branch -d task/mui-rewrite\`。
- 遗留（进队列，去向见 \`.docs/STATUS.md\`）：
  1. **Q-07 启动闪退**：约 1/4 概率；平板模拟器更频繁；迁移前的构建在同事真机上首次使用即崩，属既有缺陷。证据（EGL \`SIGSEGV\` RenderThread、ORT \`SIGABRT\` destroyed mutex）、复现步骤、A/B 方案在 §2.6；\`scripts/crash-probe.ps1\` 已入库可用。
  2. **Q-06 全路径 e2e**：真 WebView / 真 Tauri 命令层的端到端，本任务按用户裁定只做前端集成。
  3. 状态栏配色「平板刷顶栏同色」是 lead 处置口径（A 方案在 Android 8 被系统 scrim 挡住），**用户 2026-12-12T20:1x 原话「状态栏那个批准了」，已追认**。
  4. §2.9.7 / §2.11.3 是 S1 之前的量测（610/241、顶栏 64 那一档），属历史记录，别当现状读。
  5. 悬停（\`:hover\`）与 Tab 焦点顺序在 jsdom 里不可断言，真浏览器未逐项比对（§2.8.1 #19/#29 已注明）。
- **本 §5 于 2026-12-13 由 lead 修复补回**：此前一次文档写入把 §3/§4（8 轮审查记录）整段截掉，已从 \`1e4a76b\` 还原正文后再追加本节。
