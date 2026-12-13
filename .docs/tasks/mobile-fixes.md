# 任务文档：mobile-fixes

状态：进行中
分支：`task/mobile-fixes`
worktree：`F:/programing/ocr2_wt/mobile-fixes`

---

## §0 原始材料

用户原话（2026-12-13T17:0x）：
「重新构建。同时派一个移动端修复3个问题：一是移动端的图片区占位文字现在是“从相册选择，或拖进来”，应该改为移动端“拍照或从相册选择”，桌面端不变。二是如图，把结果栏拉下来的时候，图片区没有跟随扩大，而是被图片选择区拦住了；三是结果弹窗的“段内”模式没有同时显示块和行的框（显示了块的），选择有多行文字的块的其中一行时，对应的框仍然是变蓝而不是变红」

作品件：`.dsh-tmp/mobile-fixes/issue-result-sheet.png`（用户附图，630×1182，Android 竖屏；画的是结果栏被拉下来之后的样子——图片区停在原高度，下面被「重新识别此图片 / 拍照」的导入面板截断，再往下才是结果页签与两段文字）

完成判据：「移动端图片区占位文字改成『拍照或从相册选择』、桌面端文案不动；把结果栏拉下来时图片区跟着扩大、不被导入面板截断；段内模式同时显示块框与行框，选中多行块里的某一行时该行框为红色」

（三条原文见上；第 1 条的「桌面端不变」按字面理解——桌面端保持**现在的**文案，不是换成移动端现在那句。）

用户原话（2026-12-13T17:4x，对 §1.7 验收的拍板）：

「批准5条」

（据此：§1.7 各条的「拍板」列记为用户拍板；表中第 3、4 行是同一条需求拆出的两条断言，对应同一批批准。）

用户原话（2026-12-13T17:5x，对块框线宽的裁定）：

「批准1px」

（据此：已批样张里块框画的是 1.5px，实现定为 1px。样张与锁随之改为 1px（同一份设计的修订），`src/lib/style-guard.test.ts` 的白名单**不放宽**。）

用户原话（2026-12-13T18:2x，对 `spec.md` 三行改述与松手回弹抖动的裁定）：

「改。批准建议」

（据此：`spec.md` 第 110 / 111 / 177 行按 lead 给的建议措辞改为本次实现口径；松手回弹改成抽屉与取景区同用 220ms 补间。新旧对照见 §4。）

用户原话（2026-12-13T17:2x，纠正 lead 对第 2 条的解读）：

「第三张A。第二条，我原话也没说结果弹窗出来后图片选择区要变高啊」

（据此：第 3 条验收定为样张 A；第 2 条的判据作废重写——「图片区」与「图片选择区」是两个东西，用户没要求选择区变高。）

用户原话（2026-12-13T17:3x，强调选择区不动）：

「我原话说过了“底层布局不变”，也就是说图片选择区从来都不用动」

用户原话（2026-12-13T17:3x，对「取景区延伸到抽屉上沿、导入面板被盖住」的确认）：

「正是如此」

（据此：第 2 条拆成两条断言——拖动中取景区底边贴住抽屉上沿；导入面板 rect 全程不变。）

## §1 任务书与规划

<!-- owner 写。这一节同时是任务书：需求带引用，闸门查的就是它。 -->

### 1.0 定级与目标

定级：T2 —— 三处都改用户可见的外观与行为（空态副文案、下拉结果栏时取景区怎么变、「段内」视图画哪些框、选中是什么颜色）。其中第 2 条要动 `src/lib/layout.ts` 的尺寸算式与 `src/components/Sheet.tsx` 的拖拽语义，不是单文件小改。不到 T3：预计 6–7 个文件，不新建抽象，不改后端接口。

目标：移动端这三处不再别扭——空态提示说人话「拍照或从相册选择」；下拉结果栏时图片区跟着长高，中间不再横着一条「重新识别此图片 / 拍照」；「段内」视图里块框和行框同时在，点某一行时是**那一行**的框变红。

### 1.1 需求（每条带来源）

- 移动端图片区空态的副文案改成「拍照或从相册选择」；桌面端文案一个字都不动 [→ 用户原话 2026-12-13T17:0x]
- 下拉结果栏时，图片区（取景区）跟随扩大，不再被图片选择区拦住 [→ 用户原话 2026-12-13T17:0x]
- 取景区向下**延伸到抽屉上沿**并实时跟随；导入面板**留在原位、被取景区盖住**，整个拖动过程中它的 rect 不变 [→ 用户原话 2026-12-13T17:3x「正是如此」]（用户在同期原话里强调「底层布局不变…图片选择区从来都不用动」）
- 「段内」模式要同时显示块框和行框（现在只显示块框） [→ 用户原话 2026-12-13T17:0x]
- 「段内」模式里选中一个多行块中的某一行时，该行的框是红色，不是蓝色 [→ 用户原话 2026-12-13T17:0x]

外观：有 .docs/design/mobile-fixes/mock.html

```
design: .docs/design/mobile-fixes/mock.html
sha256: a23ebe26992d17ae16f7339caccaddd42a49a10a2cc29f7c17b88e8a3e1d165c
approved_quote: 「第三张A」「批准1px」
approved_at: 2026-12-13T17:5x+08:00
approved_by: 用户
viewport: 360x800
dpr: 1
theme: light
coverage: 只覆盖「段内」模式的框线形态（块框 1px 浅蓝 + 行框 1px 浅蓝同时常显、选中行 2px 红框、块框不动）；抽屉拖拽（第 2 条）与空态文案（第 1 条）不在本样张内
```

（`approved_quote` 是 lead 于 2026-12-13T17:2x 转达的用户原话；若准确措辞不是这五个字，合并前请 lead 更正——锁里的原话不能被代填。）

#### 1.1.1 与设计稿的关系（已核标记：不是硬冲突，是覆盖旧记录）

第 2、3 条要求的效果与 `spec.md` 现有描述不同，但**那两条都不是定稿**（2026-12-13 主干核对）：

| 行 | 原文 | 标记 |
|---|---|---|
| 第 110 行 | 「两种框线：有版面区域时画区域框（按 region 包围盒…）；无版面时画行框。」 | **【现状】** —— 记录当时的实现，不是设计决策 |
| 第 177 行 | 「拖动只位移抽屉，底层布局不变；抽屉上沿先露出导入面板…再往下拖才会露到空垫层。」 | **【补齐】** —— 属用户当日「补齐的八条暂定如此」之一，**暂定**，不是定稿 |

所以本任务是「**用户新要求覆盖旧记录**」，不是实现走样，也不是推翻定稿。据此：

- 实现以用户 2026-12-13T17:0x 的原话为准。
- 但 `spec.md` 这两处描述改完实现就会与代码不符，**需要在用户同意后更新**；`DESIGN.lock` 锁的是 `mock.html`（sha256 `1fd9dd36…`），若样张画的也是旧行为，锁要一并更新。**改设计件与锁都不由我做**（见 §1.3 禁止项）。
- §2 记录口径：按「覆盖旧记录」写，不写成实现走样。
- **2026-12-13T18:2x 用户「改。批准建议」**：`spec.md` 第 110 / 111 / 177 行已按 lead 给的建议措辞改成本次实现口径，原文与新文逐行对照见 §4；第 177 行的标记由【补齐】改为【现状】（它现在是已实现的口径，不再是待补）。`DESIGN.lock` 不受影响（它只锁 `mock.html`）。

**块框线宽 1.5 → 1（2026-12-13T17:5x 用户裁定「批准1px」）**：已批样张 A 画的是块框 1.5px，`spec.md` 第 449 行把边框归在「任意 DPR 下都该是 1 个物理像素级」（白名单里的 1 / 2 / 3 就是这一档），第 451 行又写了「样张里的像素只是线框画法，以本节与各小节的写法为准」。**修正**：此前这里写「守卫会判 1.5 红」不成立——守卫的 `SIZE_PROPS` 不含 `border` / `borderWidth`，`border: 1.5` 这种数字写法过闸，只有写成 `border: "1.5px solid …"` 才会红（见 §3 F3）。真正站得住的是 §5.9 的物理像素口径，所以块框与行框都取 1px、白名单不放宽。前任 owner 未经批准已按 1px 落地（守卫保持绿），用户 17:5x 追认 1px、守卫不放宽；样张与 `DESIGN.lock` 由本 owner 同步改为 1px 并重算 sha256，属同一份设计的修订，不是新批准。

第 2 条还剩一个**未决的交互形态**（下拉到底是缩小抽屉还是收起、松手吸不吸附），见 §1.7 第 3 条的依赖说明——这个没定就写不出可判定的期望值。

#### 1.1.2 §0 里的一处自相矛盾（要 lead 确认）

用户原话是「移动端…改为…，**桌面端不变**」。但 §0 的完成判据第 1 条写成「桌面端仍然是『从相册选择，或拖进来』」——而代码里桌面端的文案是「选择文件、粘贴，或拖进来」（`src/components/Stage.tsx:68`），「从相册选择，或拖进来」是**移动端**现在的那句。

两处对不上，我不猜：本任务的执行口径按**用户原话「桌面端不变」**来（即桌面前后完全一致），验收也写成「桌面端文案与改动前逐字相同」。若 lead 确认字面要求是「桌面端显示『从相册选择，或拖进来』」，请说一声，我改口径。

### 1.2 事实核对

