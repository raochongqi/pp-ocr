import { beforeEach, describe, expect, it } from "vitest";
import { createEvent, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ANDROID_UA, renderApp, resetBackend, setEnv } from "./helpers";

/**
 * 竖屏结果态抽屉的拖动（用户 2026-12-16T13:4x 批准的 9 条验收）：
 * 2/3 档（默认）与下档 = max(内容区高/3, 导入面板实测高)；松手按最近一档吸附；
 * 实时抽屉高 < 内容区高 × 15% 才关闭；取景区 = min(bodyH − 实时抽屉高, bodyH − 导入面板实测高)。
 *
 * 360×800 无系统栏：内容高 800、顶栏 48、body 752、面板实测 368.81 时
 * 下档 368.81（data-sheet-h 369）、两档中点 451.07、关闭阈值 120、下档取景区 383.19（383）。
 *
 * jsdom 量不到真实布局，这里断言的是喂给 CSS 的高度与节点结构；
 * 实视口的像素级对照见 `.dsh-tmp/drawer-snap/` 与任务文档 §2.8。
 */

const user = () => userEvent.setup();

/** 点导入入口走到结果态（App 已经挂载，不重复 render） */
async function openResult(click: ReturnType<typeof userEvent.setup>) {
  await click.click(screen.getByTestId("import-file"));
  await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
}

