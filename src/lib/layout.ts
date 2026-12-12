/**
 * 三形态的尺寸算式（设计稿 §0.4 / §1.1 / §1.2 / §5.4）。
 *
 * 组件只管摆，不再自己算数字：所有「几分之几 H」「clamp(40μ, 40%, 70μ)」
 * 这类式子的唯一住处在 {@link computeLayout}。
 *
 * 三等分的基数是「扣掉上下安全区之后的内容高」（用户 2026-12-12 裁决）：
 * 安全区一律运行时读 `env(safe-area-inset-*)`，读不到按 0 降级——不同设备
 * 手势导航 / 三键导航的高度不同，所以这里没有任何安全区常量。
 */

/** 形态：Android 竖屏用底部抽屉，其余用左右分栏 */
export type LayoutMode = "drawer" | "panes";

/** 算尺寸需要的环境事实（安全区由调用方在运行时读出来） */
export type LayoutEnv = {
  /** 视口宽（CSS px） */
  width: number;
  /** 视口高（CSS px） */
  height: number;
  /** 是否 Android（形态与导入入口都看它） */
  android: boolean;
  /** 是否横屏 */
  landscape: boolean;
  /** 上安全区（状态栏让位），运行时读 env() */
  safeTop: number;
  /** 下安全区（导航栏让位），运行时读 env() */
  safeBottom: number;
};

/** 布局结果：组件只读这里 */
export type Layout = {
  mode: LayoutMode;
  /** 顶栏高（含上安全区） */
  topBarH: number;
  /** 扣掉上下安全区之后的内容高（三等分的基数） */
  contentH: number;
  /** 顶栏以下的内容区高 */
  bodyH: number;
  /** 右栏宽；抽屉形态为 0 */
  sideW: number;
  /** 竖屏结果态抽屉高；非结果态由组件传 0 */
  drawerH: number;
  /** 竖屏结果态取景区高 */
  stageH: number;
  /** 竖屏结果态底层垫高 = 抽屉高 − 导入面板高 */
  basePad: number;
  /** 竖屏选择器 / 识别中态取景区高 = body − 导入面板实测高 */
  pickerStageH: number;
  /** 导入面板矮屏上限 = 内容区 2/3（超过就滚动） */
  importMaxH: number;
  /** 下安全区，页脚与抽屉让位用 */
  safeBottom: number;
};

/** 顶栏高：三种形态共用同一条控制条（设计稿 §5.9；用户 2026-12-12 定 64） */
export const TOP_BAR = 64;
/** 内容区高下限，避免矮窗把容器算成负数（设计稿 §5.4） */
export const MIN_BODY = 320;
/** 基准单位 μ = MUI theme.spacing(1)（设计稿 §0.2） */
export const MU = 8;

/** 导入面板实测高的入参：面板是内容撑开的，高度由组件量出来（用户 2026-12-12 裁决） */
export type LayoutInput = {
  /** 导入面板实测高；量不到（如还没渲染）按 0 算 */
  importPanelH?: number;
};

/**
 * 算一次布局。
 *
 * 竖屏结果态的四块（设计稿 §5.4 的式子，基数改成内容高）：
 * 抽屉高 = 内容高 × 2/3；取景区高 = body − 抽屉高；
 * basePad = 抽屉高 − 导入面板高，于是导入面板顶边恒等于抽屉顶边。
 *
 * @param env 视口与平台事实
 * @param input 导入面板实测高
 * @returns 各块尺寸与形态
 */
export function computeLayout(env: LayoutEnv, input: LayoutInput = {}): Layout {
  const mode: LayoutMode = env.android && !env.landscape ? "drawer" : "panes";
  const safeTop = Math.max(0, env.safeTop);
  const safeBottom = Math.max(0, env.safeBottom);
  const contentH = Math.max(MIN_BODY, env.height - safeTop - safeBottom);
  const topBarH = TOP_BAR + safeTop;
  const bodyH = Math.max(0, contentH - TOP_BAR);
  const importPanelH = Math.min(Math.max(0, input.importPanelH ?? 0), bodyH);
  const drawer = mode === "drawer";
  const drawerH = drawer ? (contentH * 2) / 3 : 0;
  const stageH = drawer ? Math.max(0, bodyH - drawerH) : bodyH;
  const basePad = drawer ? Math.max(0, drawerH - importPanelH) : 0;
  const pickerStageH = Math.max(0, bodyH - importPanelH);
  const importMaxH = (contentH * 2) / 3;
  const sideW = Math.round(Math.min(MU * 70, Math.max(MU * 40, env.width * 0.4)));

  return { mode, topBarH, contentH, bodyH, sideW, drawerH, stageH, basePad, pickerStageH, importMaxH, safeBottom };
}

/**
 * 从视口与 UA 推断布局环境。
 *
 * @param input 视口尺寸、UA、运行时读到的安全区
 * @returns 可直接喂给 {@link computeLayout} 的事实
 */
export function readLayoutEnv(input: {
  width: number;
  height: number;
  userAgent: string;
  safeTop: number;
  safeBottom: number;
}): LayoutEnv {
  return {
    width: input.width,
    height: input.height,
    android: /Android/i.test(input.userAgent),
    landscape: input.width > input.height,
    safeTop: input.safeTop,
    safeBottom: input.safeBottom,
  };
}