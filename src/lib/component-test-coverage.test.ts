import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/** src/components 下的组件文件名（不含测试） */
function components(): string[] {
  const dir = resolve(__dirname, "..", "components");
  return readdirSync(dir)
    .filter((name) => name.endsWith(".tsx") && !name.endsWith(".test.tsx"))
    .map((name) => name.slice(0, -4));
}

describe("每个会变化的组件都有 jsdom 用例（验收指标 2）", () => {
  it("src/components/*.tsx 每个文件都有同名 .test.tsx", () => {
    const missing = components().filter((name) => !existsSync(join(resolve(__dirname, "..", "components"), `${name}.test.tsx`)));
    expect(missing).toEqual([]);
  });
});