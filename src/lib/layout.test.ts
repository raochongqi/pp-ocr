import { describe, expect, it } from "vitest";
import { MIN_BODY, TOP_BAR, computeLayout, readLayoutEnv } from "./layout";

/** 造一份竖屏 Android 环境；安全区默认 0（旧内核读不到 env 时就是这个样子） */
const portrait = (over: Partial<Parameters<typeof computeLayout>[0]> = {}) => ({
  width: 360,
  height: 800,
  android: true,
  landscape: false,
  safeTop: 0,
  safeBottom: 0,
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

describe("computeLayout 竖屏算式（设计稿 §5.4）", () => {
  it("没有安全区时回到设计件的数字：抽屉 2H/3、取景区 H/3 − 顶栏", () => {
    const l = computeLayout(portrait());
    expect(l.topBarH).toBe(TOP_BAR);
    expect(l.contentH).toBe(800);
    expect(l.bodyH).toBe(800 - TOP_BAR);
    expect(l.drawerH).toBeCloseTo(533.33, 1);
    expect(l.stageH).toBeCloseTo(800 - TOP_BAR - 533.33, 1);
    expect(l.stageH + l.drawerH).toBeCloseTo(800 - TOP_BAR, 1);
  });

  it("三等分的基数是扣掉上下安全区之后的内容高（用户 2026-12-12 裁决）", () => {
    const l = computeLayout(portrait({ safeTop: 24, safeBottom: 48 }));
    expect(l.contentH).toBe(728);
    expect(l.topBarH).toBe(TOP_BAR + 24);
    expect(l.bodyH).toBe(728 - TOP_BAR);
    expect(l.drawerH).toBeCloseTo(485.33, 1);
    expect(l.stageH).toBeCloseTo(728 - TOP_BAR - 485.33, 1);
  });

  it("安全区高度是运行时读出来的，不是常量：换一组安全区，尺寸跟着变", () => {
    const gesture = computeLayout(portrait({ safeTop: 28, safeBottom: 20 }));
    const threeKeys = computeLayout(portrait({ safeTop: 24, safeBottom: 48 }));
    expect(gesture.contentH).toBe(752);
    expect(threeKeys.contentH).toBe(728);
    expect(gesture.drawerH).not.toBeCloseTo(threeKeys.drawerH, 1);
  });

  it("导入面板是内容撑开的：面板高进算式，取景区与底层垫高跟着变", () => {
    const l = computeLayout(portrait({ safeTop: 24, safeBottom: 48 }), { importPanelH: 367 });
    expect(l.pickerStageH).toBe(728 - TOP_BAR - 367);
    expect(l.basePad).toBeCloseTo(485.33 - 367, 1);
  });

  it("量不到面板高（如还没渲染）时按 0 算，不会算成负数", () => {
    const l = computeLayout(portrait());
    expect(l.pickerStageH).toBe(800 - TOP_BAR);
    expect(l.basePad).toBeCloseTo(533.33, 1);
  });

  it("面板高超过内容区时被夹住，取景区不小于 0", () => {
    const l = computeLayout(portrait(), { importPanelH: 5000 });
    expect(l.pickerStageH).toBe(0);
    expect(l.basePad).toBe(0);
  });

  it("矮窗：内容区有下限，不会算成负数", () => {
    expect(computeLayout(portrait({ height: 200 })).contentH).toBe(MIN_BODY);
  });

  it("矮屏抽屉跟着内容高缩，不再有固定面板高的兜底", () => {
    const short = computeLayout(portrait({ height: 400 }));
    expect(short.contentH).toBe(400);
    expect(short.drawerH).toBeCloseTo(266.67, 1);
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
    const l = computeLayout(portrait({ width: 1280, height: 800, android: false, safeTop: 24, safeBottom: 48 }), { importPanelH: 300 });
    expect(l.drawerH).toBe(0);
    expect(l.basePad).toBe(0);
    expect(l.stageH).toBe(l.bodyH);
  });
});

describe("readLayoutEnv", () => {
  it("按 UA 认 Android、按宽高认横屏，安全区原样传", () => {
    const env = readLayoutEnv({
      width: 800,
      height: 360,
      userAgent: "Mozilla/5.0 (Linux; Android 9; Pixel)",
      safeTop: 24,
      safeBottom: 48,
    });
    expect(env).toEqual({ width: 800, height: 360, android: true, landscape: true, safeTop: 24, safeBottom: 48 });
  });

  it("桌面 UA 不算 Android，宽高比照样判横竖", () => {
    const wide = readLayoutEnv({ width: 1280, height: 800, userAgent: "Mozilla/5.0 (Windows NT 10.0)", safeTop: 0, safeBottom: 0 });
    expect(wide.android).toBe(false);
    expect(wide.landscape).toBe(true);
    const tall = readLayoutEnv({ width: 800, height: 1200, userAgent: "Mozilla/5.0 (Windows NT 10.0)", safeTop: 0, safeBottom: 0 });
    expect(tall.landscape).toBe(false);
  });
});