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

（据此：§1.7 各条的「拍板」列记为用户拍板。当时表里是 5 行，第 3 行随后拆成第 3、4 两行，故现在 6 行对应同一批 5 条要求。）

用户原话（2026-12-13T17:5x，对块框线宽的裁定）：

「批准1px」

（据此：已批样张里块框画的是 1.5px，实现定为 1px。样张与锁随之改为 1px（同一份设计的修订），`src/lib/style-guard.test.ts` 的白名单**不放宽**。）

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

**块框线宽 1.5 → 1（2026-12-13T17:5x 用户裁定「批准1px」）**：已批样张 A 画的是块框 1.5px，但仓库的写死 px 守卫（`src/lib/style-guard.test.ts`，白名单来自 `spec.md` §5.9）只放行 1 / 2 / 3 这类「细线物理含义」档，1.5 会判红；`spec.md` 第 449 行把边框归在「任意 DPR 下都该是 1 个物理像素级」，第 451 行又写了「样张里的像素只是线框画法，以本节与各小节的写法为准」。前任 owner 未经批准已按 1px 落地（守卫保持绿），用户 17:5x 追认 1px、守卫不放宽；样张与 `DESIGN.lock` 由本 owner 同步改为 1px 并重算 sha256，属同一份设计的修订，不是新批准。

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

编号说明：用户原话是「批准5条」，当时 §1.7 是 5 行；第 3 条随后拆成第 3、4 两行（同一个交互的两个断言），所以现在 6 行对应同一批 5 条要求。若 lead/用户认为只是 5 行、有一行没批，请指出是哪一行。

第 3、4 条是同一个交互的两面，必须在实视口量；如果只能用 jsdom，就只能断言「取景区高 = 内容区高 − 抽屉高」这个算式，那不是验收，只是护栏——报告里要写清楚哪部分是实测、哪部分是算式。

### 1.8 参考与交付

- 参考文档：
  - `.docs/design/ui-design-spec/spec.md` 第 106 行（空态文案）、第 110–112 行（两种框线与点击语义）、第 177 行（抽屉拖拽）、第 66 行（抽屉末态与 basePad）——**前三条正是本任务要改的，先读再改**；
  - `.docs/design/ui-design-spec/DESIGN.lock`（锁的是 mock.html，判断改完要不要更新锁）；
  - `src/lib/layout.ts` 顶部的尺寸算式说明——第 2 条要动的地方。
- 交付物：`src/components/Stage.tsx`、`src/components/Sheet.tsx`、`src/lib/layout.ts`、`src/App.tsx` 与对应测试；移动 360×800 与桌面 1280×800 两档截图（`.dsh-tmp/mobile-fixes/evidence/`）。

---

## §2 编写结果

### 2.1 改动清单

> 本支开工时工作区里有前任 owner（被误派）留下的未提交改动：`Stage.tsx`、`Stage.test.tsx`、`lib/layout.ts`、`Sheet.tsx`、`App.tsx` + 任务文档。**没有还原，保留后逐条重核**：文案、段内画两种框、块框去蓝都可用；拖拽那条推翻了——它把「抽屉高度」回灌给 `Sheet` 自己的 `height`，位移又从起点算总量，于是每帧减两次（实测 533 → 433 → 233，抽屉飞走，见 §2.2 M1 的红）。现在改成：`Sheet` 只位移、把「静止高 − 总位移」报给上层，抽屉高度与垫高都不动。
>
> 前任还留了一处未获批准的偏离（样张块框 1.5px，守卫只放行 0/1/2/3/16/…，它自己落成 1px）。用户 2026-12-13T17:5x「批准1px」追认，样张与 `DESIGN.lock` 随之改为 1px 并重算 hash（见 §0、§1.1.1）。

