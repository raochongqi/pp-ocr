import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ImageZoom, useZoomScale } from "./ImageZoom";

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

  it("放大后内层不带 will-change: transform，不把缩放层锁成 1× 光栅", () => {
    const inner = setup();
    pinch(screen.getByTestId("zoom"));
    expect(scaleOf(inner)).toBe(2.5);
    // 旧 WebView 上 will-change: transform 会把内层锁成按 1× 光栅化的合成层，放大只是拉伸旧位图（放大后发糊）
    expect(getComputedStyle(inner).willChange).not.toBe("transform");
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
/** 鼠标拖动：按下 → 连走若干步 → 松手（松手在 document 上，模拟拖出取景区） */
const drag = (el: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }, steps = 4) => {
  fireEvent.mouseDown(el, { button: 0, clientX: from.x, clientY: from.y });
  for (let i = 1; i <= steps; i++) {
    fireEvent.mouseMove(document, {
      clientX: Math.round(from.x + ((to.x - from.x) * i) / steps),
      clientY: Math.round(from.y + ((to.y - from.y) * i) / steps),
    });
  }
  fireEvent.mouseUp(document, { clientX: to.x, clientY: to.y });
};

describe("桌面鼠标拖动平移", () => {
  it("1× 时按住左键拖动无动作（图片正好适配取景区）", () => {
    const inner = setup();
    drag(screen.getByTestId("zoom"), { x: 60, y: 50 }, { x: 20, y: 20 });
    expect(offsetOf(inner)).toEqual({ x: 0, y: 0 });
  });

  it("放大后按住左键拖动，位移与拖动距离一致", () => {
    const inner = setup();
    pinch(screen.getByTestId("zoom"));
    const before = offsetOf(inner);
    drag(screen.getByTestId("zoom"), { x: 50, y: 50 }, { x: 30, y: 40 });
    const after = offsetOf(inner);
    expect(after.x).toBe(before.x - 20);
    expect(after.y).toBe(before.y - 10);
  });

  it("拖到边界外停住，不会把图片拖出取景区留白", () => {
    const inner = setup();
    pinch(screen.getByTestId("zoom"));
    // 图 200×100 放大 2.5× → 500×250，取景区 100×100 → 左右半幅 (500−100)/2 = 200
    drag(screen.getByTestId("zoom"), { x: 90, y: 50 }, { x: 590, y: 50 });
    expect(offsetOf(inner).x).toBe(200);
  });

  it("鼠标拖动过的松手不再当作点击，原地点击仍然生效", async () => {
    const onClick = vi.fn();
    setup({ onClick });
    const root = screen.getByTestId("zoom");
    const content = screen.getByTestId("content");
    await userEvent.click(content);
    expect(onClick).toHaveBeenCalledTimes(1);

    // 用滚轮放大（捏合会顺带把「本次手势不是点击」的标记置上，那样就分不清是拖动的功劳还是捏合的）
    fireEvent.wheel(root, { deltaY: -240, clientX: 50, clientY: 50 });
    expect(scaleOf(screen.getByTestId("zoom-inner"))).toBeGreaterThan(1);
    drag(root, { x: 60, y: 50 }, { x: 20, y: 30 });
    fireEvent.click(content);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("放大后拖动、再缩回 1× 后，第一次点框线仍然生效（拖动标记不许留到下一次）", async () => {
    const onClick = vi.fn();
    setup({ onClick });
    const root = screen.getByTestId("zoom");
    const content = screen.getByTestId("content");

    // 放大到 4×，拖一次（松手落在取景区外），再滚回 1×
    for (let i = 0; i < 20; i++) fireEvent.wheel(root, { deltaY: -200, clientX: 30, clientY: 40 });
    expect(scaleOf(screen.getByTestId("zoom-inner"))).toBe(4);
    drag(root, { x: 60, y: 50 }, { x: 20, y: 30 });
    for (let i = 0; i < 40; i++) fireEvent.wheel(root, { deltaY: 200, clientX: 30, clientY: 40 });
    expect(scaleOf(screen.getByTestId("zoom-inner"))).toBe(1);

    await userEvent.click(content);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("缩放倍数可被内容读取（useZoomScale）", () => {
  it("子内容读到的倍数跟着缩放变：1× 时为 1，捏合放大到 2.5× 后为 2.5", () => {
    function Probe() {
      return <span data-testid="scale-probe">{useZoomScale()}</span>;
    }
    render(
      <ImageZoom contentW={200} contentH={100} viewportW={100} viewportH={100}>
        <Probe />
      </ImageZoom>,
    );
    expect(screen.getByTestId("scale-probe")).toHaveTextContent("1");
    pinch(screen.getByTestId("zoom"));
    expect(screen.getByTestId("scale-probe")).toHaveTextContent("2.5");
  });
});
