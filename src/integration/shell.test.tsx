import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ANDROID_UA, getBackend, renderApp, resetBackend, setEnv } from "./helpers";

/** 演示识别要 1.6 秒，等它把结果推上来 */
async function finishRecognition() {
  await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
}

/** 每个用例现开一个 userEvent（真实定时器，配合演示延时） */
const user = () => userEvent.setup();

beforeEach(() => {
  resetBackend();
  setEnv(1280, 800);
});

describe("取图链路（T1 / T3 / T4 / T6）", () => {
  it("桌面空态列出三个导入入口，顶栏显示离线", () => {
    renderApp();
    expect(screen.getByTestId("import-camera")).toBeInTheDocument();
    expect(screen.getByTestId("import-file")).toBeInTheDocument();
    expect(screen.getByTestId("import-clipboard")).toBeInTheDocument();
    expect(screen.getByTestId("topbar-status")).toHaveTextContent("离线");
  });

  it("选文件后进识别中，识别中入口全部不可点（T1 + §5.8）", async () => {
    const click = user();
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    expect(await screen.findByTestId("running-block")).toBeInTheDocument();
    await click.click(screen.getByTestId("tab-import"));
    expect(screen.getByTestId("import-file")).toHaveAttribute("aria-disabled", "true");
  });

  it("识别成功进结果态：段数 / 行数 / 耗时来自回包", async () => {
    const click = user();
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await finishRecognition();
    expect(screen.getByTestId("result-head")).toHaveTextContent("2 段 · 14 行");
    expect(screen.getByTestId("result-seconds")).toHaveTextContent("2.85 s");
  });

  it("取消识别回选择器，图片保留（T4）", async () => {
    const click = user();
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await click.click(await screen.findByTestId("btn-cancel"));
    expect(screen.queryByTestId("running-block")).toBeNull();
    expect(screen.getByTestId("import-rerun")).toBeInTheDocument();
  });

  it("识别失败：错误条给原因并回选择器（T3）", async () => {
    const click = user();
    getBackend().tauri = true;
    getBackend().pickImageAsDataUrl.mockResolvedValue("data:image/png;base64,AA");
    getBackend().recognize.mockRejectedValue("识别失败：模型未就绪");
    getBackend().appPhase.mockResolvedValue({ ocr: "ready", ocr_error: null, layout: "ready" });
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await waitFor(() => expect(screen.getByTestId("errorbar-text")).toHaveTextContent("识别失败：模型未就绪"));
    expect(screen.queryByTestId("running-block")).toBeNull();
  });

  it("剪贴板里没有图片：给错误条，界面不跳（T6 的兄弟路径）", async () => {
    const click = user();
    getBackend().tauri = true;
    getBackend().readClipboardImage.mockResolvedValue(null);
    renderApp();
    await click.click(screen.getByTestId("import-clipboard"));
    await waitFor(() => expect(screen.getByTestId("errorbar-text")).toHaveTextContent("剪贴板里没有图片"));
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker");
  });

  it("系统选择器取消（拿到 null）不报错，界面不动", async () => {
    const click = user();
    getBackend().tauri = true;
    getBackend().pickImageAsDataUrl.mockResolvedValue(null);
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    expect(screen.queryByTestId("errorbar")).toBeNull();
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker");
  });

  it("图片解码失败：错误条给一句话，图仍占位，不进识别（§5.2）", async () => {
    const click = user();
    getBackend().tauri = true;
    getBackend().pickImageAsDataUrl.mockResolvedValue("data:image/png;base64,BROKEN");
    getBackend().imageSize.mockResolvedValue({ w: 0, h: 0 });
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await waitFor(() => expect(screen.getByTestId("errorbar-text")).toHaveTextContent("图片读不出来"));
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker");
    expect(screen.queryByTestId("running-block")).toBeNull();
    expect(screen.getByTestId("stage-image")).toBeInTheDocument();
  });

  it("没识别过时，结果页签给「还没有识别结果」+「去导入」，不给数字（用户 2026-12-12T16:36）", async () => {
    const click = user();
    renderApp();
    await click.click(screen.getByTestId("tab-result"));
    expect(screen.getByTestId("result-never-text")).toHaveTextContent("还没有识别结果");
    expect(screen.queryByTestId("result-count")).toBeNull();
    expect(screen.queryByTestId("btn-copy-all")).toBeNull();
    await click.click(screen.getByTestId("btn-goto-import"));
    expect(screen.getByTestId("tab-import")).toHaveAttribute("aria-selected", "true");
  });

  it("点遮罩也能关设置浮层（§2.10）", async () => {
    const click = user();
    renderApp();
    await click.click(screen.getByTestId("btn-settings"));
    expect(screen.getByRole("dialog", { name: "设置" })).toBeInTheDocument();
    const backdrop = document.querySelector(".MuiBackdrop-root");
    expect(backdrop).not.toBeNull();
    await click.click(backdrop as Element);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "设置" })).toBeNull());
  });

  it("相机层按 Esc 关闭（§2.11）", async () => {
    const click = user();
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: () => Promise.reject(new Error("denied")) } });
    renderApp();
    await click.click(screen.getByTestId("import-camera"));
    expect(screen.getByTestId("camera")).toBeInTheDocument();
    await click.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByTestId("camera")).toBeNull());
  });

  it("选择器态不出现结果头部（抽屉收起时内容不渲染）", () => {
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker");
    expect(screen.queryByTestId("result-head")).toBeNull();
    expect(screen.queryByTestId("result-list")).toBeNull();
  });

  it("入口连点只发起一次识别（取图器打开即上锁，§5.8）", async () => {
    getBackend().tauri = true;
    getBackend().pickImageAsDataUrl.mockResolvedValue("data:image/png;base64,AA");
    getBackend().recognize.mockReturnValue(new Promise(() => {}));
    renderApp();
    const entry = screen.getByTestId("import-file");
    fireEvent.click(entry);
    fireEvent.click(entry);
    await waitFor(() => expect(getBackend().pickImageAsDataUrl).toHaveBeenCalledTimes(1));
    expect(getBackend().recognize).toHaveBeenCalledTimes(1);
  });

  it("「重新识别此图片」连点只起一次（§5.8）", async () => {
    const click = user();
    getBackend().tauri = true;
    getBackend().pickImageAsDataUrl.mockResolvedValue("data:image/png;base64,AA");
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await finishRecognition();
    // 第一次识别已经调用过 recognize（1 次）；此后每次重跑只应再 +1
    getBackend().recognize.mockReturnValue(new Promise(() => {}));
    // 让每一次 imageSize 都拿到各自的 promise：连点若没被挡住，就会多出一次重跑
    const pending: Array<(size: { w: number; h: number }) => void> = [];
    getBackend().imageSize.mockImplementation(() => new Promise((resolve) => { pending.push(resolve); }));
    // 桌面是分栏形态：先切回「导入」页签才看得到重新识别入口
    await click.click(screen.getByTestId("tab-import"));
    const rerun = screen.getByTestId("import-rerun");
    fireEvent.click(rerun);
    fireEvent.click(rerun);
    expect(pending).toHaveLength(1);
    pending.forEach((resolve) => resolve({ w: 800, h: 1000 }));
    await waitFor(() => expect(getBackend().recognize).toHaveBeenCalledTimes(2));
  });

  it("相机入口打开相机层，关闭后回原状态", async () => {
    const click = user();
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: () => Promise.reject(new Error("denied")) } });
    renderApp();
    await click.click(screen.getByTestId("import-camera"));
    expect(screen.getByTestId("camera")).toBeInTheDocument();
    await click.click(screen.getByTestId("camera-close"));
    expect(screen.queryByTestId("camera")).toBeNull();
  });
});