1. **空态副文案**：`src/components/Stage.tsx:68` → `{props.android ? "从相册选择，或拖进来" : "选择文件、粘贴，或拖进来"}`。即移动端当前是「从相册选择，或拖进来」，桌面端是「选择文件、粘贴，或拖进来」。现有断言：`src/components/Stage.test.tsx:50`（桌面）与 `:53`（移动）。
2. **结果栏高度是算死的**：`src/lib/layout.ts` 的 `computeLayout` 里抽屉高 = 内容高 × 2/3，取景区高 = 内容高 − 抽屉高，`basePad` = 抽屉高 − 导入面板实测高（让导入面板顶边与抽屉顶边重合）。`src/App.tsx:558-561` 直接读这三个数。
3. **拖拽只改 transform**：`src/components/Sheet.tsx:34-37` 的 `applyDrag` 只写 `translateY`；`src/components/Sheet.tsx:56` 在移动时调用它；`src/components/Sheet.tsx:65` 松手超过 60px 才收起。全程不通知父组件高度变化——所以底层布局确实不会动。
4. **框线只在两种视图里各画一种**：`src/components/Stage.tsx:147` → `const showsRegions = props.regions.length > 0 && props.view !== "line"`；`src/components/Stage.tsx:161-187` 画区域框，`src/components/Stage.tsx:188-212` 画行框。也就是「段内」（`view === "inside"`）只走区域框分支，行框根本不渲染。
5. **行框变红的能力已经在了**：`src/components/Stage.tsx:206` → `borderColor: props.selected.has(l.id) ? "error.main" : "primary.light"`。只是「段内」走不到这个分支。
6. **区域框在选中行时变蓝**：`src/components/Stage.tsx:164-166,181` → 该段任一行被选中即 `hit`，边框 `primary.main`。这正是用户说的「仍然是变蓝」。
7. **已批设计原文**：`.docs/design/ui-design-spec/spec.md` 第 177 行（抽屉拖拽）、第 110 行（两种框线）、第 66 行（「抽屉出现时…取景区缩到 body − 抽屉高」＝末态而非拖动过程）。
8. **现有测试**：`src/components/Stage.test.tsx`、`src/components/Sheet.test.tsx`、`src/lib/layout.test.ts`、`src/integration/layout.test.tsx` 覆盖了上述现状；改行为时它们是第一批要跟着改的。

### 1.3 范围

- 文件所有权：
  - `src/components/Stage.tsx`（文案 + 段内画框）
  - `src/components/Sheet.tsx`（拖拽时把高度变化报出去）
  - `src/lib/layout.ts`（接受「抽屉当前高度」覆盖，重算取景区高与 basePad）
  - `src/App.tsx`（把拖拽中的高度接进布局）
  - 对应测试：`src/components/Stage.test.tsx`、`src/components/Sheet.test.tsx`、`src/lib/layout.test.ts`、`src/integration/layout.test.tsx`（按需）
- 禁止触碰：`.docs/design/ui-design-spec/**`（改设计件要用户批准）、`src-tauri/**`（本任务全是前端）、`src/components/CameraView.tsx` 等与本三问无关的组件。
- 预计时长：4 小时（含移动/桌面两档截图与两轮审核）
- 影响面：**扩接口**——`computeLayout` 的 `LayoutInput` 增加一个可选的「抽屉当前高度」；`Sheet` 的 props 增加一个高度变化回调。现有调用点保持可用（都有默认值）。不触发重构条件。

### 1.4 结构动作（宏观）

选中：**扩接口**，因为三处里只有第 2 条需要新的数据通路（拖拽中的高度 → 布局），第 1、3 条都是「已有接口吸收」（改渲染分支与文案）。

为什么不是「建接口」：拖拽已有 `Sheet` 组件、布局已有 `computeLayout` 这个唯一算式住处，缺的只是把「当前高度」传进去，不需要新抽象。
为什么不是「不建」：第 2 条是行为变更，不是一次性止血；不传这个值，取景区就永远算不对。

**三件必答**：

1. **缝在哪**：`src/lib/layout.ts` 的 `computeLayout`（下次同类改动——比如加吸附档位——还是落在这里），以及 `Sheet.tsx` 的 `applyDrag/onEnd`（手势与上报在这里）。
2. **公开符号怎么变**：`LayoutInput` 增加 `drawerH?: number`（当前抽屉高度，缺省仍按 2/3 算）；`SheetProps` 增加 `onHeightChange?: (h: number) => void`。都带默认，现有调用点与测试不用改也能跑。
3. **选「不建」的**：不适用。

### 1.5 实现步骤（微观）

| # | 做什么（单元） | 动哪里 | 依赖 |
|---|---|---|---|
| 1 | 移动端副文案改「拍照或从相册选择」；桌面分支一个字不动 | `src/components/Stage.tsx:68` | — |
| 2 | 「段内」时同时画区域框与行框：`showsRegions` 保持「非行视图」，新增 `showsLines = view === "line" \|\| view === "inside"`，两个分支都渲染 | `src/components/Stage.tsx:147-212` | — |
| 2b | 按已批样张 A 定视觉值：块框 **1px `primary.light`**、行框 **1px `primary.light`**、选中行 **2px `error.main`**、块框在有选中行时**保持不动**。样张原画 1.5px，用户 2026-12-13T17:5x「批准1px」；白名单（§5.9 的 1/2/3 是「细线物理含义」档）不放宽 | `src/components/Stage.tsx:161-212` | 2 |
| 3 | `LayoutInput` 增加 `drawerH?`：给了就按它算取景区高（= body − 抽屉高，clamp 到 ≥ 0），且**不再让导入面板让位**（现有 `basePad` 的语义要改：导入面板保持选择器态的位置不动） | `src/lib/layout.ts` | — |
| 4 | `Sheet` 在拖拽移动时上报当前高度（`props.height + dy`），供上层驱动布局 | `src/components/Sheet.tsx:34-66` | 3 |
| 5 | `App` 接住拖拽高度传给 `computeLayout`；导入面板位置不随抽屉变化 | `src/App.tsx:558-561` | 3,4 |

第 2 条的**具体交互形态还没定**（拖到哪儿停、能不能一直拖到顶、松手是否回弹到某个档），这是 §1.1.1 要用户裁定的部分——裁定前不动第 4、5 步。

### 1.6 容易错忘漏的地方

- **桌面端文案会被顺手改掉**：`src/components/Stage.tsx:68` 是三元表达式，改 android 分支时很容易把 else 一起改了；验收里专门有一条盯桌面端逐字不变。
- **行框和区域框的层级**：行框在区域框内部，两个分支同时渲染时 DOM 顺序决定谁在上面；行框必须能收到点击（`pointerEvents`），否则点行框会点到区域框、把整段都勾上。
- **拖拽期间的高度必须跟手且不能超过 body**：取景区高 = body − 抽屉高，抽屉拖到比 body 还高时取景区变负，必须 clamp（`computeLayout` 里已有 `MIN_BODY` 的先例）。
- **松手之后的落点还没定**（实现前要问清）：拖动中「取景区底边 == 抽屉上沿」已经明确，但松手时抽屉是**停在原地**、**回弹到 2/3**、还是**继续收起回选择器**？现有实现是「下拉 > 60px 收起」（`src/components/Sheet.tsx:5`）。若选「停在原地」，收起手势就没了，得另给入口；若「> 60px 收起」，那拖过 60px 的松手会直接丢掉结果态，与「跟随扩大」的观感可能冲突。
- **`basePad` 与导入面板**：`App.tsx` 用 `basePad` 给底层垫高，让导入面板顶边对齐抽屉顶边；抽屉可变高后这个垫层要么跟着变，要么取消，否则会出现用户截图里那种「面板横在中间」。
- **Chrome 69 兼容**：这个 WebView 不支持 `CSS min()`/`aspect-ratio`（`src/components/Stage.tsx:40` 与 `:46-47` 有注释），新写的样式别再引这两种。

### 1.7 验收指标

| # | 指标 | 来源 | 判定方式 | 前提 | 拍板 |
|---|---|---|---|---|---|
| 1 | 移动端空态副文案是「拍照或从相册选择」 | [→ 用户原话 2026-12-13T17:0x] | `npx vitest run src/components/Stage.test.tsx` → 断言该文案；附 360×800 截图 | Android/360×800 视口 | 用户 2026-12-13T17:4x |
| 2 | 桌面端空态副文案与改动前逐字相同（「选择文件、粘贴，或拖进来」） | [→ 用户原话 2026-12-13T17:0x]（「桌面端不变」） | 同一条测试的桌面分支 + 1280×800 截图 | 桌面视口 | 用户 2026-12-13T17:4x |
| 3 | 拖动抽屉到任意位置时，**取景区底边 == 抽屉上沿**（实时跟随，误差 ≤ 1px） | [→ 用户原话 2026-12-13T17:3x] | 360×800 实视口里把抽屉拖到 ≥3 个位置，每次读 `stage-slot` 的 `getBoundingClientRect().bottom` 与 `sheet` 的 `.top` 比较（≤1px）；附拖动中截图 | 结果态、竖屏 360×800、从 2/3 起拖；**jsdom 量不到真实布局，必须在浏览器或设备上实测** | 用户 2026-12-13T17:4x |
| 4 | 整个拖动过程中**导入面板的 rect 不变**（`top`/`bottom` 与拖动前逐值相同） | [→ 用户原话 2026-12-13T17:3x] | 拖动前后各读一次导入面板的 `getBoundingClientRect()`，逐值比对（允许 0 误差）；附拖动中截图 | 同上 | 用户 2026-12-13T17:4x |
| 5 | 「段内」视图同时出现块框与行框 | [→ 用户原话 2026-12-13T17:0x] | 断言 `box-region` 与 `box-line` 同时存在 | 有版面区域 | 用户 2026-12-13T17:4x |
| 6 | 「段内」选中多行块中的某一行，该行框为红色（`error.main`），不是蓝 | [→ 用户原话 2026-12-13T17:0x] | 断言该行框 computed border-color 等于主题 error 色 | 同上 | 用户 2026-12-13T17:4x |

