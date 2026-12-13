import { describe, expect, it } from "vitest";
import { ZOOM_MAX, ZOOM_MIN, clampScale, clampView, panBy, zoomAround, type ZoomView } from "./zoom";

/** 1× 的起始状态：图与取景区同心 */
const start: ZoomView = { scale: 1, x: 0, y: 0 };

describe("缩放倍数", () => {
  it("夹在 1× 与 4× 之间：捏合不会缩得比适配还小，也不会放大到糊成一片", () => {
    expect(ZOOM_MIN).toBe(1);
    expect(ZOOM_MAX).toBe(4);
    expect(clampScale(0.4)).toBe(1);
    expect(clampScale(9)).toBe(4);
    expect(clampScale(2.5)).toBe(2.5);
  });
});

describe("平移边界", () => {
  it("1× 时图正好适配取景区，不许平移", () => {
    const view = clampView({ scale: 1, x: 40, y: -25 }, { w: 200, h: 100 }, { w: 400, h: 300 });
    expect(view).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it("放大后只允许移到图边贴住取景区边（多出的半幅）", () => {
    // 图 120×80 放大 2× → 240×160；取景区 200×150 → 横向多 40（半幅 20）、纵向多 10（半幅 5）
    const content = { w: 120, h: 80 };
    const viewport = { w: 200, h: 150 };
    expect(clampView({ scale: 2, x: 999, y: 999 }, content, viewport)).toEqual({ scale: 2, x: 20, y: 5 });
    expect(clampView({ scale: 2, x: -999, y: -999 }, content, viewport)).toEqual({ scale: 2, x: -20, y: -5 });
  });

  it("某一边放大后仍比取景区窄时，那一边保持居中（不许拖出留白）", () => {
    const view = clampView({ scale: 1.2, x: 30, y: 30 }, { w: 100, h: 100 }, { w: 400, h: 400 });
    expect(view).toEqual({ scale: 1.2, x: 0, y: 0 });
  });

  it("平移按增量累加，并在边界处停住", () => {
    const content = { w: 120, h: 80 };
    const viewport = { w: 200, h: 150 };
    const moved = panBy({ view: { scale: 2, x: 0, y: 0 }, dx: 12, dy: -4, content, viewport });
    expect(moved).toEqual({ scale: 2, x: 12, y: -4 });
    const pushed = panBy({ view: moved, dx: 500, dy: 500, content, viewport });
    expect(pushed).toEqual({ scale: 2, x: 20, y: 5 });
  });
});

describe("以锚点缩放", () => {
  it("双指中点下的那一点在缩放前后停在原处", () => {
    // 图 200×200、取景区 100×100：边界余量够，锚点不会被夹
    const content = { w: 200, h: 200 };
    const viewport = { w: 100, h: 100 };
    const anchor = { x: 90, y: 50 };
    const next = zoomAround({ view: start, nextScale: 2, anchor, content, viewport });
    expect(next).toEqual({ scale: 2, x: -40, y: 0 });
    // 反算：锚点对应的内容点在缩放后仍映射到同一屏幕位置
    const c0 = { x: content.w / 2, y: content.h / 2 };
    const center = { x: viewport.w / 2 + next.x, y: viewport.h / 2 + next.y };
    const point = {
      x: c0.x + (anchor.x - viewport.w / 2 - start.x) / start.scale,
      y: c0.y + (anchor.y - viewport.h / 2 - start.y) / start.scale,
    };
    expect(center.x + (point.x - c0.x) * next.scale).toBeCloseTo(anchor.x, 6);
    expect(center.y + (point.y - c0.y) * next.scale).toBeCloseTo(anchor.y, 6);
  });

  it("越过上限时按 4× 算", () => {
    const content = { w: 200, h: 200 };
    const viewport = { w: 100, h: 100 };
    const view = zoomAround({ view: { scale: 3.5, x: 0, y: 0 }, nextScale: 50, anchor: { x: 50, y: 50 }, content, viewport });
    expect(view.scale).toBe(ZOOM_MAX);
  });

  it("缩回 1× 时平移归零（图回到适配居中）", () => {
    const content = { w: 200, h: 200 };
    const viewport = { w: 100, h: 100 };
    const zoomed = zoomAround({ view: start, nextScale: 3, anchor: { x: 20, y: 80 }, content, viewport });
    expect(zoomed.x).not.toBe(0);
    const back = zoomAround({ view: zoomed, nextScale: 1, anchor: { x: 20, y: 80 }, content, viewport });
    expect(back).toEqual({ scale: 1, x: 0, y: 0 });
  });
});