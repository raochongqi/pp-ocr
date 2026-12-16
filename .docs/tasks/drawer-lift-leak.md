# 任务文档：drawer-lift-leak

状态：进行中
分支：`task/drawer-lift-leak`
worktree：`F:/programing/ocr2_wt/drawer-lift-leak`

---

## §0 原始材料

<!-- lead 贴：用户原话逐字 + 时间 + 作品件路径 + 完成判据。不写需求、不写方案、不做事实核对。
     owner 只读这一节，别改它。
     用户什么都没说 → 删掉下面整块，只写一行「任务：drawer-lift-leak」。
     完成判据必须引得出原话；引不出来就问用户，别自己补。 -->

```
用户原话（2026-12-16T15:41）：
「有一些问题：1.在结果抽屉中间档时，把抽屉向上抬会导致底部的文件选择区从应用底部露出来，说明没有固定bottom=0使容器高度动态变化。2.能不能添加一个设置项使用”矢量识别框“？如果图片上文件区域比较密集，1px的框放大之后会变成数px导致遮挡」

本任务范围＝原话第 1 条（结果抽屉中间档上抬时文件选择区从底部露出）。

作品件：无（用户口头描述）

完成判据：「原话第 1 条的 bug 修复：结果抽屉中间档时向上抬，底部文件选择区不再从应用底部露出」——具体判定方式由 owner 在 §1.7 提出、用户拍板。

环境事实（lead 2026-12-16T15:41 实测，不是需求）：
- 主干 main = `debda42`；Windows 与 Android 包刚在 15:24 重建（未含本任务修复）。
- `adb devices -l`：emulator-5554、emulator-5556 在线（均 Android 8.0 / API 26 / WebView 69），真机未连接。
- 设备分配（lead）：本支用 emulator-5554；另一任务 vector-boxes 用 emulator-5556，不要互相占设备。
```

## §1 任务书与规划

### 1.0 定级与目标

定级：T2 —— 修的是用户可见的拖动交互（竖屏结果抽屉从下档向上抬时的底边固定 / 高度增长），改 2 个源码文件 + 2 个测试文件；无选型、无新依赖。跳过：I0 调研者（自己读码 + Chrome 探针复现，见 1.2）；G1 外观变体（无新配色 / 字号 / 间距 / 控件决策，沿用已批 ui-design-spec）。

目标：竖屏看识别结果时，把抽屉从下档向上抬，抽屉底边始终贴住应用底部、高度跟着手指长高，底部的文件选择区（导入面板）不再从应用底部露出来；其余拖动、吸附与关闭行为不变。

### 1.1 需求（每条带来源）

