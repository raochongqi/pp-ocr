import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ANDROID_UA, renderApp, resetBackend, setEnv } from "./helpers";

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
  it("360×800 竖屏（系统已让位）：内容区 800，选择器态取景区 736，结果态抽屉 533 / 取景区 203", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    expect(screen.getByTestId("app")).toHaveAttribute("data-mode", "drawer");
    // Android 侧关掉 edge-to-edge 后，innerHeight 就是内容高，前端不再叠安全区
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "736");
    await click.click(screen.getByTestId("import-file"));
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "203");
  });

  it("导入面板是内容撑开的：面板量到高度时取景区跟着缩", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get(this: HTMLElement) {
        return this.dataset?.testid === "import-slot" ? 367 : 0;
      },
    });
    renderApp();
    await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "369"));
    if (original) Object.defineProperty(HTMLElement.prototype, "clientHeight", original);
    await click.click(screen.getByTestId("import-file"));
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