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

  it("副文案按平台变：桌面提粘贴，手机提相册", () => {
    const { unmount } = renderWithTheme(<Stage {...stage()} />);
    expect(screen.getByTestId("stage-empty")).toHaveTextContent("选择文件、粘贴，或拖进来");
    unmount();
    renderWithTheme(<Stage {...stage({ android: true })} />);
    expect(screen.getByTestId("stage-empty")).toHaveTextContent("从相册选择，或拖进来");
  });
});

describe("Stage 图片与框线", () => {
  it("有图时渲染图片容器，不再显示空态", () => {
    renderWithTheme(<Stage {...stage({ image: "data:image/png;base64,AA" })} />);
    expect(screen.getByTestId("stage-image")).toBeInTheDocument();
    expect(screen.queryByTestId("stage-empty")).toBeNull();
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

  it("没有版面区域时即使段落视图也只画行框", () => {
    renderWithTheme(<Stage {...stage({ screen: "result", image: "data:image/png;base64,AA", lines })} />);
    expect(screen.queryAllByTestId("box-region")).toHaveLength(0);
    expect(screen.getAllByTestId("box-line")).toHaveLength(2);
  });
});