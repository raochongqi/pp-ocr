import { describe, expect, it } from "vitest";
import type { Line } from "../data";
import { copyPayload, groupByRegion, paragraphText, regionLabel, statusText, toggleGroup } from "./result";

/** 造一行文本 */
const line = (id: number, text: string, score = 0.99): Line => ({
  id,
  text,
  score,
  box: { x: 0, y: 0, w: 0.1, h: 0.02 },
});

describe("regionLabel", () => {
  it("已知类别给中文标签", () => {
    expect(regionLabel("doc_title")).toBe("标题");
    expect(regionLabel("text")).toBe("正文");
  });

  it("未知类别回退为正文", () => {
    expect(regionLabel("whatever")).toBe("正文");
  });
});

describe("groupByRegion", () => {
  const lines = [line(1, "甲"), line(2, "乙"), line(3, "丙")];

  it("按区域索引分行，并保持区域顺序", () => {
    const groups = groupByRegion(
      [
        { order: 1, class: "doc_title", x: 0, y: 0, w: 1, h: 0.1, lines: [0] },
        { order: 2, class: "text", x: 0, y: 0.1, w: 1, h: 0.4, lines: [1, 2] },
      ],
      lines,
    );
    expect(groups.map((g) => g.region.order)).toEqual([1, 2]);
    expect(groups[1].lines.map((l) => l.text)).toEqual(["乙", "丙"]);
  });

  it("空段落被丢弃", () => {
    const groups = groupByRegion([{ order: 1, class: "text", x: 0, y: 0, w: 1, h: 0.1, lines: [] }], lines);
    expect(groups).toHaveLength(0);
  });
});

describe("paragraphText", () => {
  it("逐行拼接成段落正文", () => {
    expect(paragraphText([line(1, "各入驻单位："), line(2, "特此通知")])).toBe("各入驻单位：特此通知");
  });
});

describe("toggleGroup", () => {
  it("整段都没选时点一下 = 整段全选", () => {
    expect([...toggleGroup(new Set<number>(), [1, 2])].sort()).toEqual([1, 2]);
  });

  it("只选了部分行时点一下 = 整段全选，不是逐行取反", () => {
    expect([...toggleGroup(new Set([1]), [1, 2])].sort()).toEqual([1, 2]);
  });

  it("整段已全选时点一下 = 整段取消", () => {
    expect([...toggleGroup(new Set([1, 2, 3]), [1, 2])].sort()).toEqual([3]);
  });

  it("不动入参：调用方拿着上一版状态时不能被动改掉", () => {
    const before = new Set([1]);
    toggleGroup(before, [2]);
    expect([...before]).toEqual([1]);
  });
});

describe("copyPayload", () => {
  const lines = [line(1, "第一行"), line(2, "第二行"), line(3, "第三行")];
  const twoRegions = [
    { order: 1, class: "doc_title", x: 0, y: 0, w: 1, h: 0.1, lines: [0, 1] },
    { order: 2, class: "text", x: 0, y: 0.1, w: 1, h: 0.4, lines: [2] },
  ];
  const keep = { selected: new Set<number>(), regions: twoRegions, stripLineBreaks: false };

  it("开关关掉时与以前一致：没有勾选就逐行换行拼接", () => {
    expect(copyPayload(lines, keep)).toBe("第一行\n第二行\n第三行");
  });

  it("开关关掉时只复制勾选的，保持原顺序", () => {
    expect(copyPayload(lines, { ...keep, selected: new Set([3, 1]) })).toBe("第一行\n第三行");
  });

  it("开关勾上：段内各行直接相连，段与段之间留一个换行", () => {
    expect(copyPayload(lines, { ...keep, stripLineBreaks: true })).toBe("第一行第二行\n第三行");
  });

  it("开关勾上且只勾了段内一行：不因为「段边界」凭空多出换行", () => {
    expect(copyPayload(lines, { ...keep, selected: new Set([2]), stripLineBreaks: true })).toBe("第二行");
  });

  it("开关勾上且没有版面区域：全文连成一串，没有换行", () => {
    expect(copyPayload(lines, { ...keep, regions: [], stripLineBreaks: true })).toBe("第一行第二行第三行");
  });
});

describe("statusText", () => {
  it("模型没就绪时显示加载中", () => {
    expect(statusText("loading", false)).toBe("加载模型中");
    expect(statusText("idle", false)).toBe("加载模型中");
  });

  it("就绪后按识别状态显示", () => {
    expect(statusText("ready", true)).toBe("识别中");
    expect(statusText("ready", false)).toBe("离线");
  });

  it("加载失败有自己的文案，不混进「加载模型中」", () => {
    expect(statusText("failed", false)).toBe("模型加载失败");
    expect(statusText("failed", true)).toBe("模型加载失败");
  });
});
