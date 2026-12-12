import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ResultHead } from "./ResultHead";
import { renderWithTheme } from "../test/render";

/** 默认 props */
const head = (over: Partial<Parameters<typeof ResultHead>[0]> = {}) => ({
  lineCount: 14,
  regionCount: 2,
  seconds: 2.85,
  view: "para" as const,
  showViews: true,
  allSelected: false,
  showSwap: true,
  onView: vi.fn(),
  onToggleAll: vi.fn(),
  onSwap: vi.fn(),
  ...over,
});

describe("ResultHead", () => {
  it("有版面时显示「段 · 行」与耗时", () => {
    renderWithTheme(<ResultHead {...head()} />);
    expect(screen.getByTestId("result-count")).toHaveTextContent("2 段 · 14 行");
    expect(screen.getByTestId("result-seconds")).toHaveTextContent("2.85 s");
  });

  it("没有版面时只显示行数，段控隐藏", () => {
    renderWithTheme(<ResultHead {...head({ showViews: false, regionCount: 0 })} />);
    expect(screen.getByTestId("result-count")).toHaveTextContent("14 行");
    expect(screen.queryByTestId("view-switch")).toBeNull();
  });

  it("三视图段控把选择交给回调", async () => {
    const onView = vi.fn();
    renderWithTheme(<ResultHead {...head({ onView })} />);
    await userEvent.click(screen.getByTestId("view-inside"));
    expect(onView).toHaveBeenCalledWith("inside");
  });

  it("全选框按当前状态勾选", () => {
    renderWithTheme(<ResultHead {...head({ allSelected: true })} />);
    expect(screen.getByRole("checkbox", { name: "全选" })).toBeChecked();
  });

  it("桌面 / 横屏才给「换一张」", () => {
    const { unmount } = renderWithTheme(<ResultHead {...head({ showSwap: true })} />);
    expect(screen.getByTestId("btn-swap")).toBeInTheDocument();
    unmount();
    renderWithTheme(<ResultHead {...head({ showSwap: false })} />);
    expect(screen.queryByTestId("btn-swap")).toBeNull();
  });
});