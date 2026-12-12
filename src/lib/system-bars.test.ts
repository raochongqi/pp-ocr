import { describe, expect, it } from "vitest";
import { colorToInt, isLightColor, systemBars } from "./system-bars";

describe("系统栏配色", () => {
  it("六位颜色直接解析成 0xRRGGBB", () => {
    expect(colorToInt("#1976d2")).toBe(0x1976d2);
    expect(colorToInt("121212")).toBe(0x121212);
  });

  it("三位缩写按两位重复展开，不当成 0x000fff", () => {
    expect(colorToInt("#fff")).toBe(0xffffff);
    expect(colorToInt("#123")).toBe(0x112233);
  });

  it("浅底用深色图标、深底用浅色图标", () => {
    expect(isLightColor("#ffffff")).toBe(true);
    expect(isLightColor("#fafafa")).toBe(true);
    expect(isLightColor("#121212")).toBe(false);
    expect(isLightColor("#1976d2")).toBe(false);
    expect(isLightColor("#90caf9")).toBe(true);
  });

  it("状态栏跟顶栏、导航栏跟页面底色（浅色主题）", () => {
    expect(systemBars({ topBar: "#1976d2", page: "#fff" })).toEqual({
      status: 0x1976d2,
      nav: 0xffffff,
      statusLight: false,
      navLight: true,
    });
  });

  it("深色主题下两条栏的图标亮度与浅色主题相反", () => {
    expect(systemBars({ topBar: "#90caf9", page: "#121212" })).toEqual({
      status: 0x90caf9,
      nav: 0x121212,
      statusLight: true,
      navLight: false,
    });
  });
});
