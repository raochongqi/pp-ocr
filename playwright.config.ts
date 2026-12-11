import { defineConfig, devices } from "@playwright/test";

/**
 * 端到端测试配置。
 *
 * 跑的是 Vite 开发服务（浏览器模式，IN_TAURI 为假，走演示数据），
 * 覆盖界面行为；真实 IPC 与 ACL 由 vitest 契约测试和 Rust 集成测试负责。
 */
export default defineConfig({
  testDir: "e2e",
  // 产物统一放临时目录，避免污染工程
  outputDir: "../.dsh-tmp/pw-results",
  timeout: 30_000,
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:1420",
    viewport: { width: 1280, height: 900 },
  },
  // 用系统安装的 Chrome，避免额外下载浏览器
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:1420",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});