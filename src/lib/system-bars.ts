/**
 * 系统栏配色：把主题里的颜色换成 Android 要的 0xRRGGBB，并决定图标用深色还是浅色。
 *
 * 关掉 edge-to-edge 之后系统栏由系统绘制、WebView 不再盖住它们（用户 2026-12-12 定），
 * 所以状态栏要跟顶栏同色、导航栏要跟页面底色同色，各配各的图标亮度。
 */
import type { Theme } from "@mui/material/styles";
import type { SystemBars } from "../ipc";

/**
 * 把 CSS 颜色转成 Android 系统栏要的 0xRRGGBB。
 *
 * 三位缩写要展开：直接把 "fff" 当六位解析会得到 0x000FFF 这种亮蓝色。
 *
 * @param hex 形如 `#fff` / `#1976d2` 的颜色
 * @returns 0xRRGGBB；认不出来时 0（黑色）
 */
export function colorToInt(hex: string): number {
  const raw = hex.trim().replace("#", "");
  const six = raw.length === 3 ? raw.split("").map((char) => char + char).join("") : raw.slice(0, 6);
  return parseInt(six, 16) || 0;
}

/**
 * 底色是不是浅色——浅底要配深色图标，否则图标看不见。
 *
 * 用 sRGB 相对亮度的常用近似（系数 0.2126 / 0.7152 / 0.0722）。
 *
 * @param hex 形如 `#fff` / `#121212` 的底色
 * @returns 亮到该用深色图标时为 true
 */
export function isLightColor(hex: string): boolean {
  const value = colorToInt(hex);
  const r = (value >> 16) & 0xff;
  const g = (value >> 8) & 0xff;
  const b = value & 0xff;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.55;
}

/**
 * 顶栏底色：浅色主题是 MUI 的 primary，深色主题回落成页面底色。
 *
 * MUI 的 AppBar 默认关着 `enableColorOnDark`，深色下不吃 `color`，实际底色是
 * `background.paper`（=#121212）。状态栏要和它拼成一片，所以两支都从这里取，
 * `TopBar` 也把底色钉成同一个值——否则以后 MUI 一改，状态栏与顶栏之间就会裂一条缝。
 *
 * @param theme 当前主题
 * @returns 顶栏底色（十六进制）
 */
export function topBarColor(theme: Theme): string {
  return theme.palette.mode === "dark" ? theme.palette.background.paper : theme.palette.primary.main;
}

/**
 * 由顶栏色与页面底色算出两条系统栏的配色。
 *
 * @param input 顶栏底色（状态栏跟它）与页面底色（导航栏跟它）
 * @returns 可直接交给 {@link import("../ipc").setSystemBars} 的四项
 */
export function systemBars(input: { topBar: string; page: string }): SystemBars {
  return {
    status: colorToInt(input.topBar),
    nav: colorToInt(input.page),
    statusLight: isLightColor(input.topBar),
    navLight: isLightColor(input.page),
  };
}