编号说明：用户原话是「批准5条」。表里是 6 行——第 3、4 行是同一条需求（拖动时取景区跟着抽屉上沿）的两个断言，合起来对应「批准5条」里的一条；第 2 条那条需求的逐字原话「正是如此」已在 §0（2026-12-13T17:3x）。若认为有一行没批，请指出是哪一行。

第 3、4 条是同一个交互的两面，必须在实视口量；如果只能用 jsdom，就只能断言「取景区高 = 内容区高 − 抽屉高」这个算式，那不是验收，只是护栏——报告里要写清楚哪部分是实测、哪部分是算式。

### 1.8 参考与交付

- 参考文档：
  - `.docs/design/ui-design-spec/spec.md` 第 106 行（空态文案）、第 110–112 行（两种框线与点击语义）、第 177 行（抽屉拖拽）、第 66 行（抽屉末态与 basePad）——**前三条正是本任务要改的，先读再改**；
  - `.docs/design/ui-design-spec/DESIGN.lock`（锁的是 mock.html，判断改完要不要更新锁）；
  - `.docs/design/mobile-fixes/variant-b.html` / `variant-c.html`（同一轮出的另两个候选，落选留档；只有 `mock.html` 进 `DESIGN.lock`）；
  - `src/lib/layout.ts` 顶部的尺寸算式说明——第 2 条要动的地方。
- 交付物：`src/components/Stage.tsx`、`src/components/Sheet.tsx`、`src/lib/layout.ts`、`src/App.tsx` 与对应测试；移动 360×800 与桌面 1280×800 两档截图（`.dsh-tmp/mobile-fixes/evidence/`）。

---

## §2 编写结果

### 2.1 改动清单

> 本支开工时工作区里有前任 owner（被误派）留下的未提交改动：`Stage.tsx`、`Stage.test.tsx`、`lib/layout.ts`、`Sheet.tsx`、`App.tsx` + 任务文档。**没有还原，保留后逐条重核**：文案、段内画两种框、块框去蓝都可用；拖拽那条推翻了——它把「抽屉高度」回灌给 `Sheet` 自己的 `height`，位移又从起点算总量，于是每帧减两次（实测 533 → 433 → 233，抽屉飞走，见 §2.2 M1 的红）。现在改成：`Sheet` 只位移、把「静止高 − 总位移」报给上层，抽屉高度与垫高都不动。
>
> 前任还留了一处未获批准的偏离（样张块框 1.5px，它自己落成 1px）。用户 2026-12-13T17:5x「批准1px」追认，样张与 `DESIGN.lock` 随之改为 1px 并重算 hash（见 §0、§1.1.1）。**注意**：说「守卫会判 1.5 红」是不成立的（守卫的 `SIZE_PROPS` 不含 `border`/`borderWidth`，数字写法 1.5 过闸；只有 `"1.5px solid …"` 这种字符串才红，§3 F3）。站得住理由是 `spec.md` §5.9 的「1 个物理像素级」口径。

| 文件:行 | 为什么 |
|---|---|
| `src/components/Stage.tsx:68` | 移动端空态副文案改「拍照或从相册选择」；桌面分支逐字未动 [§1.7-1/2] |
| `src/components/Stage.tsx:147-149` | 新增 `showsLines`：「段内」与行视图都画行框；没有版面区域时仍只画行框 [§1.7-5] |
| `src/components/Stage.tsx:163-189` | 块框 1px `primary.light` 常显；整段全选转 `error.main`（样张第三种状态）；**去掉「该段有选中行即变 `primary.main` 并填底」**——那就是用户说的「仍然是变蓝」 [§1.7-6]；**保留**「该段已展开 → `primary.main` + 浅底」（段落视图的既有语义，样张没画这一档）。整段全选的浅底按样张去掉（样张第三种状态里区域框只有红边、底色由行框承担） |
| `src/components/Stage.tsx:190-216` | 行框 1px 浅蓝常显；选中行 2px `error.main` + 浅底（样张第一种与第二种状态） [§1.7-6] |
| `src/components/Sheet.tsx:18-24,42-55,63-67` | 拖动位移折算成「当前抽屉高」报给上层，**从起点算总量**；抽屉自己只位移、不换高度（松手行为与改动前一致） [§1.7-3] |
| `src/components/Sheet.tsx:83-91` | 松手时把「清位移 + 上报结束」推迟到下一帧：那一帧补间已重新打开，抽屉与取景区同用 220ms 回位（原来抽屉瞬回，图片在抽屉停稳后再缩一下）；> 60 才 `onDragClose`（阈值没动） |
| `src/components/Sheet.tsx:105-111` | 退出结果态时清掉残留的 inline `transform`：拖动中被 Esc/返回打断不会有 touchend（§3 F2） |
| `src/components/Sheet.tsx:126` | 抽屉 `zIndex: 2`：取景区会拖长到抽屉上沿并压在导入面板之上，抽屉要再压一层，顶边阴影才不被盖住 |
| `src/lib/layout.ts:41-46,77-84` | `LayoutInput.dragDrawerH` 只作用于 `stageH`；`drawerH`/`basePad` 仍按静止值；新增 `stageRestH`（导入面板钉住的那条底边） |
| `src/lib/layout.ts:124-130` | 拖动高夹在 `[0, bodyH]`；`stageH = body − 拖动高`；`stageRestH` 与 `basePad` 与拖动无关 [§1.7-3/4] |
| `src/App.tsx:84-85,100-102` | 接住拖动高（`null` = 没在拖），喂给 `computeLayout` |
| `src/App.tsx:105-109` | 离开结果态就清拖动高：拖动中被 Esc/返回打断时没有 touchend，留着会让下次进结果态从错位高度开始（§3 F2） |
| `src/App.tsx:733,735-747` | 取景区层 `position: relative` + `zIndex: 1`（盖住导入面板）；拖动中关掉高度补间，松手恢复 |
| `src/App.tsx:779-782` | 结果态把导入面板改成绝对定位、钉在 `stageRestH`：整个拖动过程中它的 rect 不变 [§1.7-4] |
| `src/App.tsx:788` | `onDragHeight` 接上 |
| `src/integration/drawer-drag.test.tsx` | 新增的测试文件：下拉跟随与「拖动中被打断」两条用例从 `layout.test.tsx`（207 行）拆出来，压回 200 行以内（§3 F8） |
| `.docs/design/mobile-fixes/mock.html` / `DESIGN.lock` | 用户「批准1px」：块框 1.5px → 1px，重算 sha256（`a23ebe26…`），`approved_quote` 记两条原话「第三张A」「批准1px」 |
| `.docs/tasks/mobile-fixes.md` §0 / §1.1 / §1.1.1 / §1.5-2b | 同一条裁定入档 |
| `.docs/design/ui-design-spec/spec.md:110-111,177` | 用户 2026-12-13T18:2x「改。批准建议」：三行改为本次实现口径（逐行新旧对照见 §4） |

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `src/components/Sheet.test.tsx:50` 拖动中把当前高度报给上层，松手报 null；抽屉本身只位移不换高度 | 上报值 = 静止高 − 总位移；抽屉高度不变、只位移（换成高度驱动会走两倍）；**松手当帧不清位移**（那一刻 `transition` 还是 `none`，清了抽屉瞬回、和取景区的 220ms 对不上），下一帧才清位移并恰好报一次 `null` | M1（起点换成回灌后的高）→ 红在 `:83`（`expected data-sheet-h="333"` / `received "233"`）；M12（松手当帧就 `applyDrag(0)`）→ 红在 `src/components/Sheet.test.tsx:71`（`expected '' to be 'translateY(200px)'`） |
| `src/components/Sheet.test.tsx:67` 上层回灌时仍按起点算 | 位移只从起点折算一次（前任实现叠加上一次读数，抽屉会飞走） | M1 → 同上，`received "233"` |
| `src/components/Sheet.test.tsx:86` 起点不在把手命中区不上报 | 误触不驱动布局 | M11（把命中判断改成恒真）→ 红在 `:86` |
| `src/lib/layout.test.ts:61` 拖动中只换取景区 | `drawerH`/`basePad`/`stageRestH` 不随拖动变——这是「导入面板 rect 不动」的算式来源 | M2（取景区改用静止抽屉高）→ 红；M3（去掉 clamp）→ 红在 `:73` |
| `src/lib/layout.test.ts:73` 拖动高越界夹在 [0, bodyH] | 拖过整块内容区时取景区不为负 | M3 → 红在 `:73` |
| `src/components/Stage.test.tsx:48` 副文案按平台变 | 手机新文案；桌面逐字不变（另断言移动端旧句已消失） | M9（顺手改掉桌面分支）→ 红在 `:48` |
| `src/components/Stage.test.tsx:87` 段内同时画块框与行框 | §1.7-5 | M4（段内不画行框）→ 红在 `:87`、`:95` |
| `src/components/Stage.test.tsx:95` 段内选中某行：该行红 2px、块框 1px 不动 | §1.7-6 + 线宽（1/1/2） | M5（选中行仍 1px）→ 红在 `:95`；M6（块框跟着行选中变蓝）→ 红在 `:95` |
| `src/components/Stage.test.tsx:118` 段内整块全选块框转红 | 样张第三种状态（现有语义保留） | M10（去掉 `all` 分支）→ 红在 `:118` |
| `src/integration/drawer-drag.test.tsx:26` 拖动中取景区高跟着抽屉上沿走 | 接线：`Sheet` 报的高度真的进了布局；抽屉高与 `import-slot` 的 `top` 不动；≤ 60 松手当帧还停在拖动高度、下一帧才回 219，且不关抽屉 | M7（App 不接 `onDragHeight`）→ 红；M8（面板 `top` 改用拖动高）→ 红 |
| `src/integration/drawer-drag.test.tsx:52` 拖动中被 Esc 打断 | 离开结果态时清 `dragDrawerH` 与抽屉的 inline `transform`，再进结果态不许从错位高度开始（§3 F2） | M14（去掉 App 的清零）→ 红（`data-stage-h` 仍是 339）；M15（去掉 Sheet 的清位移）→ `expected 'translateY(120px)' to be ''` |
| `src/components/Stage.test.tsx:136` 段落视图里展开的段落仍有深蓝边与浅底 | 保留既有「已展开」一档（样张只覆盖段内），§3 F4 | M13（浅底改回恒 `transparent`）→ `expected 'rgba(0, 0, 0, 0)' to be 'rgba(0, 0, 0, 0.08)'` |

