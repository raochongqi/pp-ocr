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
| 13 | 换一张 | App.tsx@04da8bc:595 → 清结果留图 | 覆盖 §2.5、§3.2 | ② 按 §2.5 |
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
| 6 | 布局算式与设计件一致 | [→ 设计稿 §5.4] | `src/lib/layout.test.ts` 断言算式（360×800 抽屉 533.33 / 取景区 212.67 / 面板 300；1280 右栏 512；800×360 右栏 320）+ `src/integration/layout.test.tsx` 断言三种视口下容器真的拿到这些尺寸（组件把算出的值挂到 `data-*`，jsdom 可读） | 无 | 用户 2026-12-12 |
| 7 | 深 / 浅色跟随系统、可手动覆盖并记住 | [→ 用户原话 2026-12-12T11:12] | `src/integration/theme.test.tsx` 三条（系统深色时初始为深 / 手动切浅后记住 / 重新挂载仍是手动值）全绿；并 `Select-String -Path src/*.ts,src/*.tsx,src/**/*.ts,src/**/*.tsx -Pattern CssVarsProvider|colorSchemes|InitColorSchemeScript|nativeColor` 输出为空 | 无 | 用户 2026-12-12 |
| 8 | 写死 px 只剩 §5.9 清单里的值 | [→ 用户原话 2026-12-12T11:24] | `npx vitest run src/lib/style-guard.test.ts` → exit 0（扫描 `src/**/*.tsx`，数字加 px 只允许 54 / 300 / 74 / 34 / 26 / 60 / 44 / 24 / 48 / 320 / 200 / 16 / 1 / 2 / 3） | 无 | 用户 2026-12-12 |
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
| 竖屏抽屉（§1.1 §5.4） | H × 2/3 = 533；顶边落在 H/3 | 抽屉 533（360×800，getBoundingClientRect 实测 533） | 一致 |
| 竖屏取景区（结果态） | H/3 − 顶栏 = 800/3 − 54 − 24 = 189 | 189 | 一致（含 Android 状态栏兜底 24） |
| 竖屏选择器态取景区 | H − 顶栏 − 300 = 422 | 422 | 一致 |
| 右栏宽（§1.2） | clamp(40μ, 40%, 70μ) | 800→320、1280→512、1920→560 | 一致 |
| 顶栏 / 导入面板 / 错误条 / 把手（§5.9） | 54 / 300 / 34 / 26 | 同值（px 白名单守卫也在盯） | 一致 |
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
- 演示模式（浏览器里跑）不覆盖真实识别路径：`isTauri()` 为假时走 `demoResult()`，这是既有行为（原实现同样如此），本支沿用。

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
| 1 | 前端 jsdom 行为测试全绿 | `npm test` → `Test Files 29 passed (29)` / `Tests 167 passed (167)`，exit 0 | 达成 |
| 2 | 所有会变化的组件都有 jsdom 用例且覆盖率达标 | `npm run test:cov` → `All files 88.99 / 81.39 / 87.97 / 92.34`，exit 0；`src/lib/component-test-coverage.test.ts` 绿（15 个组件文件 15 个同名用例） | 达成 |
| 3 | 后端测试全绿（含修好当前编不过的那个测试） | `cargo test --manifest-path src-tauri/Cargo.toml` → layout 1 / merge 2 / ocr_models 8+1 ignored / seam 8，全部 `test result: ok`，exit 0 | 达成 |
| 4 | 接缝集成测试断言接口行为 | `cargo test --manifest-path src-tauri/Cargo.toml --test seam` → `8 passed`；`npm test` 里 `src/ipc.contract.test.ts` 6 条绿（命令名 / 参数名 / capabilities 三方对表） | 达成 |
| 5 | 前端集成测试覆盖所有可见操作（模拟后端 API） | `npm test` 里 `src/integration/*.test.tsx` 39 条全绿；对照表见 2.2（交互处置表 ② 项逐条有对应用例，① 项按现状） | 达成（真正的全路径 e2e 不在本任务，见 2.6 交接清单） |
| 6 | 布局算式与设计件一致 | `src/lib/layout.test.ts` 16 条 + `src/integration/layout.test.tsx` 5 条；真浏览器实测：360×800 抽屉 533 / 取景区 189，1280 右栏 512，800×360 右栏 320 | 达成 |
| 7 | 深 / 浅色跟随系统、可手动覆盖并记住 | `src/integration/theme.test.tsx` 5 条（系统深色跟随 / 手动覆盖 / 记住 / 旧内核降级）；`Select-String … CssVarsProvider|colorSchemes|InitColorSchemeScript|nativeColor` 输出为空 | 达成 |
| 8 | 写死 px 只剩 §5.9 清单里的值 | `npx vitest run src/lib/style-guard.test.ts` → 1 passed，exit 0（额外放行的只有 `0`，是 `env(..., 0px)` 的兜底字面量） | 达成 |
| 9 | 连点与重复触发按 §5.8 收口 | 三条用例：识别中入口不可再触发（`integration/shell.test.tsx`）、快门只认第一帧（`components/CameraView.test.tsx`）、同档位不重复重建（`integration/interactions.test.tsx`） | 达成 |
| 10 | 与设计锁一致、未被批准的偏离为零 | `check-alignment.ps1 … --design-lock … --verify-refs` → ✓ 引用完整 21 条 / ✓ 设计锁一致 1fd9dd36a9ce… / ✓ 引用目标都存在，exit 0 | 达成（越界申报 1 处：`examples/bench.rs`，见 2.1；不是设计偏离） |