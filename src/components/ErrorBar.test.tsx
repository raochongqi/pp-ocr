import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ErrorBar } from "./ErrorBar";
import { renderWithTheme } from "../test/render";

describe("ErrorBar", () => {
  it("有错误时显示一句话文案", () => {
    renderWithTheme(<ErrorBar message="剪贴板里没有图片" onClose={vi.fn()} topBarH={54} />);
    expect(screen.getByTestId("errorbar-text")).toHaveTextContent("剪贴板里没有图片");
  });

  it("关闭按钮把点击交给回调", async () => {
    const onClose = vi.fn();
    renderWithTheme(<ErrorBar message="复制失败" onClose={onClose} topBarH={54} />);
    await userEvent.click(screen.getByTestId("btn-error-close"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("给了次要动作时显示按钮，点击交给回调", async () => {
    const onAction = vi.fn();
    renderWithTheme(
      <ErrorBar message="模型加载失败" onClose={vi.fn()} action={{ label: "重试", onClick: onAction }} topBarH={54} />,
    );
    await userEvent.click(screen.getByTestId("btn-error-retry"));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("btn-error-retry")).toHaveTextContent("重试");
  });

  it("没有错误时不渲染（收起态高 0）", () => {
    renderWithTheme(<ErrorBar message="" onClose={vi.fn()} topBarH={54} />);
    expect(screen.queryByTestId("errorbar")).toBeNull();
  });
});