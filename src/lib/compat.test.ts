import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { installMicrotaskCompat } from "./compat";

describe("旧内核的能力补齐", () => {
  it("没有 queueMicrotask 时补一个 Promise 微任务版本", async () => {
    const host: { queueMicrotask?: (callback: () => void) => void } = {};
    installMicrotaskCompat(host);
    const fn = vi.fn();
    host.queueMicrotask?.(fn);
    expect(fn).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("已经有原生实现时不动它", () => {
    const native = vi.fn();
    const host = { queueMicrotask: native };
    installMicrotaskCompat(host);
    expect(host.queueMicrotask).toBe(native);
  });

  it("main.tsx 在挂载 React 之前真的调用了补齐函数", () => {
    const source = readFileSync(resolve(__dirname, "..", "main.tsx"), "utf8");
    const installAt = source.indexOf("installMicrotaskCompat(window)");
    const renderAt = source.indexOf("createRoot");
    expect(installAt).toBeGreaterThan(-1);
    expect(renderAt).toBeGreaterThan(-1);
    expect(installAt).toBeLessThan(renderAt);
  });
});
