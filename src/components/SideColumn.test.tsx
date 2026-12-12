import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SideColumn } from "./SideColumn";
import { renderWithTheme } from "../test/render";

/** 默认 props */
const side = (over: Partial<Parameters<typeof SideColumn>[0]> = {}) => ({
  width: 512,
  tab: "import" as const,
  onTab: vi.fn(),
  importContent: <div>导入内容</div>,
  resultContent: <div>结果内容</div>,
  ...over,
});

describe("SideColumn", () => {
  it("页签条高 36（设计件优先于 MUI 默认 48，用户 2026-12-12）", () => {
    renderWithTheme(<SideColumn {...side()} />);
    const tab = screen.getByTestId("tab-import");
    expect(getComputedStyle(tab).minHeight).toBe("36px");
  });

  it("导入页签显示导入内容，结果内容不渲染", () => {
    renderWithTheme(<SideColumn {...side()} />);
    expect(screen.getByText("导入内容")).toBeInTheDocument();
    expect(screen.queryByText("结果内容")).toBeNull();
  });

  it("结果页签显示结果内容", () => {
    renderWithTheme(<SideColumn {...side({ tab: "result" })} />);
    expect(screen.getByText("结果内容")).toBeInTheDocument();
  });

  it("点页签把选择交给回调，并把宽度挂到容器上", async () => {
    const onTab = vi.fn();
    renderWithTheme(<SideColumn {...side({ onTab })} />);
    expect(screen.getByTestId("side-column")).toHaveAttribute("data-side-w", "512");
    await userEvent.click(screen.getByTestId("tab-result"));
    expect(onTab).toHaveBeenCalledWith("result");
  });
});