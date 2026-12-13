import { createTheme, type PaletteOptions, type Theme } from "@mui/material/styles";
import type { ThemeMode } from "./lib/theme-mode";

/**
 * 按模式生成主题。
 *
 * 字号、圆角、阴影、间距密度取 MUI 9.6.0 原生值（设计稿 §0.1）；
 * 调色板有两处覆盖：夜间配色由 {@link darkPalette} 给出（用户 2026-12-13 拍板），
 * 浅色沿用 MUI 原生；另有一处尺寸覆盖是右栏页签条的高度：设计件定 36，与 MUI 默认 48 冲突时按设计件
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
    palette: mode === "dark" ? { mode, ...darkPalette() } : { mode },
    components: {
      // 界面文字一律不可选中、不可复制（用户 2026-12-13T23:56 第 5 条）。
      // 落在 body 上：设置浮层与相机层是 Portal 到 body 的，写在应用根容器上盖不住。
      // 结果正文靠 Row / ParagraphBlock 自己声明 user-select: text 抵消。
      MuiCssBaseline: {
        styleOverrides: {
          body: { WebkitUserSelect: "none", userSelect: "none" },
        },
      },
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

/**
 * 夜间配色的唯一取值来源（用户 2026-12-13T21:0x 拍板：P2「中性灰」）。
 *
 * 只覆盖七项：页面底、面板底、正文、次要文字、分隔线、主色、选中底。
 * 数值的意义是「正文对面板底 8.69:1、次要文字 5.69:1」——比 MUI 原生深色的 18.73:1 暗一档，
 * 仍在 AAA（7:1）之上；面板底比页面底亮一档，抽屉、侧栏与顶栏才浮得起来。
 *
 * 改这里之前先看 `.docs/design/theme-contrast/mock.html`：换值等于换外观，要重新请用户批准。
 *
 * @returns 只含夜间要改的几项，由 createTheme 合并进 palette
 */
export function darkPalette(): PaletteOptions {
  return {
    background: { default: "#1b1b1b", paper: "#2b2b2b" },
    text: { primary: "rgba(255, 255, 255, 0.72)", secondary: "rgba(255, 255, 255, 0.55)" },
    divider: "rgba(255, 255, 255, 0.10)",
    primary: { main: "#86b9dd" },
    action: { selected: "rgba(255, 255, 255, 0.14)" },
  };
}