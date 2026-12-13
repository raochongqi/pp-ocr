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
 * 一段的选中态翻转：全部已选中 ⇒ 全部取消，否则全部选中。
 *
 * 段落勾选框与图片上的段落框共用这一条规则（用户 2026-12-13T23:56 第 2、3 条）：
 * 只选了一部分时点一下要「全选」，不是逐行取反；再点一下才取消。
 *
 * @param selected 当前已勾选的行 id
 * @param ids 这一段的全部行 id
 * @returns 新的勾选集合；入参不被修改
 */
export function toggleGroup(selected: Set<number>, ids: number[]): Set<number> {
  const all = ids.length > 0 && ids.every((id) => selected.has(id));
  const next = new Set(selected);
  ids.forEach((id) => (all ? next.delete(id) : next.add(id)));
  return next;
}

/** 「复制全部」的输入 */
export type CopyInput = {
  /** 已勾选的行 id；空集 = 复制全部行 */
  selected: Set<number>;
  /** 版面区域：只用来判段与段的边界 */
  regions: Region[];
  /** 勾上「移除末尾换行符」：去掉行与行之间的换行，段与段之间留一个（用户 2026-12-14T00:1x） */
  stripLineBreaks: boolean;
};

/**
 * 行 id → 它所属段落在 regions 里的下标。
 *
 * @param lines 全部行
 * @param regions 版面区域（lines 是行下标）
 * @returns 行 id 到段落下标的映射；没有版面信息时为空
 */
function regionIndexOf(lines: Line[], regions: Region[]): Map<number, number> {
  const map = new Map<number, number>();
  regions.forEach((region, index) => {
    region.lines.forEach((lineIndex) => {
      const line = lines[lineIndex];
      if (line) map.set(line.id, index);
    });
  });
  return map;
}

/**
 * 计算「复制」时要写入剪贴板的文本。
 *
 * 有勾选时只复制勾选的行，没有勾选时复制全部，顺序都按 OCR 的行顺序。换行怎么给分两种：
 * - 开关关掉（旧行为）：每行之间一个换行；
 * - 开关勾上：同一段内的行直接相连，只在段与段之间留一个换行。段由版面区域给出，
 *   没有版面信息（关掉版面识别 / 模型没给区域）时全文连成一串。
 *
 * @param lines 全部行
 * @param input 勾选、版面区域与换行开关
 * @returns 写进剪贴板的文本
 */
export function copyPayload(lines: Line[], input: CopyInput): string {
  const picked = input.selected.size > 0 ? lines.filter((l) => input.selected.has(l.id)) : lines;
  if (!input.stripLineBreaks) return picked.map((l) => l.text).join("\n");
  const regionOf = regionIndexOf(lines, input.regions);
  const paragraphs: string[] = [];
  let current: string[] = [];
  let currentRegion: number | undefined;
  picked.forEach((line) => {
    const region = regionOf.get(line.id);
    if (current.length > 0 && region !== currentRegion) {
      paragraphs.push(current.join(""));
      current = [];
    }
    currentRegion = region;
    current.push(line.text);
  });
  if (current.length > 0) paragraphs.push(current.join(""));
  return paragraphs.join("\n");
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