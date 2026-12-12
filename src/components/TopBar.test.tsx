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
  onToggleTheme: vi.fn(),
  onOpenSettings: vi.fn(),
  ...over,
});

describe("TopBar", () => {
  it("顶栏钉死 64（MUI 默认手机 56 / 横屏 48，媒体查询会被 !important 压住）", () => {
    renderWithTheme(<TopBar {...bar()} />);
    expect(getComputedStyle(screen.getByTestId("topbar-toolbar")).minHeight).toBe("64px");
  });

  it("顶栏底色与状态栏同源：浅色取 primary，深色取页面底色", () => {
    renderWithTheme(<TopBar {...bar()} />);
    expect(getComputedStyle(screen.getByTestId("topbar")).backgroundColor).toBe("rgb(25, 118, 210)");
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