describe("设置与主题（§2.10 / §5.5）", () => {
  it("设置里切换模型会记住", async () => {
    const click = user();
    renderApp();
    await click.click(screen.getByTestId("btn-settings"));
    await click.click(screen.getByTestId("settings-model-small"));
    expect(window.localStorage.getItem("ppocr.model")).toBe("small");
    await click.click(screen.getByTestId("btn-settings-done"));
    expect(screen.queryByRole("dialog", { name: "设置" })).toBeNull();
  });

  it("关掉版面识别后结果不给视图段控", async () => {
    const click = user();
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await finishRecognition();
    await click.click(screen.getByTestId("btn-settings"));
    await click.click(screen.getByRole("switch", { name: "版面识别" }));
    await click.click(screen.getByTestId("btn-settings-done"));
    expect(screen.queryByTestId("view-switch")).toBeNull();
  });

  it("重开版面识别，视图回「段落」（§3.4）", async () => {
    const click = user();
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await finishRecognition();
    await click.click(screen.getByTestId("btn-settings"));
    await click.click(screen.getByRole("switch", { name: "版面识别" }));
    await click.click(screen.getByTestId("btn-settings-done"));
    // 关掉版面：段控隐藏，列表平铺成行（视图锁「行」）
    expect(screen.queryByTestId("view-switch")).toBeNull();
    expect(screen.queryAllByTestId("para-block")).toHaveLength(0);
    expect(screen.getAllByTestId("row").length).toBeGreaterThan(0);
    // 重新打开：不清结果，视图回「段落」
    await click.click(screen.getByTestId("btn-settings"));
    await click.click(screen.getByRole("switch", { name: "版面识别" }));
    await click.click(screen.getByTestId("btn-settings-done"));
    expect(screen.getByTestId("view-para").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getAllByTestId("para-block").length).toBeGreaterThan(0);
  });

  it("主题按钮立刻换配色并写本地存储", async () => {
    const click = user();
    renderApp();
    expect(screen.getByTestId("btn-theme")).toHaveAttribute("aria-label", "切换到深色");
    await click.click(screen.getByTestId("btn-theme"));
    expect(window.localStorage.getItem("ppocr-theme")).toBe("dark");
    await waitFor(() => expect(screen.getByTestId("btn-theme")).toHaveAttribute("aria-label", "切换到浅色"));
  });

  it("Esc 先关最上层浮层，再把页签拨回「导入」（§3.2 + 用户 2026-12-12T15:18）", async () => {
    const click = user();
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await finishRecognition();
    await click.click(screen.getByTestId("btn-settings"));
    await click.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "设置" })).toBeNull();
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
    await click.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByTestId("tab-import")).toHaveAttribute("aria-selected", "true"));
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
  });
});

