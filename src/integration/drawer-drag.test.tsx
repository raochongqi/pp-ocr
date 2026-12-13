import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ANDROID_UA, renderApp, resetBackend, setEnv } from "./helpers";

/**
 * 竖屏结果态抽屉的拖动：取景区底边跟着抽屉上沿，导入面板钉在原地。
 *
 * jsdom 里量不到真实布局，这里断言的是喂给 CSS 的高度与面板的 `top`；
 * 实视口的像素级对照在 `.dsh-tmp/mobile-fixes/probe.mjs`（见任务文档 §2.8 第 3、4 条）。
 */

const user = () => userEvent.setup();

/** 点导入入口走到结果态（App 已经挂载，不重复 render） */
async function openResult(click: ReturnType<typeof userEvent.setup>) {
  await click.click(screen.getByTestId("import-file"));
  await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
}

beforeEach(() => {
  resetBackend();
});

describe("竖屏结果态下拉抽屉", () => {
  it("拖动中取景区高跟着抽屉上沿走，抽屉与导入面板都不动", async () => {
    const click = user();
    setEnv(360, 800, ANDROID_UA);
    renderApp();
    await openResult(click);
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

  it("拖动中被 Esc 打断：再进结果态时抽屉与取景区都回到静止位", async () => {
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
