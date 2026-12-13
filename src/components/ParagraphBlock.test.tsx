import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ParagraphBlock } from "./ParagraphBlock";
import { renderWithTheme } from "../test/render";
import type { Line } from "../data";

const lines: Line[] = [
  { id: 1, text: "各入驻单位：", score: 0.99 },
  { id: 2, text: "特此通知", score: 0.98 },
];
const region = { order: 1, class: "doc_title", x: 0, y: 0, w: 1, h: 0.2, lines: [0, 1] };

/** 默认 props */
const block = (over: Partial<Parameters<typeof ParagraphBlock>[0]> = {}) => ({
  region,
  lines,
  mode: "para" as const,
  expanded: false,
  selected: new Set<number>(),
  copied: -1,
  instant: false,
  onToggleExpand: vi.fn(),
  onToggle: vi.fn(),
  onToggleGroup: vi.fn(),
  onCopy: vi.fn(),
  ...over,
});

describe("ParagraphBlock", () => {
  it("块头给出类别标签与行数，正文是整段拼接", () => {
    renderWithTheme(<ParagraphBlock {...block()} />);
    expect(screen.getByTestId("para-block")).toHaveTextContent("标题");
    expect(screen.getByTestId("para-block")).toHaveTextContent("2 行");
    expect(screen.getByTestId("para-text")).toHaveTextContent("各入驻单位：特此通知");
  });

  it("整段没选时点勾选框：整段的行 id 一次性交给回调（全选）", async () => {
    const onToggleGroup = vi.fn();
    renderWithTheme(<ParagraphBlock {...block({ onToggleGroup })} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "勾选这一段" }));
    expect(onToggleGroup.mock.calls).toEqual([[[1, 2]]]);
  });

  it("部分选中时点勾选框也是整段（不是逐行反选）", async () => {
    const onToggleGroup = vi.fn();
    renderWithTheme(<ParagraphBlock {...block({ selected: new Set([1]), onToggleGroup })} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "勾选这一段" }));
    expect(onToggleGroup.mock.calls).toEqual([[[1, 2]]]);
  });

  it("整段都选中时勾选框为选中", () => {
    renderWithTheme(<ParagraphBlock {...block({ selected: new Set([1, 2]) })} />);
    expect(screen.getByRole("checkbox", { name: "勾选这一段" })).toBeChecked();
  });

  it("部分选中时勾选框不选中（靠行自己的选中态体现）", () => {
    renderWithTheme(<ParagraphBlock {...block({ selected: new Set([1]) })} />);
    expect(screen.getByRole("checkbox", { name: "勾选这一段" })).not.toBeChecked();
  });

  it("段内视图逐行渲染，行数与数据一致", () => {
    renderWithTheme(<ParagraphBlock {...block({ mode: "inside" })} />);
    expect(screen.getAllByTestId("row")).toHaveLength(2);
  });

  it("已展开时显示「收起」，点块头切换", async () => {
    const onToggleExpand = vi.fn();
    renderWithTheme(<ParagraphBlock {...block({ expanded: true, onToggleExpand })} />);
    expect(screen.getByTestId("para-expand")).toHaveTextContent("收起");
    await userEvent.click(screen.getByTestId("para-head"));
    expect(onToggleExpand).toHaveBeenCalledTimes(1);
  });
});