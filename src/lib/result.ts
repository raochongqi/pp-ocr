/** 结果区视图 */
export type ViewMode = "para" | "inside" | "line";

/** 版面区域 */
export type Region = {
  order: number;
  class: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lines: number[];
};

import type { Line } from "../data";
import type { OcrPhase } from "../ipc";


const LABELS: Record<string, string> = {
  doc_title: "标题",
  paragraph_title: "小标题",
  text: "正文",
  abstract: "摘要",
  content: "正文",
  table: "表格",
  figure: "图片",
  figure_title: "图注",
  table_title: "表题",
  footer: "页脚",
  header: "页眉",
  reference: "参考文献",
  formula: "公式",
  number: "页码",
};

/**
 * 版面类别转界面用语。
 *
 * @param cls 模型输出的类别名
 * @returns 中文标签，未知类别回退为「正文」
 */
export function regionLabel(cls: string): string {
  return LABELS[cls] ?? "正文";
}

/**
 * 把行按版面区域分组，空组丢弃。
 *
 * @param regions 版面区域
 * @param lines 全部行
 * @returns 每段的区域与该段的行，顺序同 regions
 */
export function groupByRegion(
  regions: Region[],
  lines: Line[],
): { region: Region; lines: Line[] }[] {
  return regions
    .map((region) => ({
      region,
      lines: region.lines.map((i) => lines[i]).filter(Boolean),
    }))
    .filter((group) => group.lines.length > 0);
}

/**
 * 段落正文文本：把该段各行直接拼起来。
 *
 * @param lines 该段的行
 * @returns 拼接后的文本
 */
export function paragraphText(lines: Line[]): string {
  return lines.map((l) => l.text).join("");
}

/**
 * 计算「复制」时要写入剪贴板的文本。
 *
 * 有勾选时只复制勾选的行，没有勾选时复制全部；段内/段落视图下按段落顺序，行视图按行顺序。
 *
 * @param lines 全部行
 * @param selected 已勾选的行 id
 * @returns 用换行拼接的文本
 */
export function copyPayload(lines: Line[], selected: Set<number>): string {
  const picked = selected.size > 0 ? lines.filter((l) => selected.has(l.id)) : lines;
  return picked.map((l) => l.text).join("\n");
}

/**
 * 顶栏状态文案。
 *
 * 加载中 / 加载失败 / 就绪三态各有各的话：切档后一直停在「加载模型中」，
 * 用户就分不出「还没好」和「已经坏了」。
 *
 * @param phase 识别引擎的准备阶段
 * @param running 是否正在识别
 * @returns 状态文案
 */
export function statusText(phase: OcrPhase, running: boolean): string {
  if (phase === "failed") return "模型加载失败";
  if (phase !== "ready") return "加载模型中";
  if (running) return "识别中";
  return "离线";
}