import { describe, expect, it } from "vitest";
import { DRAWER_CLOSE_RATIO, MIN_BODY, TOP_BAR_LANDSCAPE, TOP_BAR_PORTRAIT, computeLayout, readLayoutEnv, resolveDrawerRelease } from "./layout";

/** 造一份竖屏 Android 环境；视口高是整屏（edge-to-edge），系统栏高度另由 insets 传入 */
const portrait = (over: Partial<Parameters<typeof computeLayout>[0]> = {}) => ({
  width: 360,
  height: 800,
  android: true,
  landscape: false,
  ...over,
});

describe("computeLayout 形态判定", () => {
  it("Android 竖屏用抽屉", () => {
    expect(computeLayout(portrait()).mode).toBe("drawer");
  });

  it("Android 横屏用分栏", () => {
    expect(computeLayout(portrait({ width: 800, height: 360, landscape: true })).mode).toBe("panes");
  });

  it("桌面用分栏，与窗口宽窄无关", () => {
    expect(computeLayout(portrait({ android: false, width: 1280, height: 800 })).mode).toBe("panes");
    expect(computeLayout(portrait({ android: false, width: 400, height: 800 })).mode).toBe("panes");
  });
});

describe("computeLayout 竖屏算式（设计稿 §5.4 + S1 顶栏）", () => {
  it("没有系统栏时（桌面 / 浏览器）：内容高 = 视口高，顶栏只有内容高", () => {
    const l = computeLayout(portrait());
    expect(l.topBarContentH).toBe(TOP_BAR_PORTRAIT);
    expect(l.topBarContentH).toBe(48);
    expect(l.topBarH).toBe(48);
    expect(l.contentH).toBe(800);
    expect(l.bodyH).toBe(800 - 48);
    expect(l.drawerH).toBeCloseTo(533.33, 1);
    expect(l.stageH).toBeCloseTo(800 - 48 - 533.33, 1);
  });

  it("真机 360×800、系统栏 24 / 48：内容高 728，顶栏 72，抽屉 485.33，取景区 194.67", () => {
    const l = computeLayout(portrait(), { insets: { top: 24, bottom: 48, left: 0, right: 0 } });
    expect(l.contentH).toBe(728);
    expect(l.topBarH).toBe(72);
    expect(l.topBarContentH).toBe(48);
    expect(l.bodyH).toBe(728 - 48);
    expect(l.drawerH).toBeCloseTo(485.33, 1);
    expect(l.stageH).toBeCloseTo(728 - 48 - 485.33, 1);
    expect(l.stageH).toBeCloseTo(194.67, 1);
  });

  it("横屏顶栏内容高 40：800×360 真机（24 / 48）顶栏 64，内容区被 320 的下限顶住", () => {
    const l = computeLayout(portrait({ width: 800, height: 360, landscape: true }), { insets: { top: 24, bottom: 48, left: 0, right: 0 } });
    expect(l.topBarContentH).toBe(TOP_BAR_LANDSCAPE);
    expect(l.topBarH).toBe(64);
    // 360 − 24 − 48 = 288 < MIN_BODY(320)，按 §5.4 的下限取 320（矮屏靠滚动，不再塌成负数）
    expect(l.contentH).toBe(320);
    expect(l.bodyH).toBe(320 - 40);
    expect(l.drawerH).toBe(0);
  });

  it("拖动中：取景区底边跟抽屉上沿走，抽屉自己不换高", () => {
    const rest = computeLayout(portrait(), { importPanelH: 100 });
    const dragged = computeLayout(portrait(), { importPanelH: 100, dragDrawerH: 433 });
    // 静止高仍是内容高 × 2/3，拖动不改它
    expect(dragged.drawerH).toBeCloseTo(rest.drawerH, 5);
    // 取景区底边 = 抽屉上沿：752 − 433
    expect(dragged.stageH).toBeCloseTo(319, 5);
  });

  it("抽屉拖到比导入面板还矮时封顶在「内容区 − 导入面板」：图片区不再跟着变大", () => {
    const capped = computeLayout(portrait(), { importPanelH: 100, dragDrawerH: 50 });
    expect(capped.stageH).toBeCloseTo(752 - 100, 5);
    // 再往下一格（抽屉归零）也是同一个值，不会长到整屏
    expect(computeLayout(portrait(), { importPanelH: 100, dragDrawerH: 0 }).stageH).toBeCloseTo(652, 5);
    // 恰好相等时仍贴边（边界）
    expect(computeLayout(portrait(), { importPanelH: 100, dragDrawerH: 100 }).stageH).toBeCloseTo(652, 5);
  });

  it("拖动高越界（拖过整块内容区）时夹在 [0, bodyH]：取景区不会变负", () => {
    expect(computeLayout(portrait(), { dragDrawerH: -80 }).stageH).toBe(752);
    expect(computeLayout(portrait(), { dragDrawerH: 9999 }).stageH).toBe(0);
  });

  it("导入面板是内容撑开的：面板高进算式，取景区与底层垫高跟着变", () => {
    const l = computeLayout(portrait(), { importPanelH: 367, insets: { top: 24, bottom: 48, left: 0, right: 0 } });
    expect(l.pickerStageH).toBe(728 - 48 - 367);
    expect(l.importMaxH).toBeCloseTo((728 * 2) / 3, 1);
  });

  it("量不到面板高（如还没渲染）时按 0 算，不会算成负数", () => {
    const l = computeLayout(portrait());
    expect(l.pickerStageH).toBe(800 - 48);
  });

  it("面板高超过内容区时被夹住，取景区不小于 0", () => {
    const l = computeLayout(portrait(), { importPanelH: 5000 });
    expect(l.pickerStageH).toBe(0);
    // 封顶值也是 0：图片区跟着长不出去（矮屏极端边界）
    expect(computeLayout(portrait(), { importPanelH: 5000, dragDrawerH: 10 }).stageH).toBe(0);
  });

  it("insets 不合理（比半屏还大）时整组不采信，退回没有系统栏", () => {
    const l = computeLayout(portrait(), { insets: { top: 900, bottom: 900, left: 0, right: 0 } });
    expect(l.topBarH).toBe(48);
    expect(l.contentH).toBe(800);
    expect(l.bodyH).toBe(800 - 48);
  });

  it("insets 恰好等于半屏时不采信（边界：>= 一半即降级）", () => {
    const l = computeLayout(portrait(), { insets: { top: 200, bottom: 200, left: 0, right: 0 } });
    expect(l.topBarH).toBe(48);
    expect(l.contentH).toBe(800);
  });

  it("侧边系统栏（横屏三键导航在右侧）：内容宽减掉右侧，右栏按内容宽算", () => {
    const l = computeLayout(portrait({ width: 800, height: 360, landscape: true }), {
      insets: { top: 24, bottom: 0, left: 0, right: 48 },
    });
    expect(l.contentW).toBe(800 - 48);
    expect(l.sideW).toBe(320);
  });

  it("左右 insets 超过半屏时同样整组不采信", () => {
    const l = computeLayout(portrait(), { insets: { top: 0, bottom: 0, left: 500, right: 500 } });
    expect(l.contentW).toBe(360);
  });

  it("矮窗：内容区有下限，不会算成负数", () => {
    expect(computeLayout(portrait({ height: 200 })).contentH).toBe(MIN_BODY);
  });

  it("矮屏抽屉跟着内容高缩，不再有固定面板高的兜底", () => {
    const short = computeLayout(portrait({ height: 400 }));
    expect(short.contentH).toBe(400);
    expect(short.drawerH).toBeCloseTo(266.67, 1);
  });

  it("下档退到刚好盖住导入面板（面板比 1/3 内容高时取面板高），并且不超过 2/3 档", () => {
    const high = computeLayout(portrait(), { importPanelH: 368.81 });
    expect(high.drawerMaxH).toBeCloseTo(533.33, 1);
    expect(high.drawerMinH).toBeCloseTo(368.81, 1);
    expect(high.drawerH).toBeCloseTo(533.33, 1);
    const low = computeLayout(portrait(), { importPanelH: 368.81, drawerDetent: "low" });
    expect(low.drawerH).toBeCloseTo(368.81, 1);
    expect(low.stageH).toBeCloseTo(383.19, 1);
    // 抽屉顶边 = 图片区底边：下档刚好把导入面板整块盖住
    expect(low.stageH + low.drawerH).toBeCloseTo(low.bodyH, 5);
  });

  it("面板矮于 1/3 内容高时下档就是 1/3 内容高；面板把下档顶到 2/3 时两档重合", () => {
    const smallPanel = computeLayout(portrait(), { importPanelH: 100, drawerDetent: "low" });
    expect(smallPanel.drawerMinH).toBeCloseTo(800 / 3, 5);
    expect(smallPanel.stageH).toBeCloseTo(752 - 800 / 3, 5);
    const hugePanel = computeLayout(portrait(), { importPanelH: 5000 });
    expect(hugePanel.drawerMinH).toBeCloseTo(hugePanel.drawerMaxH, 5);
  });
});

