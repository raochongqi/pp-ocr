/**
 * 页面级能力守卫：右键 / 长按不弹浏览器菜单（用户 2026-12-13T20:20 第 5 条）。
 *
 * 桌面 WebView2 与 Android WebView 都会在右键、长按时弹自己的菜单（返回、刷新、检查元素、
 * 保存图片），Tauri 没有能关掉它的配置项（wry 只暴露了 Windows 平台属性，Tauri 2.13 没转出来），
 * 所以只能拦 DOM 事件：`contextmenu` 被取消后，WebView 不会再弹默认菜单。
 *
 * 不碰选区：OCR 文本的长按选中 / 拖选复制走的是选区，不是这个菜单（设计稿 §2.8）。
 */

/** 能挂监听的最小目标（`window` 与任意元素都能满足，单测里用替身） */
export type GuardTarget = {
  addEventListener: (type: string, listener: EventListener) => void;
  removeEventListener: (type: string, listener: EventListener) => void;
};

/** 已经装过的目标：dev 下 `main.tsx` 热更新会重跑，不记下来监听会越积越多 */
const installed = new WeakSet<object>();

/** 一律取消：菜单是 WebView 的默认动作，我们不用它 */
const cancel: EventListener = (event) => {
  event.preventDefault();
};

/**
 * 在目标上装右键菜单守卫。
 *
 * @param target 监听目标（应用外壳传 `window`）
 * @returns 卸载函数；同一个目标重复安装时返回空操作，不会叠加监听
 */
export function installContextMenuGuard(target: GuardTarget): () => void {
  if (installed.has(target)) return () => {};
  installed.add(target);
  target.addEventListener("contextmenu", cancel);
  return () => {
    target.removeEventListener("contextmenu", cancel);
    installed.delete(target);
  };
}