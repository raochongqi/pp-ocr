import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * 设计稿 §5.9 允许写死的 px 值（其余一律用比例 / 弹性 / μ）。
 *
 * 额外放行的只有 "0"：它是 `env(safe-area-inset-top, 0px)` 的兜底字面量，不是设计尺寸。
 */
const ALLOWED_PX = new Set(["0", "1", "2", "3", "16", "24", "26", "34", "44", "48", "54", "60", "74", "200", "300", "320"]);

/** 尺寸类样式属性：写数字在 CSS 里就是 px，必须按 §5.9 白名单收 */
const SIZE_PROPS = [
  "width",
  "height",
  "minWidth",
  "minHeight",
  "maxWidth",
  "maxHeight",
  "top",
  "right",
  "bottom",
  "left",
  "fontSize",
  "borderRadius",
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomLeftRadius",
  "borderBottomRightRadius",
];

/** 递归收 src 下的 ts/tsx（测试文件除外） */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sources(full);
    if (!/\.tsx?$/.test(name) || /\.test\.tsx?$/.test(name) || /\.d\.ts$/.test(name)) return [];
    return [full];
  });
}

/**
 * 取出文件里所有 `sx={…}` / `style={…}` 块的行（按花括号配平）。
 *
 * 只看样式块：数据对象里的 `width: 1200` 是图片尺寸，不是 CSS。
 *
 * @param text 源文件内容
 * @returns 行号与内容
 */
function styleLines(text: string): { line: number; content: string }[] {
  const out: { line: number; content: string }[] = [];
  let depth = 0;
  text.split("\n").forEach((content, index) => {
    if (depth === 0) {
      if (!/sx=\{|style=\{/.test(content)) return;
      depth = (content.match(/\{/g) ?? []).length - (content.match(/\}/g) ?? []).length;
      out.push({ line: index + 1, content });
      return;
    }
    depth += (content.match(/\{/g) ?? []).length - (content.match(/\}/g) ?? []).length;
    out.push({ line: index + 1, content });
  });
  return out;
}

/**
 * 找出样式块里所有「写成 px 的尺寸」。
 *
 * 两种写法都算：`12px` 这种字符串，以及 `width: 12` 这种数字（CSS 里等于 12px）。
 * 数字只查尺寸类属性，m/p/gap 上的数字是 μ 倍数，不是 px。
 *
 * @param file 源文件
 * @returns 命中列表（值 + 行号 + 原文）
 */
function pxHits(file: string): { value: string; line: number; text: string }[] {
  const propRe = new RegExp(`\\b(${SIZE_PROPS.join("|")})\\s*:\\s*(-?\\d+(?:\\.\\d+)?)\\b`, "g");
  const hits: { value: string; line: number; text: string }[] = [];
  for (const { line, content } of styleLines(readFileSync(file, "utf8"))) {
    for (const match of content.matchAll(/(\d+(?:\.\d+)?)px\b/g)) {
      hits.push({ value: match[1], line, text: "数字+px" });
    }
    for (const match of content.matchAll(propRe)) {
      if (match[2].startsWith("-")) continue;
      hits.push({ value: match[2], line, text: `${match[1]} 写成数字` });
    }
  }
  return hits;
}

describe("写死 px 的守卫（设计稿 §5.9）", () => {
  it("样式块里的尺寸只允许 §5.9 清单里的像素值（数字与 px 字符串都算）", () => {
    const root = resolve(__dirname, "..");
    const offenders = sources(root).flatMap((file) =>
      pxHits(file)
        .filter((hit) => !ALLOWED_PX.has(hit.value))
        .map((hit) => `${relative(root, file)}:${hit.line} ${hit.text} = ${hit.value}`),
    );
    expect(offenders).toEqual([]);
  });
});