| 文件:行 | 为什么 |
|---|---|
| `src/components/Stage.tsx:68` | 移动端空态副文案改「拍照或从相册选择」；桌面分支逐字未动 [§1.7-1/2] |
| `src/components/Stage.tsx:147-149` | 新增 `showsLines`：「段内」与行视图都画行框；没有版面区域时仍只画行框 [§1.7-5] |
| `src/components/Stage.tsx:163-188` | 块框 1px `primary.light` 常显；整段全选转 `error.main`（样张第三种状态）；**去掉「该段有选中行即变 `primary.main` 并填底」**——那就是用户说的「仍然是变蓝」 [§1.7-6] |
| `src/components/Stage.tsx:189-215` | 行框 1px 浅蓝常显；选中行 2px `error.main` + 浅底（样张第一种与第二种状态） [§1.7-6] |
| `src/components/Sheet.tsx:18-24,42-55,63-67` | 拖动位移折算成「当前抽屉高」报给上层，**从起点算总量**；抽屉自己只位移、不换高度（松手行为与改动前一致） [§1.7-3] |
| `src/components/Sheet.tsx:83-84` | 松手清位移并报 `null`；> 60 才 `onDragClose`（阈值没动） |
| `src/components/Sheet.tsx:111` | 抽屉 `zIndex: 2`：取景区会拖长到抽屉上沿并压在导入面板之上，抽屉要再压一层，顶边阴影才不被盖住 |
| `src/lib/layout.ts:41-46,77-84` | `LayoutInput.dragDrawerH` 只作用于 `stageH`；`drawerH`/`basePad` 仍按静止值；新增 `stageRestH`（导入面板钉住的那条底边） |
| `src/lib/layout.ts:124-130` | 拖动高夹在 `[0, bodyH]`；`stageH = body − 拖动高`；`stageRestH` 与 `basePad` 与拖动无关 [§1.7-3/4] |
| `src/App.tsx:84-85,100-102` | 接住拖动高（`null` = 没在拖），喂给 `computeLayout` |
| `src/App.tsx:728,731-743` | 取景区层 `position: relative` + `zIndex: 1`（盖住导入面板）；拖动中关掉高度补间，松手恢复 |
| `src/App.tsx:774-777` | 结果态把导入面板改成绝对定位、钉在 `stageRestH`：整个拖动过程中它的 rect 不变 [§1.7-4] |
| `src/App.tsx:783` | `onDragHeight` 接上 |
| `.docs/design/mobile-fixes/mock.html` / `DESIGN.lock` | 用户「批准1px」：块框 1.5px → 1px，重算 sha256（`a23ebe26…`），`approved_quote` 记两条原话「第三张A」「批准1px」 |
| `.docs/tasks/mobile-fixes.md` §0 / §1.1 / §1.1.1 / §1.5-2b | 同一条裁定入档 |

### 2.2 新增/修改的测试及其守住的行为

| 测试 | 守住什么 | 变异证据（改坏后红在哪条） |
|---|---|---|
| `src/components/Sheet.test.tsx:50` 拖动中把当前高度报给上层，松手报 null；抽屉本身只位移不换高度 | 上报值 = 静止高 − 总位移；抽屉高度不变、只位移（换成高度驱动会走两倍）；松手恰好报一次 `null` | M1 → 红在 `:83`（`expected data-sheet-h="333"` / `received "233"`） |
| `src/components/Sheet.test.tsx:67` 上层回灌时仍按起点算 | 位移只从起点折算一次（前任实现叠加上一次读数，抽屉会飞走） | M1 → 同上，`received "233"` |
| `src/components/Sheet.test.tsx:86` 起点不在把手命中区不上报 | 误触不驱动布局 | M11（把命中判断改成恒真）→ 红在 `:86` |
| `src/lib/layout.test.ts:61` 拖动中只换取景区 | `drawerH`/`basePad`/`stageRestH` 不随拖动变——这是「导入面板 rect 不动」的算式来源 | M2（取景区改用静止抽屉高）→ 红；M3（去掉 clamp）→ 红在 `:73` |
| `src/lib/layout.test.ts:73` 拖动高越界夹在 [0, bodyH] | 拖过整块内容区时取景区不为负 | M3 → 红在 `:73` |
| `src/components/Stage.test.tsx:48` 副文案按平台变 | 手机新文案；桌面逐字不变（另断言移动端旧句已消失） | M9（顺手改掉桌面分支）→ 红在 `:48` |
| `src/components/Stage.test.tsx:87` 段内同时画块框与行框 | §1.7-5 | M4（段内不画行框）→ 红在 `:87`、`:95` |
| `src/components/Stage.test.tsx:95` 段内选中某行：该行红 2px、块框 1px 不动 | §1.7-6 + 线宽（1/1/2） | M5（选中行仍 1px）→ 红在 `:95`；M6（块框跟着行选中变蓝）→ 红在 `:95` |
| `src/components/Stage.test.tsx:118` 段内整块全选块框转红 | 样张第三种状态（现有语义保留） | M10（去掉 `all` 分支）→ 红在 `:118` |
| `src/integration/layout.test.tsx:100` 竖屏结果态下拉 | 接线：`Sheet` 报的高度真的进了布局；抽屉高与 `import-slot` 的 `top` 不动；≤ 60 松手回弹不关 | M7（App 不接 `onDragHeight`）→ 红；M8（面板 `top` 改用拖动高）→ 红 |

