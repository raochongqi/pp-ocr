import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Row } from "./Row";
import { renderWithTheme } from "../test/render";

const line = { id: 3, text: "经研究决定，自 2026 年 6 月 1 日起，", score: 0.969 };

/** 默认 props */
const row = (over: Partial<Parameters<typeof Row>[0]> = {}) => ({
  line,
  selected: false,
  copied: false,
  instant: false,
  onToggle: vi.fn(),
  onCopy: vi.fn(),
  ...over,
});

describe("Row", () => {
  it("给出两位序号、文本与一位小数的置信度", () => {
    renderWithTheme(<Row {...row()} />);
    expect(screen.getByTestId("row-index")).toHaveTextContent("03");
    expect(screen.getByTestId("row-text")).toHaveTextContent(line.text);
    expect(screen.getByTestId("row-score")).toHaveTextContent("96.9%");
  });

  it("置信度低于 98% 时单独标一档", () => {
    const { unmount } = renderWithTheme(<Row {...row()} />);
    expect(screen.getByTestId("row-score")).toHaveAttribute("data-low", "true");
    unmount();
    renderWithTheme(<Row {...row({ line: { ...line, score: 0.995 } })} />);
    expect(screen.getByTestId("row-score")).not.toHaveAttribute("data-low");
  });

  it("点复制按钮把这一行交给回调，点文本本身不勾选", async () => {
    const onCopy = vi.fn();
    const onToggle = vi.fn();
    renderWithTheme(<Row {...row({ onCopy, onToggle })} />);
    await userEvent.click(screen.getByTestId("row-copy"));
    expect(onCopy).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByTestId("row-text"));
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("勾选框把切换交给回调并反映选中态", async () => {
    const onToggle = vi.fn();
    renderWithTheme(<Row {...row({ onToggle, selected: true })} />);
    expect(screen.getByRole("checkbox", { name: "勾选这一行" })).toBeChecked();
    await userEvent.click(screen.getByRole("checkbox", { name: "勾选这一行" }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("刚复制过时对勾替换复制图标", () => {
    const { container } = renderWithTheme(<Row {...row({ copied: true })} />);
    expect(container.querySelector("svg[data-testid=\"CheckIcon\"]")).not.toBeNull();
  });
});