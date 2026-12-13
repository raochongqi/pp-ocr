import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ImageZoom } from "./ImageZoom";

/** 读倍数（jsdom 会把 transform 里的 translate 解析坏，断言读 data-*） */
const scaleOf = (el: HTMLElement) => Number(el.getAttribute("data-zoom-scale"));
/** 读平移（x, y） */
const offsetOf = (el: HTMLElement) => ({
  x: Number(el.getAttribute("data-zoom-x")),
  y: Number(el.getAttribute("data-zoom-y")),
});

/** 双指（两指距离从 40 拉到 100 → 2.5×） */
const pinch = (el: HTMLElement) => {
  fireEvent.touchStart(el, { touches: [{ identifier: 1, clientX: 40, clientY: 50 }, { identifier: 2, clientX: 80, clientY: 50 }] });
  fireEvent.touchMove(el, { touches: [{ identifier: 1, clientX: 20, clientY: 50 }, { identifier: 2, clientX: 120, clientY: 50 }] });
  fireEvent.touchEnd(el, { touches: [] });
};

/** 渲染带内容的取景区：内容 200×100，取景区 100×100 */
function setup(over: Partial<{ contentW: number; contentH: number; viewportW: number; viewportH: number; onClick: () => void }> = {}) {
  const { onClick, ...sizes } = over;
  render(
    <ImageZoom contentW={200} contentH={100} viewportW={100} viewportH={100} {...sizes}>
      <div data-testid="content" style={{ width: 200, height: 100 }} onClick={onClick}>图</div>
    </ImageZoom>,
  );
  return screen.getByTestId("zoom-inner");
}

describe("取景区手势缩放", () => {
  it("双指张开按指距比例放大，锚点取双指中点", () => {
    const inner = setup();
    expect(scaleOf(inner)).toBe(1);
    pinch(screen.getByTestId("zoom"));
    expect(scaleOf(inner)).toBe(2.5);
    // 中点在 (70, 50)：图片中心从 (50,50) 移到 (-30+50, 0+50)，即向左让出 20
    expect(offsetOf(inner)).toEqual({ x: -30, y: 0 });
  });

  it("滚轮向上放大、向下缩小，且不超过 4× / 不低于 1×", () => {
    const inner = setup();
    const root = screen.getByTestId("zoom");
    fireEvent.wheel(root, { deltaY: -200, clientX: 30, clientY: 40 });
    expect(scaleOf(inner)).toBeGreaterThan(1);
    for (let i = 0; i < 20; i++) fireEvent.wheel(root, { deltaY: -200, clientX: 30, clientY: 40 });
    expect(scaleOf(inner)).toBe(4);
    for (let i = 0; i < 40; i++) fireEvent.wheel(root, { deltaY: 200, clientX: 30, clientY: 40 });
    expect(scaleOf(inner)).toBe(1);
  });

  it("放大后单指拖动可以平移，1× 时拖不动", () => {
    const inner = setup();
    const root = screen.getByTestId("zoom");
    // 1× 拖动无效果
    fireEvent.touchStart(root, { touches: [{ identifier: 1, clientX: 50, clientY: 50 }] });
    fireEvent.touchMove(root, { touches: [{ identifier: 1, clientX: 10, clientY: 30 }] });
    fireEvent.touchEnd(root, { touches: [] });
    expect(offsetOf(inner)).toEqual({ x: 0, y: 0 });
    // 放大到 2.5× 后拖动
    pinch(root);
    const before = offsetOf(inner);
    fireEvent.touchStart(root, { touches: [{ identifier: 1, clientX: 50, clientY: 50 }] });
    fireEvent.touchMove(root, { touches: [{ identifier: 1, clientX: 30, clientY: 40 }] });
    fireEvent.touchEnd(root, { touches: [] });
    const after = offsetOf(inner);
    expect(after.x).toBe(before.x - 20);
    expect(after.y).toBe(before.y - 10);
  });

  it("放大后拖动过的松手不再当作点击（不勾选框线），原地点击仍然生效", async () => {
    const onClick = vi.fn();
    setup({ onClick });
    const root = screen.getByTestId("zoom");
    const content = screen.getByTestId("content");
    await userEvent.click(content);
    expect(onClick).toHaveBeenCalledTimes(1);

    pinch(root);
    fireEvent.click(content);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("取景区变小后自动夹回边界（旋转 / 抽屉拖动）", () => {
    const { rerender } = render(
      <ImageZoom contentW={200} contentH={200} viewportW={100} viewportH={100}>
        <div data-testid="content" style={{ width: 200, height: 200 }}>图</div>
      </ImageZoom>,
    );
    const root = screen.getByTestId("zoom");
    const inner = screen.getByTestId("zoom-inner");
    for (let i = 0; i < 3; i++) fireEvent.wheel(root, { deltaY: -400, clientX: 95, clientY: 50 });
    expect(scaleOf(inner)).toBe(4);
    const wide = offsetOf(inner);
    expect(wide.x).toBeLessThan(0);
    // 取景区变宽后，左右可移动的半幅变小，平移必须跟着夹紧
    rerender(
      <ImageZoom contentW={200} contentH={200} viewportW={700} viewportH={100}>
        <div data-testid="content" style={{ width: 200, height: 200 }}>图</div>
      </ImageZoom>,
    );
    expect(offsetOf(inner).x).toBe(-50);
  });
});