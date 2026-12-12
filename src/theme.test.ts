import { describe, expect, it } from "vitest";
import { createAppTheme } from "./theme";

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
