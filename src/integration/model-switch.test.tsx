import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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
  // 「没有已存值」那条要求干净的 localStorage；用例之间也别串味
  window.localStorage.clear();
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

describe("失败后重试不能停在失败态（真机 F1 的竞争）", () => {
  it("重试时轮询必须等加载请求落定，不许读到旧的 failed 就停死", async () => {
    const click = user();
    const backend = getBackend();
    backend.tauri = true;
    /** 加载请求是否已经落定：落定之后后端状态才可能变 */
    let warmupDone = false;
    /** 重试之后、请求落定之前，轮询有没有抢跑去问 */
    let pollsBeforeWarmup = 0;
    let recovering = false;

    backend.appPhase.mockImplementation(async () => {
      if (recovering && !warmupDone) pollsBeforeWarmup += 1;
      const ocr = warmupDone ? "ready" : "failed";
      return { ocr, ocr_error: ocr === "failed" ? "模型文件损坏" : null, layout: "ready" } as AppPhase;
    });

    renderApp();
    await waitFor(() => expect(screen.getByTestId("topbar-status")).toHaveTextContent("模型加载失败"));

    // 模拟真机：请求要过一会儿才被处理后端，期间 app_phase 仍是上一轮的 failed
    recovering = true;
    backend.warmupModel.mockImplementation(
      () => new Promise<void>((done) => setTimeout(() => { warmupDone = true; done(); }, 300)),
    );

    await click.click(screen.getByTestId("btn-error-retry"));

    await waitFor(() => expect(screen.getByTestId("topbar-status")).toHaveTextContent("离线"), { timeout: 3000 });
    expect(pollsBeforeWarmup).toBe(0);
  });
});

describe("状态查询失败也要有终止态（审核 F-R2-3）", () => {
  it("app_phase 拒绝时给出可读失败，不是一直「加载中」", async () => {
    getBackend().tauri = true;
    getBackend().warmupModel.mockResolvedValue(undefined);
    getBackend().appPhase.mockRejectedValue("IPC 断了");
    renderApp();

    await waitFor(() => expect(screen.getByTestId("topbar-status")).toHaveTextContent("模型加载失败"));
    expect(screen.getByTestId("errorbar")).toHaveTextContent("读取模型状态失败，请重试");
  });
});

describe("默认档与手动切换（用户 2026-12-12T22:2x 拍板）", () => {
  it("没有已存值时默认轻量：挂载就请求 tiny，且不请求 small", async () => {
    getBackend().tauri = true;
    window.localStorage.clear();
    renderApp();
    await waitFor(() => expect(getBackend().warmupModel).toHaveBeenCalledWith("tiny"));
    expect(getBackend().warmupModel).not.toHaveBeenCalledWith("small");
  });

  it("已存标准档时按存的来，不被默认值覆盖", async () => {
    getBackend().tauri = true;
    window.localStorage.setItem("ppocr.model", "small");
    renderApp();
    await waitFor(() => expect(getBackend().warmupModel).toHaveBeenCalledWith("small"));
  });

  it("不存在自动切档路径：档位只由用户点击改变", () => {
    const app = readFileSync(resolve(__dirname, "..", "App.tsx"), "utf8");
    // 只有 changeModel 里那一次 setModel：没有定时器 / 按图大小 / 按性能去自动升级
    expect([...app.matchAll(/setModel\(/g)]).toHaveLength(1);
    expect(app).toContain("if (next === model) return;");
    // 请求后端准备时只传当前档位，不会传死值
    expect([...app.matchAll(/warmupModel\(/g)]).toHaveLength(1);
    expect(app).toContain("warmupModel(model)");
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
