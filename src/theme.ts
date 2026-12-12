import { createTheme, type Theme } from "@mui/material/styles";
import type { ThemeMode } from "./lib/theme-mode";

/**
 * 按模式生成主题。
 *
 * 只给 `palette.mode`：颜色、字号、圆角、阴影、间距密度全部取 MUI 9.6.0 原生值
 * （设计稿 §0.1）。不用 CssVarsProvider / colorSchemes——它们会生成 Chrome 69
 * 不认识的 `:has()` 与 `color-scheme` 规则（设计稿 §5.5）。
 *
 * @param mode 深色或浅色
 * @returns MUI 主题
 */
export function createAppTheme(mode: ThemeMode): Theme {
  return createTheme({
    palette: { mode },
  });
}
