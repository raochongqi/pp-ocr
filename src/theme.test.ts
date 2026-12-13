import { describe, expect, it } from "vitest";
import { contrastRatio } from "./test/contrast";
import { createAppTheme, darkPalette } from "./theme";

describe("createAppTheme", () => {
  it("两套模式各自生成原生的浅色 / 深色调色板", () => {
    const light = createAppTheme("light");
    const dark = createAppTheme("dark");
    expect(light.palette.mode).toBe("light");
    expect(dark.palette.mode).toBe("dark");
    expect(light.palette.background.default).not.toBe(dark.palette.background.default);
  });

  it("基准单位 μ 就是 MUI 的 spacing(1) = 8", () => {
    expect(createAppTheme("light").spacing(1)).toBe("8px");
  });

  it("不生成 CSS 变量主题（Chrome 69 前提）", () => {
    const theme = createAppTheme("dark") as unknown as Record<string, unknown>;
    expect(theme.vars).toBeUndefined();
    expect(theme.colorSchemes).toBeUndefined();
  });
});

describe("夜间配色（用户 2026-12-13T21:0x 拍板 P2）", () => {
  it("正文对面板底 8.09:1：既比原来的 18.73 低，又高于 AAA 的 7:1", () => {
    const dark = createAppTheme("dark");
    expect(contrastRatio(dark.palette.text.primary, dark.palette.background.paper)).toBe(8.09);
  });

  it("次要文字 5.39:1，且低于正文（层次回来了）", () => {
    const dark = createAppTheme("dark");
    const secondary = contrastRatio(dark.palette.text.secondary, dark.palette.background.paper);
    expect(secondary).toBe(5.39);
    expect(secondary).toBeLessThan(contrastRatio(dark.palette.text.primary, dark.palette.background.paper));
  });

  it("页面底与面板底分开取色（#1b1b1b / #2b2b2b），面板对页面 1.22:1，浮得起来", () => {
    const dark = createAppTheme("dark");
    expect(dark.palette.background.default).toBe("#1b1b1b");
    expect(dark.palette.background.paper).toBe("#2b2b2b");
    expect(contrastRatio(dark.palette.background.paper, dark.palette.background.default)).toBe(1.22);
  });

  it("主色压到 #86b9dd，对面板底 6.74:1（高于正文可读下限 4.5）", () => {
    const dark = createAppTheme("dark");
    expect(dark.palette.primary.main).toBe("#86b9dd");
    expect(contrastRatio(dark.palette.primary.main, dark.palette.background.paper)).toBe(6.74);
  });

  it("浅色调色板逐值未动（用户只要求改夜间）", () => {
    const light = createAppTheme("light");
    expect(light.palette.background.default).toBe("#fff");
    expect(light.palette.background.paper).toBe("#fff");
    expect(light.palette.primary.main).toBe("#1976d2");
    expect(light.palette.text.primary).toBe("rgba(0, 0, 0, 0.87)");
    expect(light.palette.text.secondary).toBe("rgba(0, 0, 0, 0.6)");
  });

  it("darkPalette() 是夜间配色的唯一取值来源（拍板值原文）", () => {
    expect(darkPalette()).toEqual({
      background: { default: "#1b1b1b", paper: "#2b2b2b" },
      text: { primary: "rgba(255, 255, 255, 0.72)", secondary: "rgba(255, 255, 255, 0.55)" },
      divider: "rgba(255, 255, 255, 0.10)",
      primary: { main: "#86b9dd" },
      action: { selected: "rgba(255, 255, 255, 0.14)" },
    });
  });
});
