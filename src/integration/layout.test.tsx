import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ANDROID_UA, getBackend, renderApp, resetBackend, setEnv } from "./helpers";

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
  it("360×800 竖屏、没有系统栏：内容区 800，选择器态取景区 752，结果态抽屉 533 / 取景区 219", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    expect(screen.getByTestId("app")).toHaveAttribute("data-mode", "drawer");
    // 浏览器 / 桌面拿不到系统栏高度，按 0/0 算：内容高就是视口高
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "752");
    await click.click(screen.getByTestId("import-file"));
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "219");
  });

  it("四边让位：内容容器的 padding 用实测 insets（删任一条都会红）", async () => {
    setEnv(360, 800, ANDROID_UA);
    getBackend().tauri = true;
    getBackend().systemInsets.mockResolvedValue({ top: 24, bottom: 48, left: 12, right: 16 });
    renderApp();
    const content = await screen.findByTestId("content");
    const style = getComputedStyle(content);
    expect(style.paddingBottom).toBe("48px");
    expect(style.paddingLeft).toBe("12px");
    expect(style.paddingRight).toBe("16px");
  });

  it("横屏三键（右侧系统栏 48）：顶栏内容右内边距 68、内容区右内边距 48", async () => {
    setEnv(915, 412, ANDROID_UA);
    getBackend().tauri = true;
    getBackend().systemInsets.mockResolvedValue({ top: 24, bottom: 0, left: 0, right: 48 });
    renderApp();
    const toolbar = await screen.findByTestId("topbar-toolbar");
    await waitFor(() => expect(getComputedStyle(toolbar).paddingRight).toBe("68px"));
    expect(getComputedStyle(toolbar).paddingLeft).toBe("20px");
    expect(getComputedStyle(screen.getByTestId("content")).paddingRight).toBe("48px");
  });

  it("横屏反向（导航条在左侧 48）：顶栏左内边距 68，右侧回到 20", async () => {
    setEnv(915, 412, ANDROID_UA);
    getBackend().tauri = true;
    getBackend().systemInsets.mockResolvedValue({ top: 24, bottom: 0, left: 48, right: 0 });
    renderApp();
    const toolbar = await screen.findByTestId("topbar-toolbar");
    await waitFor(() => expect(getComputedStyle(toolbar).paddingLeft).toBe("68px"));
    expect(getComputedStyle(toolbar).paddingRight).toBe("20px");
    expect(getComputedStyle(screen.getByTestId("content")).paddingLeft).toBe("48px");
  });

  it("insets 越界（bottom 4000）时容器 padding 也不采信：16 而不是 4000", async () => {
    setEnv(360, 800, ANDROID_UA);
    getBackend().tauri = true;
    // 正常 16，异常 4000 / 2000：采信门槛必须把整组丢掉，padding 与顶栏都回到没有系统栏的样子
    getBackend().systemInsets.mockResolvedValue({ top: 2000, bottom: 4000, left: 0, right: 16 });
    renderApp();
    const content = await screen.findByTestId("content");
    const style = getComputedStyle(content);
    expect(style.paddingBottom).toBe("0px");
    expect(style.paddingRight).toBe("0px");
    // 顶栏也不能吃未采信的 top：盒子高 = 内容高 48 + 采信后的 0
    const toolbar = getComputedStyle(screen.getByTestId("topbar-toolbar"));
    expect(toolbar.minHeight).toBe("48px");
    // 未采信的左右同样不能进内边距：越界时顶栏回到两侧各 20
    expect(toolbar.paddingLeft).toBe("20px");
    expect(toolbar.paddingRight).toBe("20px");
  });

  it("Android 报来 24 / 48 时：内容区 728，抽屉 485、取景区 195，顶栏被上边距撑到 72", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    getBackend().tauri = true;
    getBackend().systemInsets.mockResolvedValue({ top: 24, bottom: 48 });
    getBackend().pickImageAsDataUrl.mockResolvedValue("data:image/png;base64,AA");
    renderApp();
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker"));
    await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "680"));
    await click.click(screen.getByTestId("import-file"));
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "485");
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "195");
  });

  it("竖屏结果态下拉：取景区高跟着抽屉上沿走，抽屉与导入面板都不动", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "219");
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");
    const panelTop = getComputedStyle(screen.getByTestId("import-slot")).top;

    fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
    // 抽屉 533.33 − 位移；取景区 = 752 − 抽屉高
    for (const [dy, stageH] of [[30, "249"], [50, "269"], [60, "279"]] as const) {
      fireEvent.touchMove(document, { touches: [{ clientY: 10 + dy }] });
      expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", stageH);
      // 抽屉自己还是静止高度，导入面板钉在原地
      expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");
      expect(getComputedStyle(screen.getByTestId("import-slot")).top).toBe(panelTop);
    }

    // 松手 ≤ 60：回弹到静止态（不关抽屉）。清位移与「拖动结束」推迟到补间重新打开的那一帧
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: 70 }] });
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "279");
    await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "219"));
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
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
    await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "385"));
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

  it("竖屏 → 横屏 → 竖屏：取景区按切回后重新量到的导入面板高让出（旧盒子不能留着上次的数）", async () => {
    setEnv(360, 800, ANDROID_UA);
    // 形态切换会换掉这个盒子（分栏与竖屏是两处 JSX）：量到的高度跟着盒子走
    let panelH = 367;
    // clientHeight 由 Element.prototype 提供；这里加的是自己的一层，还原要按「有没有自己加的」处理
    const own = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get(this: HTMLElement) {
        return this.dataset?.testid === "import-slot" ? panelH : 0;
      },
    });
    try {
      renderApp();
      await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "385"));

      panelH = 120;
      setEnv(800, 360, ANDROID_UA);
      window.dispatchEvent(new Event("resize"));
      await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-mode", "panes"));

      setEnv(360, 800, ANDROID_UA);
      window.dispatchEvent(new Event("resize"));
      await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-mode", "drawer"));
      // 752 = 800 − 48；切回竖屏后必须按「切回后量到的 120」让出，不是上次的 367
      await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "632"));
    } finally {
      if (own) Object.defineProperty(HTMLElement.prototype, "clientHeight", own);
      else Reflect.deleteProperty(HTMLElement.prototype, "clientHeight");
    }
    // 还原必须真的生效：留着这层 getter，后面往这个文件加用例会静默量到 0
    expect(Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight")).toEqual(own);
  });
});
