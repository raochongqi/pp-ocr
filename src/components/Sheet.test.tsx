import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { Sheet } from "./Sheet";
import { renderWithTheme } from "../test/render";

/** 等一帧：松手后的清位移与「结束」上报推迟到补间重新打开的那一帧 */
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** 默认 props：2/3 档高 533，可向上拖到 533（当前就是最高档） */
const sheet = (over: Partial<Parameters<typeof Sheet>[0]> = {}) => ({
  height: 533,
  maxHeight: 533,
  handle: true,
  onDragRelease: vi.fn(),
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

  it("拖动中把实时高度报给上层，松手把实时高度交给上层；抽屉本身只位移不换高", async () => {
    const onDragRelease = vi.fn();
    const onDragHeight = vi.fn();
    renderWithTheme(<Sheet {...sheet({ onDragRelease, onDragHeight })} />);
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
    // 松手只上报实时高，关不关由上层按闭合阈值与档位算（Sheet 不再自带阈值）
    expect(onDragRelease).toHaveBeenCalledTimes(1);
    expect(onDragRelease).toHaveBeenCalledWith(333);
    // 松手当帧不能清位移：那一刻 transition 还是 none，清了抽屉就瞬回、和取景区的 220ms 对不上
    expect(screen.getByTestId("sheet").style.transform).toBe("translateY(200px)");
    expect(onDragHeight.mock.calls.filter(([h]) => h === null)).toHaveLength(0);
    await nextFrame();
    expect(onDragHeight.mock.calls.filter(([h]) => h === null)).toHaveLength(1);
    expect(screen.getByTestId("sheet").style.transform).toBe("");
  });

  it("向下拖 60px 松手：实时高 473、位移 60px，不自己关闭也不回弹", () => {
    const onDragRelease = vi.fn();
    renderWithTheme(<Sheet {...sheet({ onDragRelease })} />);
    fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: 70 }] });
    expect(screen.getByTestId("sheet").style.transform).toBe("translateY(60px)");
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: 70 }] });
    expect(onDragRelease).toHaveBeenCalledWith(473);
  });

  it("从下档（369）向上拖：上报实时高、不做负向位移，最大夹在 maxHeight（533）", () => {
    const onDragRelease = vi.fn();
    const onDragHeight = vi.fn();
    renderWithTheme(<Sheet {...sheet({ height: 369, maxHeight: 533, onDragRelease, onDragHeight })} />);
    fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: -140 }] }); // 上拖 150
    expect(onDragHeight).toHaveBeenLastCalledWith(519);
    // 向上抬不写负向 translateY：整块上移会把底边抬离应用底部、露出下面的导入面板（高度由上层拿实时高长高）
    expect(screen.getByTestId("sheet").style.transform).toBe("");
    fireEvent.touchMove(document, { touches: [{ clientY: -400 }] }); // 上拖 410 → 夹在 533
    expect(onDragHeight).toHaveBeenLastCalledWith(533);
    expect(screen.getByTestId("sheet").style.transform).toBe("");
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: -400 }] });
    expect(onDragRelease).toHaveBeenCalledWith(533);
  });

  it("向下拖过底：实时高夹在 0，位移最多到当前档位高", () => {
    const onDragRelease = vi.fn();
    const onDragHeight = vi.fn();
    renderWithTheme(<Sheet {...sheet({ onDragRelease, onDragHeight })} />);
    fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: 700 }] }); // 拖 690 > 533
    expect(onDragHeight).toHaveBeenLastCalledWith(0);
    expect(screen.getByTestId("sheet").style.transform).toBe("translateY(533px)");
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: 700 }] });
    expect(onDragRelease).toHaveBeenCalledWith(0);
  });

  it("起点不在把手命中区时不算下拉，也不上报高度", () => {
    const onDragRelease = vi.fn();
    const onDragHeight = vi.fn();
    renderWithTheme(<Sheet {...sheet({ onDragRelease, onDragHeight })} />);
    fireEvent.touchStart(document, { touches: [{ clientY: 400 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: 600 }] });
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: 600 }] });
    expect(onDragRelease).not.toHaveBeenCalled();
    expect(onDragHeight).not.toHaveBeenCalled();
  });
});
