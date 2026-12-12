import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ANDROID_UA, renderApp, resetBackend, setEnv, stubSafeArea } from "./helpers";

const user = () => userEvent.setup();

/** 走到结果态 */
async function openResult(click: ReturnType<typeof userEvent.setup>) {
  renderApp();
  await click.click(screen.getByTestId("import-file"));
  await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
}

beforeEach(() => {
  resetBackend();
});

describe("三种视口的布局算式（设计稿 §5.4 / §1.2）", () => {
  it("360×800 竖屏 + 安全区 24/48：内容区 728，抽屉 485，取景区 189", async () => {
    const click = user();
    stubSafeArea(24, 48);
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    expect(screen.getByTestId("app")).toHaveAttribute("data-mode", "drawer");
    // 选择器态取景区 = 内容区 728 − 顶栏 54 − 导入面板实测高（jsdom 量不到，按 0）
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "674");
    await click.click(screen.getByTestId("import-file"));
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "485");
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "189");
  });

  it("竖屏没安全区（旧内核读不到 env）时回到设计件的 533 / 213", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "746");
    await click.click(screen.getByTestId("import-file"));
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "213");
  });

  it("安全区只算一遍：抽屉自己带下边距，定位容器不带（§5.4）", async () => {
    const click = user();
    stubSafeArea(24, 48);
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
    const sheet = screen.getByTestId("sheet");
    expect(getComputedStyle(sheet).paddingBottom).toBe("48px");
    expect(getComputedStyle(sheet.parentElement as HTMLElement).paddingBottom).toBe("0px");
  });

  it("800×360 横屏：分栏形态，右栏取 clamp 下限 320", () => {
    setEnv(800, 360, ANDROID_UA);
    renderApp();
    expect(screen.getByTestId("app")).toHaveAttribute("data-mode", "panes");
    expect(screen.getByTestId("side-column")).toHaveAttribute("data-side-w", "320");
  });

  it("1280×800 桌面：右栏取 40% = 512", () => {
    setEnv(1280, 800);
    renderApp();
    expect(screen.getByTestId("side-column")).toHaveAttribute("data-side-w", "512");
  });

  it("超宽桌面：右栏封顶 70μ = 560", () => {
    setEnv(1920, 1080);
    renderApp();
    expect(screen.getByTestId("side-column")).toHaveAttribute("data-side-w", "560");
  });

  it("窗口缩放只换骨架，不丢结果", async () => {
    const click = user();
    setEnv(1280, 800);
    await openResult(click);
    expect(screen.getAllByTestId("para-block")).toHaveLength(2);
    setEnv(360, 800, ANDROID_UA);
    window.dispatchEvent(new Event("resize"));
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-mode", "drawer"));
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
    expect(screen.getAllByTestId("para-block")).toHaveLength(2);
  });
});