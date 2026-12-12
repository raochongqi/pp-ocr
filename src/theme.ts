import { createTheme, type Theme } from "@mui/material/styles";
import type { ThemeMode } from "./lib/theme-mode";

/**
 * 按模式生成主题。
 *
 * 颜色、字号、圆角、阴影、间距密度全部取 MUI 9.6.0 原生值（设计稿 §0.1）；
 * 唯一一处覆盖是右栏页签条的高度：设计件定 36，与 MUI 默认 48 冲突时按设计件
 * （用户 2026-12-12：「之前的设计就挺好啊」）。覆盖走主题级 styleOverrides，
 * 不用内联 sx——内联会和 MUI 自带样式打架（顶栏 54 那次就是这么翻车的）。
 *
 * 不用 CssVarsProvider / colorSchemes——它们会生成 Chrome 69 不认识的 `:has()`
 * 与 `color-scheme` 规则（设计稿 §5.5）。
 *
 * @param mode 深色或浅色
 * @returns MUI 主题
 */
export function createAppTheme(mode: ThemeMode): Theme {
  return createTheme({
    palette: { mode },
    components: {
      MuiTabs: {
        styleOverrides: {
          // 页签条总高按设计件 36（MUI 默认 48）
          root: { minHeight: 36 },
        },
      },
      MuiTab: {
        styleOverrides: {
          // 只写 minHeight 不够：MUI 的上下 padding 会把高度顶到 42，这里一起收
          root: { minHeight: 36, paddingTop: 6, paddingBottom: 6 },
        },
      },
    },
  });
}
