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
  /** 竖屏结果态当前档位的抽屉静止高（2/3 档或下档）；非抽屉形态为 0，拖动中不变 */
  drawerH: number;
  /** 下档静止高 = min(drawerMaxH, max(内容高/3, 导入面板实测高))；非抽屉形态为 0 */
  drawerMinH: number;
  /** 2/3 档（默认）静止高 = 内容高 × 2/3；非抽屉形态为 0 */
  drawerMaxH: number;
  /** 竖屏结果态的图片区高：跟着实时抽屉高走，封顶在「内容区 − 导入面板高」 */
  stageH: number;
  /** 竖屏选择器 / 识别中态图片区高 = body − 导入面板实测高；它同时是结果态的封顶点 */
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

/** 竖屏结果抽屉的停靠档位：low = 下档（退到刚好盖住导入面板），high = 2/3 档（默认） */
export type DrawerDetent = "low" | "high";
/** 关闭阈值 = 内容区高 × 这个比例（用户 2026-12-16T13:4x 拍板 15%） */
export const DRAWER_CLOSE_RATIO = 0.15;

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
   * 只作用在取景区高上：给了就按它算，于是取景区底边贴住抽屉上沿；不给仍按内容高 × 2/3。
   * 取景区高另有封顶（见 {@link Layout.pickerStageH}）：抽屉比导入面板矮时停在封顶点，
   * 由用户 2026-12-13T20:5x 的式子 min(内容区 − 选图区, 内容区 − 抽屉) 决定。
   * 抽屉本身的高度（{@link Layout.drawerH}）不受它影响。
   */
  dragDrawerH?: number;
  /** 当前停靠档位；缺省 high（结果出现时的 2/3 档） */
  drawerDetent?: DrawerDetent;
};

/**
 * 算一次布局。
 *
 * 竖屏结果态的四块（设计稿 §5.4 的式子，基数改成内容高）：
 * 抽屉高 = 当前档位（缺省 2/3 内容高；下档退到导入面板顶边）；
 * 图片区高 = min(body − 实时抽屉高, body − 导入面板高)。
 * 于是抽屉比导入面板高时图片区底边贴住抽屉上沿，抽屉更矮时停在封顶点、把选图区让出来
 * （用户 2026-12-13T20:5x 的原话式子）。选图区贴不贴底由 App 的弹性垫层决定，这里不参与。
 *
 * 拖动中只换取景区高：{@link LayoutInput.dragDrawerH} 有值时底边跟着抽屉上沿，但不超过封顶点。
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
  const importMaxH = (contentH * 2) / 3;
  const drawer = mode === "drawer";
  // 上档 2/3 内容高；下档退到刚好盖住导入面板——面板比 1/3 内容高时以面板顶边为准
  const drawerMaxH = drawer ? importMaxH : 0;
  const drawerMinH = drawer ? Math.min(drawerMaxH, Math.max(contentH / 3, importPanelH)) : 0;
  const drawerH = input.drawerDetent === "low" ? drawerMinH : drawerMaxH;
  // 拖动中的抽屉高夹在 [0, bodyH]：拖到比内容区还高时取景区变 0，不能变负
  const dragH = input.dragDrawerH == null ? null : Math.min(Math.max(0, input.dragDrawerH), bodyH);
  // 选择器 / 识别中态的图片区高，同时是结果态的封顶点
  const pickerStageH = Math.max(0, bodyH - importPanelH);
  // 结果态：底边跟抽屉上沿走，但封顶在「内容区 − 导入面板」——再往下拖就露出选图区
  const stageH = drawer ? Math.min(Math.max(0, bodyH - (dragH ?? drawerH)), pickerStageH) : bodyH;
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
    drawerMinH,
    drawerMaxH,
    stageH,
    pickerStageH,
    importMaxH,
    insets: { top: insetsTop, bottom: insetsBottom, left: insetsLeft, right: insetsRight },
  };
}

/** 松手后的落点：关闭，或停到某一档 */
export type DrawerRelease = "close" | DrawerDetent;

/**
 * 松手时按实时抽屉高算落点。
 *
 * 实时高低于关闭阈值（内容区高 × {@link DRAWER_CLOSE_RATIO}）就关闭；
 * 否则在低、高两档里取最近的一档，正好并列时取更高的 2/3 档。
 *
 * @param input 实时高、两档静止高、内容区高
 * @returns "close" 或停靠档位
 */
export function resolveDrawerRelease(input: { liveHeight: number; low: number; high: number; contentH: number }): DrawerRelease {
  if (input.liveHeight < input.contentH * DRAWER_CLOSE_RATIO) return "close";
  const mid = (input.low + input.high) / 2;
  return input.liveHeight < mid ? "low" : "high";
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