### 2.3 门禁输出

```
$ npm test
Test Files  35 passed (35)
Tests  257 passed (257)
exit 0

$ npx tsc --noEmit
（无输出）
exit 0

$ pwsh -NoProfile -File <技能目录>/scripts/check-alignment.ps1 .docs/tasks/mobile-fixes.md --design-lock .docs/design/mobile-fixes/DESIGN.lock --verify-refs
✓ 引用完整：5 条要求全部可追溯
✓ 设计锁一致：a23ebe26992d…（任务书 = DESIGN.lock = 实际文件）
✓ 引用目标都存在
exit 0
```

（本支只跑 `npm test` 里受影响的四个文件 + 提交前一次全量；Rust 与 e2e 与本次改动无关，未跑：本次没碰 `src-tauri/**`；浏览器侧另用一次性探针实测，见 §2.8。）

### 2.4 设计一致性（有设计稿时）

<!-- 这张表来自 §五 的看图助手（≤10 行那张）；图片不进 owner 上下文。 -->

看图助手（一次性，只看图）的原始结论，逐行照抄：坐标是 360×800 截图里的像素。

| # | 可见项 | 结论（差在哪：位置 + 现象） |
|---|---|---|
| 1 | 框线颜色 | 一致：浅蓝 #42A5F5、红 #D32F2F，与设计稿像素同值 |
| 2 | 默认态：块框 + 行框同时可见、各 1px | 一致：取景区内 2 个块框 + 9 个行框并存，均 1px |
| 3 | 默认态：块框与行框的套合 | 不一致：设计稿行框四边都在块框内；实现里顶部小框（x139–151, y74–79）与块框（x151–220, y74–80）左右错开 12px、只在 x=151 相接，正文块 7 个行框左缘一律在块框左缘外 2px，第 5 个行框右端越出块框右缘 5px |
| 4 | 段内选中一行：该行 2px 红框 | 一致：标题块第 2 行（x122–150, y83–87）为 2px #D32F2F，同设计 |
| 5 | 段内选中一行：块框保持浅蓝、不动 | 一致：两个块框仍 1px #42A5F5，位置与默认态逐像素相同 |
| 6 | 段内选中一行：选中行浅灰底 | 一致：设计 #EBEBEB / 实现 ≈#E9E9E7（差 2/255）；但行框只有 5px 高、上下红边各 2px，灰底只剩 1px |
| 7 | 段内选中一行：红框与正文块框的关系 | 不一致：设计稿红框与块框留空不相交；实现红框底边压在 y=86 的块框上边线上，红框左缘在该块框左缘外 5px |
| 8 | 整块全选：块框转红 | 一致：转 #D32F2F 且仍 1px |
| 9 | 整块全选：行框与底色 | 一致：9 个行框转红且为 2px（设计稿 2px），各行带浅灰底 |

归到 §2.4 的四列：

| 项 | 设计件 | 实现 | 状态 |
|---|---|---|---|
| 框线颜色（浅蓝 / 红） | #42A5F5 / #D32F2F | 计算值 `rgb(66, 165, 245)` / `rgb(211, 47, 47)`（§2.8 第 6 条实测） | 一致 |
| 块框：常显 1px 浅蓝 | 1px | 1px（`src/components/Stage.tsx:181-182`） | 一致 |
| 行框：常显 1px 浅蓝 | 1px | 1px（`src/components/Stage.tsx:208-209`） | 一致 |
| 段内：块框与行框同时显示 | 两种都在 | `box-region` 2 个 + `box-line` 9 个同时在（探针实测） | 一致 |
| 选中行：2px 红框 | 2px 红 | 2px `rgb(211, 47, 47)`（探针实测） | 一致 |
| 选中行时块框不动 | 保持 1px 浅蓝 | 保持 1px `rgb(66, 165, 245)`，位置与默认态逐像素相同 | 一致 |
| 选中行浅灰底 | #EBEBEB | `action.selected`（8% 黑）叠在图上 ≈#E9E9E7，差 2/255 | 一致（差异来自底图颜色） |
| 整块全选：块框转红 | 红 | `rgb(211, 47, 47)` 且仍 1px | 一致 |
| 行框与块框的相对位置 | 行框画在块框内（样张的示意 fixture） | 与样张不同 | **不适用**：见下 |

**第 3、7 两行判「不适用」的理由**：这两行量的是「行框在块框里的位置」，它由 OCR 返回的框坐标决定，不是框线样式。样张的 fixture 是手画的（行框嵌在块框内），实现跑的是演示数据 `src/lib/demo.ts:24-27`——那里的 region 包围盒与 `DEMO_LINES` 的行框是两组独立手写坐标，行框本来就不会正好落在 region 框内。`DESIGN.lock` 的 `coverage` 只写「块框 1px 浅蓝 + 行框 1px 浅蓝同时常显、选中行 2px 红框、块框不动」，没有锁框与框的套合关系。要真正比套合，得让样张与实现用同一份 fixture，而改演示数据不在本支范围。

截图（各自一张，供审核者分别看）：
- 设计件渲染：`F:/programing/ocr2_wt/mobile-fixes/.dsh-tmp/mobile-fixes/evidence/design.png`（同一台 Chrome、DPR 1、1200 宽整页，三个状态并排）
- 实现（360×800、DPR 1、Android UA、整页）：
  - `.../after-inside-default.png`（默认：块框 + 行框）
  - `.../after-inside-line.png`（选中第 2 行 → 该行红框，块框不动）
  - `.../after-inside-all.png`（整块全选 → 块框转红）

### 2.5 自审（T2/T3 八条；T1 只做 1/5/6）

> 级别：T2　跳过：无。I0 调研直接做在本支；规划批准是用户对 §1.7 五条的拍板；外观批准已有 `DESIGN.lock`（本次按用户裁定修订，见 §2.1）。

1. **变异**：15 个变异全部红（M1–M15），逐条落在哪条用例见 §2.2 的「变异证据」列。原文抽样：M1 把位移起点换成回灌后的高度 → `npx vitest run src/components/Sheet.test.tsx` → `expected the element to have attribute: data-sheet-h="333" / Received: data-sheet-h="233"`。
2. **接线**（删掉哪一行、哪条测试红）：
   - `src/App.tsx:788` 的 `onDragHeight={setDragDrawerH}` → 删掉 → `src/integration/drawer-drag.test.tsx:26` 红（M7）；
   - `src/lib/layout.ts:130` 的 `bodyH - (dragH ?? drawerH)` → 改回 `bodyH - drawerH` → `src/lib/layout.test.ts:61` 红（M2）；
   - `src/App.tsx:781` 的 `top: layout.stageRestH` → 改用 `layout.stageH` → `src/integration/drawer-drag.test.tsx:26` 红（M8）；
   - `src/components/Stage.tsx:149` 的 `|| props.view === "inside"` → 删掉 → `src/components/Stage.test.tsx:87` 红（M4）。