describe("Android 返回键（用户 2026-12-12 新范围）", () => {
  it("竖屏结果态按返回：回选择器，图保留", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await finishRecognition();
    await waitFor(() => expect(getBackend().backHandler).not.toBeNull());
    await act(async () => {
      getBackend().backHandler?.();
    });
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker"));
    expect(screen.getByTestId("import-rerun")).toBeInTheDocument();
  });

  it("横屏结果态按返回：切回导入页签（不退出）", async () => {
    const click = user();
    setEnv(800, 360, ANDROID_UA);
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await finishRecognition();
    await waitFor(() => expect(getBackend().backHandler).not.toBeNull());
    await act(async () => {
      getBackend().backHandler?.();
    });
    await waitFor(() => expect(screen.getByTestId("tab-import")).toHaveAttribute("aria-selected", "true"));
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
  });

  it("选择器态把返回键交还系统（consumable=false）", async () => {
    setEnv(360, 800, ANDROID_UA);
    getBackend().tauri = true;
    renderApp();
    await waitFor(() => expect(getBackend().setBackConsumable).toHaveBeenCalled());
    expect(getBackend().setBackConsumable).toHaveBeenLastCalledWith(false);
  });

  it("结果态告诉后端「这一下我能处理」（consumable=true）", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    getBackend().tauri = true;
    getBackend().pickImageAsDataUrl.mockResolvedValue("data:image/png;base64,AA");
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await finishRecognition();
    await waitFor(() => expect(getBackend().setBackConsumable).toHaveBeenLastCalledWith(true));
  }, 15000);

  it("设置浮层开着按返回：先关浮层，结果不动（与 Esc 同义）", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await finishRecognition();
    await click.click(screen.getByTestId("btn-settings"));
    await waitFor(() => expect(getBackend().backHandler).not.toBeNull());
    await act(async () => {
      getBackend().backHandler?.();
    });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "设置" })).toBeNull());
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
  });

  it("相机层开着按返回：关相机层，不退出", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    await click.click(screen.getByTestId("import-camera"));
    expect(screen.getByTestId("camera")).toBeInTheDocument();
    await waitFor(() => expect(getBackend().backHandler).not.toBeNull());
    await act(async () => {
      getBackend().backHandler?.();
    });
    await waitFor(() => expect(screen.queryByTestId("camera")).toBeNull());
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker");
  });

  it("竖屏结果态按 Esc 与按返回同义：回选择器", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await finishRecognition();
    await click.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker"));
    expect(screen.getByTestId("import-rerun")).toBeInTheDocument();
  });
});

describe("手机形态", () => {
  it("Android 竖屏是抽屉形态，结果态出现带把手的抽屉", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    expect(screen.getByTestId("app")).toHaveAttribute("data-mode", "drawer");
    await click.click(screen.getByTestId("import-file"));
    await finishRecognition();
    expect(await screen.findByTestId("sheet-handle")).toBeInTheDocument();
  });
});