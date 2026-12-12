import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RunningBlock } from "./RunningBlock";
import { renderWithTheme } from "../test/render";

describe("RunningBlock", () => {
  it("显示识别中、预计时长与取消按钮", () => {
    renderWithTheme(<RunningBlock safeBottom={0} onCancel={vi.fn()} />);
    expect(screen.getByTestId("running-title")).toHaveTextContent("识别中");
    expect(screen.getByText("预计 1—2 秒")).toBeInTheDocument();
  });

  it("取消按钮把点击交给回调", async () => {
    const onCancel = vi.fn();
    renderWithTheme(<RunningBlock safeBottom={0} onCancel={onCancel} />);
    await userEvent.click(screen.getByTestId("btn-cancel"));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("不做真实百分比：块里没有数字百分比", () => {
    renderWithTheme(<RunningBlock safeBottom={0} onCancel={vi.fn()} />);
    expect(screen.getByTestId("running-block")).not.toHaveTextContent("%");
  });
});