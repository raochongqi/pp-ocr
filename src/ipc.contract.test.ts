import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { COMMANDS } from "./ipc";

/** 读项目内文本文件 */
const read = (rel: string): string => readFileSync(resolve(__dirname, "..", rel), "utf8");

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
  return list.some((item) => item === permission || item === `${plugin}:default`);
};

/** 后端 lib.rs 里注册的命令名 */
const registeredCommands = (): Set<string> => {
  const lib = read("src-tauri/src/lib.rs");
  const tail = lib.slice(lib.indexOf("generate_handler!"));
  return new Set([...tail.matchAll(/\b([a-z_]+)\b/g)].map((match) => match[1]));
};

describe("capabilities 覆盖前端用到的插件能力", () => {
  it("读剪贴板图片（Ctrl+V 粘贴）有权限", () => {
    expect(covered(permissions(), "clipboard-manager:allow-read-image")).toBe(true);
  });

  it("写剪贴板文本（复制全部 / 复制该行）有权限", () => {
    expect(covered(permissions(), "clipboard-manager:allow-write-text")).toBe(true);
  });

  it("选择文件与读取文件有权限", () => {
    const list = permissions();
    expect(covered(list, "dialog:allow-open")).toBe(true);
    expect(covered(list, "fs:allow-read-file")).toBe(true);
  });
});

describe("接缝：前端命令表 ⇄ 后端 handler 表", () => {
  it("前端声明的每条命令都在后端注册过", () => {
    const registered = registeredCommands();
    const missing = Object.values(COMMANDS).filter((command) => !registered.has(command));
    expect(missing).toEqual([]);
  });

  it("ipc.ts 里实际调用的命令名都在 COMMANDS 表里，没有手写字符串漏网", () => {
    const source = read("src/ipc.ts");
    const invoked = [...source.matchAll(/tauriInvoke<[^>]*>\(\s*([^,]+),/g)].map((match) => match[1].trim());
    expect(invoked.length).toBeGreaterThan(0);
    const allowed = new Set(Object.values(COMMANDS));
    for (const expr of invoked) {
      expect(expr.startsWith("COMMANDS.")).toBe(true);
      expect(allowed.has(COMMANDS[expr.replace("COMMANDS.", "") as keyof typeof COMMANDS])).toBe(true);
    }
  });

  it("后端多出来的命令（pick_image / recognize）不影响界面：前端没有引用它们", () => {
    const source = read("src/ipc.ts");
    expect(source.includes("pick_image")).toBe(false);
    expect(source.includes("\"recognize\"")).toBe(false);
  });
});