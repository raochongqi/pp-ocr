import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SettingsPopover } from "./SettingsPopover";
import { renderWithTheme } from "../test/render";

/** 默认 props */
const popover = (over: Partial<Parameters<typeof SettingsPopover>[0]> = {}) => ({
  open: true,
  rightInset: 0,
  model: "tiny" as const,
  layoutOn: true,
  stripLineBreaks: true,
  vectorBoxes: true,
  onModel: vi.fn(),
  onLayout: vi.fn(),
  onStripLineBreaks: vi.fn(),
  onVectorBoxes: vi.fn(),
  onClose: vi.fn(),
  ...over,
});

describe("SettingsPopover", () => {
  it("打开时显示四项设置", () => {
    renderWithTheme(<SettingsPopover {...popover()} />);
    expect(screen.getByRole("dialog", { name: "设置" })).toBeInTheDocument();
    expect(screen.getByText("识别模型")).toBeInTheDocument();
    expect(screen.getByText("版面识别")).toBeInTheDocument();
    expect(screen.getByText("移除末尾换行符")).toBeInTheDocument();
    expect(screen.getByText("矢量识别框")).toBeInTheDocument();
  });

  it("关闭时不渲染内容", () => {
    renderWithTheme(<SettingsPopover {...popover({ open: false })} />);
    expect(screen.queryByRole("dialog", { name: "设置" })).toBeNull();
  });

  it("横屏三键：右侧系统栏 48 时浮层右偏移 = 48 + 12，不会被导航条压住", () => {
    renderWithTheme(<SettingsPopover {...popover({ rightInset: 48 })} />);
    expect(getComputedStyle(screen.getByTestId("settings")).right).toBe("60px");
  });

  it("没有右侧系统栏时右偏移回到 12", () => {
    renderWithTheme(<SettingsPopover {...popover({ rightInset: 0 })} />);
    expect(getComputedStyle(screen.getByTestId("settings")).right).toBe("12px");
  });

  it("「完成」关掉浮层", async () => {
    const onClose = vi.fn();
    renderWithTheme(<SettingsPopover {...popover({ onClose })} />);
    await userEvent.click(screen.getByTestId("btn-settings-done"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("切到标准模型把 small 交给回调", async () => {
    const onModel = vi.fn();
    renderWithTheme(<SettingsPopover {...popover({ onModel })} />);
    await userEvent.click(screen.getByTestId("settings-model-small"));
    expect(onModel).toHaveBeenCalledWith("small");
  });

  it("第三项「移除末尾换行符」默认勾上，点一下把 false 交回去", async () => {
    const onStripLineBreaks = vi.fn();
    renderWithTheme(<SettingsPopover {...popover({ onStripLineBreaks })} />);
    const box = screen.getByRole("switch", { name: "移除末尾换行符" }) as HTMLInputElement;
    expect(screen.getByText("移除末尾换行符")).toBeInTheDocument();
    expect(box.checked).toBe(true);
    await userEvent.click(box);
    expect(onStripLineBreaks).toHaveBeenCalledWith(false);
  });

  it("版面开关按当前值取反", async () => {
    const onLayout = vi.fn();
    renderWithTheme(<SettingsPopover {...popover({ layoutOn: true, onLayout })} />);
    await userEvent.click(screen.getByRole("switch", { name: "版面识别" }));
    expect(onLayout).toHaveBeenCalledWith(false);
  });


  it("第四项「矢量识别框」按传入值勾选，点一下把取反后的值交回去（开 → 关、关 → 开）", async () => {
    const onVectorBoxes = vi.fn();
    const first = renderWithTheme(<SettingsPopover {...popover({ vectorBoxes: true, onVectorBoxes })} />);
    const box = screen.getByRole("switch", { name: "矢量识别框" }) as HTMLInputElement;
    expect(box.checked).toBe(true);
    await userEvent.click(box);
    expect(onVectorBoxes).toHaveBeenLastCalledWith(false);
    first.unmount();
    renderWithTheme(<SettingsPopover {...popover({ vectorBoxes: false, onVectorBoxes })} />);
    const off = screen.getByRole("switch", { name: "矢量识别框" }) as HTMLInputElement;
    expect(off.checked).toBe(false);
    await userEvent.click(off);
    expect(onVectorBoxes).toHaveBeenLastCalledWith(true);
  });
});