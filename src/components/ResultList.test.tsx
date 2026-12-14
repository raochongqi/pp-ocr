import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { ResultList } from "./ResultList";
import { renderWithTheme } from "../test/render";
import type { Line } from "../data";
import type { Region } from "../ipc";

const lines: Line[] = [
  { id: 1, text: "标题", score: 0.99 },
  { id: 2, text: "正文一", score: 0.99 },
  { id: 3, text: "正文二", score: 0.99 },
];
const regions: Region[] = [
  { order: 1, class: "doc_title", x: 0, y: 0, w: 1, h: 0.1, lines: [0] },
  { order: 2, class: "text", x: 0, y: 0.1, w: 1, h: 0.4, lines: [1, 2] },
];

/** 默认 props */
const list = (over: Partial<Parameters<typeof ResultList>[0]> = {}) => ({
  view: "para" as const,
  lines,
  regions,
  selected: new Set<number>(),
  copied: -1,
  expanded: new Set<number>(),
  onToggle: vi.fn(),
  onToggleGroup: vi.fn(),
  onCopy: vi.fn(),
  onToggleExpand: vi.fn(),
  ...over,
});

describe("ResultList", () => {
  it("段落视图按区域分块，空段落不渲染", () => {
    renderWithTheme(<ResultList {...list()} />);
    expect(screen.getAllByTestId("para-block")).toHaveLength(2);
    expect(screen.queryAllByTestId("row")).toHaveLength(0);
  });

  it("段内视图在每块里逐行渲染", () => {
    renderWithTheme(<ResultList {...list({ view: "inside" })} />);
    expect(screen.getAllByTestId("row")).toHaveLength(3);
  });

  it("行视图平铺全部行", () => {
    renderWithTheme(<ResultList {...list({ view: "line" })} />);
    expect(screen.getAllByTestId("row")).toHaveLength(3);
    expect(screen.queryAllByTestId("para-block")).toHaveLength(0);
  });

  it("没有版面区域时退回行视图", () => {
    renderWithTheme(<ResultList {...list({ regions: [] })} />);
    expect(screen.getAllByTestId("row")).toHaveLength(3);
  });

  it("0 行时给一句话空态", () => {
    renderWithTheme(<ResultList {...list({ lines: [], regions: [] })} />);
    expect(screen.getByTestId("result-empty")).toHaveTextContent("没有识别到文字");
  });

  it("行数超过 200 时进入降级（补间时长归零）", () => {
    const many: Line[] = Array.from({ length: 201 }, (_, i) => ({ id: i + 1, text: `第 ${i + 1} 行`, score: 0.99 }));
    const { unmount } = renderWithTheme(<ResultList {...list({ view: "line", lines: many, regions: [] })} />);
    expect(getComputedStyle(screen.getAllByTestId("row")[0]).transitionDuration.startsWith("0s")).toBe(true);
    unmount();
    renderWithTheme(<ResultList {...list({ view: "line" })} />);
    expect(getComputedStyle(screen.getAllByTestId("row")[0]).transitionDuration).toContain("0.12s");
  });
});