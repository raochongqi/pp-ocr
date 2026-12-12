import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AppPhase } from "../ipc";
import { getBackend, renderApp, resetBackend, setEnv } from "./helpers";

const user = () => userEvent.setup();

/** 后端回包：某个阶段 */
const phaseOf = (ocr: AppPhase["ocr"], ocr_error: string | null = null): AppPhase => ({
  ocr,
  ocr_error,
  layout: "ready",
});

beforeEach(() => {
  resetBackend();
  setEnv(1280, 800);
});

describe("切档真的会发起加载（真机 bug：只有轮询，没人去加载）", () => {
  it("挂载时就按当前档位请求一次，冷启动不等用户点", async () => {
    getBackend().tauri = true;
    renderApp();
    await waitFor(() => expect(getBackend().warmupModel).toHaveBeenCalledWith("tiny"));
  });

  it("切到标准档请求 small，顶栏留在「加载模型中」", async () => {
    const click = user();
    getBackend().tauri = true;
    getBackend().appPhase.mockResolvedValue(phaseOf("loading"));
    renderApp();
    await waitFor(() => expect(getBackend().warmupModel).toHaveBeenCalledWith("tiny"));

    await click.click(screen.getByTestId("btn-settings"));
    await click.click(screen.getByTestId("settings-model-small"));

    await waitFor(() => expect(getBackend().warmupModel).toHaveBeenCalledWith("small"));
    expect(screen.getByTestId("topbar-status")).toHaveTextContent("加载模型中");
  });
});

describe("三态可区分（加载中 / 就绪 / 失败）", () => {
  it("就绪后顶栏说「离线」", async () => {
    getBackend().tauri = true;
    getBackend().appPhase.mockResolvedValue(phaseOf("ready"));
    renderApp();
    await waitFor(() => expect(screen.getByTestId("topbar-status")).toHaveTextContent("离线"));
  });

  it("失败时顶栏说「模型加载失败」，错误条给出原因，并且不再轮询", async () => {
    getBackend().tauri = true;
    getBackend().appPhase.mockResolvedValue(phaseOf("failed", "解压 rec.onnx 失败：磁盘满"));
    renderApp();

    await waitFor(() => expect(screen.getByTestId("topbar-status")).toHaveTextContent("模型加载失败"));
    expect(screen.getByTestId("errorbar")).toHaveTextContent("解压 rec.onnx 失败：磁盘满");

    const calls = getBackend().appPhase.mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 1400));
    expect(getBackend().appPhase.mock.calls.length).toBe(calls);
  });

  it("失败后错误条上有「重试」，点它会重新发起加载", async () => {
    const click = user();
    getBackend().tauri = true;
    getBackend().appPhase.mockResolvedValue(phaseOf("failed", "模型文件损坏"));
    renderApp();
    await waitFor(() => expect(screen.getByTestId("topbar-status")).toHaveTextContent("模型加载失败"));
    expect(getBackend().warmupModel).toHaveBeenCalledTimes(1);

    await click.click(screen.getByTestId("btn-error-retry"));

    await waitFor(() => expect(getBackend().warmupModel).toHaveBeenCalledTimes(2));
  });

  it("没失败时错误条不给「重试」", async () => {
    getBackend().tauri = true;
    getBackend().appPhase.mockResolvedValue(phaseOf("ready"));
    renderApp();
    await waitFor(() => expect(screen.getByTestId("topbar-status")).toHaveTextContent("离线"));
    expect(screen.queryByTestId("btn-error-retry")).toBeNull();
  });

  it("就绪状态下连点同一档位不会重复请求", async () => {
    const click = user();
    getBackend().tauri = true;
    getBackend().appPhase.mockResolvedValue(phaseOf("ready"));
    renderApp();
    await waitFor(() => expect(screen.getByTestId("topbar-status")).toHaveTextContent("离线"));

    await click.click(screen.getByTestId("btn-settings"));
    await click.click(screen.getByTestId("settings-model-tiny"));
    await click.click(screen.getByTestId("settings-model-tiny"));
    expect(getBackend().warmupModel).toHaveBeenCalledTimes(1);
  });
});

describe("切档后立刻识别用的是目标档", () => {
  it("切到标准档后立刻识别：发出去的是 small，不拿轻量档凑合", async () => {
    const click = user();
    getBackend().tauri = true;
    getBackend().pickImageAsDataUrl.mockResolvedValue("data:image/png;base64,AA");
    renderApp();
    await waitFor(() => expect(getBackend().warmupModel).toHaveBeenCalledWith("tiny"));

    await click.click(screen.getByTestId("btn-settings"));
    await click.click(screen.getByTestId("settings-model-small"));
    await click.click(screen.getByTestId("btn-settings-done"));
    await click.click(screen.getByTestId("import-file"));

    await waitFor(() => expect(getBackend().recognize).toHaveBeenCalledTimes(1));
    expect(getBackend().recognize.mock.calls[0][0]).toMatchObject({ model: "small" });
  });
});
