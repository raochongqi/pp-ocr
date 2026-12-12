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
});