### 2.3 门禁输出

```
$ npm test
Test Files  34 passed (34)
Tests  255 passed (255)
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

1. **变异**：11 个变异全部红（M1–M11），逐条落在哪条用例见 §2.2 的「变异证据」列。原文抽样：M1 把位移起点换成回灌后的高度 → `npx vitest run src/components/Sheet.test.tsx` → `expected the element to have attribute: data-sheet-h="333" / Received: data-sheet-h="233"`。
2. **接线**（删掉哪一行、哪条测试红）：
   - `src/App.tsx:783` 的 `onDragHeight={setDragDrawerH}` → 删掉 → `src/integration/layout.test.tsx:100` 红（M7）；
   - `src/lib/layout.ts:130` 的 `bodyH - (dragH ?? drawerH)` → 改回 `bodyH - drawerH` → `src/lib/layout.test.ts:61` 红（M2）；
   - `src/App.tsx:776` 的 `top: layout.stageRestH` → 改用 `layout.stageH` → `src/integration/layout.test.tsx:100` 红（M8）；
   - `src/components/Stage.tsx:149` 的 `|| props.view === "inside"` → 删掉 → `src/components/Stage.test.tsx:87` 红（M4）。
3. **用例名 vs 断言**：10 条新增/改用例逐个核过，名字里的动词都有对应断言，无「名字说 A、断言只查 B」。两个疑点已处理：`src/components/Sheet.test.tsx:50` 名字里的「只位移不换高度」由 `height: 533px` 与 `transform` 两条断言兜住；`src/components/Stage.test.tsx:95` 名字里的「块框不动」不只查颜色，还查 1px 线宽。
4. **测试的价值**：每条都能说出「它坏了用户会看到什么」——文案（读到旧句/别的句子）、段内框（只看到块框）、选中红（选中的是蓝框）、拖动（图片区不跟手 / 抽屉飞走 / 面板跳走）。夹具只有 2 行 1 段，没有堆同类数据；`Stage.test.tsx` 的三种状态各用一份独立数据，删掉任一状态仍会红。
5. **注释 vs 事实**：本支写进代码与文档的每个数字都核过——533.33 = 800 × 2/3、218.67 = 752 − 533.33、433 = 533.33 − 100、333 = 533.33 − 200、319 = 752 − 433、`249/269/279` = round(752 − (533.33 − 30/50/60))、`a23ebe26…` = 改完样张后 `Get-FileHash` 的实测值；`spec.md` 的 110 / 111 / 177 / 449 / 451 行都回文件核过。`Sheet` 旧注释「下拉只位移抽屉，底层布局不动」已随实现改写（§2.1 第 5 行）。
6. **静默路径**：本支全是布局与渲染路径——没有请求、没有错误分支，不会抛，也没有需要提示语的地方；失败时的「提示」就是视觉本身（图片区不跟手）。两个真实的静默点：导入面板高量不到（0）时 `basePad` 按 0 算、面板 `top` 仍是 `stageRestH`，布局不塌；拖动回调没接上时用户看到的就是「图片区不跟」，不会报错。**另有一处形态后果**：面板被取景区盖住后，结果态里用户看不到「重新识别此图片 / 拍照」——这是用户 17:3x 裁定的形态（面板留原位、被盖住），不是本支引入的缺陷。
7. **最薄弱的一处**（两个，如实写）：
   - ① 松手 **≤ 60** 时抽屉是**瞬时**回位（改动前就这样：`applyDrag(0)` 清 `transform` 的那一帧 `transition` 还是 `none`），但取景区按 220ms 补间回位。实测松手后 30 / 90 / 150 / 230 ms：取景区底边 296.03 / 279.78 / 269.06 / 266.66，抽屉上沿全程 266.67（多出的部分被抽屉盖住，区域边界看不出来），而图片宽 149 → 139 → 133 → 132（静止 132）。也就是**松手后图片会缩一下**。消掉它有两条一行改法：取景区在松手那一帧也不补间（要先区分「收起」与「回弹」，否则会连 > 60 的收起动画一起吞掉），或让抽屉也补间（动了用户要求「保持现状」的那一条）。两条都没做，交审核/用户判。
   - ② 拖动的每一帧都走一次 React 状态：整棵 `App` 重算布局并重渲染结果列表。演示数据 14 行没问题；真机几百行时可能掉帧，本支没做优化（§1.7 第 3 条只要求位置对得上）。
8. **边界**：
   - reach-in：没把别的模块内部当自己的用——`Stage` 只多一个本地判断 `showsLines`，`Sheet` 只多一个可选回调，`computeLayout` 只多一个可选入参 + 一个出参，现有调用点都还能用。
   - 重构触发：无（不新建抽象、不动后端接口）。
   - 格式三件：无落盘格式变化（不涉及版本 / 双读 / 回退）。
   - **越界申报**：改了 `.docs/design/mobile-fixes/mock.html` 与 `DESIGN.lock`。§1.1.1 与 §1.3 写明「改设计件与锁不由 owner 做」；这次是用户 2026-12-13T17:5x「批准1px」之后由 lead 直接指派我改（只改块框 1.5px → 1px 这一个值、重算 hash、`approved_quote` 记两条原话），属用户裁定的修订，不是自作主张。`.docs/design/ui-design-spec/**` 一个字没动（§5.9 白名单也不放宽）。

### 2.6 顺带发现（不在本支修）

- `spec.md` 有三处现在与实现不符，按 §1.1.1「改它要用户同意」本支不动：第 110 行（「有版面区域时画区域框…无版面时画行框」——现在是段内两种都画）、第 111 行（「命中（该段有选中行或已展开）」里的「有选中行」已废）、第 177 行（「拖动只位移抽屉，底层布局不变；抽屉上沿先露出导入面板」——现在取景区跟到抽屉上沿、面板全程不动）。合并前要不要改、改哪几行，请 lead 报用户。
- `Sheet` 的松手回弹从来没走过 `sx` 里那句 `transform 220ms ease-out`（清 `transform` 时 `transition` 仍是 `none`，见 §2.5 第 7 条 ①）。不是本支引入，没改。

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

第 3、4 条是**实视口实测**（浏览器里真触摸事件 + `getBoundingClientRect`），不是 jsdom 里的算式；jsdom 侧另有一条护栏（`src/integration/layout.test.tsx:100` 断言 `data-stage-h` 跟着走、`import-slot` 的 `top` 不变），两者分开记。

结果只许四种：**达成 / 未达成 / 没法验 / 不适用**。
没法验写清缺什么前提（网络、端口、设备、系统时间）；不适用写清哪条需求被用户撤了。
「跑过了」「应该没问题」不算实测——要命令、要最后一行输出、要截图路径。

---

## §3 审查意见（审核者 reviewer-mobile@2026-12-13T18:17+08:00）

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
文档：.docs/tasks/mobile-fixes.md §0–§5
```