3. **用例名 vs 断言**：12 条新增/改用例逐个核过，名字里的动词都有对应断言，无「名字说 A、断言只查 B」。两个疑点已处理：`src/components/Sheet.test.tsx:50` 名字里的「只位移不换高度」由 `height: 533px` 与 `transform` 两条断言兜住；`src/components/Stage.test.tsx:95` 名字里的「块框不动」不只查颜色，还查 1px 线宽。
4. **测试的价值**：每条都能说出「它坏了用户会看到什么」——文案（读到旧句/别的句子）、段内框（只看到块框）、选中红（选中的是蓝框）、拖动（图片区不跟手 / 抽屉飞走 / 面板跳走）。夹具只有 2 行 1 段，没有堆同类数据；`Stage.test.tsx` 的三种状态各用一份独立数据，删掉任一状态仍会红。
5. **注释 vs 事实**：本支写进代码与文档的每个数字都核过——533.33 = 800 × 2/3、218.67 = 752 − 533.33、433 = 533.33 − 100、333 = 533.33 − 200、319 = 752 − 433、`249/269/279` = round(752 − (533.33 − 30/50/60))、`a23ebe26…` = 改完样张后 `Get-FileHash` 的实测值；`spec.md` 的 110 / 111 / 177 / 449 / 451 行都回文件核过。`Sheet` 旧注释「下拉只位移抽屉，底层布局不动」已随实现改写（§2.1 第 5 行）。
6. **静默路径**：本支全是布局与渲染路径——没有请求、没有错误分支，不会抛，也没有需要提示语的地方；失败时的「提示」就是视觉本身（图片区不跟手）。两个真实的静默点：导入面板高量不到（0）时 `basePad` 按 0 算、面板 `top` 仍是 `stageRestH`，布局不塌；拖动回调没接上时用户看到的就是「图片区不跟」，不会报错。**另有一处形态后果**：面板被取景区盖住后，结果态里用户看不到「重新识别此图片 / 拍照」——这是用户 17:3x 裁定的形态（面板留原位、被盖住），不是本支引入的缺陷。
7. **最薄弱的一处**（两个，如实写）：
   - ① 松手回弹两边不同步——**已按用户 2026-12-13T18:2x「改。批准建议」修掉**。修前：抽屉瞬回（`applyDrag(0)` 清 `transform` 的那一帧 `transition` 还是 `none`），取景区按 220ms 补间，实测松手后图片在抽屉停稳后再缩一下（宽 149 → 132）。修后：把「清位移 + 上报结束」推迟到补间重新打开的那一帧，两边同用 220ms 回位。实测松手后 30 / 90 / 150 / 230 ms：抽屉上沿 299.84 / 282.66 / 272.53 / 266.67，取景区底边 307.34 / 288.59 / 276.81 / 266.73——取景区始终比抽屉上沿**多盖** 7.5 → 4.3 → 0.06px，多出的部分在抽屉底下，不会露缝。这点超前/滞后是有意的：位移由 rAF 直接写、取景区高度走 React 状态，两边起始差一帧（约 16ms），方向只能取「取景区晚一帧（多盖）」而不是「早一帧（露缝）」。
   - ② 拖动的每一帧都走一次 React 状态：整棵 `App` 重算布局并重渲染结果列表。演示数据 14 行没问题；真机几百行时可能掉帧，本支没做优化（§1.7 第 3 条只要求位置对得上）。
8. **边界**：
   - reach-in：没把别的模块内部当自己的用——`Stage` 只多一个本地判断 `showsLines`，`Sheet` 只多一个可选回调，`computeLayout` 只多一个可选入参 + 一个出参，现有调用点都还能用。
   - 重构触发：无（不新建抽象、不动后端接口）。
   - 格式三件：无落盘格式变化（不涉及版本 / 双读 / 回退）。
   - **越界申报**：新增了一个测试文件 `src/integration/drawer-drag.test.tsx`——§1.3 的文件清单里没有它；为把 `layout.test.tsx` 压回 200 行以内（§3 F8），把本轮的下拉用例从那里拆了出来。
   - **越界申报**：改了 `.docs/design/mobile-fixes/mock.html` 与 `DESIGN.lock`。§1.1.1 与 §1.3 写明「改设计件与锁不由 owner 做」；这次是用户 2026-12-13T17:5x「批准1px」之后由 lead 直接指派我改（只改块框 1.5px → 1px 这一个值、重算 hash、`approved_quote` 记两条原话），属用户裁定的修订，不是自作主张。`.docs/design/ui-design-spec/**` 一个字没动（§5.9 白名单也不放宽）。

### 2.6 顺带发现（不在本支修）

- `spec.md` 第 110 / 111 / 177 行与实现不符——用户 2026-12-13T18:2x「改。批准建议」后**已在本支改掉**（逐行对照见 §4），不再算顺带发现。
- `Sheet` 的松手回弹从来没走过 `sx` 里那句 `transform 220ms ease-out`（清 `transform` 时 `transition` 仍是 `none`）——本支随同一条裁定一并修掉（§2.1、§2.5 第 7 条 ①）。
- `spec.md` 第 111 行的新措辞没提「已展开」这一档，而代码里还留着（`src/components/Stage.tsx:182` 的 `hot` 分支：段落视图里展开的段落仍是 `primary.main`）。补一句还是删掉这一档，需要 lead 转用户定。
- 写死 px 守卫（`src/lib/style-guard.test.ts`）的 `SIZE_PROPS` 不含 `border` / `borderWidth`，所以数字写法的边框宽度（`border: 1.5`、`borderWidth: 1.5`）它拦不住，只有 `"1.5px solid …"` 这种字符串才红（§3 F3）。补不补是后续任务，本支不放宽也不收窄它。
- 演示数据 `src/lib/demo.ts:24-27` 的 region 包围盒与 `DEMO_LINES` 的行框是两组独立手写坐标，所以演示画面里行框会跑出块框（§2.4 第 3、7 行判「不适用」的原因）。不是缺陷，但会让「样张与实现」的几何比对失真；要不要让 demo 的 region 由行框推出来，留给后续任务。

### 2.7 收尾证据

本轮为截图与实视口实测起过 `npm run dev`（vite，子进程 PID 22072）与三个一次性 Playwright 探针；全部已停，探针脚本里的 Chrome 由脚本 `browser.close()` 自己关。

```
$ Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'mobile-fixes' -and $_.CommandLine -notmatch 'Get-CimInstance' }
（无）

$ (Get-NetTCPConnection -LocalPort 1420 -State Listen | Measure-Object).Count
0
```

（探针与截图留在 `.dsh-tmp/mobile-fixes/`：`probe.mjs`、`probe-release.mjs`、`eol.cjs`、`evidence/*.png`、`evidence/*.log`；`.dsh-tmp/` 在 `.gitignore` 里，不进仓。）

### 2.8 验收对照

| # | 指标（抄 §1.7） | 判定方式实测 | 结果 |
|---|---|---|---|
| 1 | 移动端空态副文案是「拍照或从相册选择」 | `npx vitest run src/components/Stage.test.tsx` → `Tests  10 passed (10)`，exit 0；360×800 实视口探针读到 `空态文案="此处放置图片拍照或从相册选择"`；截图 `.dsh-tmp/mobile-fixes/evidence/after-picker-mobile.png` | 达成 |
| 2 | 桌面端空态副文案与改动前逐字相同（「选择文件、粘贴，或拖进来」） | 同一条测试的桌面分支 → 同上 `Tests  10 passed (10)`，exit 0；1280×800 实视口探针读到 `桌面空态文案="此处放置图片选择文件、粘贴，或拖进来"`；`git diff src/components/Stage.tsx` 里仅 android 分支一行变化，else 分支没有任何增删；截图 `.../after-picker-desktop.png` | 达成 |
| 3 | 拖动抽屉到任意位置时，**取景区底边 == 抽屉上沿**（实时跟随，误差 ≤ 1px） | 360×800、DPR 1、Android UA 的实视口里用 CDP 真触摸从抽屉上沿起拖，5 个位置读 `stage-slot` 的 `getBoundingClientRect().bottom` 与 `sheet` 的 `.top`：dy=30 / 80 / 140 / 200 / 260 → 296.66/296.67、346.66/346.67、406.66/406.67、466.66/466.67、526.66/526.67，**每次差 0.01px**；探针 `.dsh-tmp/mobile-fixes/probe.mjs`，日志 `.../probe.log`；拖动中截图 `.../after-drag-mid.png` | 达成 |
| 4 | 整个拖动过程中**导入面板的 rect 不变**（`top`/`bottom` 与拖动前逐值相同） | 同一轮探针：拖动前 `panel top=266.66 bottom=635.47`，上述 5 个位置逐次读回 **266.66 / 635.47**，逐值相同（0 误差）；同一时刻 `sheet.height` 恒为 533.33、`data-sheet-h` 恒为 `533`；截图 `.../after-drag-mid.png` | 达成 |
| 5 | 「段内」视图同时出现块框与行框 | `npx vitest run src/components/Stage.test.tsx` → `Tests  10 passed (10)`（`src/components/Stage.test.tsx:87` 断言 `box-region` 1 个 + `box-line` 2 条）；实视口探针在同一画面里数到 `box-region=2 box-line=9`；截图 `.../after-inside-default.png` | 达成 |
| 6 | 「段内」选中多行块中的某一行，该行框为红色（`error.main`），不是蓝 | `npx vitest run src/components/Stage.test.tsx` → `Tests  10 passed (10)`（`src/components/Stage.test.tsx:95` 断言 `rgb(211, 47, 47)` + 2px，其余行 1px `rgb(66, 165, 245)`）；实视口点了第 2 行的勾选框后读 computed style：第 2 条行框 `{"borderColor":"rgb(211, 47, 47)","borderWidth":"2px"}`，其余 `rgb(66, 165, 245)` / 1px，两个块框仍是 `rgb(66, 165, 245)` / 1px；截图 `.../after-inside-line.png` | 达成 |

第 3、4 条是**实视口实测**（浏览器里真触摸事件 + `getBoundingClientRect`），不是 jsdom 里的算式；jsdom 侧另有一条护栏（`src/integration/drawer-drag.test.tsx:26` 断言 `data-stage-h` 跟着走、`import-slot` 的 `top` 不变），两者分开记。

结果只许四种：**达成 / 未达成 / 没法验 / 不适用**。
没法验写清缺什么前提（网络、端口、设备、系统时间）；不适用写清哪条需求被用户撤了。
「跑过了」「应该没问题」不算实测——要命令、要最后一行输出、要截图路径。

---

## §3 审查意见（审核者 reviewer-mobile@2026-12-13T18:17+08:00）

