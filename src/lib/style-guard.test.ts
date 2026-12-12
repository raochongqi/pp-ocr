import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * 设计稿 §5.9 允许写死的 px 值（其余一律用比例 / 弹性 / μ）。
 *
 * 额外放行的只有 "0"：它是 `env(safe-area-inset-top, 0px)` 的兜底字面量，不是设计尺寸。
 */
const ALLOWED_PX = new Set(["0", "1", "2", "3", "16", "24", "26", "34", "44", "48", "54", "60", "74", "200", "300", "320", "1500"]);

/** 递归收 src 下的 ts/tsx（测试文件除外） */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sources(full);
    if (!/\.tsx?$/.test(name) || /\.test\.tsx?$/.test(name) || /\.d\.ts$/.test(name)) return [];
    return [full];
  });
}

/** 抽出源码里所有「数字 + px」，连同出现位置 */
function pxHits(file: string): { value: string; line: number }[] {
  const text = readFileSync(file, "utf8");
  const hits: { value: string; line: number }[] = [];
  text.split("\n").forEach((content, index) => {
    for (const match of content.matchAll(/(\d+(?:\.\d+)?)px\b/g)) {
      hits.push({ value: match[1], line: index + 1 });
    }
  });
  return hits;
}

describe("写死 px 的守卫（设计稿 §5.9）", () => {
  it("src 下只允许 §5.9 清单里的像素值", () => {
    const root = resolve(__dirname, "..");
    const offenders = sources(root).flatMap((file) =>
      pxHits(file)
        .filter((hit) => !ALLOWED_PX.has(hit.value))
        .map((hit) => `${relative(root, file)}:${hit.line} 用了 ${hit.value}px`),
    );
    expect(offenders).toEqual([]);
  });
});