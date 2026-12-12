import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Foot } from "./Foot";
import { renderWithTheme } from "../test/render";

/** 默认 props */
const foot = (over: Partial<Parameters<typeof Foot>[0]> = {}) => ({
  disabled: false,
  copiedAll: false,
  safeBottom: 0,
  onCopyAll: vi.fn(),
  ...over,
});

describe("Foot", () => {
  it("默认文案是「复制全部」，点一下交给回调", async () => {
    const onCopyAll = vi.fn();
    renderWithTheme(<Foot {...foot({ onCopyAll })} />);
    expect(screen.getByTestId("btn-copy-all")).toHaveTextContent("复制全部");
    await userEvent.click(screen.getByTestId("btn-copy-all"));
    expect(onCopyAll).toHaveBeenCalledTimes(1);
  });

  it("刚复制过时文案变「已复制」", () => {
    renderWithTheme(<Foot {...foot({ copiedAll: true })} />);
    expect(screen.getByTestId("btn-copy-all")).toHaveTextContent("已复制");
  });

  it("没有行时按钮禁用（不可点）", () => {
    const onCopyAll = vi.fn();
    renderWithTheme(<Foot {...foot({ disabled: true, onCopyAll })} />);
    expect(screen.getByTestId("btn-copy-all")).toBeDisabled();
    expect(onCopyAll).not.toHaveBeenCalled();
  });
});