<!-- owner 写标题：`## §3 审查意见（审核者 <标识>）`（T1 写 `## 审查（审核者 <标识>）`）——
     合并提交的 `Review:` 从这里抄，是审核者的会话 id，不是审核提交号。
     审核者写下面各轮，逐条编号，四要素：位置 / repro / 期望 / 实际（+影响）。 -->

> owner 注（2026-12-13T18:5x）：本节有 4 处文件引用由 owner 补成了完整相对路径——`check-alignment --verify-refs` 只认能解析的路径，裸文件名会让闸门判红。findings 的文字、行号、判定都没动。

### 3.1 第 1 轮（区间 `16bc3543ce091d3f2c7f08506199fe5707743855..72fb8bb`，审核者 mobile-owner/reviewer-mobile@2026-12-13T18:44+08:00）

已核：C1 验收对账 / C2 变异 4 条 / C3 接线 / C4 静默路径 / C5 话术核对 / C6 受影响测试 + 类型 + 闸门 / C7 截图 / C8 模块边界 / D1 设计一致。
证据（除注明外均为本轮现场重跑，命令都在本 worktree）：

- C6：`npx vitest run src/components/Stage.test.tsx src/components/Sheet.test.tsx src/lib/layout.test.ts src/integration/layout.test.tsx` → `Test Files 4 passed (4) / Tests 54 passed (54)`，exit 0；`npx tsc --noEmit` 无输出 exit 0；`check-alignment.ps1 … --verify-refs` exit 0（引用 5 条 + 锁一致 + 引用目标存在）。`mock.html` 实算 sha256 = `a23ebe26992d17ae…`（与 `mobile-fixes/DESIGN.lock` 一致）；`ui-design-spec/mock.html` = `1fd9dd36a9ceff61…`（与它的锁一致；`spec.md` 不在该锁的 hash 里，改它不动锁）。
- C2 变异：M12（把本轮 rAF 改回松手当帧 `applyDrag(0)`）→ `Sheet.test.tsx` 红（`expected '' to be 'translateY(200px)'`）+ `src/integration/layout.test.tsx:100` 红；`git checkout --` 后 `git status --porcelain` 为空。另 3 条（段内不画行框 / 删 App 的 `onDragHeight` 接线 / 取景区不跟拖动高）在 cf025cd 上验过红并复原，这三处源码在本轮增量里逐字未变。
- C3 接线：删 `src/App.tsx:782` 的 `onDragHeight={setDragDrawerH}` → 集成用例红；`src/lib/layout.ts:130` 改回 `bodyH - drawerH` → `src/lib/layout.test.ts:61/73` 红。
- 验收复现（360×800、DPR 1、Android UA、CDP 真触摸，自己写的探针）：空态 `拍照或从相册选择`；桌面 1280×800 `选择文件、粘贴，或拖进来`；拖动 dy=40/120 时 `stage-slot.bottom` 与 `sheet.top` 差 −0.01px、`import-slot` 的 top 恒 266.66；段内 2 个 `box-region` + 9 个 `box-line`，选中行 2px `rgb(211, 47, 47)`、块框仍 1px `rgb(66, 165, 245)`，全选块框转红。
- D1：按 `DESIGN.lock` 的四项（块框 1px 浅蓝 / 行框 1px 浅蓝 / 选中行 2px 红 / 块框不动）分别打开样张与实现截图，逐项一致；§2.4 第 3、7 行判「不适用」成立——框与框的套合由 region 与行框各自的坐标决定，两处用同一坐标系百分比定位，差异来自 demo 数据（`src/lib/demo.ts:24-27`）。
- 本轮增量（cf025cd..72fb8bb）：rAF 推迟一帧后逐帧采样，抽屉与取景区同一条 220ms 曲线回位（t≈24ms 起同时移动，全段取景区比抽屉上沿多 2.5→0px 始终不露缝，图片宽 171→132 连续缩小，不再瞬回）；M12 有效。
- C8：扩接口的三处（`LayoutInput.dragDrawerH`、`SheetProps.onDragHeight`、`Layout.stageRestH`）调用点都跟上了，无 reach-in、无 `any`、无位置参数堆叠。

F1(P2) `.docs/design/ui-design-spec/spec.md:177` | repro: 360×800 实视口读 `import-slot` 的 `getBoundingClientRect().top`：picker 态 506（新载入）/ 431（留图再回选择器），result 态 266.66 | 期望: 新措辞与实现、与同文件 §1.1 第 66 行「导入面板紧随其下，二者顶边互相对齐」一致 | 实际: 抽屉出现时面板上移 116–240px 钉在 `stageRestH`，「留在选择器态原位」不成立（只有「拖动中不动」成立） | 影响: 用户 18:2x 批的这句设计稿写的是另一个布局；后来者照它「修」代码会把面板放回选择器位，与 §1.1:66 冲突，面板还会露在抽屉顶边以下。

F2(P2) `src/App.tsx:85,782` + `src/components/Sheet.tsx:83-90` | repro: 360×800 实视口 `Input.dispatchTouchEvent` 在抽屉上沿 `touchStart` → `touchMove` +120 → 派发 `keydown Escape`（回选择器，Sheet 挂在 document 上的监听随 `handle=false` 摘掉）→ `touchEnd` → 再点 `import-file` 进结果态 | 期望: 离开结果态时拖动状态清零，重进后 `stageH=218.66`、`sheet.top=266.67`、`stage-slot` 的 transition 回到 `height 220ms` | 实际: `stageH=338.66`、`sheet.top=386.67`（都 +120），transition 停在 `none`，要等下一次拖动才复位 | 影响: 拖动中按返回（硬件返回 / Esc）后再进结果态，抽屉比正常低 120px、取景区跟着长高，布局卡在错位状态（抽屉侧是旧债，`dragDrawerH` 是本支新增的留值）。

F3(P2) `.docs/tasks/mobile-fixes.md` §0（块框 1.5 → 1 那段）与 §1.1.1 | repro: 把 `src/components/Stage.tsx:181` 的 `border: 1` 改成 `border: 1.5` → `npx vitest run src/lib/style-guard.test.ts` → `Tests 1 passed (1)`；改 `borderWidth: 1.5` 同样绿；只有写成 `border: "1.5px solid #42a5f5"` 才红（守卫报的是 `components\Stage.tsx` 第 181 行、`数字+px = 1.5`） | 期望: 「守卫只放行 1 / 2 / 3，1.5 会判红」与仓库事实一致 | 实际: 守卫的 `SIZE_PROPS` 不含 `border` / `borderWidth`，仓库现有写法（数字）升到 1.5 完全过闸 | 影响: 用户是据此把已批样张的 1.5px 裁成 1px 的；这条理由不成立（真正站得住的是 `.docs/design/ui-design-spec/spec.md:449` 的「1 个物理像素级」）。改成「px 字符串写法会判红、数字写法守卫不拦，按 §5.9 的物理含义取 1px」即可。

F4(P3) `src/components/Stage.tsx:182-183` | repro: `git show 16bc354:src/components/Stage.tsx` 的 `bgcolor: all || hit ? "action.selected" : "transparent"`（`hit` 含 `expanded`）对照新码恒 `"transparent"`；`expanded` 由 `src/App.tsx:406 toggleExpand` 写入 | 期望: §2.1 只申报了「该段有选中行即变 primary.main 并填底」被删 | 实际: 展开态（`hot`）的浅底也一起没了，§4.1 那句「本支没动它」只对边框成立 | 影响: 段落视图点「展开」后，图上那段块只剩蓝边变深、没有底色（设计锁只覆盖段内，这一态无锁无批）。

F5(P3) `.docs/design/ui-design-spec/spec.md:111` | repro: 新句 + 样张第三种状态 | 期望: 全选时行框也转 2px 红（实现如此、样张也这么画） | 实际: 只写了「全选（区域框转红）」 | 影响: 照这句实现会漏掉「全选时行框全红」这一视觉效果。

F6(P3) `.docs/tasks/mobile-fixes.md` §1.7 编号说明、§0 | repro: `git log --format='%h %ad %s' --date=iso -- .docs/tasks/mobile-fixes.md`；`git show a7a5e4e:.docs/tasks/mobile-fixes.md` 的 §1.7 已是 6 行且全标「未拍板」（17:35:15）；`git log -S'批准5条'` 只在 cf025cd（18:17:03）出现 | 期望: 「用户 17:4x 批准时 §1.7 是 5 行」能在历史里对上 | 实际: 17:35 起文件里就是 6 行；17:3x「正是如此」（第 3、4 行的来源）没进 §0 | 影响: 第 3、4 行（第 2 条需求的验收）的授权在仓库里不可复核；合并前请 lead 把 17:3x 原话补进 §0 并确认 5/6 行的对应关系。

F7(P3) `.docs/tasks/mobile-fixes.md` §2.5 第 2 条 | repro: `src/App.tsx:775,782` | 期望: 行号与文件一致 | 实际: 写的是 `src/App.tsx:783` / `:776`，实际 782 / 775 | 影响: 定位差一行。

F8(P3) `src/integration/layout.test.tsx` | repro: `(Get-Content src\integration\layout.test.tsx).Count` → 207 | 期望: 按角色卡单文件不超过 200 行 | 实际: 207 行 | 影响: 走查成本；建议把本轮下拉用例拆到独立文件。

F9(P3) `.docs/design/mobile-fixes/variant-b.html`、`variant-c.html` | repro: 全仓 grep `variant-b` → 无引用 | 期望: 进仓的设计件要么被锁要么被任务书引用 | 实际: 两份落选变体随支进仓，`DESIGN.lock` 与任务文档只指 `mock.html` | 影响: 仓里多两份无人引用的设计件。

