import { describe, expect, it } from "vitest";
import { installContextMenuGuard } from "./host-guards";

describe("右键菜单守卫", () => {
  it("安装后 contextmenu 被拦掉（浏览器不再弹自己的菜单）", () => {
    const el = document.createElement("div");
    const control = new MouseEvent("contextmenu", { cancelable: true, bubbles: true });
    el.dispatchEvent(control);
    expect(control.defaultPrevented).toBe(false);

    const dispose = installContextMenuGuard(el);
    const event = new MouseEvent("contextmenu", { cancelable: true, bubbles: true });
    el.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    dispose();
  });

  it("卸载后不再拦（返回选择器等场景可以还原）", () => {
    const el = document.createElement("div");
    installContextMenuGuard(el)();
    const event = new MouseEvent("contextmenu", { cancelable: true, bubbles: true });
    el.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it("同一个目标重复安装只挂一个监听（HMR 重跑不会越积越多）", () => {
    const added: string[] = [];
    const removed: string[] = [];
    const fake = {
      addEventListener: (type: string, _listener: EventListener) => { added.push(type); },
      removeEventListener: (type: string, _listener: EventListener) => { removed.push(type); },
    };
    const first = installContextMenuGuard(fake);
    const second = installContextMenuGuard(fake);
    expect(added).toEqual(["contextmenu"]);
    first();
    second();
    expect(removed).toEqual(["contextmenu"]);
  });
});