import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { Sheet, CLOSE_THRESHOLD } from "./Sheet";
import { renderWithTheme } from "../test/render";

/** 默认 props */
const sheet = (over: Partial<Parameters<typeof Sheet>[0]> = {}) => ({
  height: 533,
  handle: true,
  safeBottom: 0,
  onDragClose: vi.fn(),
  children: <div>结果内容</div>,
  ...over,
});

describe("Sheet", () => {
  it("高度挂到容器上，有把手时渲染把手", () => {
    renderWithTheme(<Sheet {...sheet()} />);
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");
    expect(screen.getByTestId("sheet-handle")).toBeInTheDocument();
  });

  it("不在结果态（高 0）时没有把手", () => {
    renderWithTheme(<Sheet {...sheet({ height: 0, handle: false })} />);
    expect(screen.queryByTestId("sheet-handle")).toBeNull();
  });

  it("阈值是 60px（设计稿 §2.9，不许改成比例）", () => {
    expect(CLOSE_THRESHOLD).toBe(60);
  });

  it("下拉超过 60 收起", () => {
    const onDragClose = vi.fn();
    renderWithTheme(<Sheet {...sheet({ onDragClose })} />);
    fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: 71 }] });
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: 71 }] });
    expect(onDragClose).toHaveBeenCalledTimes(1);
  });

  it("下拉没超过阈值时回弹，不收起", () => {
    const onDragClose = vi.fn();
    renderWithTheme(<Sheet {...sheet({ onDragClose })} />);
    fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: 60 }] });
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: 60 }] });
    expect(onDragClose).not.toHaveBeenCalled();
  });

  it("起点不在把手命中区时不算下拉", () => {
    const onDragClose = vi.fn();
    renderWithTheme(<Sheet {...sheet({ onDragClose })} />);
    fireEvent.touchStart(document, { touches: [{ clientY: 400 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: 600 }] });
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: 600 }] });
    expect(onDragClose).not.toHaveBeenCalled();
  });
});