- 竖屏结果态把抽屉向上抬的过程中，抽屉底边固定在应用底部（bottom=0），不得整块上移把底部的文件选择区（导入面板）从应用底部露出来；抽屉高度随上抬实时变高，上沿仍跟手。 [→ 用户原话 2026-12-16T15:41]
- 可上抬的路径是从下档（360×800、导入面板实测高 368.81 时为 368.81px）向上拖；2/3 档是上界（从 2/3 向上拖被夹住不动，见 1.2）。本支修的就是这条路径，不新增第三档。 [→ 用户原话 2026-12-16T15:41]
- 向上抬的过程中取景区底边仍贴抽屉上沿，沿用 min(bodyH − 实时抽屉高, bodyH − 导入面板实测高) 的封顶。 [→ 设计稿 §2.9]
- 向下拖（低于当前档位静止高）保持既有表现：抽屉只向下位移、高度不变；越过下档继续往底部拖时导入面板露出属既有已认可口径。 [→ 用户原话 2026-12-16T13:4x「批准9条」]
- 向上抬松手后的落点不变：按既有两档（下档 / 2/3 档）就近吸附（并列取高档），实时高低于内容区高 × 15% 才关闭。 [→ 用户原话 2026-12-16T13:4x「批准9条」]
- 其余既有已批口径不回退：默认 2/3 档、下档 = max(内容区高/3, 导入面板实测高)、转屏保留档位、导入面板不改样式 / 不隐藏 / 不加动画。 [→ 用户原话 2026-12-16T13:4x「批准9条」]
- 横屏与桌面分栏形态不受影响（没有抽屉与下拉手势）。 [→ 设计稿 §1.2]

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
coverage: mock.html 九个帧（竖屏选择器/识别中/结果、横屏结果、桌面导入/结果、设置浮层、相机取景、错误条）；spec.md 未通读，用户原话「这太长了，我看不过来」；错误条「重试」控件为用户 2026-12-12T23:1x「批准保留」的有意扩展（spec.md §2.12 补充条；实拍不二进制入仓，证据文件名与时间戳见任务文档 §2.9 ②）
depends: 同目录 wire.css（线框样式，被 mock.html 引用但不单独锁；改它前须确认九帧渲染零变化）
```

设计件覆盖说明：mock.html 九帧只有静止态（竖屏结果 = 2/3 档），不含拖动中间态；本支是 bug 修复，不新增颜色 / 字体 / 间距 / 控件，沿用既有拖动口径（spec.md §2.9：拖动时抽屉上沿跟手、取景区底边贴住抽屉上沿；导入面板整个拖动过程中不动、被取景区盖住）。

### 1.2 事实核对

- **缺陷复现（改前基线，Chrome 360×800 Android UA / DPR1，dev server http://localhost:1420，脚本 `.dsh-tmp/drawer-lift-leak/probe.mjs`，读数 `.dsh-tmp/drawer-lift-leak/probe-before.json`，截图 `evidence/probe-3-low-drag-up40.png`、`evidence/probe-4-low-drag-up150.png`）**：
  - 2/3 档静止：sheet top 266.67 / bottom 800 / height 533.33，stage 48..266.66（218.66），import-slot 431.19..800（368.81）。
  - 2/3 档向上拖 40px、150px：读数完全不变（sheet top 266.67 / bottom 800，transform 为空，data-sheet-h 533）——上界 clamp 生效，此档无负向位移、无泄漏。
  - 下档静止：data-sheet-h 369，sheet top 431 / bottom 800 / height 368.81；elementFromPoint(180,760) → foot，elementFromPoint(180,790) → foot。
  - 下档向上拖 40px（实时高 408.81）：sheet top 381 / bottom 750 / height 369，transform translateY(-50px)；elementFromPoint(180,760) → import-hint、elementFromPoint(180,790) → import-hint —— 底部露出文件选择区，复现用户描述。
  - 下档向上拖 150px（实时高 518.81）：sheet top 281 / bottom 650 / height 369，transform translateY(-150px)；stage 48..281（233）；elementFromPoint(180,760) → import-hint、elementFromPoint(180,700) → import-clipboard；import-slot 仍在 431.19..800 且无 transform（面板没动，是抽屉底边离开了应用底边）。
  - 松手（实时高 ≥ 两档中点 451.07 → 2/3 档）：data-sheet-h 533、sheet top 266.67 / bottom 800、stage 219 —— 终态正常，泄漏只发生在拖动过程中。
- **代码现状（改前 HEAD 9fae651）**：
  - `src/components/Sheet.tsx:76` `const offset = startHRef.current - liveH;`，`:78` 写 translateY(offset px) —— 向上拖时 liveH 大于起点高，offset 为负，整块抽屉上移、高度不变（`:153` `height: props.height`）。
  - `src/components/Sheet.tsx:15` `liveHeightAt` 夹在 [0, maxH]；maxH 来自 `SheetProps.maxHeight` = `layout.drawerMaxH`（`src/App.tsx:836`）= 内容区高 × 2/3 = 533.33（360×800）。所以从下档起拖可到 533.33，从 2/3 档起拖被夹在 533.33 不动。
  - `src/App.tsx:615` drawerH（结果态取 layout.drawerH，静止档位高），`:834` 起 Sheet 的 `height={drawerH}`、`onDragHeight={setDragDrawerH}`；`src/App.tsx:87` dragDrawerH（拖动实时高 state）只喂给 computeLayout（`src/App.tsx:104`）算取景区与 handleSheetRelease（`src/App.tsx:304`）。
  - `src/components/Sheet.tsx:147` 抽屉 position: absolute，`:150` bottom: 0，`:153` height: props.height；包裹盒 `src/App.tsx:783` 是 flex: 1; position: relative，应用根 `src/App.tsx:716` 是 height: 100vh; overflow: hidden。底边锚点本身是 bottom:0；泄漏来自负向 transform 把底边抬离了它。
- **旧行为被测试钉住**：`src/components/Sheet.test.tsx:66` 「从下档（369）向上拖：实时高变大、位移为负…」断言 translateY(-150px) / translateY(-164px)；`src/integration/drawer-drag.test.tsx:192` 断言上拖中 sheet.style.transform 为 translateY(-150px)（同用例 `src/integration/drawer-drag.test.tsx:191` 的 stage 233 仍保留）。这两处按新口径改写。
- **既有已批口径**：`.docs/tasks/drawer-snap.md` §1.7 #1–#9（用户 2026-12-16T13:4x「批准9条」）：默认 2/3 档、下档 = max(内容区高/3, 导入面板实测高)、吸附 / 15% 关闭阈值、转屏保留档位。设计稿 spec.md §2.9 第 178 行：拖动时抽屉上沿跟手、取景区底边贴住抽屉上沿；导入面板整个拖动过程中不动、被取景区盖住。
- **受影响测试基线（改前）**：`npx vitest run src/components/Sheet.test.tsx src/integration/drawer-drag.test.tsx src/lib/layout.test.ts src/integration/layout.test.tsx` → `Test Files 4 passed (4)` / `Tests 57 passed (57)`，exit 0（2026-12-16T15:53 实测）。
- **分支与设计锁**：HEAD `9fae651`（docs(drawer-lift-leak): 建档），`git merge-base main HEAD` = `debda42`；design mock `Get-FileHash -Algorithm SHA256` = 1fd9dd36…a5c1，与 DESIGN.lock 一致。
- **设备**：`adb devices -l` → emulator-5554、emulator-5556 在线；按 lead §0 分配，本支只用 emulator-5554（1080×2400 物理屏 / density 420 → CSS 约 412×915；Android 8.0，WebView 69.0.3497.100）。

**更正（2026-12-16T16:27，改前基线复测）**：① §1.2 上面「下档静止 … height 368.81」与「下档向上拖 40px … top 381 / bottom 750 / translateY(-50px)」是第一次 probe 的读数：那一次上拖实际移动了 50px（实时高 418.81），且 Chrome 里 import-slot.clientHeight 取整为 369（不是 jsdom 桩值 368.81），所以下档静止 height=369、top=431。② 把步长改成 40px、用同一份改前代码重跑（`.dsh-tmp/drawer-lift-leak/probe-before40.mjs` → `probe-before40.json`）：下档上拖 40px 实时高 409，sheet top 391 / bottom 760 / height 369、transform translateY(-40px)、stage 343，elementFromPoint(180,760)/(180,790) → import-hint；上拖 150px：top 281 / bottom 650 / height 369、transform translateY(-150px)、stage 233，hits(180,700) → import-clipboard。③ 改后（`probe-after.json`）：下档静止 height=369、top 431；上拖 40px → data-sheet-h 409 / top 391 / bottom 800 / height 409 / transform 空 / stage 343；上拖 150px → 519 / top 281 / bottom 800 / height 519 / transform 空 / stage 233；hits(180,760) → btn-copy-all、(180,700) → result-list。

### 1.3 范围

- 文件所有权（文件级）：`src/components/Sheet.tsx`、`src/App.tsx`、`src/components/Sheet.test.tsx`、`src/integration/drawer-drag.test.tsx`、`.docs/tasks/drawer-lift-leak.md`。
- 禁止触碰：`src/lib/layout.ts`、`src/components/Stage.tsx`、`src/components/ImageZoom.tsx`、`src/theme.ts`、`src/components/TopBar.tsx`、`index.html`、`src-tauri/**`、`.docs/subagent-overlay.md`、`.docs/design/**`、`.docs/STATUS.md`、本任务以外的 `.docs/tasks/**`、`package.json` / `package-lock.json`。要动清单外文件时停下报 lead。
- 预计时长：3 小时（含 Chrome 探针与 emulator-5554 验证）。
- 影响面：公开导出无增删、无签名变化；SheetProps.height 的文档语义改为「本次渲染的抽屉高」——结果态静止 = 档位高，向上拖中 = max(档位静止高, 实时高)；data-sheet-h 在向上拖中改为 Math.round(实时高)。App.tsx 已 872 行、超过 600 行阈值，本次只在既有抽屉渲染处加一个 sheetH 表达式，不新增职责类型；Sheet.tsx 177 行。触发重构条件：否；越过阈值：无。
- 历史已批：`src/components/Sheet.tsx`、`src/App.tsx` 的抽屉口径来自 ui-design-spec（spec.md §2.9：拖动时上沿跟手、取景区底边贴住抽屉上沿；导入面板不动、被盖住）与 drawer-snap（两档 + 15% 阈值，已合并）。**沿用**；设计稿 §2.9 与本支一致，无推翻。

### 1.4 结构动作（宏观）

选中：**已有接口吸收**，因为 Sheet 已有的 height / onDragHeight / onDragRelease 三个 prop 足以表达「向上拖时由高度增长跟手」（height 传当前渲染高），调用方只有 App.tsx 一处、签名不变。

| 由谁吸收 | 什么时候 | 必须写出来 |
|---|---|---|
| **已有接口吸收** | 只改实现，调用方不变 | Sheet.applyDrag 的位移公式由 startH − liveH 改为 max(0, startH − liveH)（只向下位移）；App.tsx 把 Sheet 的 height 从 drawerH 改为结果态下 Math.max(drawerH, dragDrawerH ?? 0)；onDragRelease / maxHeight / computeLayout 签名与字段不变 |

**三件必答**：

1. **缝在哪** ——「拖动中抽屉怎么跟手」的几何规则只在两处：`src/components/Sheet.tsx:74` 的 applyDrag（位移只向下、上抬时位移为 0）与 `src/App.tsx:835` 的 Sheet height（结果态传 max(档位静止高, 实时拖动高)；底边 bottom: 0 已在 `src/components/Sheet.tsx:150`）。下次改拖动几何仍落在这两处；取景区 / 关闭阈值仍只在 layout.ts。
2. **公开符号怎么变** —— 不新增、不删除导出，不改任何签名；仅 SheetProps.height 的文档语义从「当前档位的抽屉静止高」改为「本次渲染的抽屉高；结果态静止 = 档位高，向上拖动中 = max(档位高, 实时高)」，data-sheet-h 随之在向上拖时读实时高（Math.round）。
3. **选「不建」的** —— 未选「不建」：没有新模块 / 新抽象；规则仍留在既有两处，不重复。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | Sheet：applyDrag 的位移改为 const offset = Math.max(0, startHRef.current - liveH)（向上拖不再写负向 translateY；仍用 offset === 0 ? "" : ...）；同步改 SheetProps.height / applyDrag 的文档 | `src/components/Sheet.tsx:20`–`src/components/Sheet.tsx:44`、`src/components/Sheet.tsx:73`–`src/components/Sheet.tsx:80` | — |
| 2 | App：结果态（drawerH > 0）把 Sheet 的 height 传 Math.max(drawerH, dragDrawerH ?? 0)；非结果态仍传 drawerH（0），保持关闭补间不变；加一行说明 | `src/App.tsx:615` 附近、`src/App.tsx:834`–`src/App.tsx:839` | 1 |

（测试不列在这里：先改写并确认红，再改实现，口径见 1.7 判定方式。）

### 1.6 容易错忘漏的地方

- **旧测试把缺陷钉成预期**：`src/components/Sheet.test.tsx:66`–`src/components/Sheet.test.tsx:79` 断言 translateY(-150px) / translateY(-164px)；`src/integration/drawer-drag.test.tsx:192` 断言 translateY(-150px)。不按新口径改写，改完实现会红或反过来钉住缺陷。
- **height 参与关闭 / 吸附补间**：松手时 onDragRelease 先跑（setDrawerDetent 或 reset() → drawerH 变 0），位移与 dragDrawerH 要到下一帧 rAF 才清。若把 height 无条件写成 max(drawerH, dragDrawerH)，关闭回选择器那一瞬会把 height 从 0 改成实时高再回 0，破坏既有 220ms 关闭补间。只在 drawerH > 0（结果态）时取 max。
- **向下拖仍要保留 translateY**：既有验收 #2/#3/#5 与「拖动中图片区底边跟着抽屉上沿走」都依赖它，只把负向部分去掉；不要顺手把向下拖改成高度收缩（会改变已批的拖动观感与内容重排）。
- **取景区仍按 dragDrawerH（实时高）算**：`src/App.tsx:104` 的 dragDrawerH 传参不能丢，`src/lib/layout.ts:146` 的 min(bodyH − (dragH ?? drawerH), pickerStageH) 不改；拖到低于下档仍按既有封顶。
- **夹取上界不放宽**：liveHeightAt 仍夹在 [0, maxHeight]（drawerMaxH），不要因去负向位移把上界放开；从 2/3 档向上仍应不动。
- **拖动中的 data-sheet-h 语义变了**：上拖时 = Math.round(实时高)；证据 / 文档里别把它当档位静止高引用，静止档位读数仍是 369 / 533。
- **拖动中 transition 要是 none**：靠 dragging state 的 transition: none 让高度贴手；不要改成用 CSS 补间驱动拖动高度（会慢半拍、与取景区不同步）。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 竖屏结果态从下档向上拖（360×800、面板实测高 368.81 时下档 368.81px；上拖 40px → 实时高 408.81px、上拖 150px → 518.81px）的过程中，抽屉底边始终 = 应用底边 800px（误差 ≤1px）、抽屉高 = 实时高（408.81 / 518.81），不再出现负向 translateY | [→ 用户原话 2026-12-16T15:41] | `npx vitest run src/integration/drawer-drag.test.tsx src/components/Sheet.test.tsx`（断言上拖中 transform 为空、data-sheet-h 409 / 519）+ Chrome 360×800 Android UA 探针读 sheet.getBoundingClientRect()（bottom=800、height=408.81 / 518.81） | vitest + jsdom；Chrome；360×800 无系统栏、导入面板实测高 368.81 | 用户 2026-12-16T16:03 暂定批准 |
| 2 | 上述上拖过程中底部不再露出文件选择区：底部取点 elementFromPoint(180,760)、elementFromPoint(180,700) 命中抽屉内元素（非 import-hint / import-clipboard 等导入面板内元素）；导入面板保持原位（无 transform、top 431.19） | [→ 用户原话 2026-12-16T15:41] | Chrome 探针 `.dsh-tmp/drawer-lift-leak/probe.mjs` 读数（`.dsh-tmp/drawer-lift-leak/probe-after.json`）+ 截图 `.dsh-tmp/drawer-lift-leak/evidence/probe-4-low-drag-up150.png` | 同 #1 | 用户 2026-12-16T16:03 暂定批准 |
| 3 | 不回退：向下拖动（含从 2/3 档下拉）行为不变——拖动中取景区仍贴抽屉上沿，松手仍按两档就近吸附与 15% 阈值关闭；两档静止读数 533 / 369、默认 2/3 档、转屏保留档位不变 | [→ 用户原话 2026-12-16T13:4x「批准9条」] | `npx vitest run src/integration/drawer-drag.test.tsx src/integration/layout.test.tsx src/components/Sheet.test.tsx src/lib/layout.test.ts` → exit 0；Chrome 探针重跑：静止 533 / 369、下拉 300 吸下档、下档上拖松手回 533、低于阈值关闭回 picker | vitest + jsdom；Chrome 360×800 Android UA | 用户 2026-12-16T16:03 暂定批准 |
| 4 | emulator-5554 真触摸：从下档向上拖（该机 CSS 约 412×915，contentH 以实测为准）过程中，抽屉底边 = 应用内容区底边、底部不露导入面板；松手回到 2/3 档 | [→ 用户原话 2026-12-16T15:41] | `adb -s emulator-5554 shell input swipe` 真触摸 + 页面探针读 sheet rect / data-sheet-h + `adb exec-out screencap -p` 截图落 `.dsh-tmp/drawer-lift-leak/evidence/device-*.png` | emulator-5554 在线（Android 8.0 / WebView 69，1080×2400 / density 420），本支 debug APK 已安装 | 用户 2026-12-16T16:03 暂定批准 |

**口径说明**：本表 360×800 的数字是 360×800、无系统栏、导入面板实测高 368.81 下的取值；换视口按内容区高与面板实测高重算。

**拍板（2026-12-16T16:03，lead 逐字转达）**：用户原话「drawer-lift-leak：是这一档；暂定批准4条验收标准」——确认本支说的「中间档」是下档（不是 2/3 档）；4 条验收暂定批准，G2 开始编写。


**更正（2026-12-16T16:27）**：#1/#2 的数值里 368.81 / 408.81 / 518.81 是 jsdom 桩 `stubPanelHeight(368.81)` 的口径（测试断言 data-sheet-h 409 / 519、height 408.81 / 518.81px）；Chrome 里 `import-slot.clientHeight` 取整为 369，所以探针读数为 409 / 519（top 391 / 281、bottom 800、transform 空），与指标的 408.81 / 518.81 差 0.19px，在 ≤1px 内。#2 的改后截图证据是 `.dsh-tmp/drawer-lift-leak/evidence/after-4-low-drag-up150.png`（`probe-4-low-drag-up150.png` 是 §1.2 的改前基线）。

### 1.8 参考与交付

- 参考文档：`.docs/design/ui-design-spec/spec.md` §2.9（拖动上沿跟手、导入面板不动被盖住）；`.docs/tasks/drawer-snap.md` §1.7（9 条已批口径）与 §1.9 方案 1；`.docs/subagent-overlay.md`（门禁、设备、已知陷阱）；`.docs/tasks/mobile-fixes.md`（跟手口径）。
- 交付物：代码 2 个源文件 + 2 个测试文件；任务文档 §1、§2；Chrome 探针读数和截图放 `.dsh-tmp/drawer-lift-leak/evidence/`（过程产物，不进 git）。

---

## §2 编写结果

### 2.1 改动清单

| 文件:行 | 为什么 |
|---|---|
| `src/App.tsx:620` | 新增 `sheetH`：结果态（drawerH > 0）下 Sheet 的渲染高 = `Math.max(drawerH, dragDrawerH ?? 0)`，向上抬时由高度从底部长高；非结果态仍取 `drawerH`（0），关闭回选择器的 220ms 补间不变 |
| `src/App.tsx:838` | `<Sheet height={sheetH}>`（原 `drawerH`）——接上「向上抬由高度长高」 |
| `src/components/Sheet.tsx:83` | `applyDrag` 位移改为 `Math.max(0, startHRef.current - liveH)`：只向下位移，向上抬不再写负向 `translateY`（底边不再离开应用底部） |
| `src/components/Sheet.tsx:21`、`:38`–`:42`、`:48`–`:58`、`:75`–`:82` | 文档改口径：`height` = 本次渲染的抽屉高（静止 = 档位高，向上拖 = max(档位高, 实时高)）；向下只位移、向上由高度长高 |
| `src/components/Sheet.test.tsx:66`–`79` | 改写「从下档向上拖」：断言 transform 为空（不再负向位移），实时高仍上报 519→533 |
| `src/integration/drawer-drag.test.tsx:177`–`210` | 改写「下档向上拖」集成用例：上拖 40 / 150 → data-sheet-h 409 / 519、toHaveStyle bottom 0px + height 408.81px / 518.81px、transform 空、stage 343 / 233；松手 533 / 219 |

计数：源码 2 文件 +19/−9（App +4/−1、Sheet +15/−8）；测试 2 文件 +16/−6（Sheet.test +4/−3、drawer-drag +12/−3）；合计 4 文件 +35/−15（`git diff --numstat`，未含任务文档）。

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `src/components/Sheet.test.tsx:66`「从下档（369）向上拖：上报实时高、不做负向位移，最大夹在 maxHeight（533）」 | 向上抬时 Sheet 不写负向 translateY（只向下位移）；实时高仍上报 519 → 533（上界夹取不放宽） | M1 把 `src/components/Sheet.tsx:83` 的 `Math.max(0, …)` 还原为 `startHRef.current - liveH` → `AssertionError: expected 'translateY(-150px)' to be ''`（Sheet.test 1 failed） |
| `src/integration/drawer-drag.test.tsx:177`「下档向上拖：抽屉底边钉在底部、高度随实时高长高（不是负向位移），松手 150px 回到 2/3 档」 | 结果态向上拖时 Sheet 渲染高随实时高长高（data-sheet-h 409 / 519）、`bottom: 0px` + height 408.81px / 518.81px（底边留在底部）；取景区 343 / 233 仍贴抽屉上沿；松手回 2/3 档 533 / 219 | M1 同上 → `AssertionError: expected 'translateY(-40px)' to be ''`（drawer-drag 1 failed）；M2 把 App 的 `sheetH` 改回 `drawerH` → `Error: expect(element).toHaveAttribute("data-sheet-h", "409")`，Received `data-sheet-h="369"` |

先红后绿：改实现前先改测试，`npx vitest run src/components/Sheet.test.tsx src/integration/drawer-drag.test.tsx` → `Test Files 2 failed (2)` / `Tests 2 failed | 13 passed (15)`（Sheet.test：`expected 'translateY(-150px)' to be ''`；drawer-drag：期望 data-sheet-h 409、旧实现给 369）。改完实现后 15/15 通过（2.3）。

### 2.3 门禁输出

```
$ npx vitest run src/components/Sheet.test.tsx src/integration/drawer-drag.test.tsx
 Test Files  2 passed (2)
      Tests  15 passed (15)
exit 0

$ npx vitest run src/components/Sheet.test.tsx src/integration/drawer-drag.test.tsx src/lib/layout.test.ts src/integration/layout.test.tsx
 Test Files  4 passed (4)
      Tests  57 passed (57)
exit 0

$ npx vitest run src/integration src/components/Sheet.test.tsx src/lib/layout.test.ts src/lib/style-guard.test.ts src/lib/component-test-coverage.test.ts src/main.test.tsx
 Test Files  12 passed (12)
      Tests  131 passed (131)
exit 0

$ npx tsc --noEmit
（无输出）
exit 0

$ npx tauri android build --target x86_64 --apk --debug
    Finished 1 APK at: F:\programing\ocr2_wt\drawer-lift-leak\src-tauri\gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk
exit 0（16:16 完成）；adb -s emulator-5554 install -r … → Success
```

只跑受影响范围：App / Sheet 的改动走全部 integration 渲染测试 + Sheet 单测 + layout 单测 + 两个守卫 + main（与 drawer-snap 同口径的 12 文件 / 131 条）；其余留给 lead 合并后在主干跑全量。

### 2.4 设计一致性（有设计稿时）

看图助手（一次性只读 subagent `lift-owner/lift-visual`）比的是 `design.png`（mock.html?view=v-result，360×800 / DPR1 / light）↔ `after-0-initial-high.png`（实现默认 2/3 档，同视口）：

| 项 | 设计件 | 实现 | 状态 |
|---|---|---|---|
| 顶栏 | 浅灰底黑字，右上「…」与月牙是浅灰描边方框 | 蓝底白字，白「…」与实心月牙无框 | 不一致（既有：本支未改 TopBar） |
| 上部预览区 | 虚线外框 + 占位图 + 浅灰细角标 + 「抽屉顶边 = 内容高 × 1/3」小字 | 真实文档缩略图 + 两处蓝色 OCR 框 + 黑粗角标，无小字 | 不一致（既有：本支未改 Stage） |
| 抽屉顶边 | 贯穿全宽灰线、直角顶边 | 带阴影圆角白卡、无分隔线；拖拽条较浅 | 不一致（既有：圆角交给 MUI） |
| 统计与分段工具行 | 「14 行｜1.82 s」；右侧控件左缘更靠左、更宽 | 「2 段 · 14 行 2.85 s」；右侧控件右移约 15px、更窄 | 不一致（既有：本支未改 ResultHead） |
| 标题项 | 灰框灰字直角，有「展开」按钮 | 红框红字圆角，无「展开」仅复选框 | 不一致（既有：本支未改 ResultList） |
| 首条正文项 | 「正文 9 行」灰框、3 行全文 | 「正文 12 行」蓝框、2 行截断 | 不一致（既有） |
| 后续正文项 | 另有「正文 3 行」「正文 2 行」两项 | 没有，其下空白 | 不一致（既有） |
| 底部「复制全部」 | 浅灰底深灰细框直角、黑字 | 蓝底圆角白粗体带阴影、上移约 4px | 不一致（既有） |

8 行全为既有实现与线框样张的差异（drawer-snap §2.4 已记录同类 4 项；均落在本支未碰的 TopBar / Stage / ResultHead / ResultList / 圆角），本支 diff 未引入。本支改的拖动中间态 mock 未覆盖（§1.1 覆盖说明）。静止外观零变化：改前/改后 Chrome 截图 `before40-0-initial-high.png` ↔ `after-0-initial-high.png` sha256 都是 `11671a9b…1653`，`before40-2-low-rest.png` ↔ `after-2-low-rest.png` 都是 `2d57e47f…3a83`（字节相同）。

截图（各自一张，供审核者分别看；均在 `.dsh-tmp/drawer-lift-leak/evidence/`）：
- 设计件渲染：`design.png`（mock.html?view=v-result，360×800 / DPR1 / light）
- 实现（Chrome 360×800 Android UA、DPR1、light）：`after-0-initial-high.png`（2/3 档静止）、`after-2-low-rest.png`（下档静止）、`after-3-low-drag-up40.png`、`after-4-low-drag-up150.png`（上拖中间态）、`after-5-after-up-release.png`、`after-6-closed-picker.png`
- 改前基线（Chrome 同视口）：`probe-3-low-drag-up40.png` / `probe-4-low-drag-up150.png`（第一次 probe，移动 50px）、`before40-3-low-drag-up40.png` / `before40-4-low-drag-up150.png`（移动 40px）
- 设备（emulator-5554，CSS 412×915 @DPR2.625）：`device-during-up40.png`、`device-during-up150.png`
- 读数：`.dsh-tmp/drawer-lift-leak/probe-before40.json`、`probe-after.json`、`device-probe-after.json`

### 2.5 自审（T2/T3 八条）

> 级别：T2　跳过：I0 调研者（自己读码 + Chrome / 设备实测，§1.2）、G1 外观变体（bug 修复，无新视觉决策；沿用 ui-design-spec）。

1. **变异**：M1 `src/components/Sheet.tsx:83` 把 `Math.max(0, …)` 还原为 `startHRef.current - liveH` → `npx vitest run src/components/Sheet.test.tsx src/integration/drawer-drag.test.tsx` → 2 failed：`expected 'translateY(-150px)' to be ''`、`expected 'translateY(-40px)' to be ''`；复原。M2 `src/App.tsx:620` 的 `sheetH` 改回 `drawerH` → 1 failed：`expect(element).toHaveAttribute("data-sheet-h", "409")` / Received `data-sheet-h="369"`；复原。复原后 `git diff --stat` 回到 4 files +35/−15，12 files / 131 tests 通过。
2. **接线**：`src/App.tsx:838` `height={sheetH}`（M2 证明改回 `drawerH` 集成红）；`src/App.tsx:620` 的 `sheetH` 读 `dragDrawerH`（由 `onDragHeight={setDragDrawerH}` 写入）；`src/components/Sheet.tsx:83` 的 `Math.max`（M1 证明红）。`onDragHeight` 回调链未改。
3. **用例名 vs 断言**：「不做负向位移」→ `style.transform` 为 `""`（40px 与 150px，以及夹到 533）；「高度随实时高长高」→ `data-sheet-h` 409 / 519 + `toHaveStyle({ bottom: "0px", height: "408.81px" })` / `518.81px`；「底边钉在底部」→ bottom 0px（jsdom 无布局，bottom:0 是 CSS 事实）；「取景区仍贴抽屉上沿」→ stage 343 / 233（= 752 − 408.81 / 518.81 取整）；「松手回 2/3 档」→ 533 / 219；「最大夹在 maxHeight（533）」→ onDragHeight 最后为 533 且 transform 仍 `""`。
4. **测试的价值**：两条改写测试直接咬 §1.7 #1（底边固定、高度长高、无负向位移）与既有 #4（松手吸附）；没有为私有函数 / 日志 / 常量写新测试。原有用例只改写这 2 条，同两文件其余 13 条断言未动；红→绿对照见 2.2 / 2.3。
5. **注释 vs 事实**：`grep -n` 核过 `src/App.tsx:620` / `src/App.tsx:838`、`src/components/Sheet.tsx:21` / `src/components/Sheet.tsx:83`；`bottom: 0` 仍是 `src/components/Sheet.tsx:157`（未改；改前行号 :150，见 §2.9）；Chrome 实测上拖 40px → 409 / stage 343 / top 391 / bottom 800 / transform 空，150px → 519 / 233 / 281 / 800 / 空，松手 533 / 219；设备实测 top / bottom / height 与注释一致（2.8 #4）。原注释「抽屉自己不动尺寸（仍只位移）」与实现不再一致，已改写为「向下只位移、向上由上层把高度长高」（Sheet.tsx 两处 prop 文档 + 组件文档 + applyDrag 注释）。
6. **静默路径**：向上抬时若 `sheetH` 没接上实时高，抽屉会「不动」（不露底部但上沿不跟手）——集成用例 data-sheet-h 409 会红，不静默；若 `Math.max(0, …)` 丢了，会恢复本次缺陷（负向位移），两条测试红。无新增失败 / 拒绝 / 跳过分支。`drawerH > 0` 守卫（非结果态不取实时高）原先只有 Chrome 探针 `afterClose` 覆盖 → 第 2 轮按 F1 补了「关闭当帧」用例（§2.9），去掉守卫会红。
7. **最薄弱的一处**：设备验证只在 emulator-5554（Android 8.0 / WebView 69，412×915 CSS，DPR 2.625，contentH 843，2/3 档 562、下档 348）做，没上真机；设备端拖动中间态是轮询采样（约 60ms 一次 + CDP 往返），只有少数快照（上拖 150 那次 356→363→381），不是逐帧；`drawerH > 0` 守卫已在 §2.9 补测；未在 Android 15 edge-to-edge 非 0 insets 以外的设备上跑。
8. **边界**：没 reach-in（只改所有权内 4 文件）；未改 `layout.ts`，未新增导出 / 签名（§1.4 已有接口吸收）；App.tsx 872 行（既有超 600 阈值，本次 +3 行仍在「抽屉档位」一类职责内，不触发拆分）；无落盘格式变化；无越界。源码 +19/−9，含测试改写合计 +35/−15（净 +20）在 +150 内。

### 2.6 顺带发现（不在本支修）

- emulator-5554 上原先安装的 APK 是 11:32 的旧版（data-sheet-h 562、下拉 150px 即关闭，仍是旧 60px 阈值口径），不是主仓 15:24 的新包；本支已装本支 debug APK 验证（install -r Success）。
- Android 构建前按 overlay 从主仓补了 gitignored 资源（`src-tauri/resources/models` 7 文件 68 MB、`src-tauri/icons`、`res/mipmap-*`、`jniLibs/x86_64/libonnxruntime.so`）——均被 git 忽略，未进提交；构建改动的 `src-tauri/gen/android/gradlew` 已 `git checkout --` 还原。
- 设备 5554 的布局读数与 5556 不同：contentH 843（insets top 24 / bottom 48）→ 2/3 档 562、下档 348（面板实测 348 > 内容高/3 281）。360×800 的 368.81 是 jsdom 桩值；Chrome `import-slot.clientHeight` 取整 369 → 下档 369、上拖 40 / 150 → 409 / 519（与桩值 408.81 / 518.81 差 0.19，≤1px）。
- 拖动中 `data-sheet-h` 在向上抬时改为实时高（409 / 519）；它原来在拖动中恒为档位静止高。证据里勿当静止读数引用。
- 原有「`Sheet.test.tsx`『拖动中…抽屉本身只位移不换高』」用例名说的是向下拖（高度保持 533）——仍成立，未改。

### 2.7 收尾证据

```
$ Get-NetTCPConnection -LocalPort 1420 -State Listen
（无输出；npm run dev 的 vite 进程已停）
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'drawer-lift-leak' -and $_.Name -match 'node|java|gradle|cargo|chrome' }
（无输出；Android 构建 job completed，无 chrome / gradle / cargo 残留）
$ adb -s emulator-5554 forward --list
（无输出；tcp:9333 已撤）
$ git status --porcelain   # 提交后
（空）
```

`git status --porcelain` 为空；`.dsh-tmp/drawer-lift-leak/`（截图 / 探针脚本 / JSON）被忽略，未进提交；`src-tauri` 构建产物与补的 gitignored 资源不在提交里。

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 竖屏结果态从下档向上拖（360×800、面板实测高 368.81 时下档 368.81px；上拖 40px → 实时高 408.81px、上拖 150px → 518.81px）的过程中，抽屉底边始终 = 应用底边 800px（误差 ≤1px）、抽屉高 = 实时高（408.81 / 518.81），不再出现负向 translateY | `npx vitest run src/integration/drawer-drag.test.tsx src/components/Sheet.test.tsx` → `Test Files 2 passed (2)` / `Tests 15 passed (15)`，exit 0（上拖中 data-sheet-h 409 / 519、toHaveStyle bottom 0px + height 408.81px / 518.81px、transform 空）；Chrome 探针 `.dsh-tmp/drawer-lift-leak/probe-after.json` → lowDragUp40：top 391 / bottom 800 / height 409 / transform 空 / stage 343；lowDragUp150：top 281 / bottom 800 / height 519 / transform 空 / stage 233（Chrome clientHeight 取整 369，故 409 / 519，差 0.19px ≤1） | 达成 |
| 2 | 上述上拖过程中底部不再露出文件选择区：底部取点 elementFromPoint(180,760)、elementFromPoint(180,700) 命中抽屉内元素（非 import-hint / import-clipboard 等导入面板内元素）；导入面板保持原位（无 transform、top 431.19） | Chrome 探针 `probe-after.json`：lowDragUp40 / lowDragUp150 的 elementFromPoint(180,760) → btn-copy-all、(180,700) → result-list（改前基线 before40：760 → import-hint、700 → import-clipboard）；import-slot 仍 top 431.19 / bottom 800、无 transform；截图 `.dsh-tmp/drawer-lift-leak/evidence/after-4-low-drag-up150.png` | 达成 |
| 3 | 不回退：向下拖动（含从 2/3 档下拉）行为不变——拖动中取景区仍贴抽屉上沿，松手仍按两档就近吸附与 15% 阈值关闭；两档静止读数 533 / 369、默认 2/3 档、转屏保留档位不变 | `npx vitest run src/integration/drawer-drag.test.tsx src/integration/layout.test.tsx src/components/Sheet.test.tsx src/lib/layout.test.ts` → `Test Files 4 passed (4)` / `Tests 57 passed (57)`，exit 0；Chrome 探针：initial 533 / stage 219 → duringDragDown300 transform translateY(300px) / stage 383 → lowRest 369 → 下档上拖松手 → 533 / 219 → 下拉 450px 时 liveH 83.33 < 120 → afterClose picker / data-sheet-h 0 | 达成 |
| 4 | emulator-5554 真触摸：从下档向上拖（该机 CSS 约 412×915，contentH 以实测为准）过程中，抽屉底边 = 应用内容区底边、底部不露导入面板；松手回到 2/3 档 | 本支 debug APK 装 emulator-5554（install -r Success）；`adb -s emulator-5554 shell input swipe` 真触摸 + 页面 CDP 探针 `device-probe-after.json`：下档静止 attr 348 / top 519 / bottom 867；lowUp40 中途 attr 360 / top 507.45 / bottom 867 / height 359.55 / transform 空 / stage bottom 507.44；lowUp150 中途 attr 356→363→381 / top 510.67→504.17→485.98 / bottom 867 / height 356.33→362.83→381.02 / transform 空 / stage bottom 510.66→504.16→485.97；取点 base.bottom−10/−30/−60（857/837/807）→ foot / btn-copy-all / foot；松手后 attr 562 / top 305 / bottom 867；截图 `device-during-up40.png`、`device-during-up150.png` | 达成 |

设备事实：emulator-5554，Android 8.0 / WebView 69.0.3497.100，1080×2400 / density 420 → CSS 412×915 @DPR 2.625；contentH 843（insets top 24 / bottom 48）、2/3 档 562、下档 348（面板 348 > 内容高/3 281）；base.bottom = 867 是应用内容区底边（content 的 rect 含 48px 下 padding，到 915）。`adb input swipe` 坐标是物理像素：X=541、CSS y × 2.625。


### 2.9 F1 / F2 修复后的补充（2026-12-16T16:48）

- 新增用例 `src/integration/drawer-drag.test.tsx:267`「关闭当帧（touchEnd 那一刻）抽屉渲染高立刻归 0，不把实时高带进选择器那一帧」：从 2/3 档向下拖到实时高 80.33（< 120）后，不用 fireEvent（act 会把 screen 变化后的 effect 一起 flush 掉，看不到关闭那一帧），而是手动派发 touchend + MutationObserver 记 `data-sheet-h` 的每次变化（值 = 下一条 mutation 的 oldValue，最后一条取当前值）：断言只写一次 `0`（不许出现被实时高垫出来的 `80`）；结束时 data-screen=picker、result-list 不挂载。
- M3：删掉 `src/App.tsx:620` 的 `drawerH > 0` 守卫（改成 `Math.max(drawerH, dragDrawerH ?? 0)`）→ `npx vitest run src/integration/drawer-drag.test.tsx -t "关闭当帧"` → `AssertionError: expected [ '80', '0' ] to deeply equal [ '0' ]`（1 failed）；复原后 16/16 通过。
- 试过三种观测方式都被 React 的一次 flush 洗掉、不能作判据：fireEvent 后读、flushSync（react-dom）包住 dispatch 后读、`await Promise.resolve()` 后读 DOM——它们都早在读之前跑完 effect，守卫在不在都读 0；最终用 MutationObserver 记录属性变化才分得出守卫。
- 新增 import：`src/integration/drawer-drag.test.tsx:2` 加 `createEvent`（@testing-library/react）。第 2 轮 `git diff --numstat`：`src/integration/drawer-drag.test.tsx` +41/−1；本任务文档另计（§2.5 三处文字 + §2.9 + §4）。
- 修复后门禁：`npx vitest run src/components/Sheet.test.tsx src/integration/drawer-drag.test.tsx` → `Test Files 2 passed (2)` / `Tests 16 passed (16)`，exit 0；`npx vitest run src/integration src/components/Sheet.test.tsx src/lib/layout.test.ts src/lib/style-guard.test.ts src/lib/component-test-coverage.test.ts src/main.test.tsx` → `Test Files 12 passed (12)` / `Tests 132 passed (132)`，exit 0；`npx tsc --noEmit` → exit 0。
- 行号更正（F2）：改后 `src/components/Sheet.tsx` 的 `position: absolute` 在 `:154`、`bottom: 0` 在 `:157`、`height: props.height` 在 `:160`；§1.2 里的 147 / 150 / 153 是改前行号（`src/components/Sheet.tsx:154` / `src/components/Sheet.tsx:157` / `src/components/Sheet.tsx:160` 为改后对应）。

---

## §3 审查意见（审核者 lift-reviewer@2026-12-16T16:31+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

### 3.1 第 1 轮

判定：需修
P0：1   P1：0   P2：0   P3：1（不打回）

F1(P0) src/App.tsx:620 | repro: 把 `const sheetH = drawerH > 0 ? Math.max(drawerH, dragDrawerH ?? 0) : drawerH;` 改成 `const sheetH = Math.max(drawerH, dragDrawerH ?? 0);` 后 `npx vitest run` → `Test Files 39 passed (39)` / `Tests 319 passed (319)`，exit 0；复原后 `git status --porcelain -- src/App.tsx` 为空 | 期望: 去掉 `drawerH > 0` 守卫应至少有一条用例红 | 实际: 全量绿；没有任何断言看关闭回选择器（或 Esc 打断）那一瞬的 height / data-sheet-h：去掉守卫后 touchEnd 当帧 sheetH = max(0, dragDrawerH) = 实时高，下一帧 rAF 才回 0，resultPane 也多留一帧 | 影响: 关闭首帧会把 height 从 0 抬回实时高再回 0（§1.6 自述破坏既有 220ms 关闭补间），这条回归保护是假的——日后改动去掉守卫，门禁不会报警。

F2(P3) .docs/tasks/drawer-lift-leak.md:239 | repro: `grep -n "bottom: 0" src/components/Sheet.tsx` | 期望: 引用的行号指当前文件 | 实际: 当前 `src/components/Sheet.tsx:150` 是 `ref={sheetRef}`，`bottom: 0` 在 `:157`（本支加的注释把它后移 7 行） | 影响: 只影响文档引用，不改代码，不打回。

已测：
- C1 验收对账：过。§0 有完成判据；§1.7 #1–#4 都有来源 / 判定方式 / 前提 / 用户 2026-12-16T16:03 拍板；#1/#2/#3 被改写后的 vitest 与 Chrome 探针钉住，#4 被 emulator-5554 的 adb 真触摸探针与 device-during-*.png 钉住；无多余功能，测试只改写 2 条。
- C2 变异抽查：不过（见 F1）。M1 把 `src/components/Sheet.tsx:83` 的 `Math.max(0, …)` 还原为 `startHRef.current - liveH` → `Tests 2 failed | 13 passed (15)`（Sheet.test:74 expected 'translateY(-150px)' to be ''；drawer-drag:194 expected 'translateY(-40px)' to be ''）；M2 把 `src/App.tsx:620` 的 sheetH 改回 `drawerH` → `Tests 1 failed | 14 passed (15)`（drawer-drag:192 expect data-sheet-h "409" received "369"）；M3 去掉 `drawerH > 0` 守卫 → 全量 39 files / 319 tests 全绿。三次都 `git checkout --` 复原，`git status --porcelain -- <文件>` 为空，最终 `git status --porcelain` 为空。
- C3 接线：`src/App.tsx:838` `height={sheetH}`（M2 证明改回 drawerH 集成红）；`sheetH`（:620）读 `dragDrawerH`，由 `src/components/Sheet.tsx:86` `onDragHeightRef.current?.(liveH)` → `src/App.tsx:842` `onDragHeight={setDragDrawerH}` 写入（M1 证明改坏 Sheet 侧集成红）。
- C4 静默路径：无新增失败 / 拒绝 / 跳过分支；上拖时 height 没接上实时高会由 data-sheet-h 409 断言拦住，不静默。
- C5 话术核对：`git diff --numstat` = App +4/−1、Sheet +15/−8、Sheet.test +4/−3、drawer-drag +12/−3，与 §2.1 合计 +35/−15 一致；before40/after 两张静止态截图的 sha256 成对相同（11671a9b… / 2d57e47f…）；diff 无新增 import；`bottom: 0` 确实未改但行号是 :157 不是 §2.5 #5 写的 :150（F2）。
- C6 复跑门禁：`npx vitest run src/components/Sheet.test.tsx src/integration/drawer-drag.test.tsx src/lib/layout.test.ts src/integration/layout.test.tsx` → 4 files / 57 tests passed，exit 0；`npx tsc --noEmit` exit 0；`npx vitest run src/lib/style-guard.test.ts src/lib/component-test-coverage.test.ts` → 2 passed。
- C7 真机截图：有。after-3-low-drag-up40.png、after-4-low-drag-up150.png 底部由抽屉内容覆盖（复制的按钮在底部，无导入面板）；device-during-up40.png / device-during-up150.png（1080×2400）配合 device-probe-after.json：lowUp40 / lowUp150 各样本 sheet.bottom 恒为 867 = baseBottom、transform 空、stage 跟手，松手后 lowUp150 落回 562（2/3 档）。
- D1 设计一致：分别打开 design.png 与 after-0-initial-high.png。差异为渲染顶栏（蓝底 vs 浅灰框）、取景区（真实缩略图与蓝框 vs 占位图）、抽屉顶边圆角、统计文案（2 段·14 行 2.85 s vs 14 行 1.82 s）、条目标题样式、正文条目数与底部按钮样式等 8 处既有差异；before40-0-initial-high.png 与 after-0 字节相同（sha256 11671a9b…1653），说明本支未引入新差异。设计件未覆盖拖动中间态。本支无新增外观决策。
- C8 模块边界与抽象：无新增/删除导出或签名（Sheet.tsx 仍只导出 SheetProps 与 Sheet，App.tsx 唯一调用点 :837–:845）；无新 import / reach-in；未改 layout.ts；App.tsx 仅 +3 行有效代码（:620 一行 + :838 替换），仍在既有抽屉渲染职责内；无越界文件（改动仅任务文档 + 4 个 src 文件）。

最重的一条：F1(P0) —— `src/App.tsx:620` 的 `drawerH > 0` 守卫没有任何测试钉住：去掉后全量 319 条仍绿，关闭首帧会把 height 抬回实时高。
修完回看：补一条能在 touchEnd 当帧断言关闭路径 height / data-sheet-h 归 0（或 result-list 不再挂载）的用例并验证 M3 变红，重跑 Sheet.test + drawer-drag；另把 §2.5 #5 的 :150 改成 :157（P3，可顺手）。

### 3.2 第 2 轮（审核者 lift-reviewer，2026-12-16T16:54+08:00）

判定：可合并
P0：0   P1：0   P2：0   P3：1（不打回）

F1 已修：`src/integration/drawer-drag.test.tsx:267` 新增「关闭当帧…」用例。复跑 M3：把 `src/App.tsx:620` 的 `drawerH > 0` 守卫去掉（改成 `Math.max(drawerH, dragDrawerH ?? 0)`）→ `npx vitest run src/integration/drawer-drag.test.tsx -t '关闭当帧'` → `Tests 1 failed | 8 skipped (9)`，`AssertionError: expected [ '80', '0' ] to deeply equal [ '0' ]`（`src/integration/drawer-drag.test.tsx:300`）；`git checkout -- src/App.tsx` 后 `git status --porcelain -- src/App.tsx` 为空、`git diff --stat HEAD -- src` 为空。新用例用 MutationObserver 断言 `data-sheet-h` 只写一次 `0`、结束 `result-list` 不挂载——守的是关闭当帧的渲染高，不是私有函数 / 常量，未扩范围。
F2 已修：`grep -n "bottom: 0" src/components/Sheet.tsx` → 157；§2.5 #5 已写 `src/components/Sheet.tsx:157`，§2.9 的 :154 / :157 / :160 与当前文件一致。

F3(P3) §2.9 / §4 的新用例引用 | repro: 读 `src/integration/drawer-drag.test.tsx:267` | 期望: 行号指 `it(` 行 | 实际: §2.9 / §4 写 `src/integration/drawer-drag.test.tsx:268`，:268 是 `const click = user();`（差 1 行） | 影响: 仅文档引用，不打回。

已测（第 2 轮）：
- C2 新变异：去掉 `src/App.tsx:620` 的 `drawerH > 0` 守卫 → 新用例红（见上），复原干净。
- C6 复跑：`npx vitest run src/components/Sheet.test.tsx src/integration/drawer-drag.test.tsx src/lib/layout.test.ts src/integration/layout.test.tsx` → 4 files / 58 tests passed，exit 0；`npx tsc --noEmit` exit 0；`npx vitest run src/lib/style-guard.test.ts src/lib/component-test-coverage.test.ts` → 2 passed。
- 增量核对：`git diff --name-status cb859b9..HEAD` 只有 `src/integration/drawer-drag.test.tsx` 与任务文档；`src/App.tsx`、`src/components/Sheet.tsx` 未变（`git diff cb859b9..HEAD -- src/App.tsx src/components/Sheet.tsx` 为空），C1 / C3 / C4 / C5 / C7 / D1 / C8 沿用第 1 轮；新 import `createEvent` 来自既有 `@testing-library/react`，仅测试文件。
- 路径修正：§3.1 C3 行两处裸文件名补前缀为 `src/components/Sheet.tsx:86` / `src/App.tsx:842`（只补前缀）；`check-alignment.ps1 .docs/tasks/drawer-lift-leak.md -VerifyRefs` → exit 0。

最重的一条：无 P0/P1/P2 未决（F1 已由 M3 变红钉住，F2 已改；F3 为行号小差，不打回）。
修完回看：无；可合并。

---

## §4 修复记录

<!-- owner 写。对每条 finding 的回应。 -->

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F1(P0) | 新增集成用例「关闭当帧（touchEnd 那一刻）抽屉渲染高立刻归 0，不把实时高带进选择器那一帧」（`src/integration/drawer-drag.test.tsx:267`）：手动派发 touchend + MutationObserver 记 `data-sheet-h` 每次变化，断言只写一次 `0`、result-list 不挂载；实现与守卫原样保留 | `src/integration/drawer-drag.test.tsx:268`「关闭当帧…」 | M3 去掉 `drawerH > 0` 守卫 → `AssertionError: expected [ '80', '0' ] to deeply equal [ '0' ]`（1 failed）；复原后 16/16 通过 |
| F2(P3) | §2.5 #5 的行号 `:150` 改 `:157`；§2.9 记改后行号 :154 / :157 / :160 | —（仅文档） | — |
| F3(P3) | §2.9 / §4 里新用例的行号 `:268` 改 `:267`（`it(` 所在行；审核者 §3.2 的 F3 记录原文不动） | —（仅文档） | — |

---

## §5 收尾

- 闸口记录：G1 通过（用户 2026-12-16T16:03 确认「中间档」= 下档并暂定批准 4 条验收）；G3 第 1 轮需修（F1 P0：`drawerH > 0` 守卫无测试；F2 P3 行号），第 2 轮可合并（审核者 lift-reviewer@2026-12-16T16:31+08:00；P0=0 / P1=0 / P2=0，F3 P3 行号已改）。
- 裁定：无偏离；用户确认「中间档」= 下档（未新增第三档）。
- 合并：`d02572b62e8a8fbdbb4d540d951481c075caf8da`，`Review: lift-reviewer@2026-12-16T16:31+08:00`
- 合并后门禁（2026-12-16 主干）：`npm test` → Test Files 40 passed (40) / Tests 331 passed (331)，exit 0；`npx tsc --noEmit` → exit 0；`npx playwright test` → 2 passed，exit 0；`cargo test --manifest-path src-tauri/Cargo.toml`（默认并行，全 target）→ exit 0。
- 验收：4/4 达成。
- 清理：worktree `git status --porcelain` 为空 → `git worktree remove F:\programing\ocr2_wt\drawer-lift-leak` → `git branch -d task/drawer-lift-leak`（`Deleted branch task/drawer-lift-leak (was 1ad0e41)`）；list 输出：

```
worktree F:/programing/ocr2
HEAD d02572b62e8a8fbdbb4d540d951481c075caf8da
branch refs/heads/main
```

- 遗留：设备只在 emulator-5554（Android 8.0 / WebView 69，412×915，DPR 2.625）验证，未上真机；拖动中间态是约 60ms 轮询 + CDP 往返的少量快照，不是逐帧。不阻塞验收。

### 交接块（lead 换人/上下文耗尽时接这五行）

```
停在：G5 已完成（合并 + 全量门禁 + 清理 + §5）
已批：外观：无（设计锁沿用 ui-design-spec，sha256 未变）；4 条验收用户 2026-12-16T16:03 暂定批准
未做：无
勿动：无
文档：.docs/tasks/drawer-lift-leak.md §0–§5
```
