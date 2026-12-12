import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ImportPanel } from "./ImportPanel";
import { renderWithTheme } from "../test/render";

/** 默认 props，用例只改关心的字段 */
const panel = (over: Partial<Parameters<typeof ImportPanel>[0]> = {}) => ({
  hasImage: false,
  android: false,
  disabled: false,
  onRerun: vi.fn(),
  onPick: vi.fn(),
  ...over,
});

describe("ImportPanel", () => {
  it("没有图时只有三个入口：拍照 / 选择文件 / 剪贴板", () => {
    renderWithTheme(<ImportPanel {...panel()} />);
    expect(screen.getByTestId("import-camera")).toHaveTextContent("拍照");
    expect(screen.getByTestId("import-file")).toHaveTextContent("选择文件");
    expect(screen.getByTestId("import-clipboard")).toHaveTextContent("从剪贴板粘贴");
    expect(screen.queryByTestId("import-rerun")).toBeNull();
  });

  it("有图时多一行「重新识别此图片」", () => {
    renderWithTheme(<ImportPanel {...panel({ hasImage: true })} />);
    expect(screen.getByTestId("import-rerun")).toHaveTextContent("重新识别此图片");
  });

  it("手机文案是「从相册选择」，桌面是「选择文件」", () => {
    const { unmount } = renderWithTheme(<ImportPanel {...panel({ android: true })} />);
    expect(screen.getByTestId("import-file")).toHaveTextContent("从相册选择");
    unmount();
    renderWithTheme(<ImportPanel {...panel({ android: false })} />);
    expect(screen.getByTestId("import-file")).toHaveTextContent("选择文件");
  });

  it("四个入口把各自的 source 交给回调", async () => {
    const onPick = vi.fn();
    const onRerun = vi.fn();
    renderWithTheme(<ImportPanel {...panel({ hasImage: true, onPick, onRerun })} />);
    await userEvent.click(screen.getByTestId("import-rerun"));
    await userEvent.click(screen.getByTestId("import-camera"));
    await userEvent.click(screen.getByTestId("import-file"));
    await userEvent.click(screen.getByTestId("import-clipboard"));
    expect(onRerun).toHaveBeenCalledTimes(1);
    expect(onPick.mock.calls.map((call) => call[0])).toEqual(["camera", "album", "clipboard"]);
  });

  it("提示行说明默认模型与可切换", () => {
    renderWithTheme(<ImportPanel {...panel()} />);
    expect(screen.getByTestId("import-hint")).toHaveTextContent("默认轻量模型");
  });

  it("识别中（disabled）四个入口都不可点", async () => {
    const onPick = vi.fn();
    renderWithTheme(<ImportPanel {...panel({ hasImage: true, disabled: true, onPick })} />);
    for (const id of ["import-rerun", "import-camera", "import-file", "import-clipboard"]) {
      expect(screen.getByTestId(id)).toHaveAttribute("aria-disabled", "true");
    }
    expect(onPick).not.toHaveBeenCalled();
  });
});