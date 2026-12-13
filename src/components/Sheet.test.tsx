import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { Sheet, CLOSE_THRESHOLD } from "./Sheet";
import { renderWithTheme } from "../test/render";

/** 等一帧：松手后的清位移与「结束」上报推迟到补间重新打开的那一帧 */
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** 默认 props */
const sheet = (over: Partial<Parameters<typeof Sheet>[0]> = {}) => ({
  height: 533,
  handle: true,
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

  it("拖动中把当前高度报给上层，松手报 null；抽屉本身只位移不换高度", async () => {
    const onDragHeight = vi.fn();
    renderWithTheme(<Sheet {...sheet({ onDragHeight })} />);
    fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: 110 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: 210 }] });
    // 533 − 100 / 533 − 200：位移从起点算总量，不拿上一次的读数再减一遍
    expect(onDragHeight).toHaveBeenNthCalledWith(1, 433);
    expect(onDragHeight).toHaveBeenNthCalledWith(2, 333);
    // 抽屉仍是静止高度，只位移；取景区由上层拿报上去的数重算
    expect(screen.getByTestId("sheet")).toHaveStyle({ height: "533px" });
    expect(screen.getByTestId("sheet").style.transform).toBe("translateY(200px)");
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: 210 }] });
    // 松手当帧不能清位移：那一刻 transition 还是 none，清了抽屉就瞬回、和取景区的 220ms 对不上
    expect(screen.getByTestId("sheet").style.transform).toBe("translateY(200px)");
    expect(onDragHeight.mock.calls.filter(([h]) => h === null)).toHaveLength(0);
    await nextFrame();
    expect(onDragHeight.mock.calls.filter(([h]) => h === null)).toHaveLength(1);
    expect(screen.getByTestId("sheet").style.transform).toBe("");
  });

  it("上层把报上去的高度回灌成 height 时，上报值仍按起点算", () => {
    /** 模拟「抽屉高度跟着上报值变」的接法：位移必须从起点算，不能叠加上一次的读数 */
    function Feedback() {
      const [h, setH] = useState<number | null>(null);
      return (
        <Sheet height={h ?? 533} handle onDragClose={() => {}} onDragHeight={setH}>
          <div>结果内容</div>
        </Sheet>
      );
    }
    renderWithTheme(<Feedback />);
    fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: 110 }] });
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "433");
    fireEvent.touchMove(document, { touches: [{ clientY: 210 }] });
    // 533 − 200 = 333；拿上一次的 433 再减 200 会得到 233（抽屉飞走）
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "333");
  });

  it("起点不在把手命中区时不算下拉，也不上报高度", () => {
    const onDragClose = vi.fn();
    const onDragHeight = vi.fn();
    renderWithTheme(<Sheet {...sheet({ onDragClose, onDragHeight })} />);
    fireEvent.touchStart(document, { touches: [{ clientY: 400 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: 600 }] });
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: 600 }] });
    expect(onDragClose).not.toHaveBeenCalled();
    expect(onDragHeight).not.toHaveBeenCalled();
  });
});