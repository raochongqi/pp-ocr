import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ANDROID_UA, getBackend, renderApp, resetBackend, setEnv } from "./helpers";
import { DEMO_LINES } from "../data";

const user = () => userEvent.setup();

/** 走到结果态 */
async function openResult(click: ReturnType<typeof userEvent.setup>) {
  renderApp();
  await click.click(screen.getByTestId("import-file"));
  await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
}

beforeEach(() => {
  resetBackend();
  setEnv(1280, 800);
});

describe("结果区（§2.5 / §2.6 / §2.15）", () => {
  it("默认段落视图：有段落块、没有行、没有置信度", async () => {
    const click = user();
    await openResult(click);
    expect(screen.getAllByTestId("para-block")).toHaveLength(2);
    expect(screen.queryAllByTestId("row")).toHaveLength(0);
    expect(screen.getByTestId("result-head")).not.toHaveTextContent("%");
  });

  it("段内视图给出全部行与置信度", async () => {
    const click = user();
    await openResult(click);
    await click.click(screen.getByTestId("view-inside"));
    expect(screen.getAllByTestId("row")).toHaveLength(14);
    expect(screen.getAllByTestId("row-score")[0]).toHaveTextContent("%");
  });

  it("行视图平铺全部行", async () => {
    const click = user();
    await openResult(click);
    await click.click(screen.getByTestId("view-line"));
    expect(screen.getAllByTestId("row")).toHaveLength(14);
  });

  it("全选 / 全不选：勾选框与行选中态同步", async () => {
    const click = user();
    await openResult(click);
    await click.click(screen.getByTestId("view-line"));
    const all = screen.getByRole("checkbox", { name: "全选" });
    const rows = () => screen.getAllByRole("checkbox", { name: "勾选这一行" }) as HTMLInputElement[];
    // 先只勾一行（部分选中），再点全选：必须是「全选」而不是「清空」
    await click.click(rows()[0]);
    expect(all).not.toBeChecked();
    await click.click(all);
    expect(all).toBeChecked();
    expect(rows().every((box) => box.checked)).toBe(true);
    await click.click(all);
    expect(all).not.toBeChecked();
    expect(rows().some((box) => box.checked)).toBe(false);
  });

  it("全选后复制全部：14 行都进剪贴板（默认段内相连、段间一个换行）", async () => {
    const click = user();
    await openResult(click);
    await click.click(screen.getByRole("checkbox", { name: "全选" }));
    await click.click(screen.getByTestId("btn-copy-all"));
    await waitFor(() => expect(getBackend().writeClipboard).toHaveBeenCalledTimes(1));
    const payload: string = getBackend().writeClipboard.mock.calls[0][0];
    expect(payload.split("\n")).toHaveLength(2);
    expect(payload).toBe(
      DEMO_LINES.slice(0, 2).map((l) => l.text).join("") + "\n" + DEMO_LINES.slice(2).map((l) => l.text).join(""),
    );
  });

  it("关掉「移除末尾换行符」后复制全部：每行之间都是换行（旧行为）", async () => {
    const click = user();
    await openResult(click);
    await click.click(screen.getByTestId("btn-settings"));
    await click.click(screen.getByRole("switch", { name: "移除末尾换行符" }));
    await click.click(screen.getByTestId("btn-settings-done"));
    await click.click(screen.getByTestId("btn-copy-all"));
    await waitFor(() => expect(getBackend().writeClipboard).toHaveBeenCalledTimes(1));
    expect(getBackend().writeClipboard.mock.calls[0][0].split("\n")).toHaveLength(14);
  });

  it("没勾选时复制全部 = 全部行；勾一行只复制那一行", async () => {
    const click = user();
    await openResult(click);
    await click.click(screen.getByTestId("view-line"));
    const firstRow = screen.getAllByTestId("row")[0];
    const text = within(firstRow).getByTestId("row-text").textContent ?? "";
    await click.click(within(firstRow).getByRole("checkbox", { name: "勾选这一行" }));
    await click.click(screen.getByTestId("btn-copy-all"));
    await waitFor(() => expect(getBackend().writeClipboard).toHaveBeenCalledWith(text));
  });

  it("行内复制按钮把这一行写进剪贴板并给出反馈", async () => {
    const click = user();
    await openResult(click);
    await click.click(screen.getByTestId("view-line"));
    const firstRow = screen.getAllByTestId("row")[0];
    await click.click(within(firstRow).getByTestId("row-copy"));
    await waitFor(() => expect(getBackend().writeClipboard).toHaveBeenCalledWith(DEMO_LINES[0].text));
  });

  it("复制全部后按钮 1.5 秒内显示已复制", async () => {
    const click = user();
    await openResult(click);
    const button = screen.getByTestId("btn-copy-all");
    await click.click(button);
    expect(button).toHaveTextContent("已复制");
    await waitFor(() => expect(button).toHaveTextContent("复制全部"), { timeout: 3000 });
  });

  it("列表纵向滚动、不出现横向滚动（§2.6）", async () => {
    const click = user();
    await openResult(click);
    const list = screen.getByTestId("result-list");
    expect(getComputedStyle(list).overflowY).toBe("auto");
    expect(getComputedStyle(list).overflowX).toBe("hidden");
  });

  it("界面文字一律不可选：body 上是 user-select none（用户 2026-12-13T23:56 第 5 条）", async () => {
    const click = user();
    await openResult(click);
    expect(getComputedStyle(document.body).userSelect).toBe("none");
    expect(getComputedStyle(document.body).webkitUserSelect || "none").toBe("none");
  });

  it("结果正文仍可选：行文本与段落视图的整段正文都是 user-select text", async () => {
    const click = user();
    await openResult(click);
    expect(getComputedStyle(screen.getAllByTestId("para-text")[0]).userSelect).toBe("text");
    await click.click(screen.getByTestId("view-line"));
    expect(getComputedStyle(screen.getAllByTestId("row-text")[0]).userSelect).toBe("text");
    expect(getComputedStyle(screen.getByTestId("result-count")).userSelect).not.toBe("text");
  });

  it("按 Esc 把页签拨回「导入」，结果不丢（T5；用户 2026-12-12 定：没有「换一张」）", async () => {
    const click = user();
    await openResult(click);
    expect(screen.queryByTestId("btn-swap")).toBeNull();
    await click.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByTestId("tab-import")).toHaveAttribute("aria-selected", "true"));
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
    expect(screen.getByTestId("import-rerun")).toBeInTheDocument();
  });

  it("点图片上的段落框：第一下整段全选，第二下整段取消（用户 2026-12-13T23:56 第 1、3 条）", async () => {
    const click = user();
    await openResult(click);
    const rows = () => screen.getAllByRole("checkbox", { name: "勾选这一行" }) as HTMLInputElement[];
    // 默认开「矢量识别框」后区域框是 SVG rect，选中态看 stroke 属性而不是 CSS border
    const red = "#d32f2f";
    await click.click(screen.getAllByTestId("box-region")[0]);
    expect(screen.getAllByTestId("box-region")[0].getAttribute("stroke")).toBe(red);
    await click.click(screen.getAllByTestId("box-region")[0]);
    expect(screen.getAllByTestId("box-region")[0].getAttribute("stroke")).not.toBe(red);
    await click.click(screen.getByTestId("view-line"));
    expect(rows().some((box) => box.checked)).toBe(false);
  });

  it("手机抽屉视口：点图片上的段落框同样第一下整段全选、第二下取消（抽屉那条接线）", async () => {
    setEnv(412, 915, ANDROID_UA);
    const click = user();
    await openResult(click);
    expect(screen.getByTestId("app")).toHaveAttribute("data-mode", "drawer");
    const rows = () => screen.getAllByRole("checkbox", { name: "勾选这一行" }) as HTMLInputElement[];
    // 默认开「矢量识别框」后区域框是 SVG rect，选中态看 stroke 属性而不是 CSS border
    const red = "#d32f2f";
    await click.click(screen.getAllByTestId("box-region")[0]);
    expect(screen.getAllByTestId("box-region")[0].getAttribute("stroke")).toBe(red);
    await click.click(screen.getByTestId("view-line"));
    expect(rows().slice(0, 2).every((box) => box.checked)).toBe(true);
    await click.click(screen.getByTestId("view-para"));
    await click.click(screen.getAllByTestId("box-region")[0]);
    expect(screen.getAllByTestId("box-region")[0].getAttribute("stroke")).not.toBe(red);
    await click.click(screen.getByTestId("view-line"));
    expect(rows().some((box) => box.checked)).toBe(false);
  });

  it("段内视图：只选了一部分行时点段落勾选框 = 整段全选，再点一次整段取消（第 2 条）", async () => {
    const click = user();
    await openResult(click);
    await click.click(screen.getByTestId("view-inside"));
    const block = () => screen.getAllByTestId("para-block")[0];
    const rows = () => within(block()).getAllByRole("checkbox", { name: "勾选这一行" }) as HTMLInputElement[];
    const paraCheck = () => within(block()).getByRole("checkbox", { name: "勾选这一段" }) as HTMLInputElement;
    await click.click(rows()[0]);
    expect(rows().map((box) => box.checked)).toEqual([true, false]);
    await click.click(paraCheck());
    expect(rows().every((box) => box.checked)).toBe(true);
    await click.click(paraCheck());
    expect(rows().some((box) => box.checked)).toBe(false);
  });

  it("复制失败时给错误条，结果不动（§5.3）", async () => {
    const click = user();
    getBackend().writeClipboard.mockRejectedValue(new Error("no clipboard"));
    await openResult(click);
    await click.click(screen.getByTestId("btn-copy-all"));
    await waitFor(() => expect(screen.getByTestId("errorbar-text")).toHaveTextContent("复制失败"));
    expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result");
  });
});

describe("0 行结果（§5.1）", () => {
  beforeEach(() => {
    getBackend().tauri = true;
    getBackend().pickImageAsDataUrl.mockResolvedValue("data:image/png;base64,AA");
    getBackend().recognize.mockResolvedValue({
      image: { data_url: "data:image/png;base64,AA", width: 800, height: 1000, path: "/tmp/a.png" },
      result: { lines: [], elapsed_ms: 900, width: 800, height: 1000 },
      regions: [],
    });
  });

  it("仍然是结果态：给一句话空态、段控隐藏、复制全部禁用", async () => {
    const click = user();
    renderApp();
    await click.click(screen.getByTestId("import-file"));
    await waitFor(() => expect(screen.getByTestId("app")).toHaveAttribute("data-screen", "result"), { timeout: 6000 });
    expect(screen.getByTestId("result-empty")).toHaveTextContent("没有识别到文字");
    expect(screen.queryByTestId("view-switch")).toBeNull();
    expect(screen.getByTestId("btn-copy-all")).toBeDisabled();
  });
});