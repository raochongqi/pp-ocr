import { describe, expect, it } from "vitest";
import { resolveBack, type BackState } from "./back-priority";

/** 造一份界面事实，用例只改关心的字段 */
const state = (over: Partial<BackState> = {}): BackState => ({
  cameraOpen: false,
  settingsOpen: false,
  mode: "drawer",
  screen: "picker",
  tab: "import",
  ...over,
});

describe("返回键 / Esc 的优先级（用户 2026-12-12T15:18：两者同义）", () => {
  it("相机层开着：先关相机层，不管底下是结果还是选择器", () => {
    expect(resolveBack(state({ cameraOpen: true, screen: "result" }))).toBe("close-camera");
    expect(resolveBack(state({ cameraOpen: true, mode: "panes", tab: "result" }))).toBe("close-camera");
  });

  it("设置浮层开着：关浮层（相机层优先于它）", () => {
    expect(resolveBack(state({ settingsOpen: true }))).toBe("close-settings");
    expect(resolveBack(state({ cameraOpen: true, settingsOpen: true }))).toBe("close-camera");
  });

  it("竖屏结果态：回选择器；识别中也一样（与 Esc 的既有行为同义）", () => {
    expect(resolveBack(state({ screen: "result" }))).toBe("back-to-picker");
    expect(resolveBack(state({ screen: "running" }))).toBe("back-to-picker");
  });

  it("横屏 / 桌面：结果页签拨回「导入」，结果留着", () => {
    expect(resolveBack(state({ mode: "panes", screen: "result", tab: "result" }))).toBe("switch-to-import");
  });

  it("已经在导入页签、没有浮层：交还系统", () => {
    expect(resolveBack(state({ mode: "panes", tab: "import" }))).toBe("system");
    expect(resolveBack(state({ mode: "panes", screen: "result", tab: "import" }))).toBe("system");
  });

  it("竖屏选择器态、没有浮层：交还系统", () => {
    expect(resolveBack(state({ screen: "picker" }))).toBe("system");
  });
});
