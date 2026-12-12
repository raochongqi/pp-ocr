import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import Button from "@mui/material/Button";
import { createAppTheme } from "../theme";

/** 用一条最小用例确认 jsdom + MUI + Emotion + Testing Library 这条链是通的 */
describe("测试设施自检", () => {
  it("MUI 组件能在 jsdom 里渲染并被断言", () => {
    render(
      <ThemeProvider theme={createAppTheme("light")}>
        <Button variant="contained">识别一下</Button>
      </ThemeProvider>,
    );
    expect(screen.getByRole("button", { name: "识别一下" })).toBeInTheDocument();
  });
});
