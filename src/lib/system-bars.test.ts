import { createTheme } from "@mui/material/styles";
import { createAppTheme } from "../theme";
import { contrastRatio } from "../test/contrast";
import { describe, expect, it } from "vitest";
import { colorToInt, isLightColor, systemBars, topBarColor, topBarInk } from "./system-bars";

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

  it("顶栏底色：浅色 primary、深色回落页面底色", () => {
    expect(topBarColor(createTheme({ palette: { mode: "light" } }))).toBe("#1976d2");
    expect(topBarColor(createTheme({ palette: { mode: "dark" } }))).toBe("#121212");
  });

  it("状态栏刷顶栏同色（旧系统不让 edge-to-edge 时也是一整块蓝），导航栏给页面底色", () => {
    expect(systemBars({ topBar: "#1976d2", page: "#fff" })).toEqual({
      status: 0x1976d2,
      nav: 0xffffff,
      statusLight: false,
      navLight: true,
    });
  });

  it("深色主题下两条栏都跟顶栏 / 页面底色，图标都是浅色", () => {
    expect(systemBars({ topBar: "#121212", page: "#121212" })).toEqual({
      status: 0x121212,
      nav: 0x121212,
      statusLight: false,
      navLight: false,
    });
  });
});

describe("顶栏前景色（topBarInk）：状态点与扫光条的颜色来源", () => {
  it("浅色下是白，对蓝底 4.6:1（原来点用的是主色，1:1 看不见）", () => {
    const theme = createAppTheme("light");
    expect(topBarInk(theme)).toBe("#fff");
    expect(contrastRatio(topBarInk(theme), topBarColor(theme))).toBe(4.6);
  });

  it("深色下取正文色（72% 白），对面板底 8.09:1", () => {
    const theme = createAppTheme("dark");
    expect(topBarInk(theme)).toBe(theme.palette.text.primary);
    expect(contrastRatio(topBarInk(theme), topBarColor(theme))).toBe(8.09);
  });
});
