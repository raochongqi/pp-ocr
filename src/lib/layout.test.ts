import { describe, expect, it } from "vitest";
import { IMPORT_H, MIN_BODY, TOP_BAR, computeLayout, readLayoutEnv } from "./layout";

/** 造一份竖屏 Android 环境 */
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
  const l = computeLayout(portrait());

  it("顶栏 54，内容区 = H − 顶栏", () => {
    expect(l.topBarH).toBe(TOP_BAR);
    expect(l.bodyH).toBe(746);
  });

  it("抽屉 = H × 2/3，取景区 = body − 抽屉", () => {
    expect(l.drawerH).toBeCloseTo(533.33, 1);
    expect(l.stageH).toBeCloseTo(212.67, 1);
    expect(l.drawerH + l.stageH).toBeCloseTo(746, 1);
  });

  it("导入面板 300、底层垫高 = 抽屉 − 面板、选择器态取景区 = body − 面板", () => {
    expect(l.importH).toBe(IMPORT_H);
    expect(l.basePad).toBeCloseTo(233.33, 1);
    expect(l.pickerStageH).toBe(446);
  });

  it("矮窗（H < 450）抽屉取 max(2H/3, 面板高)", () => {
    const short = computeLayout(portrait({ height: 400 }));
    expect(short.drawerH).toBe(IMPORT_H);
    expect(short.basePad).toBe(0);
  });

  it("极矮窗内容区有下限，不会算成负数", () => {
    expect(computeLayout(portrait({ height: 200 })).bodyH).toBe(MIN_BODY);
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
    const l = computeLayout(portrait({ width: 1280, height: 800, android: false }));
    expect(l.drawerH).toBe(0);
    expect(l.basePad).toBe(0);
    expect(l.stageH).toBe(l.bodyH);
  });
});

describe("computeLayout 安全区", () => {
  it("上安全区加进顶栏高", () => {
    expect(computeLayout(portrait({ safeTop: 24 })).topBarH).toBe(TOP_BAR + 24);
  });

  it("下安全区原样传出，交给页脚与抽屉让位", () => {
    expect(computeLayout(portrait({ safeBottom: 48 })).safeBottom).toBe(48);
  });
});

describe("readLayoutEnv", () => {
  it("按 UA 认 Android、按宽高认横屏", () => {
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