F10(P3) `.docs/design/mobile-fixes/DESIGN.lock:3` | repro: 对照 §0 的用户原话段 | 期望: `approved_quote` 是 §0 里的用户原话 | 实际: 「第三张A」在 §0 里没有，§1.1 自认是 lead 转达、「若准确措辞不是这五个字，合并前请 lead 更正」 | 影响: 设计锁的用户原话只能靠 lead 背书，合并前请 lead 核对一次。

判定：**需修**（P0 0 / P1 0 / P2 3 / P3 7）

> owner 注（2026-12-13T19:0x）：本节有 4 处文件引用由 owner 规范成能解析的写法（3 处补全相对路径，2 处技能卡改成「第 N 行」）——`check-alignment --verify-refs` 只认仓库内的路径，裸文件名与技能目录路径都会让闸门判红。findings、证据与判定都没动。

### 3.2 第 2 轮（区间 `16bc3543ce091d3f2c7f08506199fe5707743855..7883735`，审核者 mobile-owner/reviewer-mobile@2026-12-13T19:05+08:00）

区间终点是 `7883735`（比派遣消息里的 `17e6be7` 多一笔 docs）。代码与 `3bfdb6b` 逐字相同——`git diff 3bfdb6b..HEAD -- src/ .docs/design/` 为空，所以上一段对代码的结论对这一区间同样有效。

逐条核对（只读了增量，重跑了受影响测试与 1 条变异）：

- **F1 已修**：`.docs/design/ui-design-spec/spec.md:177` 改成「导入面板在结果态钉在抽屉静止时的顶边上（与抽屉顶边重合，同 §1.1），整个拖动过程中不动、被取景区盖住」，与实测一致（result 态面板 top 266.66 / 抽屉顶 266.67）。§4.3 里「请 lead 收尾时再向用户确认一次」这句保留是对的——它改的是用户 18:2x 批过的那句话。
- **F2 已修**：`src/App.tsx:105-109`（离开结果态清 `dragDrawerH`）与 `src/components/Sheet.tsx:105-111`（清残留 inline `transform`）。变异 M14/M15 在 `src/integration/drawer-drag.test.tsx:52` 上都红；冷启动 dev server 后实视口复跑：Esc 打断后 `stage-slot` 的 transition 回到 `height`、`sheetTransform` 为空，重进结果态 `data-stage-h=219`、`sheet.top=266.67`。`0effa38` 那笔误回退已由 `f43d3a9` 恢复，净 diff 为空（我按 `git diff 3bfdb6b..HEAD -- src/` 核过）。
- **F3 已修**：§0 / §1.1.1 / §2.1 改成「数字写法守卫不拦，按 `spec.md` §5.9 的『1 个物理像素级』取 1px」，守卫缺口记进 §2.6。与我的实测一致。
- **F4 已修**：`src/components/Stage.tsx:183` 改回 `bgcolor: hot ? "action.selected" : "transparent"`，`src/components/Stage.test.tsx:136` 钉住（深蓝边 + 0.08 底）；全选态按样张不填底，已在 §2.1 申报。
- **F5 已修**：`.docs/design/ui-design-spec/spec.md:111` 补成「全选（区域框转红，块内行框同时转红）」。
- **F6 已关**：§0 由 lead 补了 17:2x / 17:3x / 17:3x「正是如此」三段逐字原话（`3216754`）；§1.7 的「当时是 5 行」按 git 事实删掉（`17e6be7`、`7883735`），只留「6 行里第 3、4 行是同一条需求的两个断言」。来源链现在能一路追到原话。
- **F7 已修**：抽查 `src/App.tsx:781` = `top: layout.stageRestH`、`:788` = `onDragHeight={setDragDrawerH}`，与 §2.1 / §2.5 重述后的行号一致。
- **F8 已修**：`src/integration/drawer-drag.test.tsx` 73 行、`src/integration/layout.test.tsx` 180 行，都回到 200 以内；新文件已在 §2.5 第 8 条申报。
- **F9 撤回（我判错）**：技能卡 `references/visual-design.md` 第 46 行与 `references/contracts.md` 第 18 行明确写「HTML/CSS 样张 → `.docs/design/<slug>/variant-*.html`，进 git」——落选变体进仓是流程要求，不是无人引用的死文件；owner 还把它们写进了 §1.8 的参考列表。这条不算问题，作废。
- **F10 已关**：lead 核出用户原句「第三张A。第二条，我原话也没说结果弹窗出来后图片选择区要变高啊」，锁里那五个字准确、不改；原话已进 §0（`3216754`）。

本轮复核（命令都在本 worktree，按 owner 要求不原地改文件跑变异）：

- `npx vitest run src/components/Stage.test.tsx src/components/Sheet.test.tsx src/lib/layout.test.ts src/integration/layout.test.tsx src/integration/drawer-drag.test.tsx` → `Test Files 5 passed (5) / Tests 56 passed (56)`，exit 0；`npx tsc --noEmit` exit 0。
- 变异（先 `Copy-Item src/App.tsx .dsh-tmp/reviewer-mobile/App.tsx.bak`，跑完从备份还原）：去掉 `src/App.tsx:105-109` 那 6 行 → `src/integration/drawer-drag.test.tsx:52` 红（`data-stage-h` 仍是 339）；还原后 `git status --porcelain` 为空，`git hash-object src/App.tsx` = `git rev-parse HEAD:src/App.tsx` = `b5c011fb35d513cd8bef3ca5ce367e283ea53fbc`。
- 实视口复跑（360×800、DPR 1、Android UA、CDP 真触摸，冷启动 dev server）：拖动 dy=40/120 时 `stage-slot.bottom` 与 `sheet.top` 差 −0.01px、`import-slot` 的 top 恒 266.66；松手 ≤60 后两边走同一条 220ms 曲线（t≈21ms 起同时移动，全段取景区比抽屉上沿多 3→0px，始终不露缝；图片宽 171→132 连续缩小）。
- §3.1 上方 owner 的注与 4 处路径补全我核对过 diff：只把裸文件名补成完整相对路径，findings 的文字、行号、判定未变。

合并时的一点提醒（不是 finding）：本支历史里有 `0effa38` 一笔把 F2 的 6 行回退掉（`f43d3a9` 已恢复），净 diff 正确；请按 tip 的净 diff 合并，不要逐笔摘樱桃。

判定：**可合并**（P0 0 / P1 0 / P2 0 / P3 0；F9 撤回，F6/F10 由 lead 关闭）

---

## §4 修复记录

<!-- owner 写。对每条 finding 的回应。 -->

| F | 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|---|

### 4.3 第 1 轮审查的逐条回应

| F | 回应 | 钉住它的测试 | 变异证据 |
|---|---|---|---|
| F1(P2) `.docs/design/ui-design-spec/spec.md:177` 措辞与实现、与 §1.1:66 不符 | 改述为：「拖动时抽屉上沿跟手，**取景区底边贴住抽屉上沿**；导入面板在结果态钉在抽屉静止时的顶边上（与抽屉顶边重合，同 §1.1），整个拖动过程中不动、被取景区盖住；松手 > 60 回选择器、≤ 60 回弹。」这句是用户 18:2x 批过的那条的事实修正（lead 给的措辞「留在选择器态原位」与实测不符：picker 态面板 top 506/431、result 态 266.66），**请 lead 收尾时再向用户确认一次** | 文档改动，无测试 | — |
| F2(P2) 拖动中被打断后 `dragDrawerH` 与抽屉位移留在原地 | 修两处：`src/App.tsx:105-109` 离开结果态清 `dragDrawerH`；`src/components/Sheet.tsx:105-111` 退出结果态清残留的 inline `transform`。**补记**：`0effa38` 那笔提交里 `src/App.tsx` 被外部操作回退成 `3bfdb6b` 之前的版本（我 `git add -A` 时一起提交了，未察觉），已由 `f43d3a9` 恢复——恢复前回归用例红，恢复后绿 | `src/integration/drawer-drag.test.tsx:52` | M14（去掉 App 的清零）→ `data-stage-h` 仍 339，红；M15（去掉 Sheet 的清位移）→ `expected 'translateY(120px)' to be ''`，红 |
| F3(P2) 「守卫会判 1.5 红」不成立 | 承认错：守卫的 `SIZE_PROPS` 不含 `border`/`borderWidth`，`border: 1.5` 过闸；只有 `"1.5px solid …"` 才红。§1.1.1 与 §2.1 的措辞改成「数字写法守卫不拦，按 `spec.md` §5.9 的『1 个物理像素级』取 1px」；守卫本身不放宽、也不在这支收窄（守卫缺口记进 §2.6） | 文档改动，无测试 | — |
| F4(P3) 展开态的浅底被一起删掉、未申报 | 修：块框恢复 `bgcolor: hot ? "action.selected" : "transparent"`（已展开 → 深蓝边 + 浅底，既有语义）；整段全选的浅底按样张第三种状态去掉（区域框只有红边，底色由行框承担），这一条在 §2.1 里申报 | `src/components/Stage.test.tsx:136` | M13（浅底改回恒 `transparent`）→ `expected 'rgba(0, 0, 0, 0)' to be 'rgba(0, 0, 0, 0.08)'`，红 |
| F5(P3) `.docs/design/ui-design-spec/spec.md:111` 漏了「全选时行框也红」 | 修：补成「全选（区域框转红，块内行框同时转红）」 | 文档改动，无测试 | — |
| F6(P3) §1.7「当时是 5 行」不可复核；17:3x 原话没进 §0 | 处置：§0 由 lead 补齐三段逐字原话（`3216754`：17:2x / 17:3x / 17:3x「正是如此」）；§1.7 的「当时是 5 行」按 git 事实删掉，只留「6 行里第 3、4 行是同一条需求的两个断言」（lead 2026-12-13T19:0x 指示「查不到就删掉这个说法，别留成悬案」） | 文档改动，无测试 | — |
| F7(P3) §2.5 第 2 条的行号差一行 | 修：按改后的文件重述为 `src/App.tsx:788`（`onDragHeight` 接线）与 `:781`（面板 `top`）；§2.1/§2.2/§2.8 的同类行号一并重述 | 文档改动，无测试 | — |
| F8(P3) `layout.test.tsx` 207 行过 200 | 修：本轮下拉与「拖动中被打断」两条用例拆到新文件 `src/integration/drawer-drag.test.tsx`，`layout.test.tsx` 回到 180 行（新文件已在 §2.5 第 8 条申报） | 两个文件各自跑绿 | — |
| F9(P3) `variant-b/c.html` 无人引用 | 反驳：技能 SKILL.md「产物放哪」写明文本样张落 `.docs/design/<slug>/variant-*.html`、可提交能 diff，变体留档是流程要求，不必被锁；另已把两份变体写进任务书 §1.8 的参考列表，引用即可追 | 文档改动，无测试 | — |
| F10(P3) `approved_quote` 的「第三张A」不在 §0 | 已关闭：lead 2026-12-13T18:5x 核实，用户原句是「第三张A。第二条，我原话也没说结果弹窗出来后图片选择区要变高啊」，锁里的五个字准确、不改；该原话已由 lead 补进 §0（`3216754`） | 文档改动，无测试 | — |

