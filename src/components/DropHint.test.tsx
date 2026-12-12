import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { DropHint } from "./DropHint";
import { renderWithTheme } from "../test/render";

describe("DropHint", () => {
  it("显示落点提示", () => {
    renderWithTheme(<DropHint />);
    expect(screen.getByTestId("drop-hint")).toHaveTextContent("松手放入");
  });

  it("整层不接收指针事件，不挡底层点击", () => {
    renderWithTheme(<DropHint />);
    expect(getComputedStyle(screen.getByTestId("drop-hint")).pointerEvents).toBe("none");
  });
});