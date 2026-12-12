/**
 * 三形态的尺寸算式（设计稿 §0.4 / §1.1 / §1.2 / §5.4）。
 *
 * 组件只管摆，不再自己算数字：所有「几分之几 H」「clamp(40μ, 40%, 70μ)」
 * 这类式子的唯一住处在 {@link computeLayout}。
 */

/** 形态：Android 竖屏用底部抽屉，其余用左右分栏 */
export type LayoutMode = "drawer" | "panes";

/** 算尺寸需要的环境事实 */
export type LayoutEnv = {
  /** 视口宽（CSS px） */
  width: number;
  /** 视口高（CSS px） */
  height: number;
  /** 是否 Android（形态与导入入口都看它） */
  android: boolean;
  /** 是否横屏 */
  landscape: boolean;
  /** 上安全区（状态栏让位） */
  safeTop: number;
  /** 下安全区（导航栏让位） */
  safeBottom: number;
};

/** 布局结果：组件只读这里 */
export type Layout = {
  mode: LayoutMode;
  /** 顶栏高（含上安全区） */
  topBarH: number;
  /** 顶栏以下的内容区高，下限 320 */
  bodyH: number;
  /** 右栏宽；抽屉形态为 0 */
  sideW: number;
  /** 竖屏导入面板高 */
  importH: number;
  /** 竖屏结果态抽屉高；非结果态由组件传 0 */
  drawerH: number;
  /** 竖屏结果态取景区高 */
  stageH: number;
  /** 竖屏结果态底层垫高 = 抽屉高 − 导入面板高 */
  basePad: number;
  /** 竖屏选择器 / 识别中态取景区高 */
  pickerStageH: number;
  /** 下安全区（页脚与抽屉让位） */
  safeBottom: number;
};

/** 顶栏高：三种形态共用同一条控制条（设计稿 §5.9 第 1 条） */
export const TOP_BAR = 54;
/** 竖屏导入面板高：四个入口行 + 一行提示（设计稿 §5.9 第 2 条） */
export const IMPORT_H = 300;
/** 内容区高下限，避免矮窗把容器算成负数（设计稿 §5.4） */
export const MIN_BODY = 320;
/** 基准单位 μ = MUI theme.spacing(1)（设计稿 §0.2） */
export const MU = 8;
/** 取不到 env() 时 Android 顶栏的兜底高度（设计稿 §5.9） */
export const SAFE_TOP_FALLBACK = 24;
/** 取不到 env() 时 Android 三键导航的兜底高度（设计稿 §5.9） */
export const SAFE_BOTTOM_FALLBACK = 48;

/**
 * 算一次布局。
 *
 * 竖屏结果态的四块是一条式子（设计稿 §5.4）：抽屉高 = max(2H/3, 导入面板高)，
 * 取景区高 = body − 抽屉高，basePad = 抽屉高 − 导入面板高；于是导入面板顶边
 * 恒等于抽屉顶边，静止时被抽屉完全盖住。
 *
 * @param env 视口与平台事实
 * @returns 各块尺寸与形态
 */
export function computeLayout(env: LayoutEnv): Layout {
  const mode: LayoutMode = env.android && !env.landscape ? "drawer" : "panes";
  const topBarH = TOP_BAR + Math.max(0, env.safeTop);
  const bodyH = Math.max(MIN_BODY, env.height - topBarH);
  const pickerStageH = Math.max(0, bodyH - IMPORT_H);

  const drawer = mode === "drawer";
  const drawerH = drawer ? Math.max((env.height * 2) / 3, IMPORT_H) : 0;
  const stageH = drawer ? Math.max(0, bodyH - drawerH) : bodyH;
  const basePad = drawer ? Math.max(0, drawerH - IMPORT_H) : 0;
  const sideW = Math.round(Math.min(MU * 70, Math.max(MU * 40, env.width * 0.4)));

  return {
    mode,
    topBarH,
    bodyH,
    sideW,
    importH: IMPORT_H,
    drawerH,
    stageH,
    basePad,
    pickerStageH,
    safeBottom: Math.max(0, env.safeBottom),
  };
}

/**
 * 从视口与 UA 推断布局环境。
 *
 * @param input 视口尺寸、UA、安全区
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
