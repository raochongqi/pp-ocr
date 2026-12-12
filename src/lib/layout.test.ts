import { describe, expect, it } from "vitest";
import { MIN_BODY, TOP_BAR, computeLayout, readLayoutEnv } from "./layout";

/** 造一份竖屏 Android 环境；视口高就是内容高（系统栏已由系统让位） */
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

describe("computeLayout 竖屏算式（设计稿 §5.4）", () => {
  it("视口 800：抽屉 2H/3、取景区 H/3 − 顶栏 64", () => {
    const l = computeLayout(portrait());
    expect(l.topBarH).toBe(64);
    expect(TOP_BAR).toBe(64);
    expect(l.contentH).toBe(800);
    expect(l.bodyH).toBe(800 - 64);
    expect(l.drawerH).toBeCloseTo(533.33, 1);
    expect(l.stageH).toBeCloseTo(800 / 3 - 64, 1);
    expect(l.stageH + l.drawerH).toBeCloseTo(800 - 64, 1);
  });

  it("真机让位后视口 728：抽屉 485.33、取景区 178.67（顶栏 64 算在 1/3 里）", () => {
    const l = computeLayout(portrait({ height: 728 }));
    expect(l.contentH).toBe(728);
    expect(l.topBarH).toBe(64);
    expect(l.drawerH).toBeCloseTo(485.33, 1);
    expect(l.stageH).toBeCloseTo(728 / 3 - 64, 1);
    expect(l.stageH).toBeCloseTo(178.67, 1);
  });

  it("导入面板是内容撑开的：面板高进算式，取景区与底层垫高跟着变", () => {
    const l = computeLayout(portrait({ height: 728 }), { importPanelH: 367 });
    expect(l.pickerStageH).toBe(728 - 64 - 367);
    expect(l.basePad).toBeCloseTo(485.33 - 367, 1);
    expect(l.importMaxH).toBeCloseTo((728 * 2) / 3, 1);
  });

  it("量不到面板高（如还没渲染）时按 0 算，不会算成负数", () => {
    const l = computeLayout(portrait());
    expect(l.pickerStageH).toBe(800 - 64);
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
    const l = computeLayout(portrait({ width: 1280, height: 800, android: false }), { importPanelH: 300 });
    expect(l.drawerH).toBe(0);
    expect(l.basePad).toBe(0);
    expect(l.stageH).toBe(l.bodyH);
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
