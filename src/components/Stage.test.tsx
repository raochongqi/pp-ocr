import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Stage } from "./Stage";
import { renderWithTheme } from "../test/render";
import type { Line } from "../data";
import type { Region } from "../ipc";

const lines: Line[] = [
  { id: 1, text: "标题", score: 0.99, box: { x: 0.1, y: 0.1, w: 0.2, h: 0.05 } },
  { id: 2, text: "正文", score: 0.95, box: { x: 0.1, y: 0.2, w: 0.3, h: 0.05 } },
];
const regions: Region[] = [{ order: 1, class: "doc_title", x: 0.1, y: 0.1, w: 0.5, h: 0.1, lines: [0, 1] }];

/** 默认 props */
const stage = (over: Partial<Parameters<typeof Stage>[0]> = {}) => ({
  screen: "picker" as const,
  image: "",
  imgW: 1200,
  imgH: 1700,
  lines: [],
  regions: [],
  view: "para" as const,
  expanded: new Set<number>(),
  selected: new Set<number>(),
  android: false,
  onPickRegion: vi.fn(),
  onPickBox: vi.fn(),
  ...over,
});

describe("Stage 空态", () => {
  it("选择器态没图时给虚框与主文案", () => {
    renderWithTheme(<Stage {...stage()} />);
    expect(screen.getByTestId("stage-empty")).toHaveTextContent("此处放置图片");
  });

  it("空态十字是两条 1px 细线，不是实心块", () => {
    renderWithTheme(<Stage {...stage()} />);
    const cross = screen.getByTestId("stage-empty").querySelector("div > div") as HTMLElement;
    expect(cross).toBeTruthy();
    const lines = Array.from(cross.children) as HTMLElement[];
    expect(lines).toHaveLength(2);
    expect(getComputedStyle(lines[0]).width).toBe("1px");
    expect(getComputedStyle(lines[1]).height).toBe("1px");
  });

  it("副文案按平台变：手机是「拍照或从相册选择」，桌面逐字不变", () => {
    const { unmount } = renderWithTheme(<Stage {...stage()} />);
    expect(screen.getByTestId("stage-empty")).toHaveTextContent("选择文件、粘贴，或拖进来");
    unmount();
    renderWithTheme(<Stage {...stage({ android: true })} />);
    expect(screen.getByTestId("stage-empty")).toHaveTextContent("拍照或从相册选择");
    expect(screen.getByTestId("stage-empty")).not.toHaveTextContent("从相册选择，或拖进来");
  });
});

describe("Stage 图片与框线", () => {
  it("有图时渲染图片容器，不再显示空态", () => {
    renderWithTheme(<Stage {...stage({ image: "data:image/png;base64,AA" })} />);
    expect(screen.getByTestId("stage-image")).toBeInTheDocument();
    expect(screen.queryByTestId("stage-empty")).toBeNull();
  });

  it("图片与框线外面必须包着可缩放层（删掉这层双指/滚轮就没了）", () => {
    renderWithTheme(<Stage {...stage({ screen: "result", image: "data:image/png;base64,AA", lines, regions })} />);
    const zoom = screen.getByTestId("zoom");
    expect(zoom).toContainElement(screen.getByTestId("stage-image"));
    expect(zoom).toContainElement(screen.getByTestId("box-region"));
    expect(screen.getByTestId("zoom-inner")).toHaveAttribute("data-zoom-scale", "1");
  });

  it("结果态有版面区域时画区域框，点一下勾选整段", async () => {
    const onPickRegion = vi.fn();
    renderWithTheme(
      <Stage {...stage({ screen: "result", image: "data:image/png;base64,AA", lines, regions, onPickRegion })} />,
    );
    const boxes = screen.getAllByTestId("box-region");
    expect(boxes).toHaveLength(1);
    await userEvent.click(boxes[0]);
    expect(onPickRegion).toHaveBeenCalledWith(regions[0]);
  });

  it("行视图只画行框，点一下勾选该行", async () => {
    const onPickBox = vi.fn();
    renderWithTheme(
      <Stage {...stage({ screen: "result", image: "data:image/png;base64,AA", lines, regions, view: "line", onPickBox })} />,
    );
    const boxes = screen.getAllByTestId("box-line");
    expect(boxes).toHaveLength(2);
    await userEvent.click(boxes[1]);
    expect(onPickBox).toHaveBeenCalledWith(2);
  });

  it("段内视图同时画区域框与行框", () => {
    renderWithTheme(
      <Stage {...stage({ screen: "result", image: "data:image/png;base64,AA", lines, regions, view: "inside" })} />,
    );
    expect(screen.getAllByTestId("box-region")).toHaveLength(1);
    expect(screen.getAllByTestId("box-line")).toHaveLength(2);
  });

  it("段内选中一块里的某行：该行框为红，块框不动", () => {
    renderWithTheme(
      <Stage
        {...stage({
          screen: "result",
          image: "data:image/png;base64,AA",
          lines,
          regions,
          view: "inside",
          selected: new Set([1]),
        })}
      />,
    );
    const [first, second] = screen.getAllByTestId("box-line");
    expect(getComputedStyle(first).borderColor).toBe("rgb(211, 47, 47)");
    expect(getComputedStyle(second).borderColor).toBe("rgb(66, 165, 245)");
    // 行框与选中行框都是 1px（用户 2026-12-13T23:5x 把选中行的 2px 改成 1px）
    expect(getComputedStyle(second).borderTopWidth).toBe("1px");
    expect(getComputedStyle(first).borderTopWidth).toBe("1px");
    // 块框不因为有行被选中而变蓝或变红
    expect(getComputedStyle(screen.getByTestId("box-region")).borderColor).toBe("rgb(66, 165, 245)");
  });

  it("段内整块全选：块框转红（样张第三种状态）", () => {
    renderWithTheme(
      <Stage
        {...stage({
          screen: "result",
          image: "data:image/png;base64,AA",
          lines,
          regions,
          view: "inside",
          selected: new Set([1, 2]),
        })}
      />,
    );
    expect(getComputedStyle(screen.getByTestId("box-region")).borderColor).toBe("rgb(211, 47, 47)");
    // 块框 1px（用户 2026-12-13T17:5x「批准1px」）
    expect(getComputedStyle(screen.getByTestId("box-region")).borderTopWidth).toBe("1px");
  });

  it("段落视图里展开的段落仍有深蓝边与浅底（既有语义，样张未覆盖）", () => {
    renderWithTheme(
      <Stage
        {...stage({ screen: "result", image: "data:image/png;base64,AA", lines, regions, view: "para", expanded: new Set([1]) })}
      />,
    );
    const box = screen.getByTestId("box-region");
    expect(getComputedStyle(box).borderColor).toBe("rgb(25, 118, 210)");
    expect(getComputedStyle(box).backgroundColor).toBe("rgba(0, 0, 0, 0.08)");
  });

  it("没有版面区域时即使段落视图也只画行框", () => {
    renderWithTheme(<Stage {...stage({ screen: "result", image: "data:image/png;base64,AA", lines })} />);
    expect(screen.queryAllByTestId("box-region")).toHaveLength(0);
    expect(screen.getAllByTestId("box-line")).toHaveLength(2);
  });
});