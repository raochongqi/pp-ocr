import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "../theme";

/**
 * 包一层 MUI 主题再渲染：直接渲染裸组件会在 useTheme 里拿到默认主题，
 * 断言颜色 / 变体时与真实应用不一致。
 *
 * @param ui 待渲染组件
 * @param mode 用哪套配色，默认浅色
 * @returns testing-library 的渲染结果
 */
export function renderWithTheme(ui: ReactElement, mode: "light" | "dark" = "light") {
  return render(<ThemeProvider theme={createAppTheme(mode)}>{ui}</ThemeProvider>);
}