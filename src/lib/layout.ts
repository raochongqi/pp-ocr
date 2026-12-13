/**
 * 三形态的尺寸算式（设计稿 §0.4 / §1.1 / §1.2 / §5.4）。
 *
 * 组件只管摆，不再自己算数字：所有「几分之几 H」「clamp(40μ, 40%, 70μ)」
 * 这类式子的唯一住处在 {@link computeLayout}。
 *
 * 系统栏由原生上报（`system_insets`，四边 CSS px），前端不读 `env()`、不写任何 inset 常量；
 * 上报值越界（单位错 / 读数异常）时整组不采信，宁可顶栏被压也不让整页塌。
 */

/** 形态：Android 竖屏用底部抽屉，其余用左右分栏 */
export type LayoutMode = "drawer" | "panes";

/** 算尺寸需要的环境事实 */
export type LayoutEnv = {
  /** 视口宽（CSS px） */
  width: number;
  /** 视口高（CSS px，整屏）；内容区高由它减去 insets 的上/下得到 */
  height: number;
  /** 是否 Android（形态与导入入口都看它） */
  android: boolean;
  /** 是否横屏 */
  landscape: boolean;
};

/** 布局结果：组件只读这里 */
export type Layout = {
  mode: LayoutMode;
  /** 顶栏总高 = 系统栏上边距 + 内容高 */
  topBarH: number;
  /** 顶栏内容高（48 竖屏 / 40 横屏与桌面） */
  topBarContentH: number;
  /** 内容区高（三等分的基数） */
  contentH: number;
  /** 内容区宽 = 视口宽 − 左右系统栏 */
  contentW: number;
  /** 顶栏以下的内容区高 */
  bodyH: number;
  /** 右栏宽；抽屉形态为 0 */
  sideW: number;
  /** 竖屏结果态抽屉高 = 内容高 × 2/3；非结果态为 0，拖动中不变 */
  drawerH: number;
  /** 竖屏结果态取景区高；拖动中跟着抽屉上沿变 */
  stageH: number;
  /** 抽屉静止时的取景区高：结果态导入面板钉在这条底边上，拖动时不挪 */
  stageRestH: number;
  /** 竖屏结果态底层垫高 = 抽屉高 − 导入面板高 */
  basePad: number;
  /** 竖屏选择器 / 识别中态取景区高 = body − 导入面板实测高 */
  pickerStageH: number;
  /** 导入面板矮屏上限 = 内容区 2/3（超过就滚动） */
  importMaxH: number;
  /** 真正采信的 insets（越界时全 0）；容器的 padding 只能用它，不能直接用原生回包 */
  insets: { top: number; bottom: number; left: number; right: number };
};

/** 顶栏内容高（竖屏）：48（用户 2026-12-12 S1 裁决） */
export const TOP_BAR_PORTRAIT = 48;
/** 顶栏内容高（横屏 / 桌面）：40（同一条裁决） */
export const TOP_BAR_LANDSCAPE = 40;
/** 内容区高下限，避免矮窗把容器算成负数（设计稿 §5.4） */
export const MIN_BODY = 320;
/** 基准单位 μ = MUI theme.spacing(1)（设计稿 §0.2） */
export const MU = 8;

/** 组件量出来再喂进来的事实 */
export type LayoutInput = {
  /** 导入面板实测高；量不到（如还没渲染）按 0 算 */
  importPanelH?: number;
  /**
   * 系统栏压住内容的高度（CSS px）。
   *
   * 系统让位时是 0 / 0（Android ≤ 14）；Android 15 起被强制 edge-to-edge 时才有非 0 值
   * （用户 2026-12-12 裁决：值 > 0 才让位）。
   */
  insets?: { top: number; bottom: number; left: number; right: number };
  /**
   * 拖动中的抽屉当前高度（CSS px）。
   *
   * 只作用在取景区高上：给了就按它算，于是取景区底边恒等于抽屉上沿；不给仍按内容高 × 2/3。
   * 抽屉本身的高度（{@link Layout.drawerH}）、底层垫高与导入面板的位置都不受它影响。
   */
  dragDrawerH?: number;
};