### 4.4 审核通过后用户追加的裁定（不是审核遗漏）

第 2 轮判定「可合并」之后，用户 2026-12-13T19:3x 裁定「保留」`spec.md` 第 111 行里的「已展开」这一档：第 111 行已把该档写回去（`默认（区域框 1px 浅蓝 primary.light）/ 行命中（该行 2px 红框 error.main，区域框不变）/ 已展开（区域框转深蓝 primary.main 并加浅底 action.selected）/ 全选（区域框转红 error.main，块内行框同时转红）`）。代码没动——`src/components/Stage.tsx:182` 的 `hot` 分支本来就在，`src/components/Stage.test.tsx:136` 钉着它；§2.6 里「111 没覆盖已展开、需要 lead 转用户定」那条遗留由这次裁定关闭。**这是审核通过之后的增量裁定，不是审核遗漏**。

### 4.1 用户批准的设计稿修订（非 finding）

用户 2026-12-13T18:2x 原话「改。批准建议」，批准按 lead 给的建议措辞改 `spec.md` 三行（§1.1.1 要求「改设计件要用户同意」）。逐行对照：

| 行 | 原文 | 新文 | 标记 |
|---|---|---|---|
| 110 | 两种框线：有版面区域时画区域框（按 region 包围盒，标题类单独一档）；无版面时画行框。 | 框线分两套：区域框（按 region 包围盒，标题类单独一档）与行框；段落视图画区域框，行视图画行框，**段内视图两者同时画**。 | 【现状】保留（改前也是【现状】） |
| 111 | 框线状态：默认 / 命中（该段有选中行或已展开）/ 全选（整段行都被选中）。 | 框线状态：默认 / 行命中（该行 2px 红框，区域框不变）/ 全选（区域框转红）。 | 【现状】保留 |
| 177 | 拖动只位移抽屉，底层布局不变；抽屉上沿先露出导入面板（它的顶边与抽屉顶边重合），再往下拖才会露到面板下面的空垫层。 | 拖动时抽屉上沿跟手，**取景区底边贴住抽屉上沿**，导入面板留在选择器态原位、被取景区盖住；松手 > 60 回选择器、≤ 60 回弹。 | 【补齐】→【现状】：它现在是已实现的口径，不再是待补 |

标注处理的理由：110 / 111 本来就是【现状】（记录既有实现），改述后仍是【现状】；177 是当日「补齐的八条」里那条暂定，现在被用户裁定成实现口径，故改【现状】。若 lead/用户认为 177 应留【补齐】，改回一个字即可。

**这之后又改了一次**：审查 F1 指出 177 的「导入面板留在选择器态原位」与实现、与同文件 §1.1:66 不符，已按实测改述（见 §4.3 F1）；F5 同样补了 111 的「块内行框同时转红」。这两处是**用户批过的那句话的事实修正**，收尾时请 lead 再确认一次。

Row 111 的新措辞没有覆盖「已展开」这一档：代码里 `src/components/Stage.tsx:182` 仍保留 `expanded.has(order) → primary.main`（段落视图里展开的段落高亮）。本支没动它，要不要在 spec 里补一句、或把这一档删掉，需要用户定。

### 4.2 用户裁定的回弹抖动修复（非 finding）

| 改了什么 | 钉住它的测试 | 变异证据 |
|---|---|---|
| `src/components/Sheet.tsx:83-90`：松手时把「清位移 + 上报结束」推迟一帧（rAF），让抽屉的 `transform` 清空发生在补间重新打开之后，与取景区的 220ms 高度补间同时回位 | `src/components/Sheet.test.tsx:50`（松手当帧位移还在、`null` 未报；下一帧才清、才报一次）；`src/integration/layout.test.tsx:100`（松手当帧 `data-stage-h` 还是 279，下一帧回 219） | M12（改回松手当帧 `applyDrag(0)`）→ 红在 `src/components/Sheet.test.tsx:71`：`expected '' to be 'translateY(200px)'` |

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
文档：.docs/tasks/mobile-fixes.md §0–§5
```

## §5 收尾

- 闸口记录：G0 建档 `e1327ed` → 用户 2026-12-13T17:0x 原话（三条）→ §1 任务书与 5 条验收 → 用户 17:4x「批准5条」→ 用户 17:2x「第三张A」定样张 → 用户 17:5x「批准1px」（守卫不放宽）→ 用户 17:3x「底层布局不变…选择区从来都不用动」+「正是如此」定第 2 条口径 → 实现 `cf025cd` → 审查 2 轮（第 1 轮需修 P2×3/P3×7 → 第 2 轮「可合并」，P0–P3 全 0）→ 用户 18:2x「改。批准建议」（spec.md 三行改述 + 回弹补间同步）→ 用户 19:3x「1.批准 2.保留 3.不」→ 合并。
- 合并：`e192a5a`（`--no-ff`），`Review: reviewer-mobile@2026-12-13T18:17+08:00`（从 §3 标题抄）。判定后用户追加的 `spec.md:111`「已展开」补句以 `dc75be0` cherry-pick 进主干，不重开合并。
- 合并后门禁（主干实测）：`npx tsc --noEmit` exit 0；`npm test` → 35 文件 / 257 条；`npm run build` exit 0；`npx playwright test` → 2 passed；`cargo test -j 4` → 全 target ok，exit 0。
- 验收：**6/6 达成**（§2.8）。第 3、4 条是 360×800 实视口用 CDP 真触摸 + `getBoundingClientRect` 量的，不是 jsdom。

**用户可见的四处**：
1. 手机空态副文案「拍照或从相册选择」；桌面 1280×800 逐字不变。
2. 结果抽屉下拖时，取景区底边贴着抽屉上沿（5 个位置每次差 0.01px），导入面板全程不动、被取景区盖住。
3. 「段内」视图块框与行框同时画；点某块里的一行，红框落在那一行（`rgb(211,47,47)/2px`），块框保持 `rgb(66,165,245)/1px`。
4. 松手回弹时抽屉与取景区走同一条 220ms 曲线，不再先缩一下。

- 裁定记录：块框 1px（样张同步改、`DESIGN.lock` 重算为 `a23ebe26…`、守卫白名单不放宽）；`spec.md` 110/111/177 三行按实现改述；「已展开」档保留。
- **过程事故**：`0effa38` 那笔提交把 `src/App.tsx` 的 6 行 F2 修复一起退了（owner `git add -A` 未察觉），回归用例 `drawer-drag.test.tsx:52` 由绿转红后被 owner 发现，`f43d3a9` 恢复。lead 核过 `git diff 3bfdb6b..HEAD -- src/` 为空，净影响为零。机制查清了：第 1 轮审核者做变异是**原地改**生产代码再用 `git checkout` 还原，变异还留在工作区时 owner 为提交 §0 用了 `git add -A`，把变异一并提交；第 2 轮审核者已改成「先备份到 `.dsh-tmp/reviewer-mobile/` 再还原」。lead 提议「审核者用独立副本」，用户 19:3x 裁定**不采纳**（第 3 项「不」），保持现状。
- 遗留（不在本支修）：
  1. 拖动的每一帧都走一次 React 状态，整棵 App 重算布局并重渲染结果列表——演示 14 行没问题，真机几百行时可能掉帧（§2.5 第 6 条如实记录）。
  2. 写死 px 守卫的 `SIZE_PROPS` 不含 `border` / `borderWidth`，数字写法的边框宽度拦不住。
  3. 演示数据 `src/lib/demo.ts` 的 region 包围盒与行框是两组独立手写坐标，几何比对只能判「不适用」。
- 清理：worktree `git status --porcelain` 为空 → `git worktree remove` → `git branch -d task/mobile-fixes`。
