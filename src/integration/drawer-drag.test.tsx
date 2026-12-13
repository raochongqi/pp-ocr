import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ANDROID_UA, renderApp, resetBackend, setEnv } from "./helpers";

/**
 * 竖屏结果态抽屉的拖动：图片区底边跟着抽屉上沿走，到「内容区 − 导入面板实测高」封顶
 * （用户 2026-12-13T20:5x：图片区高 = min(内容区 − 选图区高, 内容区 − 实时抽屉高)）。
 *
 * jsdom 量不到真实布局，这里断言的是喂给 CSS 的高度与节点结构；
 * 实视口的像素级对照在 `.dsh-tmp/stage-geometry/`（任务文档 §2.8 第 1–4 条）。
 */

const user = () => userEvent.setup();

/** 点导入入口走到结果态（App 已经挂载，不重复 render） */
async function openResult(click: ReturnType<typeof userEvent.setup>) {
  await click.click(screen.getByTestId("import-file"));
  await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
}

/**
 * 让「量到的导入面板高」是固定值：jsdom 里所有元素的 clientHeight 都是 0，
 * 不桩住的话封顶点 = 内容区高，测不出封顶。
 *
 * @param px 量到的面板高
 * @returns 还原函数
 */
function stubPanelHeight(px: number): () => void {
  const own = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get(this: HTMLElement) {
      return this.dataset?.testid === "import-slot" ? px : 0;
    },
  });
  return () => {
    if (own) Object.defineProperty(HTMLElement.prototype, "clientHeight", own);
    else Reflect.deleteProperty(HTMLElement.prototype, "clientHeight");
  };
}

beforeEach(() => {
  resetBackend();
});

describe("竖屏结果态下拉抽屉", () => {
  it("拖动中图片区底边跟着抽屉上沿走，抽屉自己不动", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    await openResult(click);
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "219");
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");

    fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
    // 抽屉 533.33 − 位移；图片区 = 752 − 实时抽屉高
    for (const [dy, stageH] of [[30, "249"], [50, "269"], [60, "279"]] as const) {
      fireEvent.touchMove(document, { touches: [{ clientY: 10 + dy }] });
      expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", stageH);
      // 抽屉自己还是静止高度
      expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");
    }

    // 松手 ≤ 60：回弹到静止态（不关抽屉）
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: 70 }] });
    await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "219"));
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
  });

  it("拖到比导入面板还矮时封顶在「内容区 − 面板高」，不再跟着抽屉变大", async () => {
    const click = user();
    const restore = stubPanelHeight(367);
    setEnv(360, 800, ANDROID_UA);
    try {
      renderApp();
      // 选择器态：图片区 = 752 − 367 = 385
      await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "385"));
      await openResult(click);
      // 静止结果态：min(752 − 367, 752 − 533.33) = 218.67
      expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "219");

      fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
      // 抽屉 533.33 − 300 = 233.33 < 367 → 封顶 385，而不是 752 − 233.33 = 519
      fireEvent.touchMove(document, { touches: [{ clientY: 310 }] });
      expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "385");
      // 再拖深一格也是 385
      fireEvent.touchMove(document, { touches: [{ clientY: 410 }] });
      expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "385");
      fireEvent.touchEnd(document, { changedTouches: [{ clientY: 410 }] });
    } finally {
      restore();
    }
  });

  it("结果态选图区不再绝对定位：它排在弹性垫层之后，靠垫层贴到内容区底部", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    await openResult(click);
    const base = screen.getByTestId("base");
    const pad = screen.getByTestId("base-pad");
    const slot = screen.getByTestId("import-slot");
    // 垫层夹在图片区与选图区之间，且会自己把剩下的高度吃掉
    expect(base.children[0]).toBe(screen.getByTestId("stage-slot"));
    expect(base.children[1]).toBe(pad);
    expect(base.children[2]).toBe(slot);
    expect(getComputedStyle(pad).flexGrow).toBe("1");
    // 选图区回到流里：结果态不再钉 `top: stageRestH`（用户 2026-12-13T20:20「固定在底部」）
    expect(getComputedStyle(slot).position).toBe("static");
  });

  it("拖动中被 Esc 打断：再进结果态时抽屉与图片区都回到静止位", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    await openResult(click);

    fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
    fireEvent.touchMove(document, { touches: [{ clientY: 130 }] });
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "339");
    expect(screen.getByTestId("sheet").style.transform).toBe("translateY(120px)");

    // 拖动中按 Esc 回选择器：不会有 touchend，抽屉的监听随 handle=false 摘掉
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker"));
    expect(screen.getByTestId("sheet").style.transform).toBe("");

    await openResult(click);
    expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "219");
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");
    expect(screen.getByTestId("sheet").style.transform).toBe("");
  });
});