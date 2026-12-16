import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { resetBackend, renderApp, setEnv } from "./helpers";

const user = () => userEvent.setup();

/** 走到结果态（浏览器演示模式，demo 数据：2 段 14 行） */
async function openResult(click: ReturnType<typeof userEvent.setup>) {
  await click.click(screen.getByTestId("import-file"));
  await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
}

beforeEach(() => {
  resetBackend();
  setEnv(1280, 800);
  window.localStorage.clear();
});

describe("矢量识别框（用户 2026-12-16T15:41 第 2 条；2026-12-16T16:03 拍板默认开、记住、管全部识别框）", () => {
  it("没存过值时默认开：设置开关是开的，结果区行框与区域框都画在 SVG 里，localStorage 记为 on", async () => {
    const click = user();
    renderApp();
    await openResult(click);
    expect(screen.getAllByTestId("box-region")[0].tagName.toLowerCase()).toBe("rect");
    await click.click(screen.getByTestId("view-inside"));
    expect(screen.getAllByTestId("box-line")[0].tagName.toLowerCase()).toBe("rect");
    await click.click(screen.getByTestId("btn-settings"));
    expect((screen.getByRole("switch", { name: "矢量识别框" }) as HTMLInputElement).checked).toBe(true);
    expect(window.localStorage.getItem("ppocr.vectorBoxes")).toBe("on");
    await click.click(screen.getByTestId("btn-settings-done"));
  }, 15000);

  it("默认开时点段落框仍能整段选中、再点取消（SVG rect 走通 App 的点击链路）", async () => {
    const click = user();
    renderApp();
    await openResult(click);
    const region = () => screen.getAllByTestId("box-region")[0];
    await click.click(region());
    expect(region().getAttribute("stroke")).toBe("#d32f2f");
    await click.click(region());
    expect(region().getAttribute("stroke")).not.toBe("#d32f2f");
  }, 15000);

  it("关掉开关：识别框回到 HTML 框并记住 off", async () => {
    const click = user();
    renderApp();
    await openResult(click);
    await click.click(screen.getByTestId("btn-settings"));
    await click.click(screen.getByRole("switch", { name: "矢量识别框" }));
    expect(window.localStorage.getItem("ppocr.vectorBoxes")).toBe("off");
    await click.click(screen.getByTestId("btn-settings-done"));
    expect(screen.getAllByTestId("box-region")[0].tagName.toLowerCase()).toBe("div");
    expect(getComputedStyle(screen.getAllByTestId("box-region")[0]).borderTopColor).toBe("rgb(66, 165, 245)");
  }, 15000);

  it("存过 off 时重开 App 仍是关（HTML 框）；再打开开关后回到矢量框并记 on", async () => {
    window.localStorage.setItem("ppocr.vectorBoxes", "off");
    const click = user();
    renderApp();
    await openResult(click);
    expect(screen.getAllByTestId("box-region")[0].tagName.toLowerCase()).toBe("div");
    await click.click(screen.getByTestId("btn-settings"));
    const sw = screen.getByRole("switch", { name: "矢量识别框" }) as HTMLInputElement;
    expect(sw.checked).toBe(false);
    await click.click(sw);
    expect(window.localStorage.getItem("ppocr.vectorBoxes")).toBe("on");
    await click.click(screen.getByTestId("btn-settings-done"));
    expect(screen.getAllByTestId("box-region")[0].tagName.toLowerCase()).toBe("rect");
  }, 15000);

  it("已经存过 on 时重开 App 默认就是矢量框", async () => {
    window.localStorage.setItem("ppocr.vectorBoxes", "on");
    const click = user();
    renderApp();
    await openResult(click);
    expect(screen.getAllByTestId("box-region")[0].tagName.toLowerCase()).toBe("rect");
    expect(window.localStorage.getItem("ppocr.vectorBoxes")).toBe("on");
  }, 15000);
});
