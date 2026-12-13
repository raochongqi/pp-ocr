/**
 * 系统栏配色：把主题里的颜色换成 Android 要的 0xRRGGBB，并决定图标用深色还是浅色。
 *
 * 全平台开 edge-to-edge（用户 2026-12-12 S1 裁决）之后，两条系统栏是透明的，
 * 应用自己的底色一直画到屏幕边，所以这里只决定**图标**的明暗，不再给栏上色。
 */
import type { Theme } from "@mui/material/styles";
import type { SystemBars } from "../ipc";

/**
 * 把 CSS 颜色转成 0xRRGGBB。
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
 * 顶栏底色：浅色主题是 MUI 的 primary，深色主题回落到页面底色。
 *
 * MUI 的 AppBar 默认关着 `enableColorOnDark`，深色下不吃 `color`，实际底色是
 * `background.paper`（=#121212）。顶栏底色与状态栏图标的反差都从这里取。
 *
 * @param theme 当前主题
 * @returns 顶栏底色（十六进制）
 */
export function topBarColor(theme: Theme): string {
  return theme.palette.mode === "dark" ? theme.palette.background.paper : theme.palette.primary.main;
}

/**
 * 顶栏前景色：顶栏上的文字、图标、状态点、扫光条统一取它。
 *
 * 浅色顶栏是主色底，前景取 primary.contrastText（白）；深色顶栏是面板底，前景取 text.primary。
 * 状态点原先直接写 primary.main，浅色下与顶栏底同色（1.00:1），等于看不见。
 *
 * @param theme 当前主题
 * @returns 顶栏前景色（CSS 颜色，可能是 rgba）
 */
export function topBarInk(theme: Theme): string {
  return theme.palette.mode === "dark" ? theme.palette.text.primary : theme.palette.primary.contrastText;
}

/**
 * 由顶栏色与页面底色算出两条系统栏的配色。
 *
 * edge-to-edge 下两条栏透明（应用自己画到屏幕边），所以颜色恒为 0，只有图标明暗有意义。
 *
 * @param input 顶栏底色与页面底色
 * @returns 可直接交给 {@link import("../ipc").setSystemBars} 的四项
 */
export function systemBars(input: { topBar: string; page: string }): SystemBars {
  return {
    // 状态栏刷顶栏同色：Android 8（API 26）上窗口不让 edge-to-edge，透明的状态栏区域会露出
    // 系统的不透明底（实测是一条黑带）；刷成顶栏同色后视觉上一整块蓝。Android 15 起该设置被
    // 系统忽略，app bar 自己的底色照旧画到屏幕边，两者不冲突。
    status: colorToInt(input.topBar),
    // 导航栏给页面底色：三键导航下系统会画一层不透明底，透明会露出一条深色带（真机见过）
    nav: colorToInt(input.page),
    statusLight: isLightColor(input.topBar),
    navLight: isLightColor(input.page),
  };
}
