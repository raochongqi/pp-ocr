import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getBackend, renderApp, resetBackend, setEnv } from "./helpers";

const user = () => userEvent.setup();

beforeEach(() => {
  resetBackend();
  setEnv(1280, 800);
});

describe("连点与重复触发（§5.8）", () => {
  it("识别进行中按 Ctrl+V 不会再发起一次识别", async () => {
    const click = user();
    getBackend().tauri = true;
    getBackend().pickImageAsDataUrl.mockResolvedValue("data:image/png;base64,AA");
    getBackend().recognize.mockReturnValue(new Promise(() => {}));
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await waitFor(() => expect(screen.getByTestId("running-block")).toBeInTheDocument());
    await click.keyboard("{Control>}v{/Control}");
    expect(getBackend().readClipboardImage).not.toHaveBeenCalled();
    expect(getBackend().pickImageAsDataUrl).toHaveBeenCalledTimes(1);
  });

  it("设置里连点同一档位不会重复重建引擎（只轮询一次）", async () => {
    const click = user();
    getBackend().tauri = true;
    renderApp();
    await waitFor(() => expect(getBackend().appPhase).toHaveBeenCalled());
    const before = getBackend().appPhase.mock.calls.length;
    await click.click(screen.getByTestId("btn-settings"));
    await click.click(screen.getByTestId("settings-model-tiny"));
    await click.click(screen.getByTestId("settings-model-tiny"));
    expect(getBackend().appPhase.mock.calls.length).toBe(before);
  });
});

describe("粘贴快捷键（§2.3）", () => {
  it("空闲时 Ctrl+V 会去读剪贴板并发起识别", async () => {
    const click = user();
    getBackend().tauri = true;
    getBackend().readClipboardImage.mockResolvedValue("data:image/png;base64,AA");
    renderApp();
    await click.keyboard("{Control>}v{/Control}");
    await waitFor(() => expect(getBackend().readClipboardImage).toHaveBeenCalledTimes(1));
    expect(getBackend().recognize).toHaveBeenCalledTimes(1);
  });
});

describe("拖放（§2.13）", () => {
  it("拖入非图片文件被忽略，不报错也不进识别", async () => {
    renderApp();
    const app = screen.getByTestId("app");
    const file = new File(["hello"], "a.txt", { type: "text/plain" });
    fireEvent.drop(app, { dataTransfer: { files: [file], types: ["Files"] } });
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker");
    expect(screen.queryByTestId("errorbar")).toBeNull();
  });

  it("拖入图片文件走识别流程", async () => {
    renderApp();
    const app = screen.getByTestId("app");
    const file = new File(["png"], "a.png", { type: "image/png" });
    fireEvent.dragOver(app, { dataTransfer: { files: [file], types: ["Files"] } });
    expect(screen.getByTestId("drop-hint")).toBeInTheDocument();
    fireEvent.drop(app, { dataTransfer: { files: [file], types: ["Files"] } });
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "running"));
    expect(screen.queryByTestId("drop-hint")).toBeNull();
  });
});