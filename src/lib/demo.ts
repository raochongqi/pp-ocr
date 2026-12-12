import { DEMO_LINES, DEMO_META, type Line } from "../data";
import type { Region } from "../ipc";

/** 浏览器里没有真图，用一张 1×1 的占位图占住「图片已就位」这条行为 */
export const DEMO_IMAGE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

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
