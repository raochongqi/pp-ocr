import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getBackend, renderApp, resetBackend, setEnv } from "./helpers";

const user = () => userEvent.setup();

/** 把系统偏好设成深色 / 浅色（jsdom 没有真的媒体查询） */
function setSystemDark(dark: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: dark,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  resetBackend();
  setEnv(1280, 800);
  setSystemDark(false);
});

describe("深 / 浅色（§5.5）", () => {
  it("系统是深色时初始就跟随（主题按钮提示切到浅色）", () => {
    setSystemDark(true);
    renderApp();
    expect(screen.getByTestId("btn-theme")).toHaveAttribute("aria-label", "切换到浅色");
  });

  it("系统是浅色时初始为浅色", () => {
    renderApp();
    expect(screen.getByTestId("btn-theme")).toHaveAttribute("aria-label", "切换到深色");
  });

  it("手动切过之后覆盖系统偏好，并记进本地存储", async () => {
    const click = user();
    setSystemDark(true);
    renderApp();
    await click.click(screen.getByTestId("btn-theme"));
    expect(window.localStorage.getItem("ppocr-theme")).toBe("light");
    await waitFor(() => expect(screen.getByTestId("btn-theme")).toHaveAttribute("aria-label", "切换到深色"));
  });

  it("重新挂载后仍然用记住的手动值", () => {
    window.localStorage.setItem("ppocr-theme", "dark");
    renderApp();
    expect(screen.getByTestId("btn-theme")).toHaveAttribute("aria-label", "切换到浅色");
  });

  it("旧内核拿不到媒体查询时降级为浅色（不白屏、不抛错）", () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia;
    renderApp();
    expect(screen.getByTestId("btn-theme")).toHaveAttribute("aria-label", "切换到深色");
  });

  it("浅色下系统栏：状态栏贴顶栏的 primary，导航栏贴页面白底，图标都够对比", async () => {
    const backend = getBackend();
    backend.tauri = true;
    renderApp();
    await waitFor(() => expect(backend.setSystemBars).toHaveBeenCalled());
    expect(backend.setSystemBars).toHaveBeenLastCalledWith({
      status: 0x1976d2,
      nav: 0xffffff,
      statusLight: false,
      navLight: true,
    });
  });

  it("深色下系统栏：状态栏贴顶栏的页面底色，不是浅色的 primary", async () => {
    window.localStorage.setItem("ppocr-theme", "dark");
    const backend = getBackend();
    backend.tauri = true;
    renderApp();
    await waitFor(() => expect(backend.setSystemBars).toHaveBeenCalled());
    expect(backend.setSystemBars).toHaveBeenLastCalledWith({
      status: 0x121212,
      nav: 0x121212,
      statusLight: false,
      navLight: false,
    });
  });
});