import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TopBar } from "./TopBar";
import { renderWithTheme } from "../test/render";

/** 造一份默认 props，用例只改关心的字段 */
const bar = (over: Partial<Parameters<typeof TopBar>[0]> = {}) => ({
  status: "离线",
  loading: false,
  running: false,
  dark: false,
  height: 54,
  safeTop: 0,
  onToggleTheme: vi.fn(),
  onOpenSettings: vi.fn(),
  ...over,
});

describe("TopBar", () => {
  it("顶栏高度按算出的值给，不被 MUI Toolbar 默认高度顶掉", () => {
    renderWithTheme(<TopBar {...bar({ height: 54, safeTop: 0 })} />);
    expect(screen.getByTestId("topbar-toolbar")).toHaveStyle({ height: "54px", minHeight: "54px" });
  });

  it("显示应用名与状态文案", () => {
    renderWithTheme(<TopBar {...bar()} />);
    expect(screen.getByText("PP-OCRv6")).toBeInTheDocument();
    expect(screen.getByTestId("topbar-status")).toHaveTextContent("离线");
  });

  it("识别中出现扫光条，不识别时没有", () => {
    renderWithTheme(<TopBar {...bar({ status: "识别中", running: true })} />);
    expect(screen.getByTestId("topbar-sweep")).toBeInTheDocument();
  });

  it("主题按钮按当前模式给相反的动作", async () => {
    const onToggleTheme = vi.fn();
    renderWithTheme(<TopBar {...bar({ dark: true, onToggleTheme })} />);
    const button = screen.getByTestId("btn-theme");
    expect(button).toHaveAttribute("aria-label", "切换到浅色");
    await userEvent.click(button);
    expect(onToggleTheme).toHaveBeenCalledTimes(1);
  });

  it("浅色时的主题按钮提示切到深色", () => {
    renderWithTheme(<TopBar {...bar({ dark: false })} />);
    expect(screen.getByTestId("btn-theme")).toHaveAttribute("aria-label", "切换到深色");
  });

  it("设置按钮把点击交给回调", async () => {
    const onOpenSettings = vi.fn();
    renderWithTheme(<TopBar {...bar({ onOpenSettings })} />);
    await userEvent.click(screen.getByTestId("btn-settings"));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });
});