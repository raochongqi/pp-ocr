import { DEMO_LINES, DEMO_META, type Line } from "../data";
import type { Region } from "../ipc";

/** 浏览器里没有真图，用一张「一页纸」的 SVG 占住「图片已就位」这条行为 */
export const DEMO_IMAGE =
  "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22800%22%20height%3D%221100%22%20viewBox%3D%220%200%20800%201100%22%3E%3Crect%20width%3D%22800%22%20height%3D%221100%22%20fill%3D%22%23fdfdfb%22%2F%3E%3Cg%20fill%3D%22%23d8d5cc%22%3E%3Crect%20x%3D%22180%22%20y%3D%2280%22%20width%3D%22440%22%20height%3D%2226%22%2F%3E%3Crect%20x%3D%2280%22%20y%3D%22150%22%20width%3D%22180%22%20height%3D%2216%22%2F%3E%3Crect%20x%3D%2280%22%20y%3D%22200%22%20width%3D%22640%22%20height%3D%2214%22%2F%3E%3Crect%20x%3D%2280%22%20y%3D%22232%22%20width%3D%22620%22%20height%3D%2214%22%2F%3E%3Crect%20x%3D%2280%22%20y%3D%22264%22%20width%3D%22650%22%20height%3D%2214%22%2F%3E%3Crect%20x%3D%2280%22%20y%3D%22296%22%20width%3D%22600%22%20height%3D%2214%22%2F%3E%3Crect%20x%3D%2280%22%20y%3D%22350%22%20width%3D%22640%22%20height%3D%2214%22%2F%3E%3Crect%20x%3D%2280%22%20y%3D%22382%22%20width%3D%22560%22%20height%3D%2214%22%2F%3E%3Crect%20x%3D%2280%22%20y%3D%22436%22%20width%3D%22620%22%20height%3D%2214%22%2F%3E%3Crect%20x%3D%2280%22%20y%3D%22468%22%20width%3D%22540%22%20height%3D%2214%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22%23ece9e1%22%3E%3Crect%20x%3D%2280%22%20y%3D%22700%22%20width%3D%22300%22%20height%3D%2214%22%2F%3E%3Crect%20x%3D%2280%22%20y%3D%22732%22%20width%3D%22200%22%20height%3D%2214%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

/** 演示结果：浏览器里跑 dev / e2e 时用，替代真实识别 */
export type DemoResult = {
  lines: Line[];
  regions: Region[];
  meta: { rows: number; seconds: number; width: number; height: number };
};

/**
 * 造一份演示结果：前两行当标题段，其余当正文段。
 *
 * @returns 行、版面分段与元信息
 */
export function demoResult(): DemoResult {
  const body = DEMO_LINES.slice(2);
  return {
    lines: DEMO_LINES,
    regions: [
      { order: 1, class: "doc_title", x: 0.28, y: 0.06, w: 0.52, h: 0.03, lines: [0, 1] },
      { order: 2, class: "text", x: 0.1, y: 0.12, w: 0.68, h: 0.42, lines: body.map((_, i) => i + 2) },
    ],
    meta: { rows: DEMO_META.rows, seconds: DEMO_META.seconds, width: DEMO_META.width, height: DEMO_META.height },
  };
}