describe("computeLayout 分栏算式（设计稿 §1.2）", () => {
  it("右栏 = clamp(40μ, 40%, 70μ)：窄窗取下限 320", () => {
    expect(computeLayout(portrait({ width: 800, height: 360, landscape: true })).sideW).toBe(320);
  });

  it("桌面 1280 取 40% = 512", () => {
    expect(computeLayout(portrait({ android: false, width: 1280, height: 800 })).sideW).toBe(512);
  });

  it("超宽窗口取上限 560", () => {
    expect(computeLayout(portrait({ android: false, width: 1920, height: 1080 })).sideW).toBe(560);
  });

  it("分栏形态没有抽屉与垫高", () => {
    const l = computeLayout(portrait({ width: 1280, height: 800, android: false }), { importPanelH: 300 });
    expect(l.drawerH).toBe(0);
    expect(l.stageH).toBe(l.bodyH);
  });
});

describe("resolveDrawerRelease（松手落点）", () => {
  const low = 368.81;
  const high = 533.33;
  const contentH = 800;
  const at = (liveHeight: number) => resolveDrawerRelease({ liveHeight, low, high, contentH });
  const threshold = 120; // 内容区高 800 × 15%

  it("关闭阈值 = 内容区高的 15%（360×800 = 120）：低于才关闭，正好在阈值上不关", () => {
    expect(DRAWER_CLOSE_RATIO).toBe(0.15);
    expect(at(threshold - 0.01)).toBe("close");
    expect(at(threshold + 0.01)).toBe("low");
  });

  it("不关闭时取最近一档；并列（两档中点 451.07）取更高的 2/3 档", () => {
    const mid = (low + high) / 2;
    expect(at(mid - 0.01)).toBe("low");
    expect(at(mid)).toBe("high");
    expect(at(233.33)).toBe("low");
    expect(at(473.33)).toBe("high");
  });

  it("阈值跟着内容区高缩放：内容区高 400 时阈值 60", () => {
    const small = (liveHeight: number) => resolveDrawerRelease({ liveHeight, low: 150, high: 266.67, contentH: 400 });
    expect(small(59.9)).toBe("close");
    expect(small(60.1)).not.toBe("close");
  });
});

describe("readLayoutEnv", () => {
  it("按 UA 认 Android、按宽高认横屏", () => {
    const env = readLayoutEnv({ width: 800, height: 360, userAgent: "Mozilla/5.0 (Linux; Android 9; Pixel)" });
    expect(env).toEqual({ width: 800, height: 360, android: true, landscape: true });
  });

  it("桌面 UA 不算 Android，宽高比照样判横竖", () => {
    const wide = readLayoutEnv({ width: 1280, height: 800, userAgent: "Mozilla/5.0 (Windows NT 10.0)" });
    expect(wide.android).toBe(false);
    expect(wide.landscape).toBe(true);
    const tall = readLayoutEnv({ width: 800, height: 1200, userAgent: "Mozilla/5.0 (Windows NT 10.0)" });
    expect(tall.landscape).toBe(false);
  });
});