import { describe, expect, it, vi, afterEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CameraView } from "./CameraView";
import { renderWithTheme } from "../test/render";

/** 默认 props：没有系统栏 */
const camera = (over: Partial<Parameters<typeof CameraView>[0]> = {}) => ({
  onCapture: vi.fn(),
  onClose: vi.fn(),
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
  ...over,
});

/** 造一条假视频轨 */
const fakeStream = () => ({ getTracks: () => [{ stop: vi.fn() }] }) as unknown as MediaStream;

/** 替换 getMediaDevices */
const stubCamera = (impl: () => Promise<MediaStream>) => {
  const getUserMedia = vi.fn(impl);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
  return getUserMedia;
};

afterEach(() => {
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: undefined });
});

describe("CameraView", () => {
  it("打不开相机时在取景区里给一句话原因，仍可关闭", async () => {
    stubCamera(() => Promise.reject(new Error("Permission denied")));
    const onClose = vi.fn();
    renderWithTheme(<CameraView {...camera({ onClose })} />);
    await waitFor(() => expect(screen.getByTestId("camera-error")).toHaveTextContent("Permission denied"));
    await userEvent.click(screen.getByTestId("camera-close"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("预览未就绪前快门不可用", async () => {
    stubCamera(() => Promise.reject(new Error("no device")));
    renderWithTheme(<CameraView {...camera()} />);
    expect(screen.getByTestId("camera-shutter")).toBeDisabled();
  });

  it("快门连点只认第一帧", async () => {
    stubCamera(() => Promise.resolve(fakeStream()));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: () => {} } as never);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/jpeg;base64,AA");
    const onCapture = vi.fn();
    renderWithTheme(<CameraView {...camera({ onCapture })} />);
    const video = screen.getByTestId("camera-video") as HTMLVideoElement;
    Object.defineProperty(video, "videoWidth", { configurable: true, value: 640 });
    Object.defineProperty(video, "videoHeight", { configurable: true, value: 480 });
    await waitFor(() => expect(screen.getByTestId("camera-shutter")).toBeEnabled());
    const shutter = screen.getByTestId("camera-shutter");
    await userEvent.click(shutter);
    await userEvent.click(shutter);
    expect(onCapture).toHaveBeenCalledTimes(1);
  });

  it("底部条按 insets 让位：横屏右侧栏 48 时右边距 = 48 + 22，竖屏底栏 48 时下内边距 48", () => {
    renderWithTheme(<CameraView {...camera({ insets: { top: 24, bottom: 48, left: 0, right: 48 } })} />);
    const bar = getComputedStyle(screen.getByTestId("camera-bar"));
    expect(bar.paddingBottom).toBe("48px");
    expect(bar.paddingLeft).toBe("22px");
    expect(bar.paddingRight).toBe("70px");
  });

  it("四角标记按 insets 收进安全区（左上 58/42、右下 26/154）", () => {
    renderWithTheme(<CameraView {...camera({ insets: { top: 24, bottom: 48, left: 40, right: 8 } })} />);
    const corners = Array.from(screen.getByTestId("camera-corners").children).map((el) => getComputedStyle(el as HTMLElement));
    expect(corners[0].left).toBe("58px");
    expect(corners[0].top).toBe("42px");
    expect(corners[3].right).toBe("26px");
    expect(corners[3].bottom).toBe("154px");
  });

  it("没有系统栏时底部条回到设计尺寸（左右 22、下 0）", () => {
    renderWithTheme(<CameraView {...camera()} />);
    const bar = getComputedStyle(screen.getByTestId("camera-bar"));
    expect(bar.paddingBottom).toBe("0px");
    expect(bar.paddingLeft).toBe("22px");
    expect(bar.paddingRight).toBe("22px");
  });

  it("关闭时停掉所有视频轨，不留后台采集", async () => {
    const stop = vi.fn();
    stubCamera(() => Promise.resolve({ getTracks: () => [{ stop }] } as unknown as MediaStream));
    const { unmount } = renderWithTheme(<CameraView {...camera()} />);
    await waitFor(() => expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalled());
    unmount();
    expect(stop).toHaveBeenCalled();
  });
});