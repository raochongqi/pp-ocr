import { describe, expect, it, vi } from "vitest";

/**
 * 应用入口的接线断言。
 *
 * 守卫本身在 `src/lib/host-guards.test.ts` 里有单测，但「入口到底有没有调用它」只有这条能钉住：
 * 删掉 `src/main.tsx` 里的 `installContextMenuGuard(window)`，这里会红。
 * 应用外壳不参与本用例（App 与 Chrome 69 的微任务补丁都换成空实现）。
 */
vi.mock("./App", () => ({ default: () => null }));
vi.mock("./lib/compat", () => ({ installMicrotaskCompat: () => {} }));

describe("应用入口", () => {
  it("挂载时装上右键守卫：右键事件被取消，浏览器菜单不会弹", async () => {
    const root = document.createElement("div");
    root.id = "root";
    document.body.appendChild(root);
    await import("./main");

    const event = new MouseEvent("contextmenu", { cancelable: true, bubbles: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});