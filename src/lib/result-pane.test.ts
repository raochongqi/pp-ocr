import { describe, expect, it } from "vitest";
import { resolveResultPane } from "./result-pane";

describe("结果区的三种空（用户 2026-12-12T16:36）", () => {
  it("没识别过：给「还没识别」那一态，不给数字也不给列表", () => {
    expect(resolveResultPane({ screen: "picker", lineCount: 0 })).toBe("never");
  });

  it("识别中：也算没识别过（结果是空的，但别画成 0 行）", () => {
    expect(resolveResultPane({ screen: "running", lineCount: 0 })).toBe("never");
  });

  it("识别完但 0 行：给「没识别到文字」那一态", () => {
    expect(resolveResultPane({ screen: "result", lineCount: 0 })).toBe("empty");
  });

  it("有行：给列表", () => {
    expect(resolveResultPane({ screen: "result", lineCount: 14 })).toBe("list");
  });
});
