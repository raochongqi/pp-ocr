import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { installMicrotaskCompat } from "./lib/compat";

// Chrome 69 没有 queueMicrotask，MUI 会直接调用它：不补，切页签时整屏白页
installMicrotaskCompat(window);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
