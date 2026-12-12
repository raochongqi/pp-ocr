import { describe, expect, it, vi, afterEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CameraView } from "./CameraView";
import { renderWithTheme } from "../test/render";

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
    renderWithTheme(<CameraView safeBottom={0} onCapture={vi.fn()} onClose={onClose} />);
    await waitFor(() => expect(screen.getByTestId("camera-error")).toHaveTextContent("Permission denied"));
    await userEvent.click(screen.getByTestId("camera-close"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("预览未就绪前快门不可用", async () => {
    stubCamera(() => Promise.reject(new Error("no device")));
    renderWithTheme(<CameraView safeBottom={0} onCapture={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByTestId("camera-shutter")).toBeDisabled();
  });

  it("快门连点只认第一帧", async () => {
    stubCamera(() => Promise.resolve(fakeStream()));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: () => {} } as never);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/jpeg;base64,AA");
    const onCapture = vi.fn();
    renderWithTheme(<CameraView safeBottom={0} onCapture={onCapture} onClose={vi.fn()} />);
    const video = screen.getByTestId("camera-video") as HTMLVideoElement;
    Object.defineProperty(video, "videoWidth", { configurable: true, value: 640 });
    Object.defineProperty(video, "videoHeight", { configurable: true, value: 480 });
    await waitFor(() => expect(screen.getByTestId("camera-shutter")).toBeEnabled());
    const shutter = screen.getByTestId("camera-shutter");
    await userEvent.click(shutter);
    await userEvent.click(shutter);
    expect(onCapture).toHaveBeenCalledTimes(1);
  });

  it("关闭时停掉所有视频轨，不留后台采集", async () => {
    const stop = vi.fn();
    stubCamera(() => Promise.resolve({ getTracks: () => [{ stop }] } as unknown as MediaStream));
    const { unmount } = renderWithTheme(<CameraView safeBottom={0} onCapture={vi.fn()} onClose={vi.fn()} />);
    await waitFor(() => expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalled());
    unmount();
    expect(stop).toHaveBeenCalled();
  });
});