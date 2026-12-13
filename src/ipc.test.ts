import { describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { open as dialogOpen } from "@tauri-apps/plugin-dialog";
import { readFile as fsReadFile } from "@tauri-apps/plugin-fs";
import { readImage as clipboardReadImage, writeText as clipboardWriteText } from "@tauri-apps/plugin-clipboard-manager";
import {
  COMMANDS,
  appPhase,
  blobToDataUrl,
  imageSize,
  isTauri,
  pickImageAsDataUrl,
  readClipboardImage,
  recognizeDataUrl,
  setSystemBars,
  systemInsets,
  warmupModel,
  writeClipboard,
} from "./ipc";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }));
vi.mock("@tauri-apps/plugin-fs", () => ({ readFile: vi.fn() }));
vi.mock("@tauri-apps/plugin-clipboard-manager", () => ({ readImage: vi.fn(), writeText: vi.fn() }));

const invokeMock = vi.mocked(invoke);
const openMock = vi.mocked(dialogOpen);
const readFileMock = vi.mocked(fsReadFile);
const readImageMock = vi.mocked(clipboardReadImage);
const writeTextMock = vi.mocked(clipboardWriteText);

describe("命令调用形状（接缝：前端 → 后端）", () => {
  it("app_phase 传 model，带回阶段与失败原因", async () => {
    invokeMock.mockResolvedValue({ ocr: "ready", ocr_error: null, layout: "ready" });
    await expect(appPhase("small")).resolves.toEqual({ ocr: "ready", ocr_error: null, layout: "ready" });
    expect(invokeMock).toHaveBeenCalledWith("app_phase", { model: "small" });
  });

  it("warmup_model 传 model，让后端真的去准备这一档", async () => {
    invokeMock.mockResolvedValue(null);
    await warmupModel("small");
    expect(invokeMock).toHaveBeenCalledWith("warmup_model", { model: "small" });
  });

  it("recognize_data_url 传 camelCase 的 dataUrl / model / layout", async () => {
    invokeMock.mockResolvedValue({ image: {}, result: { lines: [] }, regions: [] });
    await recognizeDataUrl({ dataUrl: "data:image/png;base64,AA", model: "tiny", layout: true });
    expect(invokeMock).toHaveBeenCalledWith("recognize_data_url", {
      dataUrl: "data:image/png;base64,AA",
      model: "tiny",
      layout: true,
    });
  });

  it("set_system_bars 传两条栏各自的颜色与图标亮度", async () => {
    invokeMock.mockResolvedValue(null);
    await setSystemBars({ status: 0x15171b, nav: 0xfafafa, statusLight: false, navLight: true });
    expect(invokeMock).toHaveBeenCalledWith("set_system_bars", {
      status: 0x15171b,
      nav: 0xfafafa,
      statusLight: false,
      navLight: true,
    });
  });

  it("命令名表就是后端 handler 表里那几条", () => {
    expect(Object.values(COMMANDS).sort()).toEqual([
      "app_phase",
      "recognize_data_url",
      "set_back_consumable",
      "set_system_bars",
      "system_insets",
      "warmup_model",
    ]);
  });

  it("system_insets 不带参数，拿回上下两个让位高度", async () => {
    invokeMock.mockResolvedValue({ top: 24, bottom: 48 });
    await expect(systemInsets()).resolves.toEqual({ top: 24, bottom: 48 });
    expect(invokeMock).toHaveBeenCalledWith("system_insets", {});
  });

  it("后端报错原样抛给调用方，不被吞掉", async () => {
    invokeMock.mockRejectedValue("识别失败：模型未就绪");
    await expect(recognizeDataUrl({ dataUrl: "x", model: "tiny", layout: false })).rejects.toBe("识别失败：模型未就绪");
  });
});

describe("读图入口", () => {
  it("选图取消返回 null（不算错误）", async () => {
    openMock.mockResolvedValue(null);
    await expect(pickImageAsDataUrl()).resolves.toBe(null);
    expect(readFileMock).not.toHaveBeenCalled();
  });

  it("选到文件时读成 data URL", async () => {
    openMock.mockResolvedValue("C:/tmp/a.png");
    readFileMock.mockResolvedValue(new Uint8Array([137, 80, 78, 71]));
    const out = await pickImageAsDataUrl();
    expect(readFileMock).toHaveBeenCalledWith("C:/tmp/a.png");
    expect(out).toMatch(/^data:/);
  });

  it("剪贴板没有图片时返回 null", async () => {
    readImageMock.mockRejectedValue(new Error("no image"));
    await expect(readClipboardImage()).resolves.toBe(null);
  });

  it("剪贴板有图片时转成 PNG data URL", async () => {
    readImageMock.mockResolvedValue({
      rgba: async () => new Uint8Array(4),
      size: async () => ({ width: 1, height: 1 }),
    } as never);
    const ctx = { createImageData: () => ({ data: new Uint8ClampedArray(4) }), putImageData: () => {} };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,QQ==");
    await expect(readClipboardImage()).resolves.toBe("data:image/png;base64,QQ==");
  });

  it("在 Tauri 里写剪贴板走插件的 writeText", async () => {
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
    writeTextMock.mockResolvedValue(undefined);
    await writeClipboard("第一行");
    expect(writeTextMock).toHaveBeenCalledWith("第一行");
    delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
  });

  it("不在 Tauri 里时退回 navigator.clipboard", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    await writeClipboard("第二行");
    expect(writeText).toHaveBeenCalledWith("第二行");
  });

  it("浏览器不给剪贴板时报错，交给调用方提示", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    await expect(writeClipboard("第三行")).rejects.toThrow("剪贴板");
  });
});

describe("工具函数", () => {
  it("浏览器里 isTauri 为假", () => {
    expect(isTauri()).toBe(false);
  });

  it("blobToDataUrl 产出的串以 data: 开头", async () => {
    const url = await blobToDataUrl(new Blob(["abc"], { type: "text/plain" }));
    expect(url.startsWith("data:")).toBe(true);
  });

  it("读不到尺寸时给 0，交给调用方提示（不能静默按 1×1）", async () => {
    const Original = globalThis.Image;
    class Broken {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      naturalWidth = 0;
      naturalHeight = 0;
      set src(_v: string) {
        setTimeout(() => this.onerror?.(), 0);
      }
    }
    (globalThis as unknown as { Image: unknown }).Image = Broken;
    await expect(imageSize("data:image/png;base64,broken")).resolves.toEqual({ w: 0, h: 0 });
    (globalThis as unknown as { Image: unknown }).Image = Original;
  });
});