/**
 * 算一次布局。
 *
 * 竖屏结果态的四块（设计稿 §5.4 的式子，基数改成内容高）：
 * 抽屉高 = 内容高 × 2/3；取景区高 = body − 抽屉高；
 * basePad = 抽屉高 − 导入面板高，于是导入面板顶边恒等于抽屉顶边。
 *
 * 拖动中只换取景区高：{@link LayoutInput.dragDrawerH} 有值时取景区底边跟着抽屉上沿，
 * 抽屉高与 basePad 仍按静止值算，于是导入面板在整个拖动过程中不动。
 *
 * 系统栏若没有让位（Android 15+ 强制 edge-to-edge），上边距由顶栏自己吸收（topBarH 里加），
 * 下边距由内容区让出（contentH 里减），两者都只在实测值 > 0 时生效。
 *
 * @param env 视口与平台事实
 * @param input 导入面板实测高、系统栏压住的高度、拖动中的抽屉高
 * @returns 各块尺寸与形态
 */
export function computeLayout(env: LayoutEnv, input: LayoutInput = {}): Layout {
  // 形态只看未减 insets 的视口宽高（insets 不该影响横竖判定）
  const mode: LayoutMode = env.android && !env.landscape ? "drawer" : "panes";
  // 系统栏高度只在「比半屏还小」时采信：单位写错（物理像素）或读数异常时整页会塌成一条，
  // 宁可顶栏被系统栏压住，也不能让内容区没有高度
  const rawTop = Math.max(0, input.insets?.top ?? 0);
  const rawBottom = Math.max(0, input.insets?.bottom ?? 0);
  const rawLeft = Math.max(0, input.insets?.left ?? 0);
  const rawRight = Math.max(0, input.insets?.right ?? 0);
  // 单位写错（物理像素）或读数异常时整组不采信：宁可顶栏被压，也不能整页塌
  const insetsSane = rawTop + rawBottom < env.height / 2 && rawLeft + rawRight < env.width / 2;
  const insetsTop = insetsSane ? rawTop : 0;
  const insetsBottom = insetsSane ? rawBottom : 0;
  const insetsLeft = insetsSane ? rawLeft : 0;
  const insetsRight = insetsSane ? rawRight : 0;
  const contentW = Math.max(0, env.width - insetsLeft - insetsRight);
  const contentH = Math.max(MIN_BODY, env.height - insetsTop - insetsBottom);
  // 顶栏内容高按方向取（S1 裁决），系统栏的高度由顶栏自己吸收
  const topBarContentH = env.landscape ? TOP_BAR_LANDSCAPE : TOP_BAR_PORTRAIT;
  const topBarH = insetsTop + topBarContentH;
  const bodyH = Math.max(0, contentH - topBarContentH);
  const importPanelH = Math.min(Math.max(0, input.importPanelH ?? 0), bodyH);
  const drawer = mode === "drawer";
  const drawerH = drawer ? (contentH * 2) / 3 : 0;
  // 拖动中的抽屉高夹在 [0, bodyH]：拖到比内容区还高时取景区变 0，不能变负
  const dragH = input.dragDrawerH == null ? null : Math.min(Math.max(0, input.dragDrawerH), bodyH);
  // 取景区底边跟着抽屉上沿走；静止时与 stageRestH 相同
  const stageH = drawer ? Math.max(0, bodyH - (dragH ?? drawerH)) : bodyH;
  // 导入面板钉在静止态那条底边上，抽屉怎么拖它都不动
  const stageRestH = drawer ? Math.max(0, bodyH - drawerH) : bodyH;
  const basePad = drawer ? Math.max(0, drawerH - importPanelH) : 0;
  const pickerStageH = Math.max(0, bodyH - importPanelH);
  const importMaxH = (contentH * 2) / 3;
  // 右栏宽按「让位之后的内容宽」算，侧边导航栏不该把它挤窄到放不下
  const sideW = Math.round(Math.min(MU * 70, Math.max(MU * 40, contentW * 0.4)));

  return {
    mode,
    topBarH,
    topBarContentH,
    contentH,
    contentW,
    bodyH,
    sideW,
    drawerH,
    stageH,
    stageRestH,
    basePad,
    pickerStageH,
    importMaxH,
    insets: { top: insetsTop, bottom: insetsBottom, left: insetsLeft, right: insetsRight },
  };
}

/**
 * 从视口与 UA 推断布局环境。
 *
 * @param input 视口尺寸与 UA（insets 由调用方另传，不在这里读）
 * @returns 可直接喂给 {@link computeLayout} 的事实
 */
export function readLayoutEnv(input: { width: number; height: number; userAgent: string }): LayoutEnv {
  return {
    width: input.width,
    height: input.height,
    android: /Android/i.test(input.userAgent),
    landscape: input.width > input.height,
  };
}