/**
 * 让「量到的导入面板高」是固定值：jsdom 里所有元素的 clientHeight 都是 0，
 * 不桩住的话面板高 = 0、下档会算成 1/3 内容高，量不到下档 368.81。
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

/** 从把手按下（clientY 10）→ 拖到 clientY 10 + dy → 松手 */
function drag(dy: number) {
  fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
  fireEvent.touchMove(document, { touches: [{ clientY: 10 + dy }] });
  fireEvent.touchEnd(document, { changedTouches: [{ clientY: 10 + dy }] });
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

    // 松手 60px：实时高 473.33 大于两档中点，吸回 2/3 档（不关抽屉）
    fireEvent.touchEnd(document, { changedTouches: [{ clientY: 70 }] });
    await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "219"));
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
    expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");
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
      // 面板 367 比 1/3 高 → 下档 = max(266.67, 367) = 367；松手 133.33 吸到下档
      await waitFor(() => expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "367"));
      expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "385");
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

  it("从 2/3 档拖到实时高 233px 松手：停在下档 368.81，取景区封顶 383.19", async () => {
    const click = user();
    const restore = stubPanelHeight(368.81);
    setEnv(360, 800, ANDROID_UA);
    try {
      renderApp();
      await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "383"));
      await openResult(click);
      expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");
      expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "219");

      fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
      fireEvent.touchMove(document, { touches: [{ clientY: 310 }] }); // 实时高 533.33 − 300 = 233.33
      // 拖动中：min(752 − 233.33, 752 − 368.81) = 383.19（被既有 min 公式封顶）
      expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "383");
      fireEvent.touchEnd(document, { changedTouches: [{ clientY: 310 }] });
      // 233.33 离下档 368.81 比离 2/3 档 533.33 近 → 停在下档；图片区 = 383.19，抽屉顶 = 431.19
      await waitFor(() => expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "369"));
      expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
      expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "383");
      // 导入面板不参与任何位移 / 隐藏：还是原地那张面板
      expect(screen.getByTestId("import-slot").style.transform).toBe("");
    } finally {
      restore();
    }
  });

  it("下档向上拖：抽屉底边钉在底部、高度随实时高长高（不是负向位移），松手 150px 回到 2/3 档", async () => {
    const click = user();
    const restore = stubPanelHeight(368.81);
    setEnv(360, 800, ANDROID_UA);
    try {
      renderApp();
      await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "383"));
      await openResult(click);
      // 先拖到下档（368.81）
      drag(300);
      await waitFor(() => expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "369"));

      fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
      // 向上 40 → 实时高 368.81 + 40 = 408.81：底边留在容器底（bottom: 0），高度从 368.81 长到 408.81
      fireEvent.touchMove(document, { touches: [{ clientY: -30 }] });
      expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "409");
      expect(screen.getByTestId("sheet")).toHaveStyle({ bottom: "0px", height: "408.81px" });
      expect(screen.getByTestId("sheet").style.transform).toBe("");
      expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "343");
      // 向上 150 → 实时高 518.81
      fireEvent.touchMove(document, { touches: [{ clientY: -140 }] });
      expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "233");
      expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "519");
      expect(screen.getByTestId("sheet")).toHaveStyle({ bottom: "0px", height: "518.81px" });
      expect(screen.getByTestId("sheet").style.transform).toBe("");
      fireEvent.touchEnd(document, { changedTouches: [{ clientY: -140 }] });
      await waitFor(() => expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533"));
      expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
      // 松手后的位移在 rAF 里清（onDragHeight(null)），取景区回到档位静止高要等这一帧
      await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "219"));
    } finally {
      restore();
    }
  });

  it("关闭阈值 120px：下拉 413px 松手不关、吸到下档；实时高 < 120 松手才关闭回选择器", async () => {
    const click = user();
    const restore = stubPanelHeight(368.81);
    setEnv(360, 800, ANDROID_UA);
    try {
      renderApp();
      await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "383"));
      await openResult(click);

      // 下拉 413px → 实时高 533.33 − 413 = 120.33 ≥ 120：不关闭（小于中点 → 吸到下档）
      fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
      fireEvent.touchMove(document, { touches: [{ clientY: 423 }] });
      fireEvent.touchEnd(document, { changedTouches: [{ clientY: 423 }] });
      await waitFor(() => expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "369"));
      expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");

      // 从下档再往下拖 290px → 实时高 368.81 − 290 = 78.81 < 120：关闭
      fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
      fireEvent.touchMove(document, { touches: [{ clientY: 300 }] });
      fireEvent.touchEnd(document, { changedTouches: [{ clientY: 300 }] });
      await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker"));
      expect(screen.queryByTestId("result-list")).toBeNull();

      // 离开结果态后档位复位：再进结果态从 2/3 档（533）开始，不沿用刚才的下档
      await openResult(click);
      expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");
    } finally {
      restore();
    }
  });

  it("在下档转屏到横屏再切回竖屏：仍停在下档（369），不跳回 2/3", async () => {
    const click = user();
    const restore = stubPanelHeight(368.81);
    setEnv(360, 800, ANDROID_UA);
    try {
      renderApp();
      await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "383"));
      await openResult(click);
      drag(300);
      await waitFor(() => expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "369"));

      setEnv(800, 360, ANDROID_UA);
      window.dispatchEvent(new Event("resize"));
      await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-mode", "panes"));
      setEnv(360, 800, ANDROID_UA);
      window.dispatchEvent(new Event("resize"));
      await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-mode", "drawer"));
      expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
      expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "369");
    } finally {
      restore();
    }
  });

  it("关闭当帧（touchEnd 那一刻）抽屉渲染高立刻归 0，不把实时高带进选择器那一帧", async () => {
    const click = user();
    const restore = stubPanelHeight(368.81);
    setEnv(360, 800, ANDROID_UA);
    try {
      renderApp();
      await waitFor(() => expect(screen.getByTestId("stage-slot")).toHaveAttribute("data-stage-h", "383"));
      await openResult(click);

      fireEvent.touchStart(document, { touches: [{ clientY: 10 }] });
      fireEvent.touchMove(document, { touches: [{ clientY: 463 }] }); // 实时高 533.33 − 453 = 80.33 < 关闭阈值 120
      expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "533");

      // 不用 fireEvent：它会用 act 把 screen 变化后的 effect 一起 flush 掉，看不到关闭那一帧。
      // 手动派发 touchend，并用 MutationObserver 记下 data-sheet-h 的每一次变化（值 = 下一条 mutation 的旧值，最后一条取当前值）。
      // 关闭首帧 dragDrawerH 还是 80.33（rAF 的 onDragHeight(null) / effect 才会清），渲染高必须立刻是 0——
      // 否则会出现一帧 data-sheet-h=80、result-list 多留一帧，220ms 关闭补间被改道。
      const sheetEl = screen.getByTestId("sheet");
      const seen: string[] = [];
      const mo = new MutationObserver((records) => {
        for (let i = 0; i < records.length; i++) {
          const next = i + 1 < records.length ? records[i + 1].oldValue : sheetEl.getAttribute("data-sheet-h");
          seen.push(next ?? "");
        }
      });
      mo.observe(sheetEl, { attributes: true, attributeFilter: ["data-sheet-h"], attributeOldValue: true });

      document.dispatchEvent(createEvent.touchEnd(document, { changedTouches: [{ clientY: 463 }] }));
      await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "picker"));
      await waitFor(() => expect(screen.getByTestId("sheet")).toHaveAttribute("data-sheet-h", "0"));
      await Promise.resolve();
      mo.disconnect();
      // 关闭过程中 data-sheet-h 只允许写一次 0，不许出现被实时高垫出来的 80
      expect(seen).toEqual(["0"]);
      expect(screen.queryByTestId("result-list")).toBeNull();
    } finally {
      restore();
    }
  });
});