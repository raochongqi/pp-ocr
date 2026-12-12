/**
 * 旧内核的能力补齐（目标运行时包含 Android 8 的 Chrome 69 WebView）。
 *
 * MUI 的列表 / 页签类组件在 ref 解绑时直接调用 `queueMicrotask`（Chrome 71 才有），
 * 不做存在性判断。缺了它，切换页签或关浮层时抛 ReferenceError，React 19 随即把整棵树
 * 卸掉——真机上就是整屏白页（证据见任务文档 §2.4）。
 */

/** 需要补 queueMicrotask 的宿主（浏览器里就是 window） */
export type MicrotaskHost = {
  /** 浏览器原生实现；Chrome 71 起才有 */
  queueMicrotask?: (callback: () => void) => void;
};

/**
 * 缺 queueMicrotask 时用 Promise 微任务补上；已经有就什么都不做。
 *
 * 必须在 React 挂载之前调用（`src/main.tsx` 顶部）。
 *
 * @param host 全局对象
 */
export function installMicrotaskCompat(host: MicrotaskHost): void {
  if (typeof host.queueMicrotask === "function") return;
  host.queueMicrotask = (callback: () => void) => {
    void Promise.resolve().then(callback);
  };
}
