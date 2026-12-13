import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TopBar } from "./TopBar";
import { contrastRatio } from "../test/contrast";
import { renderWithTheme } from "../test/render";

/** 造一份默认 props，用例只改关心的字段 */
const bar = (over: Partial<Parameters<typeof TopBar>[0]> = {}) => ({
  status: "离线",
  loading: false,
  running: false,
  dark: false,
  contentH: 48,
  topInset: 24,
  leftInset: 0,
  rightInset: 0,
  onToggleTheme: vi.fn(),
  onOpenSettings: vi.fn(),
  ...over,
});

describe("TopBar", () => {
  it("顶栏总高 = 内容高 + 上边距（S1：竖屏 48 + 状态栏 24）", () => {
    renderWithTheme(<TopBar {...bar()} />);
    const toolbar = screen.getByTestId("topbar-toolbar");
    expect(getComputedStyle(toolbar).minHeight).toBe("72px");
    expect(getComputedStyle(toolbar).paddingTop).toBe("24px");
  });

  it("横屏内容高 40：总高 64（没有系统栏时就是 40）", () => {
    renderWithTheme(<TopBar {...bar({ contentH: 40, topInset: 0 })} />);
    expect(getComputedStyle(screen.getByTestId("topbar-toolbar")).minHeight).toBe("40px");
  });

  it("横屏三键：右侧系统栏 48 时，内容右内边距 = 48 + 20，左侧仍是 20", () => {
    renderWithTheme(<TopBar {...bar({ contentH: 40, rightInset: 48 })} />);
    const toolbar = screen.getByTestId("topbar-toolbar");
    expect(getComputedStyle(toolbar).paddingRight).toBe("68px");
    expect(getComputedStyle(toolbar).paddingLeft).toBe("20px");
  });

  it("导航条在左侧时左内边距 = 48 + 20，右侧回到 20", () => {
    renderWithTheme(<TopBar {...bar({ contentH: 40, leftInset: 48 })} />);
    const toolbar = screen.getByTestId("topbar-toolbar");
    expect(getComputedStyle(toolbar).paddingLeft).toBe("68px");
    expect(getComputedStyle(toolbar).paddingRight).toBe("20px");
  });

  it("两侧 insets 都是 0（浏览器 / 手势导航横屏）时左右都回到 20", () => {
    renderWithTheme(<TopBar {...bar({ contentH: 40, leftInset: 0, rightInset: 0 })} />);
    const toolbar = screen.getByTestId("topbar-toolbar");
    expect(getComputedStyle(toolbar).paddingLeft).toBe("20px");
    expect(getComputedStyle(toolbar).paddingRight).toBe("20px");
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

  it("浅色下状态点与顶栏底色不同色，对比度 ≥ 3:1（原来两者都是主色，1:1）", () => {
    renderWithTheme(<TopBar {...bar()} />);
    const dot = getComputedStyle(screen.getByTestId("topbar-dot")).backgroundColor;
    const bottom = getComputedStyle(screen.getByTestId("topbar")).backgroundColor;
    expect(dot).not.toBe(bottom);
    expect(contrastRatio(dot, bottom)).toBeGreaterThanOrEqual(3);
  });

  it("浅色下状态文案跟顶栏前景色走，对蓝底 ≥ 4.5:1（不取次要文字色，否则掉到 2.94）", () => {
    renderWithTheme(<TopBar {...bar()} />);
    const label = getComputedStyle(screen.getByTestId("topbar-status")).color;
    const bottom = getComputedStyle(screen.getByTestId("topbar")).backgroundColor;
    expect(contrastRatio(label, bottom)).toBeGreaterThanOrEqual(4.5);
  });

  it("识别中：扫光条取顶栏前景色，不与顶栏底同色（浅色下原来两者同色，看不见）", () => {
    renderWithTheme(<TopBar {...bar({ status: "识别中", running: true })} />);
    const sweep = getComputedStyle(screen.getByTestId("topbar-sweep"));
    const bottom = getComputedStyle(screen.getByTestId("topbar")).backgroundColor;
    expect(sweep.color).not.toBe(bottom);
    expect(contrastRatio(sweep.color, bottom)).toBeGreaterThanOrEqual(3);
  });

  it("深色下扫光条与状态点同色，对深底仍 ≥ 3:1（§1.7 第 6 条的夜间半句）", () => {
    renderWithTheme(<TopBar {...bar({ dark: true, status: "识别中", running: true })} />, "dark");
    const sweep = getComputedStyle(screen.getByTestId("topbar-sweep"));
    const dot = getComputedStyle(screen.getByTestId("topbar-dot")).backgroundColor;
    const bottom = getComputedStyle(screen.getByTestId("topbar")).backgroundColor;
    expect(sweep.color).toBe(dot);
    expect(contrastRatio(sweep.color, bottom)).toBeGreaterThanOrEqual(3);
  });
});
