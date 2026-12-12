import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/** 读项目内文本文件 */
const read = (rel: string): string => readFileSync(resolve(__dirname, "../..", rel), "utf8");

/** capabilities 里声明的权限列表 */
const permissions = (): string[] => {
  const json = JSON.parse(read("src-tauri/capabilities/default.json")) as { permissions: string[] };
  return json.permissions;
};

/**
 * 判断某条权限是否被覆盖：显式的 permission 或同插件的 default 都算。
 *
 * @param list capabilities 声明的权限
 * @param permission 需要的那条，形如 clipboard-manager:allow-read-image
 * @returns 是否覆盖
 */
const covered = (list: string[], permission: string): boolean => {
  const plugin = permission.split(":")[0];
  return list.some((p) => p === permission || p === `${plugin}:default`);
};

describe("capabilities 覆盖前端用到的插件能力", () => {
  it("读剪贴板图片（Ctrl+V 粘贴）有权限", () => {
    expect(covered(permissions(), "clipboard-manager:allow-read-image")).toBe(true);
  });

  it("写剪贴板文本（复制全部/复制该行）有权限", () => {
    expect(covered(permissions(), "clipboard-manager:allow-write-text")).toBe(true);
  });

  it("选择文件与读取文件有权限", () => {
    const list = permissions();
    expect(covered(list, "dialog:allow-open")).toBe(true);
    expect(covered(list, "fs:allow-read-file")).toBe(true);
  });
});

describe("前端调用与后端命令表一致", () => {
  it("App.tsx 里 invoke 的命令都在 lib.rs 的 handler 表里", () => {
    const app = read("src/App.tsx");
    const lib = read("src-tauri/src/lib.rs");
    const called = [...app.matchAll(/invoke<[^>]*>\("([a-z_]+)"/g)].map((m) => m[1]);
    const registered = new Set(
      [...lib.slice(lib.indexOf("generate_handler!")).matchAll(/\b([a-z_]+)\b/g)].map((m) => m[1]),
    );
    expect(called.length).toBeGreaterThan(0);
    expect(called.filter((c) => !registered.has(c))).toEqual([]);
  });
});
