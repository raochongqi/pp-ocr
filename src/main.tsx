import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { installMicrotaskCompat } from "./lib/compat";
import { installContextMenuGuard } from "./lib/host-guards";

// Chrome 69 没有 queueMicrotask，MUI 会直接调用它：不补，切页签时整屏白页
installMicrotaskCompat(window);
// 桌面右键 / 移动端长按不弹 WebView 自己的菜单（用户 2026-12-13T20:20 第 5 条）
installContextMenuGuard(window);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
